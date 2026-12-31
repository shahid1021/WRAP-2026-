"""
WindowsWrapped-Scanner — Standalone automatic Windows usage scanner.

1. Reads genuine available Windows usage statistics locally (Battery Report XML,
   UserAssist foreground focus, Event Logs, Storage metadata, optional SRUM CSV).
2. Strips local Windows file paths for privacy.
3. Gzip+base64url encodes the aggregated summary into a URL `#wrapped=...` fragment
   (RFC 3986: URL hash fragments are NEVER sent to Vercel or any server!)
   and AUTOMATICALLY opens the user's personalized Windows Wrapped 2026 in their browser!
4. Optionally saves windows-wrapped-2026.json when `--output` is passed.
"""

import argparse
import base64
import getpass
import gzip
import json
import sys
import webbrowser
from pathlib import Path

if getattr(sys, "frozen", False):
    APP_DIR = Path(sys.executable).resolve().parent
else:
    APP_DIR = Path(__file__).resolve().parent.parent
    sys.path.insert(0, str(APP_DIR))

from backend.analytics import run_analytics

DEFAULT_SITE_URL = "https://wrap-2026.vercel.app"


def sanitize_for_url(payload: dict) -> dict:
    """Strip local Windows file paths (raw_ids) so nothing sensitive enters the hash fragment."""
    for key in ("top_10_apps", "all_apps"):
        for a in payload.get("primary", {}).get(key, []):
            a["raw_ids"] = []
    if payload.get("primary", {}).get("top_app"):
        payload["primary"]["top_app"]["raw_ids"] = []
    for a in payload.get("developer_era", {}).get("apps", []):
        a["raw_ids"] = []
    return payload


def encode_payload_to_hash(payload: dict) -> str:
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    compressed = gzip.compress(raw, compresslevel=9)
    b64 = base64.urlsafe_b64encode(compressed).decode("ascii").rstrip("=")
    return b64


def main():
    parser = argparse.ArgumentParser(description="Automatic Windows Wrapped 2026 local scanner")
    parser.add_argument("--url", type=str, default=DEFAULT_SITE_URL, help="Hosted Windows Wrapped URL")
    parser.add_argument("--output", "-o", type=str, default="", help="Optional path to also save JSON report")
    parser.add_argument("--name", type=str, default="", help="Display name for personalized Wrapped")
    parser.add_argument("--no-browser", action="store_true", help="Do not auto-open browser")
    parser.add_argument("--no-gui", action="store_true", help="Skip interactive prompts")
    args = parser.parse_args()

    print("=" * 60)
    print("  WINDOWS WRAPPED 2026 — Automatic Local Scanner")
    print("=" * 60)
    print("  * Read-only scan (no system files modified)")
    print("  * 100% private (data stays inside your browser #hash)")
    print("  * Auto-opens your personalized Wrapped — no upload needed")
    print("-" * 60)
    print()

    if not args.no_gui and not args.name:
        try:
            entered = input("Enter your name (or press Enter for Windows username): ").strip()
            display_name = entered or getpass.getuser()
        except Exception:
            display_name = getpass.getuser()
    else:
        display_name = args.name or getpass.getuser()

    print(f"\n[1/3] Scanning Windows 11 usage records for {display_name}...")
    try:
        payload = run_analytics(refresh=True)
    except Exception as e:
        print(f"\n[ERROR] Scan failed: {e}")
        if not args.no_gui:
            input("\nPress Enter to exit...")
        sys.exit(1)

    payload["schema_version"] = "1.0"
    payload["meta"]["user_display_name"] = display_name
    payload["meta"]["user_full_name"] = display_name
    sanitize_for_url(payload)

    st = payload["primary"]["screen_time"]["total"]
    cov = payload["meta"]["data_coverage"]
    fg = payload["primary"]["foreground_focus"]

    print("[2/3] Scan complete:")
    print(f"      Screen-on time : {st['display_hm']} ({st['days']} days awake)")
    print(f"      Coverage       : {cov['covered_days']} / {cov['days_elapsed_2026']} days ({cov['coverage_percent']}%)")
    print(f"      App focus snap : {fg['total']['display_hm']} across {fg['app_count']} apps")
    if payload["primary"].get("top_app"):
        ta = payload["primary"]["top_app"]
        print(f"      Top app        : {ta['name']} ({ta['duration']['display_hm']}, {ta['percentage']}%)")

    if args.output:
        out_path = Path(args.output)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
        print(f"      Also saved JSON: {out_path}")

    encoded = encode_payload_to_hash(payload)
    base_url = args.url.rstrip("/")
    launch_url = f"{base_url}/#wrapped={encoded}"

    print(f"\n[3/3] Launching your Windows Wrapped 2026 ({len(encoded)} chars compressed)...")
    if not args.no_browser:
        webbrowser.open(launch_url)
        print("      Opened in your default browser!")
    else:
        print(f"      URL length: {len(launch_url)} chars (browser launch skipped via --no-browser)")

    print("\n" + "=" * 60)
    print("  Done! Your data never touched any server.")
    print("=" * 60)

    if not args.no_gui:
        input("\nPress Enter to close...")


if __name__ == "__main__":
    main()
