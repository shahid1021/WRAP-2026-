import json
import subprocess
from typing import Any, Dict

from backend.config import EVENT_CACHE_PATH, YEAR

PS_EVENT_SCRIPT = r"""
$ErrorActionPreference = 'SilentlyContinue'
$start = [datetime]'2026-01-01T00:00:00'
$end   = [datetime]'2026-12-31T23:59:59'

function Safe-Count {
    param([string]$LogName, [int[]]$Ids)
    try {
        $ev = Get-WinEvent -FilterHashtable @{LogName=$LogName; Id=$Ids; StartTime=$start; EndTime=$end} -ErrorAction SilentlyContinue
        if ($null -eq $ev) { return @() }
        return @($ev)
    } catch {
        return @()
    }
}

$logRanges = @{}
foreach ($l in @(
    'System',
    'Application',
    'Microsoft-Windows-Winlogon/Operational',
    'Microsoft-Windows-WindowsUpdateClient/Operational',
    'Microsoft-Windows-Kernel-Boot/Operational',
    'Microsoft-Windows-User Profile Service/Operational'
)) {
    try {
        $info = Get-WinEvent -ListLog $l -ErrorAction Stop
        $oldest = Get-WinEvent -LogName $l -Oldest -MaxEvents 1 -ErrorAction SilentlyContinue
        $newest = Get-WinEvent -LogName $l -MaxEvents 1 -ErrorAction SilentlyContinue
        $logRanges[$l] = @{
            accessible = $true
            record_count = $info.RecordCount
            oldest = if ($oldest) { $oldest.TimeCreated.ToString('o') } else { $null }
            newest = if ($newest) { $newest.TimeCreated.ToString('o') } else { $null }
        }
    } catch {
        $logRanges[$l] = @{ accessible = $false; record_count = 0; oldest = $null; newest = $null }
    }
}

# System power / boot / shutdown / crash events
$sysStartups   = Safe-Count 'System' @(6005, 12)
$sysShutdowns  = Safe-Count 'System' @(6006, 1074)
$sysUnexpected = Safe-Count 'System' @(41, 6008)
$sysSleep      = Safe-Count 'System' @(42, 506)
$sysWake       = Safe-Count 'System' @(1, 507)
$appCrashes    = Safe-Count 'Application' @(1000)
$appHangs      = Safe-Count 'Application' @(1002)
$updates       = Safe-Count 'Microsoft-Windows-WindowsUpdateClient/Operational' @(19)
$kernelBoots   = Safe-Count 'Microsoft-Windows-Kernel-Boot/Operational' @(18, 27, 30, 153)
$profileLogons = Safe-Count 'Microsoft-Windows-User Profile Service/Operational' @(2)
$winlogonEvents = Safe-Count 'Microsoft-Windows-Winlogon/Operational' @(7001, 7002)

# Deduplicate startup events by 2-minute window (Event 12 and 6005 fire together)
$bootTimes = @($sysStartups | Sort-Object TimeCreated | ForEach-Object { $_.TimeCreated })
$dedupBoots = 0
$lastBoot = $null
foreach ($t in $bootTimes) {
    if ($null -eq $lastBoot -or ($t - $lastBoot).TotalMinutes -gt 3) {
        $dedupBoots++
        $lastBoot = $t
    }
}

# Deduplicate shutdown events by 2-minute window
$shutTimes = @($sysShutdowns | Sort-Object TimeCreated | ForEach-Object { $_.TimeCreated })
$dedupShutdowns = 0
$lastShut = $null
foreach ($t in $shutTimes) {
    if ($null -eq $lastShut -or ($t - $lastShut).TotalMinutes -gt 3) {
        $dedupShutdowns++
        $lastShut = $t
    }
}

# Deduplicate unexpected restarts (Event 41 & 6008 often fire together)
$unexpTimes = @($sysUnexpected | Sort-Object TimeCreated | ForEach-Object { $_.TimeCreated })
$dedupUnexp = 0
$lastUnexp = $null
foreach ($t in $unexpTimes) {
    if ($null -eq $lastUnexp -or ($t - $lastUnexp).TotalMinutes -gt 5) {
        $dedupUnexp++
        $lastUnexp = $t
    }
}

# Filter Kernel-Power wake events (Event ID 1 from Power-Troubleshooter)
$realWakes = @($sysWake | Where-Object { $_.ProviderName -match 'Power-Troubleshooter' -or $_.Id -eq 507 })

# Top crashing apps from Application Event 1000
$crashApps = @{}
foreach ($e in $appCrashes) {
    $msg = $e.Message
    if ($msg -match 'Faulting application name:\s*([^,\r\n]+)') {
        $an = $matches[1].Trim()
        if ($crashApps.ContainsKey($an)) { $crashApps[$an]++ } else { $crashApps[$an] = 1 }
    }
}
$topCrashes = $crashApps.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 8 | ForEach-Object {
    @{ app = $_.Key; count = $_.Value }
}

# Hourly activity distribution from Winlogon/Profile/Kernel-Boot + System events (approximate proxy only)
$hourlyProfile = New-Object 'int[]' 24
foreach ($e in $profileLogons) { $hourlyProfile[$e.TimeCreated.Hour]++ }

# Current uptime since LastBootUpTime
$os = Get-CimInstance Win32_OperatingSystem
$uptimeHours = [math]::Round(((Get-Date) - $os.LastBootUpTime).TotalHours, 2)

# Longest recorded uptime between consecutive boot (6005) and shutdown (6006)
$longestUptimeHrs = $uptimeHours
$bootList = @($sysStartups | Where-Object { $_.Id -eq 6005 } | Sort-Object TimeCreated)
$shutList = @($sysShutdowns | Where-Object { $_.Id -eq 6006 } | Sort-Object TimeCreated)
foreach ($b in $bootList) {
    $nextShut = $shutList | Where-Object { $_.TimeCreated -gt $b.TimeCreated } | Select-Object -First 1
    if ($nextShut) {
        $dur = ($nextShut.TimeCreated - $b.TimeCreated).TotalHours
        if ($dur -gt $longestUptimeHrs -and $dur -lt 720) {
            $longestUptimeHrs = [math]::Round($dur, 2)
        }
    }
}

$result = @{
    available = $true
    log_ranges = $logRanges
    startups_sys = $dedupBoots
    shutdowns_sys = $dedupShutdowns
    unexpected_restarts = $dedupUnexp
    sleep_events = $sysSleep.Count
    wake_events = $realWakes.Count
    app_crashes = $appCrashes.Count
    app_hangs = $appHangs.Count
    windows_updates = $updates.Count
    profile_logons_since_jun = $profileLogons.Count
    winlogon_sessions_recent = ($winlogonEvents | Where-Object { $_.Id -eq 7001 }).Count
    longest_uptime_hours = $longestUptimeHrs
    current_uptime_hours = $uptimeHours
    top_crashing_apps = @($topCrashes)
    hourly_logons = @($hourlyProfile)
}
$result | ConvertTo-Json -Depth 6
"""


def collect_event_logs(refresh: bool = False) -> Dict[str, Any]:
    if not refresh and EVENT_CACHE_PATH.exists():
        try:
            with open(EVENT_CACHE_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass

    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", PS_EVENT_SCRIPT],
            capture_output=True,
            text=True,
            timeout=90,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            data = json.loads(proc.stdout)
            data["source_name"] = "Windows Event Logs (System, Application, Winlogon, WindowsUpdateClient, User Profile Service)"
            data["classification"] = "Recorded"
            EVENT_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
            with open(EVENT_CACHE_PATH, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
            return data
    except Exception as e:
        return {"available": False, "reason": str(e)}

    return {"available": False, "reason": "Event log collection returned empty output"}
