"""
WindowsWrapped-Scanner — Standalone read-only Windows usage scanner.

Collects genuine available Windows usage statistics locally (Battery Report XML,
UserAssist foreground focus, Windows Event Logs, Storage & Downloads metadata,
and optional SRUM CSV if present) and saves a single privacy-safe JSON report:
    windows-wrapped-2026.json

Zero external uploads. Zero passwords/documents/messages/screenshots collected.
"""

import argparse
import getpass
import json
import os
import sys
from pathlib import Path

# Support running both from source and as a PyInstaller frozen executable
if getattr(sys, "frozen", False):
    APP_DIR = Path(sys.executable).resolve().parent
else:
    APP_DIR = Path(__file__).resolve().parent.parent
    sys.path.insert(0, str(APP_DIR))

from backend.analytics import run_analytics


def choose_save_path(default_name: str = "windows-wrapped-2026.json", no_gui: bool = False) -> Path:
    default_dir = Path.home() / "Desktop"
    if not default_dir.exists():
        default_dir = Path.home()

    if not no_gui:
        try:
            import tkinter as tk
            from tkinter import filedialog

            root = tk.Tk()
            root.withdraw()
            root.attributes("-topmost", True)
            selected = filedialog.asksaveasfilename(
                title="Save Windows Wrapped 2026 Report",
                initialdir=str(default_dir),
                initialfile=default_name,
                defaultextension=".json",
                filetypes=[("JSON report", "*.json"), ("All files", "*.*")],
            )
            root.destroy()
            if selected:
                return Path(selected)
        except Exception:
            pass

    return default_dir / default_name


def main():
    parser = argparse.ArgumentParser(description="Standalone Windows Wrapped 2026 local usage scanner")
    parser.add_argument("--output", "-o", type=str, default="", help="Output JSON file path")
    parser.add_argument("--name", type=str, default="", help="Display name for personalized Wrapped")
    parser.add_argument("--no-gui", action="store_true", help="Skip save-file dialog and pause prompt")
    args = parser.parse_args()

    print("=" * 60)
    print("  WINDOWS WRAPPED 2026 — Local Privacy-First Scanner")
    print("=" * 60)
    print("  * Read-only collection (no system files modified)")
    print("  * 100% local (nothing is uploaded anywhere)")
    print("  * Skips passwords, documents, messages & screenshots")
    print("-" * 60)
    print()

    if not args.no_gui and not args.name:
        try:
            entered = input("Enter your display name (press Enter to use Windows username): ").strip()
            display_name = entered or getpass.getuser()
        except Exception:
            display_name = getpass.getuser()
    else:
        display_name = args.name or getpass.getuser()

    print(f"\n[1/3] Scanning Windows 11 usage records for {display_name}...")
    print("      Reading Battery Report XML, UserAssist, Event Logs, Storage...")
    try:
        payload = run_analytics(refresh=True)
    except Exception as e:
        print(f"\n[ERROR] Scan failed: {e}")
        if not args.no_gui:
            input("\nPress Enter to exit...")
        sys.exit(1)

    # Personalize name without touching any measured statistic
    payload["schema_version"] = "1.0"
    payload["meta"]["user_display_name"] = display_name
    payload["meta"]["user_full_name"] = display_name

    st = payload["primary"]["screen_time"]["total"]
    cov = payload["meta"]["data_coverage"]
    fg = payload["primary"]["foreground_focus"]

    print("[2/3] Validation complete:")
    print(f"      Screen-on time : {st['display_hm']} ({st['days']} days awake)")
    print(f"      Coverage       : {cov['covered_days']} / {cov['days_elapsed_2026']} days ({cov['coverage_percent']}%)")
    print(f"      Date range     : {cov.get('earliest_screen_on', 'N/A')} -> {cov.get('latest_screen_on', 'N/A')}")
    print(f"      App focus snap : {fg['total']['display_hm']} across {fg['app_count']} apps")
    if payload["primary"].get("top_app"):
        ta = payload["primary"]["top_app"]
        print(f"      Top app        : {ta['name']} ({ta['duration']['display_hm']}, {ta['percentage']}%)")

    out_path = Path(args.output) if args.output else choose_save_path(no_gui=args.no_gui)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    print(f"\n[3/3] Saved report to:")
    print(f"      {out_path}")
    print("\n" + "=" * 60)
    print("  NEXT STEPS:")
    print("  1. Open your Windows Wrapped 2026 website.")
    print("  2. Click 'Import My Data'.")
    print("  3. Select or drag-and-drop windows-wrapped-2026.json.")
    print("  4. Enjoy your personalized 2026 Wrapped!")
    print("=" * 60)

    if not args.no_gui:
        input("\nPress Enter to close...")


if __name__ == "__main__":
    main()
