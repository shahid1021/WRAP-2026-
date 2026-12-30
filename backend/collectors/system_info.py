import datetime
import json
import os
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List

from backend.config import YEAR


def collect_system_info() -> Dict[str, Any]:
    drives: List[Dict[str, Any]] = []
    for letter in "CDEFGH":
        root = f"{letter}:\\"
        if os.path.exists(root):
            try:
                usage = shutil.disk_usage(root)
                drives.append({
                    "drive": f"{letter}:",
                    "total_gb": round(usage.total / (1024 ** 3), 2),
                    "used_gb": round(usage.used / (1024 ** 3), 2),
                    "free_gb": round(usage.free / (1024 ** 3), 2),
                    "used_percent": round((usage.used / usage.total) * 100, 1) if usage.total else 0.0,
                })
            except Exception:
                pass

    # Downloads folder stats (metadata only — never reads file contents!)
    dl_path = Path(os.path.expandvars(r"%USERPROFILE%\Downloads"))
    dl_total_files = 0
    dl_2026_files = 0
    dl_total_bytes = 0
    dl_ext_counts: Dict[str, int] = {}
    if dl_path.exists():
        for root, _, files in os.walk(dl_path):
            for fname in files:
                fpath = os.path.join(root, fname)
                try:
                    st = os.stat(fpath)
                    dl_total_files += 1
                    dl_total_bytes += st.st_size
                    mtime = datetime.datetime.fromtimestamp(st.st_mtime)
                    if mtime.year == YEAR:
                        dl_2026_files += 1
                    ext = os.path.splitext(fname)[1].lower() or "(no ext)"
                    dl_ext_counts[ext] = dl_ext_counts.get(ext, 0) + 1
                except Exception:
                    pass

    top_exts = sorted(dl_ext_counts.items(), key=lambda x: x[1], reverse=True)[:8]

    # WER & CrashDumps counts (filenames/counts only, no dump contents read)
    crash_dump_count = 0
    cd_dir = Path(os.path.expandvars(r"%LOCALAPPDATA%\CrashDumps"))
    if cd_dir.exists():
        crash_dump_count = len([p for p in cd_dir.iterdir() if p.is_file()])

    wer_count = 0
    wer_dir = Path(r"C:\ProgramData\Microsoft\Windows\WER\ReportArchive")
    if wer_dir.exists():
        try:
            wer_count = len(list(wer_dir.iterdir()))
        except Exception:
            wer_count = 0

    # OS & Hardware via PowerShell CIM (single quick call)
    hw_info: Dict[str, Any] = {}
    try:
        ps = (
            "$os = Get-CimInstance Win32_OperatingSystem; "
            "$cs = Get-CimInstance Win32_ComputerSystem; "
            "$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1; "
            "@{caption=$os.Caption; version=$os.Version; build=$os.BuildNumber; "
            "install_date=$os.InstallDate.ToString('o'); last_boot=$os.LastBootUpTime.ToString('o'); "
            "manufacturer=$cs.Manufacturer; model=$cs.Model; "
            "ram_gb=[math]::Round($cs.TotalPhysicalMemory/1GB,1); "
            "cpu=$cpu.Name.Trim()} | ConvertTo-Json"
        )
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps],
            capture_output=True,
            text=True,
            timeout=15,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            hw_info = json.loads(proc.stdout)
    except Exception:
        pass

    return {
        "available": True,
        "hardware": hw_info,
        "drives": drives,
        "downloads": {
            "total_files": dl_total_files,
            "files_2026": dl_2026_files,
            "total_gb": round(dl_total_bytes / (1024 ** 3), 2),
            "top_extensions": [{"ext": k, "count": v} for k, v in top_exts],
        },
        "crash_dumps_local": crash_dump_count,
        "wer_report_archive_count": wer_count,
    }
