from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
ICONS_DIR = DATA_DIR / "icons"
TRACKER_DB_PATH = DATA_DIR / "tracker.db"
ANALYTICS_JSON_PATH = PROCESSED_DIR / "wrapped_2026.json"
BATTERY_XML_PATH = RAW_DIR / "battery-report.xml"
SRUM_CSV_PATH = RAW_DIR / "srumutil.csv"
EVENT_CACHE_PATH = RAW_DIR / "event_logs.json"

YEAR = 2026
USER_DISPLAY_NAME = "Shahid"
USER_FULL_NAME = "MUHAMMED SHAHID KP"
LOCAL_TZ_NAME = "Asia/Kolkata"

for _d in (DATA_DIR, RAW_DIR, PROCESSED_DIR, ICONS_DIR):
    _d.mkdir(parents=True, exist_ok=True)


# Known clean display names for raw Windows AUMIDs / UserAssist keys
APP_NAME_OVERRIDES = {
    "microsoft.visualstudiocode": "Visual Studio Code",
    "code.exe": "Visual Studio Code",
    "brave": "Brave Browser",
    "brave.exe": "Brave Browser",
    "brave._crx_agimnkijcamfeangaknmldooml": "YouTube (Brave App)",
    "brave._crx_mjoklplbddpnokjaffbmgbkkgg": "Brave Web App (mjoklplbdd)",
    "brave._crx_hkpflgdbjjjlkafdepmbglkagc": "Brave Web App (hkpflgdbjj)",
    "openai.chatgpt-desktop_2p2nqsd0c76g0!chatgpt": "ChatGPT Desktop",
    "5319275a.whatsappdesktop_cv1g1gvanyjgm!app": "WhatsApp Desktop",
    "microsoft.sechealthui_8wekyb3d8bbwe!sechealthui": "Windows Security",
    "microsoft.windows.explorer": "File Explorer",
    "explorer.exe": "File Explorer",
    "microsoftwindows.client.cbs_cw5n1h2txyewy!cortanaui": "Windows Search",
    "microsoft.lockapp_cw5n1h2txyewy!windowsdefaultlockscreen": "Windows Lock Screen",
    "microsoft.windowsterminal_8wekyb3d8bbwe!app": "Windows Terminal",
    "chrome.userdata.profile6": "Google Chrome (Profile 6)",
    "chrome": "Google Chrome",
    "chrome.exe": "Google Chrome",
    "msedge": "Microsoft Edge",
    "msedge.exe": "Microsoft Edge",
    "antigravity": "Antigravity",
    "antigravity.exe": "Antigravity",
    "3utools.exe": "3uTools",
    "7zfm.exe": "7-Zip File Manager",
    "7zg.exe": "7-Zip Extractor",
    "powershell.exe": "Windows PowerShell",
    "cmd.exe": "Command Prompt",
    "samflash.exe": "SamFlash",
    "samfwfrptool.exe": "SamFw FRP Tool",
    "android studio": "Android Studio",
    "studio64.exe": "Android Studio",
    "spotify.exe": "Spotify",
    "discord.exe": "Discord",
    "telegram.exe": "Telegram",
    "notion.exe": "Notion",
    "figma.exe": "Figma",
    "vlc.exe": "VLC Media Player",
    "notepad.exe": "Notepad",
    "windowsterminal.exe": "Windows Terminal",
    "git.exe": "Git",
    "python.exe": "Python",
    "node.exe": "Node.js",
}


CATEGORY_KEYWORDS = {
    "Development": [
        "visual studio code", "vs code", "vscode", "code.exe", "antigravity",
        "android studio", "studio64", "pycharm", "intellij", "webstorm",
        "windows terminal", "windowsterminal", "powershell", "cmd.exe",
        "git", "github", "docker", "postman", "python", "node.js", "wsl",
        "cursor", "windsurf", "neovim", "vim", "sublime", "jupyter",
    ],
    "Communication": [
        "whatsapp", "telegram", "discord", "slack", "teams", "zoom",
        "outlook", "mail", "thunderbird", "skype", "signal", "meet",
    ],
    "Browsing": [
        "brave browser", "brave web app", "google chrome", "chrome",
        "microsoft edge", "edge", "firefox", "opera", "arc", "browser",
    ],
    "Entertainment": [
        "youtube", "netflix", "spotify", "vlc", "prime video", "hotstar",
        "disney", "music", "media player", "movies", "twitch", "plex",
        "mpv", "potplayer", "cinema",
    ],
    "Gaming": [
        "steam", "epic games", "valorant", "riot", "minecraft", "roblox",
        "gta", "counter-strike", "cs2", "fortnite", "xbox", "ea app",
        "ubisoft", "battle.net", "genshin", "pubg", "fifa", "game",
    ],
    "Creative": [
        "photoshop", "illustrator", "premiere", "after effects", "figma",
        "canva", "blender", "davinci", "audacity", "obs", "gimp", "inkscape",
        "lightroom", "capcut", "filmora", "paint",
    ],
    "Productivity": [
        "chatgpt", "claude", "gemini", "notion", "obsidian", "word",
        "excel", "powerpoint", "onenote", "acrobat", "pdf", "libreoffice",
        "office", "docs", "sheets", "slides", "todoist", "calendar",
        "notepad", "sticky notes", "calculator", "copilot",
    ],
    "Utilities": [
        "file explorer", "windows security", "7-zip", "winrar", "3utools",
        "settings", "task manager", "control panel", "device manager",
        "windows search", "lock screen", "samflash", "samfw", "gsmprime",
        "odin", "adb", "fastboot", "rufus", "everything", "powertoys",
        "prokzult", "updater", "installer", "snipping",
    ],
}


def categorize_app(name: str, raw_id: str = "") -> str:
    hay = f"{name} {raw_id}".lower()
    # Specific check for YouTube PWA before generic "brave"
    if "youtube" in hay or "agimnkijcamfeangaknmldooml" in hay:
        return "Entertainment"
    for cat, words in CATEGORY_KEYWORDS.items():
        for w in words:
            if w in hay:
                return cat
    return "Others"
