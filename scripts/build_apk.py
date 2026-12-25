#!/usr/bin/env python3
"""
Mehfil Life Android APK Builder & Persistent v1+v2 Signer
Builds a zipaligned, v1+v2 signed APK from signing/base-mehfil-template.apk
using the single persistent RSA-2048 signing key in /signing/.
"""
import argparse
import base64
import hashlib
import json
import os
import struct
import subprocess
import tempfile
import zipfile
import zlib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIGNING_DIR = os.path.join(BASE_DIR, "signing")
TEMPLATE_APK = os.path.join(SIGNING_DIR, "base-mehfil-template.apk")
KEY_PEM = os.path.join(SIGNING_DIR, "mehfil-life-release.key.pem")
CERT_PEM = os.path.join(SIGNING_DIR, "mehfil-life-release.cert.pem")
CERT_DER = os.path.join(SIGNING_DIR, "mehfil-life-release.cert.der")

DEFAULT_APP_URL = "https://mehfil-life.ai.studio"
UPLOAD_APK_PATH = os.path.join(BASE_DIR, "uploads", "apk", "mehfil-life.apk")
PUBLIC_APK_PATH = os.path.join(BASE_DIR, "public", "Mehfil-Life.apk")


def encode_uleb128(value: int) -> bytes:
    out = bytearray()
    while True:
        byte = value & 0x7F
        value >>= 7
        if value == 0:
            out.append(byte)
            break
        out.append(byte | 0x80)
    return bytes(out)


def decode_uleb128(data: bytes, pos: int) -> tuple[int, int]:
    res = 0
    shift = 0
    while True:
        b = data[pos]
        pos += 1
        res |= (b & 0x7F) << shift
        if not (b & 0x80):
            return res, pos
        shift += 7


def patch_axml_manifest(axml: bytes, version_name: str, version_code: int) -> bytes:
    magic, _filesize = struct.unpack_from("<II", axml, 0)
    if magic != 0x00080003:
        raise ValueError("Invalid AndroidManifest.xml AXML magic")

    (
        sp_type,
        sp_hdr_size,
        sp_size,
        str_count,
        style_count,
        flags,
        strs_start,
        styles_start,
    ) = struct.unpack_from("<HHIIIIII", axml, 8)
    if sp_type != 0x0001 or style_count != 0 or (flags & 0x100) != 0:
        raise ValueError("Unsupported AXML string pool layout")

    offsets = struct.unpack_from(f"<{str_count}I", axml, 8 + sp_hdr_size)
    base = 8 + strs_start
    strings: list[str] = []
    for off in offsets:
        p = base + off
        clen = struct.unpack_from("<H", axml, p)[0]
        p += 2
        strings.append(axml[p : p + clen * 2].decode("utf-16le"))

    # Locate manifest versionCode + versionName string index
    pos = 8 + sp_size
    tail = bytearray(axml[pos:])
    version_name_str_idx = None
    tpos = 0
    while tpos < len(tail):
        ctype, chdr, csize = struct.unpack_from("<HHI", tail, tpos)
        if ctype == 0x0102:
            ext_pos = tpos + chdr
            _ns, name_idx, attr_start, attr_size, attr_count = struct.unpack_from("<IIHHH", tail, ext_pos)
            if strings[name_idx] == "manifest":
                for i in range(attr_count):
                    ap = ext_pos + attr_start + i * attr_size
                    _ans, aname, araw, _sz, _r, atype, adata = struct.unpack_from("<IIIHBBI", tail, ap)
                    attr_name = strings[aname]
                    if attr_name == "versionCode" and atype == 0x10:
                        struct.pack_into("<I", tail, ap + 16, int(version_code))
                    elif attr_name == "versionName" and atype == 0x03:
                        version_name_str_idx = adata
                        if araw != 0xFFFFFFFF:
                            version_name_str_idx = araw
        tpos += csize

    if version_name_str_idx is None:
        raise ValueError("Could not find android:versionName in AndroidManifest.xml")

    strings[version_name_str_idx] = version_name

    # Rebuild UTF-16LE string pool
    new_offsets = []
    pool_data = bytearray()
    for s in strings:
        new_offsets.append(len(pool_data))
        utf16 = s.encode("utf-16le")
        pool_data.extend(struct.pack("<H", len(s)))
        pool_data.extend(utf16)
        pool_data.extend(b"\x00\x00")
    while (strs_start + len(pool_data)) % 4 != 0:
        pool_data.extend(b"\x00")

    new_sp_size = strs_start + len(pool_data)
    new_sp_hdr = struct.pack(
        "<HHIIIIII",
        sp_type,
        sp_hdr_size,
        new_sp_size,
        str_count,
        style_count,
        flags,
        strs_start,
        styles_start,
    )
    new_offsets_bytes = struct.pack(f"<{str_count}I", *new_offsets)
    total_size = 8 + new_sp_size + len(tail)
    out = bytearray()
    out.extend(struct.pack("<II", magic, total_size))
    out.extend(new_sp_hdr)
    out.extend(new_offsets_bytes)
    out.extend(pool_data)
    out.extend(tail)
    return bytes(out)


def patch_dex_app_url(dex: bytes, new_app_url: str) -> bytes:
    file_size, _hdr_sz, _endian, _lsz, _loff, map_off, str_ids_size, str_ids_off = struct.unpack_from(
        "<IIIIIIII", dex, 32
    )
    cd_size, cd_off = struct.unpack_from("<II", dex, 96)
    data_size, data_off = struct.unpack_from("<II", dex, 104)

    # Locate APP_URL string index
    target_idx = None
    string_offsets = list(struct.unpack_from(f"<{str_ids_size}I", dex, str_ids_off))
    for i, off in enumerate(string_offsets):
        _slen, p = decode_uleb128(dex, off)
        end = dex.index(b"\x00", p)
        s = dex[p:end].decode("utf-8", "replace")
        if "mehfil-life.ai.studio" in s or s.startswith("https://ais-pre-") or s.startswith("https://"):
            target_idx = i
            break
    if target_idx is None:
        return dex

    # Find end of string_data_item section via map_list
    map_count = struct.unpack_from("<I", dex, map_off)[0]
    map_items = []
    for i in range(map_count):
        t, unused, sz, off = struct.unpack_from("<HHII", dex, map_off + 4 + i * 12)
        map_items.append([t, unused, sz, off])

    str_data_start = next(off for t, _, _, off in map_items if t == 0x2002)
    next_after_strings = min(off for _, _, _, off in map_items if off > str_data_start)

    target_start = string_offsets[target_idx]
    target_next = string_offsets[target_idx + 1] if target_idx + 1 < str_ids_size else next_after_strings
    encoded_new = encode_uleb128(len(new_app_url)) + new_app_url.encode("utf-8") + b"\x00"
    raw_delta = len(encoded_new) - (target_next - target_start)
    # Pad at end of string_data_item (right before next_after_strings) so total delta % 4 == 0
    pad_needed = (-raw_delta) % 4
    delta = raw_delta + pad_needed

    out = bytearray()
    out.extend(dex[:target_start])
    out.extend(encoded_new)
    out.extend(dex[target_next:next_after_strings])
    out.extend(b"\x00" * pad_needed)
    out.extend(dex[next_after_strings:])

    # Adjust string_ids[target_idx+1 ..] by raw_delta
    for i in range(target_idx + 1, str_ids_size):
        struct.pack_into("<I", out, str_ids_off + i * 4, string_offsets[i] + raw_delta)

    if delta != 0:
        # Adjust class_defs offsets >= next_after_strings
        for i in range(cd_size):
            base = cd_off + i * 32
            for field_idx in (5, 6, 7):  # annotations_off, class_data_off, static_values_off
                val = struct.unpack_from("<I", out, base + field_idx * 4)[0]
                if val >= next_after_strings:
                    struct.pack_into("<I", out, base + field_idx * 4, val + delta)

        # Adjust annotation_directory_item & annotation_set_item
        ann_dir_item = next((item for item in map_items if item[0] == 0x2006), None)
        if ann_dir_item:
            pos = ann_dir_item[3] + delta
            for _ in range(ann_dir_item[2]):
                cls_ann, f_sz, m_sz, p_sz = struct.unpack_from("<IIII", out, pos)
                if cls_ann >= next_after_strings:
                    struct.pack_into("<I", out, pos, cls_ann + delta)
                pos += 16
                for _ in range(f_sz + m_sz + p_sz):
                    off = struct.unpack_from("<I", out, pos + 4)[0]
                    if off >= next_after_strings:
                        struct.pack_into("<I", out, pos + 4, off + delta)
                    pos += 8

        ann_set_item = next((item for item in map_items if item[0] == 0x1003), None)
        if ann_set_item:
            pos = ann_set_item[3] + delta
            for _ in range(ann_set_item[2]):
                cnt = struct.unpack_from("<I", out, pos)[0]
                for k in range(cnt):
                    off = struct.unpack_from("<I", out, pos + 4 + k * 4)[0]
                    if off >= next_after_strings:
                        struct.pack_into("<I", out, pos + 4 + k * 4, off + delta)
                pos += 4 + cnt * 4

        # Adjust map_list items and header fields
        new_map_off = map_off + delta
        for i in range(map_count):
            off = map_items[i][3]
            if off >= next_after_strings:
                struct.pack_into("<I", out, new_map_off + 4 + i * 12 + 8, off + delta)

        struct.pack_into("<I", out, 32, file_size + delta)
        struct.pack_into("<I", out, 52, new_map_off)
        struct.pack_into("<I", out, 104, data_size + delta)

    # Recompute SHA-1 signature and Adler32 checksum
    sha1 = hashlib.sha1(out[32:]).digest()
    out[12:32] = sha1
    adler = zlib.adler32(out[12:]) & 0xFFFFFFFF
    struct.pack_into("<I", out, 8, adler)
    return bytes(out)


def b64_sha256(data: bytes) -> str:
    return base64.b64encode(hashlib.sha256(data).digest()).decode("ascii")


def sign_v1_cms(sf_bytes: bytes) -> bytes:
    with tempfile.NamedTemporaryFile(delete=False) as sf_file:
        sf_file.write(sf_bytes)
        sf_path = sf_file.name
    try:
        proc = subprocess.run(
            [
                "openssl",
                "cms",
                "-sign",
                "-binary",
                "-in",
                sf_path,
                "-signer",
                CERT_PEM,
                "-inkey",
                KEY_PEM,
                "-outform",
                "DER",
                "-noattr",
                "-md",
                "sha256",
            ],
            capture_output=True,
            check=True,
        )
        return proc.stdout
    finally:
        if os.path.exists(sf_path):
            os.remove(sf_path)


def build_zip_bytes(entries: list[tuple[str, bytes, int]]) -> tuple[bytes, bytes, bytes, int]:
    """
    Build zipaligned ZIP parts (entries_bytes, cd_bytes, eocd_bytes, cd_offset)
    entries: list of (filename, raw_bytes, compress_type)
    """
    entries_buf = bytearray()
    cd_records = []

    for name, raw, compress_type in entries:
        name_bytes = name.encode("utf-8")
        crc = zlib.crc32(raw) & 0xFFFFFFFF
        if compress_type == zipfile.ZIP_STORED:
            comp = raw
        else:
            co = zlib.compressobj(9, zlib.DEFLATED, -15)
            comp = co.compress(raw) + co.flush()

        header_off = len(entries_buf)
        extra = b""
        if compress_type == zipfile.ZIP_STORED:
            data_start = header_off + 30 + len(name_bytes)
            pad = (-data_start) % 4
            if pad > 0:
                extra = b"\x00" * pad

        # Fixed DOS timestamp matching reproducible builds
        mod_time = 0
        mod_date = (1981 - 1980) << 9 | (1 << 5) | 1
        version_needed = 10 if compress_type == zipfile.ZIP_STORED else 20

        local_hdr = struct.pack(
            "<IHHHHHIIIHH",
            0x04034B50,
            version_needed,
            0,  # flags
            compress_type,
            mod_time,
            mod_date,
            crc,
            len(comp),
            len(raw),
            len(name_bytes),
            len(extra),
        )
        entries_buf.extend(local_hdr)
        entries_buf.extend(name_bytes)
        entries_buf.extend(extra)
        entries_buf.extend(comp)

        cd_hdr = struct.pack(
            "<IHHHHHHIIIHHHHHII",
            0x02014B50,
            (3 << 8) | version_needed,
            version_needed,
            0,
            compress_type,
            mod_time,
            mod_date,
            crc,
            len(comp),
            len(raw),
            len(name_bytes),
            0,  # extra len in CD
            0,  # comment len
            0,  # disk start
            0,  # internal attrs
            0,  # external attrs
            header_off,
        )
        cd_records.append(cd_hdr + name_bytes)

    cd_bytes = b"".join(cd_records)
    cd_offset = len(entries_buf)
    eocd_bytes = struct.pack(
        "<IHHHHIIH",
        0x06054B50,
        0,
        0,
        len(cd_records),
        len(cd_records),
        len(cd_bytes),
        cd_offset,
        0,
    )
    return bytes(entries_buf), cd_bytes, eocd_bytes, cd_offset


def lp(data: bytes) -> bytes:
    """uint32 little-endian length-prefixed byte sequence."""
    return struct.pack("<I", len(data)) + data


def compute_v2_chunk_digest(section: bytes) -> list[bytes]:
    CHUNK = 1048576
    digests = []
    pos = 0
    if len(section) == 0:
        digests.append(hashlib.sha256(b"\xa5" + struct.pack("<I", 0)).digest())
        return digests
    while pos < len(section):
        chunk = section[pos : pos + CHUNK]
        digests.append(hashlib.sha256(b"\xa5" + struct.pack("<I", len(chunk)) + chunk).digest())
        pos += len(chunk)
    return digests


def compute_apk_v2_digest(entries_bytes: bytes, cd_bytes: bytes, eocd_bytes: bytes) -> bytes:
    chunks = []
    chunks.extend(compute_v2_chunk_digest(entries_bytes))
    chunks.extend(compute_v2_chunk_digest(cd_bytes))
    chunks.extend(compute_v2_chunk_digest(eocd_bytes))
    top_input = bytearray(b"\x5a")
    top_input.extend(struct.pack("<I", len(chunks)))
    for c in chunks:
        top_input.extend(c)
    return hashlib.sha256(top_input).digest()


def sign_v2_block(entries_bytes: bytes, cd_bytes: bytes, eocd_bytes: bytes) -> bytes:
    digest = compute_apk_v2_digest(entries_bytes, cd_bytes, eocd_bytes)
    with open(CERT_DER, "rb") as f:
        cert_der = f.read()

    spki_proc = subprocess.run(
        ["openssl", "x509", "-in", CERT_PEM, "-pubkey", "-noout"],
        capture_output=True,
        check=True,
    )
    pub_der_proc = subprocess.run(
        ["openssl", "pkey", "-pubin", "-inform", "PEM", "-outform", "DER"],
        input=spki_proc.stdout,
        capture_output=True,
        check=True,
    )
    pubkey_der = pub_der_proc.stdout

    SIG_ALGO_RSA_PKCS1_SHA256 = 0x0103
    digests_seq = lp(struct.pack("<I", SIG_ALGO_RSA_PKCS1_SHA256) + lp(digest))
    certs_seq = lp(cert_der)
    attrs_seq = b""
    # 4-byte unknown additional attributes zero uint32 is not present; empty sequence has length 0
    signed_data = lp(digests_seq) + lp(certs_seq) + lp(attrs_seq) + struct.pack("<I", 0)

    sig_proc = subprocess.run(
        ["openssl", "dgst", "-sha256", "-sign", KEY_PEM],
        input=signed_data,
        capture_output=True,
        check=True,
    )
    signature = sig_proc.stdout

    signatures_seq = lp(struct.pack("<I", SIG_ALGO_RSA_PKCS1_SHA256) + lp(signature))
    signer = lp(signed_data) + lp(signatures_seq) + lp(pubkey_der)
    v2_block_value = lp(lp(signer))

    # Pair: uint64(4 + len(v2_block_value)), uint32(0x7109871A), v2_block_value
    pair = struct.pack("<QI", 4 + len(v2_block_value), 0x7109871A) + v2_block_value
    # Pad block so total block size is multiple of 4096 (standard Android practice, optional but clean)
    # Minimal APK Signing Block: uint64 size_of_block + pairs + [verity/padding] + uint64 size_of_block + magic(16)
    size_val = len(pair) + 8 + 16
    block = bytearray()
    block.extend(struct.pack("<Q", size_val))
    block.extend(pair)
    block.extend(struct.pack("<Q", size_val))
    block.extend(b"APK Sig Block 42")
    return bytes(block)


def build_signed_apk(version: str, version_code: int, app_url: str, out_paths: list[str]) -> dict:
    if not os.path.exists(TEMPLATE_APK):
        raise FileNotFoundError(f"Base APK template not found at {TEMPLATE_APK}")
    if not os.path.exists(KEY_PEM) or not os.path.exists(CERT_PEM):
        raise FileNotFoundError(f"Persistent signing key missing in {SIGNING_DIR}")

    clean_url = app_url.rstrip("/")
    launch_url = f"{clean_url}/?apk=1&apkVersion={version}"

    raw_entries: list[tuple[str, bytes, int]] = []
    with zipfile.ZipFile(TEMPLATE_APK, "r") as zin:
        for info in zin.infolist():
            if info.filename.startswith("META-INF/"):
                continue
            raw = zin.read(info.filename)
            if info.filename == "AndroidManifest.xml":
                raw = patch_axml_manifest(raw, version, version_code)
            elif info.filename == "classes.dex":
                raw = patch_dex_app_url(raw, launch_url)
            raw_entries.append((info.filename, raw, info.compress_type))

    # Build v1 JAR manifest + SF + RSA
    manifest_lines = ["Manifest-Version: 1.0", "Created-By: 1.0 (Mehfil Life APK Builder)", ""]
    sf_entries = []
    for name, raw, _ in raw_entries:
        digest_b64 = b64_sha256(raw)
        section = f"Name: {name}\r\nSHA-256-Digest: {digest_b64}\r\n\r\n"
        manifest_lines.append(f"Name: {name}")
        manifest_lines.append(f"SHA-256-Digest: {digest_b64}")
        manifest_lines.append("")
        sf_entries.append(f"Name: {name}\r\nSHA-256-Digest: {b64_sha256(section.encode('utf-8'))}\r\n\r\n")

    manifest_bytes = ("\r\n".join(manifest_lines)).encode("utf-8")
    sf_header = (
        "Signature-Version: 1.0\r\n"
        "Created-By: 1.0 (Mehfil Life APK Signer)\r\n"
        "X-Android-APK-Signed: 2\r\n"
        f"SHA-256-Digest-Manifest: {b64_sha256(manifest_bytes)}\r\n\r\n"
    )
    sf_bytes = (sf_header + "".join(sf_entries)).encode("utf-8")
    rsa_bytes = sign_v1_cms(sf_bytes)

    all_entries = raw_entries + [
        ("META-INF/MANIFEST.MF", manifest_bytes, zipfile.ZIP_DEFLATED),
        ("META-INF/MEHFILLI.SF", sf_bytes, zipfile.ZIP_DEFLATED),
        ("META-INF/MEHFILLI.RSA", rsa_bytes, zipfile.ZIP_DEFLATED),
    ]

    entries_bytes, cd_bytes, eocd_bytes, cd_offset = build_zip_bytes(all_entries)
    sig_block = sign_v2_block(entries_bytes, cd_bytes, eocd_bytes)

    # Final APK: entries + sig_block + central_directory + eocd (with updated cd_offset)
    final_cd_offset = cd_offset + len(sig_block)
    final_eocd = bytearray(eocd_bytes)
    struct.pack_into("<I", final_eocd, 16, final_cd_offset)
    final_apk = entries_bytes + sig_block + cd_bytes + bytes(final_eocd)

    for out_path in out_paths:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        tmp = out_path + ".tmp"
        with open(tmp, "wb") as f:
            f.write(final_apk)
        os.replace(tmp, out_path)

    # Self-verify ZIP integrity & resources.arsc alignment
    with zipfile.ZipFile(out_paths[0], "r") as zchk:
        bad = zchk.testzip()
        if bad is not None:
            raise RuntimeError(f"ZIP integrity check failed on {bad}")
        for info in zchk.infolist():
            if info.filename == "resources.arsc":
                with open(out_paths[0], "rb") as f:
                    f.seek(info.header_offset + 26)
                    nlen, xlen = struct.unpack("<HH", f.read(4))
                data_off = info.header_offset + 30 + nlen + xlen
                if data_off % 4 != 0:
                    raise RuntimeError(f"resources.arsc not 4-byte aligned: {data_off}")

    sha256_apk = hashlib.sha256(final_apk).hexdigest()
    return {
        "ok": True,
        "version": version,
        "versionCode": version_code,
        "launchUrl": launch_url,
        "sizeBytes": len(final_apk),
        "sha256": sha256_apk,
        "outputs": out_paths,
    }


def main():
    parser = argparse.ArgumentParser(description="Build & sign Mehfil-Life.apk with persistent key")
    parser.add_argument("--version", default="1.0", help="App versionName (e.g. 1.0, 1.1)")
    parser.add_argument("--version-code", type=int, default=1, help="Android integer versionCode")
    parser.add_argument("--app-url", default=DEFAULT_APP_URL, help="Hosted Web App URL")
    args = parser.parse_args()

    result = build_signed_apk(
        version=args.version.strip(),
        version_code=args.version_code,
        app_url=args.app_url.strip(),
        out_paths=[UPLOAD_APK_PATH, PUBLIC_APK_PATH],
    )
    print(json.dumps(result))


if __name__ == "__main__":
    main()
