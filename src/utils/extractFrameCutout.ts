import { useEffect, useState } from 'react';

export const STANDARD_MEDIUM_FRAME_OUTER_PCT = 148;
const MIN_DP_INNER_PCT = 68;

export interface FrameCutoutResult {
  url: string;
  scalePct?: number;
  dpScalePct?: number;
  centerX?: number;
  centerY?: number;
  glowColor?: string;
}

const cutoutCache = new Map<string, FrameCutoutResult>();
const inflightCache = new Map<string, Promise<FrameCutoutResult>>();

function measureTransparentCenterHole(
  alphaSource: Uint8ClampedArray,
  W: number,
  H: number
): { holeDiaRatio?: number; centerX?: number; centerY?: number } {
  const startCandidates: Array<[number, number]> = [
    [Math.round(W * 0.5), Math.round(H * 0.5)],
    [Math.round(W * 0.501), Math.round(H * 0.483)],
    [Math.round(W * 0.5), Math.round(H * 0.54)],
    [Math.round(W * 0.5), Math.round(H * 0.44)],
    [Math.round(W * 0.5), Math.round(H * 0.58)],
  ];

  const isClearAt = (idx: number): boolean => alphaSource[idx * 4 + 3] < 40;

  let seedX = -1;
  let seedY = -1;
  for (const [cx, cy] of startCandidates) {
    if (cx >= 0 && cx < W && cy >= 0 && cy < H && isClearAt(cy * W + cx)) {
      seedX = cx;
      seedY = cy;
      break;
    }
  }
  if (seedX < 0) return {};

  const seen = new Uint8Array(W * H);
  const q = new Int32Array(W * H);
  let head = 0;
  let tail = 0;
  const maxR2 = (Math.min(W, H) * 0.44) ** 2;

  const startIdx = seedY * W + seedX;
  seen[startIdx] = 1;
  q[tail++] = startIdx;

  let minX = seedX;
  let maxX = seedX;
  let minY = seedY;
  let maxY = seedY;
  let touchedBoundary = false;

  while (head < tail) {
    const idx = q[head++];
    const x = idx % W;
    const y = (idx / W) | 0;
    if (x <= 1 || x >= W - 2 || y <= 1 || y >= H - 2) {
      touchedBoundary = true;
    }
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    const neighbors = [
      x + 1 < W ? idx + 1 : -1,
      x - 1 >= 0 ? idx - 1 : -1,
      y + 1 < H ? idx + W : -1,
      y - 1 >= 0 ? idx - W : -1,
    ];
    for (const nIdx of neighbors) {
      if (nIdx < 0 || seen[nIdx] || !isClearAt(nIdx)) continue;
      const nx = nIdx % W;
      const ny = (nIdx / W) | 0;
      const dx = nx - seedX;
      const dy = ny - seedY;
      if (dx * dx + dy * dy > maxR2) continue;
      seen[nIdx] = 1;
      q[tail++] = nIdx;
    }
  }

  if (touchedBoundary) return {};
  const holeW = maxX - minX + 1;
  const holeH = maxY - minY + 1;
  const ratio = holeW / Math.max(1, holeH);
  if (
    holeW < W * 0.24 ||
    holeW > W * 0.84 ||
    holeH < H * 0.24 ||
    holeH > H * 0.84 ||
    ratio < 0.72 ||
    ratio > 1.38
  ) {
    return {};
  }

  const holeDia = (holeW + holeH) / 2;
  const holeDiaRatio = holeDia / Math.max(1, Math.min(W, H));
  const centerX = Math.round((((minX + maxX) / 2) / W) * 1000) / 10;
  const centerY = Math.round((((minY + maxY) / 2) / H) * 1000) / 10;
  return { holeDiaRatio, centerX, centerY };
}

function computeUniformMediumMetrics(hole: {
  holeDiaRatio?: number;
  centerX?: number;
  centerY?: number;
}): Pick<FrameCutoutResult, 'scalePct' | 'dpScalePct' | 'centerX' | 'centerY'> {
  if (!hole.holeDiaRatio || hole.holeDiaRatio <= 0) {
    return {
      scalePct: STANDARD_MEDIUM_FRAME_OUTER_PCT,
      dpScalePct: 92,
      centerX: 50,
      centerY: 50,
    };
  }
  const idealOuterPct = Math.round(100 / hole.holeDiaRatio);
  const scalePct = Math.min(STANDARD_MEDIUM_FRAME_OUTER_PCT, Math.max(126, idealOuterPct));
  const dpScalePct = Math.min(
    100,
    Math.max(MIN_DP_INNER_PCT, Math.round(hole.holeDiaRatio * scalePct) + 3)
  );
  return {
    scalePct,
    dpScalePct,
    centerX: hole.centerX ?? 50,
    centerY: hole.centerY ?? 50,
  };
}

/**
 * Samples artwork pixels around the cutout and determines the matching soft light color:
 * red -> light red, pink -> light pink, purple -> light purple, blue -> light cyan/blue,
 * green -> light green, gold/yellow -> light gold, black/dark -> subtle slate/dark shadow.
 */
function detectFrameDominantGlowColor(buf: Uint8ClampedArray, S: number): string {
  let redScore = 0;
  let pinkScore = 0;
  let purpleScore = 0;
  let blueScore = 0;
  let greenScore = 0;
  let goldScore = 0;
  let darkCount = 0;
  let silverCount = 0;
  let validPixels = 0;

  const step = 2;
  for (let y = 0; y < S; y += step) {
    for (let x = 0; x < S; x += step) {
      const idx = (y * S + x) * 4;
      const a = buf[idx + 3];
      if (a < 55) continue; // transparent pixel

      const r = buf[idx] / 255;
      const g = buf[idx + 1] / 255;
      const b = buf[idx + 2] / 255;
      validPixels++;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const delta = max - min;
      const l = (max + min) / 2;

      // Dark/black detection
      if (max < 0.22) {
        darkCount++;
        continue;
      }

      // Very low saturation (monochrome / neutral)
      if (delta < 0.12) {
        if (l < 0.3) {
          darkCount++;
        } else if (l > 0.72) {
          silverCount++;
        }
        continue;
      }

      // Calculate Hue in degrees [0, 360)
      let h = 0;
      if (max === r) {
        h = ((g - b) / delta) % 6;
      } else if (max === g) {
        h = (b - r) / delta + 2;
      } else {
        h = (r - g) / delta + 4;
      }
      h = Math.round(h * 60);
      if (h < 0) h += 360;

      const sat = delta / (1 - Math.abs(2 * l - 1));
      const weight = sat * (a / 255);

      if (h >= 345 || h <= 18) {
        redScore += weight;
      } else if (h > 18 && h <= 58) {
        goldScore += weight;
      } else if (h > 58 && h <= 165) {
        greenScore += weight;
      } else if (h > 165 && h <= 260) {
        blueScore += weight;
      } else if (h > 260 && h <= 315) {
        purpleScore += weight;
      } else if (h > 315 && h < 345) {
        pinkScore += weight;
      }
    }
  }

  if (validPixels < 20) {
    return 'rgba(245, 158, 11, 0.40)';
  }

  // If frame is mostly dark/black
  if (darkCount > validPixels * 0.45 && goldScore < 15 && redScore < 15 && blueScore < 15) {
    return 'rgba(148, 163, 184, 0.30)'; // subtle soft slate edge light for black frames
  }

  const scores = [
    { key: 'red', score: redScore, color: 'rgba(239, 68, 68, 0.45)' },
    { key: 'pink', score: pinkScore, color: 'rgba(244, 63, 94, 0.45)' },
    { key: 'purple', score: purpleScore, color: 'rgba(168, 85, 247, 0.45)' },
    { key: 'blue', score: blueScore, color: 'rgba(56, 189, 248, 0.45)' },
    { key: 'green', score: greenScore, color: 'rgba(34, 197, 94, 0.45)' },
    { key: 'gold', score: goldScore, color: 'rgba(245, 158, 11, 0.45)' },
  ];

  scores.sort((a, b) => b.score - a.score);
  const best = scores[0];

  if (best.score > 2) {
    return best.color;
  }

  if (silverCount > validPixels * 0.35) {
    return 'rgba(226, 232, 240, 0.35)';
  }

  return 'rgba(245, 158, 11, 0.40)';
}

/**
 * Extracts a clean transparent PNG DP frame from any frame image or Cloudinary link,
 * trims invisible outer transparent margins to a tight artwork square, and computes a unified
 * medium outer frame scale + matching inner DP ratio so ALL frames render at the same medium size.
 */
async function processFrameImageToCutout(srcUrl: string): Promise<FrameCutoutResult> {
  if (!srcUrl) return { url: srcUrl };

  return new Promise<FrameCutoutResult>((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(srcUrl)) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || 540;
        const naturalH = img.naturalHeight || 540;
        if (naturalW < 32 || naturalH < 32) {
          resolve({ url: srcUrl, scalePct: STANDARD_MEDIUM_FRAME_OUTER_PCT, dpScalePct: 92, centerX: 50, centerY: 50 });
          return;
        }

        const scale = Math.min(1, 540 / Math.max(naturalW, naturalH));
        const W = Math.max(64, Math.round(naturalW * scale));
        const H = Math.max(64, Math.round(naturalH * scale));

        const workCanvas = document.createElement('canvas');
        workCanvas.width = W;
        workCanvas.height = H;
        const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve({ url: srcUrl, scalePct: STANDARD_MEDIUM_FRAME_OUTER_PCT, dpScalePct: 92, centerX: 50, centerY: 50 });
          return;
        }

        ctx.drawImage(img, 0, 0, W, H);
        const imageData = ctx.getImageData(0, 0, W, H);
        const buf = imageData.data;

        // Check if image already has genuine alpha transparency
        const samplePts = [
          [2, 2],
          [W - 3, 2],
          [2, H - 3],
          [W - 3, H - 3],
          [Math.round(W * 0.5), Math.round(H * 0.5)],
          [Math.round(W * 0.5), Math.round(H * 0.483)],
        ];
        let transparentSamples = 0;
        for (const [sx, sy] of samplePts) {
          if (buf[(sy * W + sx) * 4 + 3] < 215) transparentSamples++;
        }

        if (transparentSamples < 2) {
          const cornerSamples = [
            [2, 2],
            [W - 3, 2],
            [2, H - 3],
            [W - 3, H - 3],
          ];
          let edgeMaxBright = 0;
          let edgeMinBright = 255;
          let avgR = 0;
          let avgG = 0;
          let avgB = 0;
          let maxCornerSpread = 0;
          const firstCp = (cornerSamples[0][1] * W + cornerSamples[0][0]) * 4;
          const cr0 = buf[firstCp];
          const cg0 = buf[firstCp + 1];
          const cb0 = buf[firstCp + 2];

          for (const [cx, cy] of cornerSamples) {
            const cp = (cy * W + cx) * 4;
            const cr = buf[cp];
            const cg = buf[cp + 1];
            const cb = buf[cp + 2];
            edgeMaxBright = Math.max(edgeMaxBright, cr, cg, cb);
            edgeMinBright = Math.min(edgeMinBright, cr, cg, cb);
            avgR += cr;
            avgG += cg;
            avgB += cb;
            maxCornerSpread = Math.max(
              maxCornerSpread,
              Math.abs(cr - cr0),
              Math.abs(cg - cg0),
              Math.abs(cb - cb0)
            );
          }
          avgR /= 4;
          avgG /= 4;
          avgB /= 4;
          const cornersAreBlack = edgeMaxBright < 40;
          const cornersAreWhite = edgeMinBright > 234;
          const cornersAreUniformSolid = maxCornerSpread <= 34;

          // 1. Center DP-hole BFS flood-fill (handles black holes and pure-white holes)
          const c1X = Math.round(W * 0.501);
          const c1Y = Math.round(H * 0.483);
          const c2X = Math.round(W * 0.5);
          const c2Y = Math.round(H * 0.5);
          const p1 = (c1Y * W + c1X) * 4;
          const p2 = (c2Y * W + c2X) * 4;
          const centerDark =
            Math.max(buf[p1], buf[p1 + 1], buf[p1 + 2]) <= 42 ||
            Math.max(buf[p2], buf[p2 + 1], buf[p2 + 2]) <= 42;
          const centerWhite =
            cornersAreWhite &&
            (Math.min(buf[p1], buf[p1 + 1], buf[p1 + 2]) >= 234 ||
              Math.min(buf[p2], buf[p2 + 1], buf[p2 + 2]) >= 234);

          const seedX =
            Math.max(buf[p1], buf[p1 + 1], buf[p1 + 2]) <= Math.max(buf[p2], buf[p2 + 1], buf[p2 + 2])
              ? c1X
              : c2X;
          const seedY = seedX === c1X ? c1Y : c2Y;

          const visited = new Uint8Array(W * H);
          const clearMask = new Uint8Array(W * H);
          const q = new Int32Array(W * H);
          let head = 0;
          let tail = 0;
          const maxHoleRadiusSq = (W * 0.34) ** 2;

          const matchesCenterHole = (p: number): boolean => {
            if (centerDark) {
              return Math.max(buf[p], buf[p + 1], buf[p + 2]) <= 40;
            }
            if (centerWhite) {
              return Math.min(buf[p], buf[p + 1], buf[p + 2]) >= 232;
            }
            return false;
          };

          const pushCenter = (x: number, y: number) => {
            if (x < 0 || x >= W || y < 0 || y >= H) return;
            const idx = y * W + x;
            if (visited[idx]) return;
            const dx = x - seedX;
            const dy = y - seedY;
            if (dx * dx + dy * dy > maxHoleRadiusSq) return;
            const p = idx * 4;
            if (matchesCenterHole(p)) {
              visited[idx] = 1;
              clearMask[idx] = 255;
              q[tail++] = idx;
            }
          };

          if (centerDark || centerWhite) {
            pushCenter(seedX, seedY);
            pushCenter(seedX - 4, seedY);
            pushCenter(seedX + 4, seedY);
            pushCenter(seedX, seedY - 4);
            pushCenter(seedX, seedY + 4);
          }

          while (head < tail) {
            const idx = q[head++];
            const x = idx % W;
            const y = (idx / W) | 0;
            pushCenter(x + 1, y);
            pushCenter(x - 1, y);
            pushCenter(x, y + 1);
            pushCenter(x, y - 1);
          }

          const gradAt = (x: number, y: number): number => {
            const p = (y * W + x) * 4;
            let maxD = 0;
            if (x + 1 < W) {
              const np = p + 4;
              const d = Math.abs(buf[p] - buf[np]) + Math.abs(buf[p + 1] - buf[np + 1]) + Math.abs(buf[p + 2] - buf[np + 2]);
              if (d > maxD) maxD = d;
            }
            if (x - 1 >= 0) {
              const np = p - 4;
              const d = Math.abs(buf[p] - buf[np]) + Math.abs(buf[p + 1] - buf[np + 1]) + Math.abs(buf[p + 2] - buf[np + 2]);
              if (d > maxD) maxD = d;
            }
            if (y + 1 < H) {
              const np = p + W * 4;
              const d = Math.abs(buf[p] - buf[np]) + Math.abs(buf[p + 1] - buf[np + 1]) + Math.abs(buf[p + 2] - buf[np + 2]);
              if (d > maxD) maxD = d;
            }
            if (y - 1 >= 0) {
              const np = p - W * 4;
              const d = Math.abs(buf[p] - buf[np]) + Math.abs(buf[p + 1] - buf[np + 1]) + Math.abs(buf[p + 2] - buf[np + 2]);
              if (d > maxD) maxD = d;
            }
            return maxD;
          };

          const outVisited = new Uint8Array(W * H);
          let oh = 0;
          let ot = 0;

          const isOuterBg = (r: number, g: number, b: number, x: number, y: number): boolean => {
            const mx = Math.max(r, g, b);
            const mn = Math.min(r, g, b);
            if (mx < 32) return true;
            if (cornersAreBlack) {
              return mx < 48 && gradAt(x, y) < 36;
            }
            if (cornersAreWhite) {
              return mn > 230 && gradAt(x, y) < 38;
            }

            if (mn > 152) return false;
            if (b > r - 10 && mx > 60) return false;
            if (r > 234 && g > 198 && b > 105) return false;

            const nx = x / W;
            const ny = y / H;
            const dx = (nx - 0.5) / 0.34;
            const dy = (ny - 0.52) / 0.42;
            if (dx * dx + dy * dy < 0.72) return false;

            const isWarmFog =
              r >= 70 && r - b >= 26 && r - g >= 22 && g - b >= 6 && g <= r * 0.83;
            if (isWarmFog) {
              const grad = gradAt(x, y);
              if (nx > 0.28 && nx < 0.72 && ny > 0.05 && ny < 0.32) {
                return grad < 32 && r < 226 && g < 166;
              }
              return grad < 52;
            }

            if (cornersAreUniformSolid) {
              const dist = Math.abs(r - avgR) + Math.abs(g - avgG) + Math.abs(b - avgB);
              return dist <= 54 && gradAt(x, y) < 34;
            }

            return false;
          };

          const pushOuter = (x: number, y: number) => {
            if (x < 0 || x >= W || y < 0 || y >= H) return;
            const idx = y * W + x;
            if (outVisited[idx] || clearMask[idx] === 255) return;
            const p = idx * 4;
            if (isOuterBg(buf[p], buf[p + 1], buf[p + 2], x, y)) {
              outVisited[idx] = 1;
              clearMask[idx] = 255;
              q[ot++] = idx;
            }
          };

          for (let x = 0; x < W; x++) {
            pushOuter(x, 0);
            pushOuter(x, H - 1);
          }
          for (let y = 0; y < H; y++) {
            pushOuter(0, y);
            pushOuter(W - 1, y);
          }
          while (oh < ot) {
            const idx = q[oh++];
            const x = idx % W;
            const y = (idx / W) | 0;
            pushOuter(x + 1, y);
            pushOuter(x - 1, y);
            pushOuter(x, y + 1);
            pushOuter(x, y - 1);
          }

          if (ot > 100) {
            const minIsland = Math.round(W * H * 0.0019);
            const compSeen = new Uint8Array(W * H);
            const cq = new Int32Array(W * H);
            for (let i = 0; i < W * H; i++) {
              if (clearMask[i] || compSeen[i]) continue;
              let ch = 0;
              let ct = 0;
              compSeen[i] = 1;
              cq[ct++] = i;
              while (ch < ct) {
                const idx = cq[ch++];
                const x = idx % W;
                const y = (idx / W) | 0;
                if (x > 0 && !clearMask[idx - 1] && !compSeen[idx - 1]) {
                  compSeen[idx - 1] = 1;
                  cq[ct++] = idx - 1;
                }
                if (x + 1 < W && !clearMask[idx + 1] && !compSeen[idx + 1]) {
                  compSeen[idx + 1] = 1;
                  cq[ct++] = idx + 1;
                }
                if (y > 0 && !clearMask[idx - W] && !compSeen[idx - W]) {
                  compSeen[idx - W] = 1;
                  cq[ct++] = idx - W;
                }
                if (y + 1 < H && !clearMask[idx + W] && !compSeen[idx + W]) {
                  compSeen[idx + W] = 1;
                  cq[ct++] = idx + W;
                }
              }
              if (ct < minIsland) {
                for (let k = 0; k < ct; k++) clearMask[cq[k]] = 255;
              }
            }
          }

          for (let y = 1; y < H - 1; y++) {
            for (let x = 1; x < W - 1; x++) {
              const idx = y * W + x;
              if (clearMask[idx] === 255) {
                buf[idx * 4 + 3] = 0;
              } else {
                const nClear =
                  (clearMask[idx - 1] ? 1 : 0) +
                  (clearMask[idx + 1] ? 1 : 0) +
                  (clearMask[idx - W] ? 1 : 0) +
                  (clearMask[idx + W] ? 1 : 0);
                if (nClear > 0) {
                  buf[idx * 4 + 3] = Math.round(255 * (1 - nClear * 0.16));
                }
              }
            }
          }
          for (let x = 0; x < W; x++) {
            buf[x * 4 + 3] = 0;
            buf[((H - 1) * W + x) * 4 + 3] = 0;
          }
          for (let y = 0; y < H; y++) {
            buf[y * W * 4 + 3] = 0;
            buf[(y * W + W - 1) * 4 + 3] = 0;
          }
          ctx.putImageData(imageData, 0, 0);
        }

        // Tightly trim outer transparent padding so every frame design renders at the exact same medium outer size
        let artMinX = W;
        let artMaxX = -1;
        let artMinY = H;
        let artMaxY = -1;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            if (buf[(y * W + x) * 4 + 3] > 24) {
              if (x < artMinX) artMinX = x;
              if (x > artMaxX) artMaxX = x;
              if (y < artMinY) artMinY = y;
              if (y > artMaxY) artMaxY = y;
            }
          }
        }

        if (artMaxX <= artMinX || artMaxY <= artMinY) {
          resolve({
            url: srcUrl,
            scalePct: STANDARD_MEDIUM_FRAME_OUTER_PCT,
            dpScalePct: 92,
            centerX: 50,
            centerY: 50,
          });
          return;
        }

        const artW = artMaxX - artMinX + 1;
        const artH = artMaxY - artMinY + 1;
        const S = Math.max(64, Math.max(artW, artH));
        const cropCenterX = (artMinX + artMaxX) / 2;
        const cropCenterY = (artMinY + artMaxY) / 2;
        const cropX = Math.round(cropCenterX - S / 2);
        const cropY = Math.round(cropCenterY - S / 2);

        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = S;
        cropCanvas.height = S;
        const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
        if (!cropCtx) {
          resolve({
            url: srcUrl,
            scalePct: STANDARD_MEDIUM_FRAME_OUTER_PCT,
            dpScalePct: 92,
            centerX: 50,
            centerY: 50,
          });
          return;
        }

        cropCtx.drawImage(workCanvas, -cropX, -cropY);
        const croppedBuf = cropCtx.getImageData(0, 0, S, S).data;
        const hole = measureTransparentCenterHole(croppedBuf, S, S);
        const metrics = computeUniformMediumMetrics(hole);
        const glowColor = detectFrameDominantGlowColor(croppedBuf, S);

        const pngDataUrl = cropCanvas.toDataURL('image/png');
        resolve({ url: pngDataUrl, ...metrics, glowColor });
      } catch {
        resolve({
          url: srcUrl,
          scalePct: STANDARD_MEDIUM_FRAME_OUTER_PCT,
          dpScalePct: 92,
          centerX: 50,
          centerY: 50,
        });
      }
    };

    img.onerror = () =>
      resolve({
        url: srcUrl,
        scalePct: STANDARD_MEDIUM_FRAME_OUTER_PCT,
        dpScalePct: 92,
        centerX: 50,
        centerY: 50,
      });
    img.src = srcUrl;
  });
}

export function getExtractedFrameCutoutResult(srcUrl: string): Promise<FrameCutoutResult> {
  const cached = cutoutCache.get(srcUrl);
  if (cached) return Promise.resolve(cached);

  const pending = inflightCache.get(srcUrl);
  if (pending) return pending;

  const p = processFrameImageToCutout(srcUrl).then((result) => {
    cutoutCache.set(srcUrl, result);
    inflightCache.delete(srcUrl);
    return result;
  });
  inflightCache.set(srcUrl, p);
  return p;
}

export function getExtractedFrameCutout(srcUrl: string): Promise<string> {
  return getExtractedFrameCutoutResult(srcUrl).then((res) => res.url);
}

/**
 * React hook returning the trimmed, transparent cutout URL + normalized medium sizing metrics
 * for every DP frame image (built-in PNGs, Cloudinary links, and uploaded images).
 */
export function useExtractedFrameCutout(srcUrl?: string): FrameCutoutResult | undefined {
  const [resolved, setResolved] = useState<FrameCutoutResult | undefined>(() => {
    if (!srcUrl) return undefined;
    return cutoutCache.get(srcUrl);
  });

  useEffect(() => {
    if (!srcUrl) {
      setResolved(undefined);
      return;
    }
    const cached = cutoutCache.get(srcUrl);
    if (cached) {
      setResolved(cached);
      return;
    }
    let active = true;
    void getExtractedFrameCutoutResult(srcUrl).then((cut) => {
      if (active) setResolved(cut);
    });
    return () => {
      active = false;
    };
  }, [srcUrl]);

  return resolved;
}

export function useExtractedFrameUrl(srcUrl?: string): string | undefined {
  return useExtractedFrameCutout(srcUrl)?.url;
}
