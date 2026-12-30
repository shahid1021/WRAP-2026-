import codecs
import datetime
import glob
import json
import os
import shutil
import sqlite3
import struct
import tempfile
import winreg
import xml.etree.ElementTree as ET


def filetime_to_dt(ft: int):
    if not ft or ft <= 0:
        return None
    try:
        # Windows FILETIME: 100-ns intervals since 1601-01-01 UTC
        us = ft // 10
        dt_utc = datetime.datetime(1601, 1, 1, tzinfo=datetime.timezone.utc) + datetime.timedelta(microseconds=us)
        return dt_utc.astimezone()
    except Exception:
        return None


def inspect_activities_cache():
    print("=== ACTIVITIESCACHE.DB INSPECTION ===")
    cdp = os.path.expandvars(r"%LOCALAPPDATA%\ConnectedDevicesPlatform")
    if not os.path.isdir(cdp):
        print("ConnectedDevicesPlatform dir not found")
        return
    for db in sorted(glob.glob(os.path.join(cdp, "*", "ActivitiesCache.db"))):
        folder = os.path.basename(os.path.dirname(db))
        tmp = os.path.join(tempfile.gettempdir(), f"ac_{folder}.db")
        try:
            shutil.copy2(db, tmp)
            # Also copy wal/shm if present for consistency
            for ext in ("-wal", "-shm"):
                src_ext = db + ext
                if os.path.exists(src_ext):
                    try:
                        shutil.copy2(src_ext, tmp + ext)
                    except Exception:
                        pass
            conn = sqlite3.connect(f"file:{tmp}?mode=ro", uri=True)
            cur = conn.cursor()
            tables = [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
            print(f"\nDB: {folder} ({os.path.getsize(db)} bytes)")
            print(f"  Tables: {tables}")
            if "Activity" in tables:
                cols = [r[1] for r in cur.execute("PRAGMA table_info(Activity)").fetchall()]
                cnt = cur.execute("SELECT COUNT(*) FROM Activity").fetchone()[0]
                print(f"  Activity rows: {cnt}")
                print(f"  Cols: {cols}")
                if cnt > 0:
                    rng = cur.execute(
                        "SELECT MIN(StartTime), MAX(StartTime), MIN(LastModifiedTime), MAX(LastModifiedTime) FROM Activity"
                    ).fetchone()
                    if rng[0]:
                        print(f"  StartTime range: {datetime.datetime.fromtimestamp(rng[0])} .. {datetime.datetime.fromtimestamp(rng[1])}")
                    if rng[2]:
                        print(f"  LastModified range: {datetime.datetime.fromtimestamp(rng[2])} .. {datetime.datetime.fromtimestamp(rng[3])}")
                    types = cur.execute("SELECT ActivityType, COUNT(*) FROM Activity GROUP BY ActivityType").fetchall()
                    print(f"  ActivityTypes: {types}")
                    sample = cur.execute(
                        "SELECT AppId, ActivityType, StartTime, EndTime, Payload, GroupAppActivityId FROM Activity LIMIT 3"
                    ).fetchall()
                    for s in sample:
                        print(f"  Sample: app={str(s[0])[:80]} type={s[1]} start={s[2]} end={s[3]}")
            if "ActivityOperation" in tables:
                cnt2 = cur.execute("SELECT COUNT(*) FROM ActivityOperation").fetchone()[0]
                print(f"  ActivityOperation rows: {cnt2}")
            conn.close()
        except Exception as e:
            print(f"  Error reading {folder}: {e}")


def inspect_battery_report():
    print("\n=== BATTERY-REPORT.XML INSPECTION ===")
    path = r"c:\Users\Shahi\Desktop\Windows-Wrapped-2026\data\raw\battery-report.xml"
    if not os.path.exists(path):
        print("battery-report.xml not found")
        return
    tree = ET.parse(path)
    root = tree.getroot()
    print(f"Root: {root.tag}")
    for child in root:
        tag = child.tag.split("}")[-1]
        sub = list(child)
        print(f"  Section: {tag} (children={len(sub)})")
        if sub:
            first_tag = sub[0].tag.split("}")[-1]
            last_tag = sub[-1].tag.split("}")[-1]
            print(f"    first={first_tag} {sub[0].attrib}")
            if len(sub) > 1:
                print(f"    last={last_tag} {sub[-1].attrib}")


def inspect_userassist():
    print("\n=== USERASSIST INSPECTION ===")
    base = r"Software\Microsoft\Windows\CurrentVersion\Explorer\UserAssist"
    total_entries = 0
    total_focus_ms = 0
    items = []
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, base) as bk:
            i = 0
            while True:
                try:
                    sub_name = winreg.EnumKey(bk, i)
                    i += 1
                except OSError:
                    break
                count_path = f"{base}\\{sub_name}\\Count"
                try:
                    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, count_path) as ck:
                        j = 0
                        while True:
                            try:
                                name_rot, data, reg_type = winreg.EnumValue(ck, j)
                                j += 1
                            except OSError:
                                break
                            decoded = codecs.decode(name_rot, "rot_13")
                            total_entries += 1
                            if isinstance(data, bytes) and len(data) >= 72:
                                run_count = struct.unpack_from("<I", data, 4)[0]
                                focus_count = struct.unpack_from("<I", data, 8)[0]
                                focus_ms = struct.unpack_from("<I", data, 12)[0]
                                ft = struct.unpack_from("<Q", data, 60)[0]
                                last_dt = filetime_to_dt(ft)
                                if not decoded.startswith("UEME_"):
                                    total_focus_ms += focus_ms
                                    items.append((decoded, run_count, focus_count, focus_ms, last_dt))
                except OSError:
                    pass
    except OSError as e:
        print(f"Error: {e}")
        return

    print(f"Total UserAssist entries: {total_entries}")
    print(f"Non-UEME entries with >=72 bytes: {len(items)}")
    print(f"Total raw focus time across non-UEME entries: {total_focus_ms / 3600000:.2f} hours ({total_focus_ms} ms)")
    dated = [x[4] for x in items if x[4] is not None]
    if dated:
        print(f"Last-execution timestamp range: {min(dated)} .. {max(dated)}")
    items.sort(key=lambda x: x[3], reverse=True)
    print("\nTop 20 by UserAssist FocusTime:")
    for name, runs, fcnt, fms, ldt in items[:20]:
        hrs = fms / 3600000
        mins = (fms % 3600000) / 60000
        dt_str = ldt.strftime("%Y-%m-%d %H:%M") if ldt else "N/A"
        print(f"  {hrs:6.2f}h ({fms:10d} ms) | runs={runs:4d} | fcnt={fcnt:4d} | last={dt_str} | {name[:85]}")


if __name__ == "__main__":
    inspect_activities_cache()
    inspect_battery_report()
    inspect_userassist()
