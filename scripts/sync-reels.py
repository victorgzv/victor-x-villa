#!/usr/bin/env python3
"""
Sync Instagram reels: fetch, download thumbnails, transcribe, and store as content collection.
"""

import os
import sys
import json
import time
import subprocess
from collections import Counter
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import requests
from PIL import Image
from io import BytesIO

try:
    from faster_whisper import WhisperModel
except ImportError:
    print("⚠️  faster-whisper not installed. Install with: pip install faster-whisper")
    sys.exit(1)

INSTAGRAM_API_BASE = "https://graph.instagram.com"
REELS_DIR = Path("src/content/reels")
THUMBNAILS_DIR = Path("public/reels")
TEMP_DIR = Path("/tmp/reels")

# Comfortable within the 6h GitHub Actions job (134 × ~1 min transcription).
MAX_BACKFILL_TRANSCRIPTIONS_PER_RUN = 150
WHISPER_MODEL_NAME = "small"
EXCLUSIONS_PATH = Path("scripts/reel-exclusions.json")

_whisper_model: Optional[WhisperModel] = None
_exclusion_config: Optional[Dict] = None


def load_exclusion_config() -> Dict:
    global _exclusion_config
    if _exclusion_config is not None:
        return _exclusion_config
    try:
        with open(EXCLUSIONS_PATH, encoding="utf-8") as f:
            _exclusion_config = json.load(f)
    except (OSError, json.JSONDecodeError):
        _exclusion_config = {
            "shortcodes": [],
            "ids": [],
            "skipWhenNotSharedToFeed": True,
        }
    return _exclusion_config


def reel_shortcode_from_permalink(permalink: str) -> str:
    import re

    match = re.search(r"/reel/([^/?#]+)", normalize_str(permalink), re.IGNORECASE)
    return match.group(1) if match else ""


def is_excluded_reel_record(reel: Dict) -> bool:
    config = load_exclusion_config()
    reel_id = normalize_str(reel.get("id"))
    shortcode = reel_shortcode_from_permalink(reel.get("permalink", ""))

    if reel_id.startswith("mock-reel"):
        return True
    if reel_id and reel_id in config.get("ids", []):
        return True
    for blocked in config.get("shortcodes", []):
        if shortcode and blocked.lower() == shortcode.lower():
            return True
    return False


def should_sync_reel_from_api(reel: Dict) -> bool:
    """Trial-only reels often have is_shared_to_feed=false; also apply manual blocklist."""
    if is_excluded_reel_record(reel):
        return False
    config = load_exclusion_config()
    if config.get("skipWhenNotSharedToFeed") and reel.get("is_shared_to_feed") is False:
        return False
    return True


def remove_reel_assets(reel_id: str) -> None:
    """Drop JSON + thumbnail for reels that must not ship in search."""
    reel_id = normalize_str(reel_id)
    if not reel_id:
        return
    json_path = REELS_DIR / f"{reel_id}.json"
    thumb_path = THUMBNAILS_DIR / f"{reel_id}.webp"
    if json_path.is_file():
        json_path.unlink()
        print(f"🗑️  Removed excluded reel JSON {reel_id}")
    if thumb_path.is_file():
        thumb_path.unlink()


def normalize_str(value, default: str = "") -> str:
    """Coerce Instagram API values to trimmed strings (null-safe)."""
    if value is None:
        return default
    if isinstance(value, str):
        return value.strip()
    return str(value).strip()


def _as_string_list(value) -> list:
    if not isinstance(value, list):
        return []
    cleaned = []
    seen = set()
    for item in value:
        text = normalize_str(item)
        if not text:
            continue
        key = text.casefold()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(text)
    return cleaned


def merge_curated_metadata(payload: Dict, existing: Optional[Dict]) -> Dict:
    """Preserve thematic enrichment fields across sync rewrites."""
    if not existing:
        return payload

    title = normalize_str(existing.get("title"))
    summary = normalize_str(existing.get("summary"))
    topics = _as_string_list(existing.get("topics"))
    places = _as_string_list(existing.get("places"))
    keywords = _as_string_list(existing.get("keywords"))

    if title:
        payload["title"] = title
    if topics:
        payload["topics"] = topics
    if places:
        payload["places"] = places
    if keywords:
        payload["keywords"] = keywords
    if summary:
        payload["summary"] = summary
    return payload


def build_reel_payload(
    reel: Dict,
    *,
    thumbnail_path: str,
    transcript: str,
    existing: Optional[Dict] = None,
) -> Dict:
    """Shape reel JSON to match src/content.config.ts."""
    reel_id = normalize_str(reel.get("id"))
    if not reel_id:
        raise ValueError("reel missing id")

    payload = {
        "id": reel_id,
        "permalink": normalize_str(reel.get("permalink")),
        "caption": normalize_str(reel.get("caption")),
        "transcript": normalize_str(transcript),
        "timestamp": normalize_str(reel.get("timestamp")),
        "thumbnailPath": normalize_str(thumbnail_path),
    }
    return merge_curated_metadata(payload, existing)


def get_access_token() -> Optional[str]:
    """Get Instagram access token from environment."""
    token = os.getenv("INSTAGRAM_ACCESS_TOKEN")
    if not token:
        print("⚠️  INSTAGRAM_ACCESS_TOKEN not set. Exiting gracefully.")
        sys.exit(0)
    return token


def load_existing_reels() -> Dict[str, Dict]:
    """Load reel JSON keyed by id."""
    existing: Dict[str, Dict] = {}
    if REELS_DIR.exists():
        for file in REELS_DIR.glob("*.json"):
            try:
                with open(file, encoding="utf-8") as f:
                    data = json.load(f)
                reel_id = normalize_str(data.get("id"))
                if reel_id:
                    existing[reel_id] = data
            except (json.JSONDecodeError, KeyError, OSError):
                continue
    return existing


def fetch_all_media(access_token: str) -> List[Dict]:
    """Fetch all media from Instagram API with pagination."""
    all_items: List[Dict] = []
    url = f"{INSTAGRAM_API_BASE}/me/media"
    params = {
        "fields": "id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,is_shared_to_feed",
        "access_token": access_token,
        "limit": 100,
    }

    while url:
        try:
            response = requests.get(url, params=params, timeout=30)
            response.raise_for_status()
            data = response.json()
            all_items.extend(data.get("data", []))
            url = data.get("paging", {}).get("next")
            params = None
        except requests.RequestException as e:
            print(f"❌ Error fetching media: {e}")
            break

    return all_items


def summarize_media(items: List[Dict]) -> Tuple[List[Dict], Dict[str, int]]:
    """Split genuine Instagram Reels from other media types."""
    stats: Counter = Counter()
    reels: List[Dict] = []

    for item in items:
        media_type = normalize_str(item.get("media_type"), "UNKNOWN") or "UNKNOWN"
        product_type = normalize_str(item.get("media_product_type"), "UNKNOWN") or "UNKNOWN"
        stats[f"{media_type}|{product_type}"] += 1

        if product_type == "REELS":
            reels.append(item)

    report = {
        "total_media": len(items),
        "genuine_reels": len(reels),
        "other_media": len(items) - len(reels),
        **{f"type_{k.replace('|', '_')}": v for k, v in stats.items()},
    }
    return reels, report


def download_and_optimize_thumbnail(url: str, reel_id: str) -> str:
    """Download thumbnail, convert to WebP, and save."""
    url = normalize_str(url)
    if not url.startswith("http"):
        return ""

    try:
        response = requests.get(url, timeout=30)
        response.raise_for_status()

        img = Image.open(BytesIO(response.content))
        output_path = THUMBNAILS_DIR / f"{reel_id}.webp"
        img.save(output_path, "WEBP", quality=85, method=6)

        return f"/reels/{reel_id}.webp"
    except Exception as e:
        print(f"⚠️  Failed to download thumbnail for {reel_id}: {e}")
        return ""


def existing_thumbnail_path(reel_id: str, existing: Optional[Dict] = None) -> str:
    """Reuse stored thumbnail path when the file is already on disk."""
    web_path = THUMBNAILS_DIR / f"{reel_id}.webp"
    if web_path.is_file():
        return f"/reels/{reel_id}.webp"
    if existing:
        path = normalize_str(existing.get("thumbnailPath"))
        if path and (Path("public") / path.lstrip("/")).is_file():
            return path
    return ""


def download_video(url: str, reel_id: str) -> Optional[Path]:
    """Download video to temp directory."""
    url = normalize_str(url)
    if not url.startswith("http"):
        return None

    try:
        response = requests.get(url, timeout=60, stream=True)
        response.raise_for_status()

        video_path = TEMP_DIR / f"{reel_id}.mp4"
        video_path.parent.mkdir(parents=True, exist_ok=True)

        with open(video_path, "wb") as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)

        return video_path
    except Exception as e:
        print(f"⚠️  Failed to download video for {reel_id}: {e}")
        return None


def get_whisper_model() -> WhisperModel:
    global _whisper_model
    if _whisper_model is None:
        _whisper_model = WhisperModel(
            WHISPER_MODEL_NAME, device="cpu", compute_type="int8"
        )
    return _whisper_model


def transcribe_video(video_path: Path) -> str:
    """Transcribe video using Whisper (faster-whisper)."""
    try:
        audio_path = video_path.with_suffix(".wav")
        cmd = [
            "ffmpeg",
            "-i",
            str(video_path),
            "-vn",
            "-acodec",
            "pcm_s16le",
            "-ar",
            "16000",
            "-ac",
            "1",
            "-y",
            str(audio_path),
        ]

        result = subprocess.run(cmd, capture_output=True, timeout=120)
        if result.returncode != 0:
            stderr = result.stderr.decode(errors="replace")
            print(f"⚠️  FFmpeg failed: {stderr}")
            return ""

        model = get_whisper_model()
        segments, _info = model.transcribe(
            str(audio_path), language="es", beam_size=5, vad_filter=True
        )

        transcript = " ".join([segment.text.strip() for segment in segments])
        audio_path.unlink(missing_ok=True)

        return transcript.strip()
    except Exception as e:
        print(f"⚠️  Transcription failed: {e}")
        return ""


def write_reel_json(reel_data: Dict) -> None:
    output_file = REELS_DIR / f"{reel_data['id']}.json"
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(reel_data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def resolve_thumbnail(reel: Dict, reel_id: str, existing: Optional[Dict]) -> str:
    thumbnail_path = download_and_optimize_thumbnail(
        reel.get("thumbnail_url", ""), reel_id
    )
    if thumbnail_path:
        return thumbnail_path
    return existing_thumbnail_path(reel_id, existing)


def save_reel_metadata_only(
    reel: Dict,
    *,
    existing: Optional[Dict],
    reason: str,
) -> bool:
    reel_id = normalize_str(reel.get("id"))
    thumbnail_path = resolve_thumbnail(reel, reel_id, existing)
    if not thumbnail_path:
        print(
            f"⚠️  Skipping {reel_id}: no thumbnail available ({reason})"
        )
        return False

    print(f"💾 Saving reel {reel_id} without transcript ({reason})")
    reel_data = build_reel_payload(
        reel, thumbnail_path=thumbnail_path, transcript="", existing=existing
    )
    write_reel_json(reel_data)
    return True


def process_reel(
    reel: Dict,
    existing_reels: Dict[str, Dict],
    *,
    backfill_remaining: List[int],
) -> str:
    """
    Process one reel. Returns: 'skipped', 'new', 'backfill', or 'updated'.
    """
    reel_id = normalize_str(reel.get("id"))
    if not reel_id:
        print("⚠️  Skipping reel with missing id")
        return "skipped"

    if not should_sync_reel_from_api(reel):
        remove_reel_assets(reel_id)
        print(f"⏭️  Excluding reel {reel_id} from sync (trial / blocklist)")
        return "excluded"

    existing = existing_reels.get(reel_id)
    has_transcript = bool(normalize_str(existing.get("transcript")) if existing else False)

    if existing and has_transcript:
        return "skipped"

    is_backfill = existing is not None and not has_transcript
    action = "backfill" if is_backfill else "new"

    if is_backfill:
        if backfill_remaining[0] <= 0:
            print(f"⏭️  Deferring transcript backfill for {reel_id} (per-run cap reached)")
            return "skipped"
        backfill_remaining[0] -= 1
        print(f"🔄 Backfilling transcript for reel {reel_id}...")
    else:
        print(f"📹 Processing new reel {reel_id}...")

    media_url = normalize_str(reel.get("media_url"))
    media_type = normalize_str(reel.get("media_type"))

    if not media_url:
        reason = "Instagram API omitted media_url (often copyrighted audio)"
        if save_reel_metadata_only(reel, existing=existing, reason=reason):
            return action
        return "skipped"

    if media_type and media_type != "VIDEO":
        print(
            f"ℹ️  Reel {reel_id} has media_type={media_type}; attempting video download anyway"
        )

    thumbnail_path = resolve_thumbnail(reel, reel_id, existing)
    if not thumbnail_path:
        print(f"⚠️  Skipping {reel_id}: thumbnail unavailable")
        return "skipped"

    video_path = download_video(media_url, reel_id)
    transcript = ""
    if video_path:
        print(f"🎤 Transcribing {reel_id}...")
        transcript = transcribe_video(video_path)
        video_path.unlink(missing_ok=True)
    else:
        reason = "video download failed"
        if not existing:
            print(f"💾 Saving new reel {reel_id} without transcript ({reason})")
        else:
            print(f"⚠️  Could not re-download video for {reel_id} ({reason})")

    reel_data = build_reel_payload(
        reel,
        thumbnail_path=thumbnail_path,
        transcript=transcript,
        existing=existing,
    )
    write_reel_json(reel_data)
    print(f"✅ Saved {reel_id}" + ("" if transcript else " (empty transcript)"))
    return action


def ensure_ffmpeg() -> None:
    try:
        subprocess.run(
            ["ffmpeg", "-version"],
            capture_output=True,
            check=True,
            timeout=15,
        )
    except (subprocess.CalledProcessError, FileNotFoundError, OSError) as e:
        print(f"❌ ffmpeg is required for transcription but was not found: {e}")
        sys.exit(1)


def print_media_report(report: Dict[str, int]) -> None:
    print("📊 Media breakdown from Instagram API:")
    print(f"   Total media items: {report.get('total_media', 0)}")
    print(f"   Genuine Reels (media_product_type=REELS): {report.get('genuine_reels', 0)}")
    print(f"   Other media (Feed/Carousel/etc.): {report.get('other_media', 0)}")
    for key, value in sorted(report.items()):
        if key.startswith("type_"):
            label = key.removeprefix("type_").replace("_", " / ")
            print(f"   - {label}: {value}")


def main():
    print("🎬 Starting Instagram reels sync...")

    REELS_DIR.mkdir(parents=True, exist_ok=True)
    THUMBNAILS_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_DIR.mkdir(parents=True, exist_ok=True)

    ensure_ffmpeg()
    access_token = get_access_token()

    existing_reels = load_existing_reels()
    empty_transcript_count = sum(
        1 for data in existing_reels.values() if not normalize_str(data.get("transcript"))
    )
    print(f"📊 Found {len(existing_reels)} existing reels ({empty_transcript_count} without transcript)")

    print("📥 Fetching media from Instagram API...")
    all_media = fetch_all_media(access_token)
    reels, media_report = summarize_media(all_media)
    print_media_report(media_report)

    backfill_remaining = [MAX_BACKFILL_TRANSCRIPTIONS_PER_RUN]
    counts = Counter()

    for reel in reels:
        result = process_reel(reel, existing_reels, backfill_remaining=backfill_remaining)
        counts[result] += 1

    for reel_id, data in list(existing_reels.items()):
        if is_excluded_reel_record(data):
            remove_reel_assets(reel_id)

    if TEMP_DIR.exists():
        for file in TEMP_DIR.glob("*"):
            file.unlink(missing_ok=True)
        TEMP_DIR.rmdir()

    print(
        "✅ Sync complete: "
        f"{counts['new']} new, {counts['backfill']} backfilled, "
        f"{counts['skipped']} skipped"
    )


if __name__ == "__main__":
    main()