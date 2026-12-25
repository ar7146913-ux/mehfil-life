export interface NormalizedCloudinaryMedia {
  mediaUrl: string;
  posterUrl?: string;
  mediaType: 'video' | 'image';
}

const SAFE_CLOUD_NAME_RE = /^[a-zA-Z0-9_-]{2,64}$/;
const SAFE_PUBLIC_ID_RE = /^[a-zA-Z0-9_./-]{1,256}$/;

/**
 * Accepts either a Cloudinary player embed URL
 *   https://player.cloudinary.com/embed/?cloud_name=nmrdfbss&public_id=lv_0_20261222125202
 * or a direct Cloudinary / HTTPS media URL and converts it into lightweight,
 * direct CDN URLs suitable for streaming videos or images.
 */
export function normalizeCloudinaryUrl(rawInput: string): NormalizedCloudinaryMedia | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 1024) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  // Strictly require HTTPS to block javascript:, data:, http:, etc.
  if (parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();

  // Handle Cloudinary embed player links directly
  if (host === 'player.cloudinary.com') {
    const cloudName = (parsed.searchParams.get('cloud_name') || '').trim();
    const publicId = (parsed.searchParams.get('public_id') || '').trim().replace(/^\/+/, '');
    if (
      !SAFE_CLOUD_NAME_RE.test(cloudName) ||
      !SAFE_PUBLIC_ID_RE.test(publicId) ||
      publicId.includes('..')
    ) {
      return null;
    }
    const base = `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload`;
    const encodedId = publicId
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    return {
      mediaUrl: `${base}/q_auto,f_auto/${encodedId}.mp4`,
      posterUrl: `${base}/so_1,q_auto,f_jpg/${encodedId}.jpg`,
      mediaType: 'video',
    };
  }

  // Handle direct Cloudinary video/image URLs
  if (host === 'res.cloudinary.com') {
    const lowerPath = parsed.pathname.toLowerCase();
    const isVideo =
      lowerPath.includes('/video/upload/') ||
      /\.(mp4|webm|mov|m4v)$/.test(lowerPath);

    if (isVideo) {
      // Derive a lightweight JPG poster frame from Cloudinary video URLs without stripping folder names
      const posterPath = parsed.pathname
        .replace(
          /\/video\/upload\/(?:(?:[a-z]{1,4}_[^/]+,)*[a-z]{1,4}_[^/]+\/)?(?:v\d+\/)?/,
          (match) => (match.includes('so_') ? match : '/video/upload/so_1,q_auto,f_jpg/')
        )
        .replace(/\.(mp4|webm|mov|m4v)$/i, '.jpg');
      const finalPoster = posterPath !== parsed.pathname
        ? `${parsed.origin}${posterPath}`
        : undefined;
      return {
        mediaUrl: parsed.toString(),
        posterUrl: finalPoster && finalPoster.length <= 1024 ? finalPoster : undefined,
        mediaType: 'video',
      };
    }

    return {
      mediaUrl: parsed.toString(),
      posterUrl: parsed.toString(),
      mediaType: 'image',
    };
  }

  // Other safe HTTPS URLs
  const lower = parsed.pathname.toLowerCase();
  const isVideo = /\.(mp4|webm|mov|m4v)$/.test(lower);
  return {
    mediaUrl: parsed.toString(),
    posterUrl: isVideo ? undefined : parsed.toString(),
    mediaType: isVideo ? 'video' : 'image',
  };
}

/**
 * Normalizes any Cloudinary embed/video/image URL (or uploaded PNG path) specifically for DP Frames:
 * converts video links to their exact frame image URL (`so_1,q_auto,f_jpg/...`)
 * so only the DP frame artwork appears over the DP (never a video player).
 */
export function normalizeCloudinaryFrameUrl(rawInput: string): NormalizedCloudinaryMedia | null {
  const trimmed = rawInput.trim();
  if (trimmed.startsWith('/uploads/') && trimmed.length <= 512) {
    return {
      mediaUrl: trimmed,
      posterUrl: trimmed,
      mediaType: 'image',
    };
  }
  const normalized = normalizeCloudinaryUrl(trimmed);
  if (!normalized) return null;
  if (normalized.mediaType === 'video' && normalized.posterUrl) {
    return {
      mediaUrl: normalized.posterUrl,
      posterUrl: normalized.posterUrl,
      mediaType: 'image',
    };
  }
  return {
    mediaUrl: normalized.mediaUrl,
    posterUrl: normalized.posterUrl || normalized.mediaUrl,
    mediaType: 'image',
  };
}
