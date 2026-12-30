"""
Optional lightweight local foreground screen-time tracker for Windows Wrapped 2027.

Privacy & safety guarantees:
- Only records the foreground executable name, category, start/end timestamps, and duration.
- Does NOT record keystrokes, clipboard contents, window titles (optional/off by default),
  screenshots, browser URLs, or passwords.
- Stores everything locally in data/tracker.db (SQLite).
- Does NOT register itself for Windows startup unless you explicitly opt in.
- Supports pause/resume, clean shutdown, idle detection, and midnight rollovers.
"""

import argparse
import ctypes
import datetime
import os
import signal
import sqlite3
import sys
import threading
import time
from ctypes import wintypes
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from backend.config import TRACKER_DB_PATH, categorize_app

IDLE_THRESHOLD_SEC = 180  # 3 minutes without keyboard/mouse input => idle
POLL_INTERVAL_SEC = 2.0


class LASTINPUTINFO(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.UINT), ("dwTime", wintypes.DWORD)]


def get_idle_seconds() -> float:
    lii = LASTINPUTINFO()
    lii.cbSize = ctypes.sizeof(LASTINPUTINFO)
    if ctypes.windll.user32.GetLastInputInfo(ctypes.byref(lii)):
        millis = ctypes.windll.kernel32.GetTickCount() - lii.dwTime
        return max(0.0, millis / 1000.0)
    return 0.0


def get_foreground_app() -> tuple[str | None, str | None]:
    """Return (process_name, exe_path) for the active foreground window, or (None, None)."""
    hwnd = ctypes.windll.user32.GetForegroundWindow()
    if not hwnd:
        return None, None
    pid = wintypes.DWORD()
    ctypes.windll.user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    if not pid.value:
        return None, None

    PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
    hproc = ctypes.windll.kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid.value)
    if not hproc:
        return None, None
    try:
        buf = ctypes.create_unicode_buffer(1024)
        size = wintypes.DWORD(len(buf))
        if ctypes.windll.kernel32.QueryFullProcessImageNameW(hproc, 0, buf, ctypes.byref(size)):
            exe_path = buf.value
            return os.path.basename(exe_path), exe_path
    finally:
        ctypes.windll.kernel32.CloseHandle(hproc)
    return None, None


def init_db(db_path: Path = TRACKER_DB_PATH) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), check_same_thread=False)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS app_usage (
            date TEXT NOT NULL,
            app_name TEXT NOT NULL,
            category TEXT NOT NULL,
            duration_sec REAL NOT NULL DEFAULT 0,
            PRIMARY KEY (date, app_name)
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS tracker_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            app_name TEXT NOT NULL,
            category TEXT NOT NULL,
            start_ts TEXT NOT NULL,
            end_ts TEXT NOT NULL,
            duration_sec REAL NOT NULL
        )
        """
    )
    conn.commit()
    return conn


def record_slice(conn: sqlite3.Connection, app_name: str, start_dt: datetime.datetime, end_dt: datetime.datetime):
    """Write a non-overlapping slice split cleanly at midnight boundaries."""
    if end_dt <= start_dt:
        return
    category = categorize_app(app_name)
    cur = start_dt
    while cur < end_dt:
        next_midnight = datetime.datetime.combine(cur.date() + datetime.timedelta(days=1), datetime.time.min)
        slice_end = min(end_dt, next_midnight)
        dur = (slice_end - cur).total_seconds()
        if dur > 0.5:
            dk = cur.strftime("%Y-%m-%d")
            conn.execute(
                """
                INSERT INTO app_usage (date, app_name, category, duration_sec)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(date, app_name) DO UPDATE SET duration_sec = duration_sec + excluded.duration_sec
                """,
                (dk, app_name, category, round(dur, 2)),
            )
            conn.execute(
                """
                INSERT INTO tracker_sessions (app_name, category, start_ts, end_ts, duration_sec)
                VALUES (?, ?, ?, ?, ?)
                """,
                (app_name, category, cur.isoformat(), slice_end.isoformat(), round(dur, 2)),
            )
        cur = slice_end
    conn.commit()


def delete_all_data(db_path: Path = TRACKER_DB_PATH):
    if db_path.exists():
        db_path.unlink()
        print(f"Deleted local tracker database: {db_path}")
    else:
        print("No local tracker database found.")


class TrackerState:
    def __init__(self):
        self.running = True
        self.paused = False


def run_tracker_loop(state: TrackerState):
    conn = init_db()
    last_app = None
    last_tick = datetime.datetime.now()
    print(f"[Windows Wrapped Tracker] Started (idle threshold: {IDLE_THRESHOLD_SEC}s). DB: {TRACKER_DB_PATH}")
    print("[Windows Wrapped Tracker] Press Ctrl+C to stop.")

    try:
        while state.running:
            time.sleep(POLL_INTERVAL_SEC)
            now = datetime.datetime.now()
            gap = (now - last_tick).total_seconds()

            # Guard against system sleep/hibernation spikes (ignore gaps > 3x poll interval)
            if gap > POLL_INTERVAL_SEC * 4:
                last_tick = now
                last_app = None
                continue

            if state.paused:
                last_tick = now
                last_app = None
                continue

            idle_sec = get_idle_seconds()
            if idle_sec >= IDLE_THRESHOLD_SEC:
                last_tick = now
                last_app = None
                continue

            app_name, _ = get_foreground_app()
            if app_name and app_name.lower() not in ("lockapp.exe", "idle"):
                if last_app == app_name:
                    record_slice(conn, app_name, last_tick, now)
                last_app = app_name
            else:
                last_app = None
            last_tick = now
    finally:
        conn.close()
        print("[Windows Wrapped Tracker] Stopped cleanly.")


def run_with_tray(state: TrackerState):
    try:
        import pystray
        from PIL import Image, ImageDraw
    except ImportError:
        print("pystray/Pillow not available; running in console mode.")
        run_tracker_loop(state)
        return

    img = Image.new("RGB", (64, 64), (8, 9, 13))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle([8, 8, 56, 56], radius=14, fill=(0, 120, 255))
    draw.rectangle([20, 20, 30, 30], fill=(255, 255, 255))
    draw.rectangle([34, 20, 44, 30], fill=(0, 229, 255))
    draw.rectangle([20, 34, 30, 44], fill=(139, 92, 246))
    draw.rectangle([34, 34, 44, 44], fill=(198, 255, 0))

    worker = threading.Thread(target=run_tracker_loop, args=(state,), daemon=True)
    worker.start()

    def toggle_pause(icon, item):
        state.paused = not state.paused
        icon.title = "Windows Wrapped Tracker (Paused)" if state.paused else "Windows Wrapped Tracker (Active)"

    def quit_app(icon, item):
        state.running = False
        icon.stop()

    menu = pystray.Menu(
        pystray.MenuItem(lambda item: "Resume Tracking" if state.paused else "Pause Tracking", toggle_pause),
        pystray.MenuItem("Quit", quit_app),
    )
    icon = pystray.Icon("windows_wrapped_tracker", img, "Windows Wrapped Tracker (Active)", menu)
    icon.run()


def main():
    parser = argparse.ArgumentParser(description="Optional local screen-time tracker for Windows Wrapped 2027")
    parser.add_argument("--tray", action="store_true", help="Run with a visible system tray icon")
    parser.add_argument("--delete-data", action="store_true", help="Delete all locally collected tracker data")
    args = parser.parse_args()

    if args.delete_data:
        delete_all_data()
        return

    state = TrackerState()

    def handle_sig(sig, frame):
        state.running = False

    signal.signal(signal.SIGINT, handle_sig)
    signal.signal(signal.SIGTERM, handle_sig)

    if args.tray:
        run_with_tray(state)
    else:
        run_tracker_loop(state)


if __name__ == "__main__":
    main()
