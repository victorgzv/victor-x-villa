#!/usr/bin/env python3
"""
Refresh Instagram long-lived access token and update GitHub secret.
Long-lived tokens last 60 days and can be refreshed before expiry.
"""

import os
import sys
import json
import subprocess
import requests

INSTAGRAM_API_BASE = "https://graph.instagram.com"

def get_current_token() -> str:
    """Get current Instagram access token from environment."""
    token = os.getenv("INSTAGRAM_ACCESS_TOKEN")
    if not token:
        print("⚠️  INSTAGRAM_ACCESS_TOKEN not set. Cannot refresh.")
        sys.exit(0)
    return token

def refresh_token(current_token: str) -> str:
    """Refresh Instagram long-lived access token."""
    url = f"{INSTAGRAM_API_BASE}/refresh_access_token"
    params = {
        "grant_type": "ig_refresh_token",
        "access_token": current_token
    }
    
    try:
        response = requests.get(url, params=params, timeout=30)
        response.raise_for_status()
        data = response.json()
        
        new_token = data.get("access_token")
        expires_in = data.get("expires_in", 0)
        
        print(f"✅ Token refreshed successfully (expires in {expires_in} seconds)")
        return new_token
    except requests.RequestException as e:
        print(f"❌ Failed to refresh token: {e}")
        sys.exit(1)

def update_github_secret(token: str):
    """Update GitHub Actions secret using gh CLI."""
    gh_token = os.getenv("GH_TOKEN")
    if not gh_token:
        print("⚠️  GH_TOKEN (fine-grained PAT) not set. Cannot update secret.")
        print("ℹ️  Token refresh succeeded but was not persisted to GitHub.")
        return
    
    try:
        # Use gh secret set command
        cmd = [
            "gh", "secret", "set", "INSTAGRAM_ACCESS_TOKEN",
            "--body", token
        ]
        
        result = subprocess.run(
            cmd,
            env={**os.environ, "GH_TOKEN": gh_token},
            capture_output=True,
            timeout=30
        )
        
        if result.returncode == 0:
            print("✅ GitHub secret INSTAGRAM_ACCESS_TOKEN updated")
        else:
            error = result.stderr.decode()
            print(f"❌ Failed to update GitHub secret: {error}")
            print("ℹ️  Token refresh succeeded but was not persisted to GitHub.")
    except Exception as e:
        print(f"❌ Error updating secret: {e}")
        print("ℹ️  Token refresh succeeded but was not persisted to GitHub.")

def main():
    """Main refresh process."""
    print("🔄 Refreshing Instagram access token...")
    
    current_token = get_current_token()
    new_token = refresh_token(current_token)
    
    # Update GitHub secret
    update_github_secret(new_token)
    
    print("✅ Token refresh process complete")

if __name__ == "__main__":
    main()
