#!/usr/bin/env python3
"""
Sync Instagram reels: fetch, download thumbnails, transcribe, and store as content collection.
"""

import os
import sys
import json
import time
import subprocess
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Optional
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

def normalize_str(value, default: str = "") -> str:
    """Coerce Instagram API values to trimmed strings (null-safe)."""
    if value is None:
        return default
    if isinstance(value, str):
        return value.strip()
    return str(value).strip()

def build_reel_payload(
    reel: Dict,
    *,
    thumbnail_path: str,
    transcript: str,
) -> Dict[str, str]:
    """Shape reel JSON to match src/content.config.ts."""
    reel_id = normalize_str(reel.get("id"))
    if not reel_id:
        raise ValueError("reel missing id")

    return {
        "id": reel_id,
        "permalink": normalize_str(reel.get("permalink")),
        "caption": normalize_str(reel.get("caption")),
        "transcript": normalize_str(transcript),
        "timestamp": normalize_str(reel.get("timestamp")),
        "thumbnailPath": normalize_str(thumbnail_path),
    }

def get_access_token() -> Optional[str]:
    """Get Instagram access token from environment."""
    token = os.getenv("INSTAGRAM_ACCESS_TOKEN")
    if not token:
        print("⚠️  INSTAGRAM_ACCESS_TOKEN not set. Exiting gracefully.")
        sys.exit(0)
    return token

def get_existing_reel_ids() -> set:
    """Get IDs of already processed reels."""
    existing_ids = set()
    if REELS_DIR.exists():
        for file in REELS_DIR.glob("*.json"):
            try:
                with open(file) as f:
                    data = json.load(f)
                    existing_ids.add(data.get("id"))
            except (json.JSONDecodeError, KeyError):
                continue
    return existing_ids

def fetch_reels(access_token: str) -> List[Dict]:
    """Fetch all reels from Instagram API with pagination."""
    all_reels = []
    url = f"{INSTAGRAM_API_BASE}/me/media"
    params = {
        "fields": "id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp",
        "access_token": access_token,
        "limit": 100
    }
    
    while url:
        try:
            response = requests.get(url, params=params, timeout=30)
            response.raise_for_status()
            data = response.json()
            
            # Filter for reels only
            reels = [
                item for item in data.get("data", [])
                if item.get("media_product_type") == "REELS"
            ]
            all_reels.extend(reels)
            
            # Get next page
            url = data.get("paging", {}).get("next")
            params = None
            
        except requests.RequestException as e:
            print(f"❌ Error fetching reels: {e}")
            break
    
    return all_reels

def download_and_optimize_thumbnail(url: str, reel_id: str) -> str:
    """Download thumbnail, convert to WebP, and save."""
    try:
        response = requests.get(url, timeout=30)
        response.raise_for_status()
        
        img = Image.open(BytesIO(response.content))
        
        # Convert to WebP with optimization
        output_path = THUMBNAILS_DIR / f"{reel_id}.webp"
        img.save(output_path, "WEBP", quality=85, method=6)
        
        return f"/reels/{reel_id}.webp"
    except Exception as e:
        print(f"⚠️  Failed to download thumbnail for {reel_id}: {e}")
        return ""

def download_video(url: str, reel_id: str) -> Optional[Path]:
    """Download video to temp directory."""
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

def transcribe_video(video_path: Path) -> str:
    """Transcribe video using Whisper (faster-whisper)."""
    try:
        # Extract audio from video
        audio_path = video_path.with_suffix(".wav")
        cmd = [
            "ffmpeg", "-i", str(video_path), "-vn",
            "-acodec", "pcm_s16le", "-ar", "16000", "-ac", "1",
            "-y", str(audio_path)
        ]
        
        result = subprocess.run(cmd, capture_output=True, timeout=120)
        if result.returncode != 0:
            print(f"⚠️  FFmpeg failed: {result.stderr.decode()}")
            return ""
        
        # Transcribe with Whisper
        model = WhisperModel("small", device="cpu", compute_type="int8")
        segments, info = model.transcribe(
            str(audio_path),
            language="es",
            beam_size=5,
            vad_filter=True
        )
        
        transcript = " ".join([segment.text.strip() for segment in segments])
        
        # Cleanup
        audio_path.unlink(missing_ok=True)
        
        return transcript.strip()
    except Exception as e:
        print(f"⚠️  Transcription failed: {e}")
        return ""

def process_reel(reel: Dict, existing_ids: set) -> bool:
    """Process a single reel: download, transcribe, store."""
    reel_id = normalize_str(reel.get("id"))
    if not reel_id:
        print("⚠️  Skipping reel with missing id")
        return False
    
    # Skip if already processed
    if reel_id in existing_ids:
        return False
    
    print(f"📹 Processing reel {reel_id}...")
    
    # Download thumbnail
    thumbnail_path = download_and_optimize_thumbnail(
        reel.get("thumbnail_url", ""),
        reel_id
    )
    
    if not thumbnail_path:
        print(f"⚠️  Skipping {reel_id}: thumbnail download failed")
        return False
    
    # Download video
    video_path = download_video(reel.get("media_url", ""), reel_id)
    if not video_path:
        print(f"⚠️  Skipping {reel_id}: video download failed")
        return False
    
    # Transcribe
    print(f"🎤 Transcribing {reel_id}...")
    transcript = transcribe_video(video_path)
    
    # Cleanup video
    video_path.unlink(missing_ok=True)
    
    reel_data = build_reel_payload(
        reel,
        thumbnail_path=thumbnail_path,
        transcript=transcript,
    )
    
    output_file = REELS_DIR / f"{reel_id}.json"
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(reel_data, f, ensure_ascii=False, indent=2)
    
    print(f"✅ Processed {reel_id}")
    return True

def main():
    """Main sync process."""
    print("🎬 Starting Instagram reels sync...")
    
    # Ensure directories exist
    REELS_DIR.mkdir(parents=True, exist_ok=True)
    THUMBNAILS_DIR.mkdir(parents=True, exist_ok=True)
    TEMP_DIR.mkdir(parents=True, exist_ok=True)
    
    # Get access token
    access_token = get_access_token()
    
    # Get existing reels
    existing_ids = get_existing_reel_ids()
    print(f"📊 Found {len(existing_ids)} existing reels")
    
    # Fetch reels from Instagram
    print("📥 Fetching reels from Instagram API...")
    reels = fetch_reels(access_token)
    print(f"📥 Fetched {len(reels)} total reels")
    
    # Process new reels
    new_count = 0
    for reel in reels:
        if process_reel(reel, existing_ids):
            new_count += 1
    
    # Cleanup temp directory
    if TEMP_DIR.exists():
        for file in TEMP_DIR.glob("*"):
            file.unlink(missing_ok=True)
        TEMP_DIR.rmdir()
    
    print(f"✅ Sync complete: {new_count} new reels processed")

if __name__ == "__main__":
    main()
