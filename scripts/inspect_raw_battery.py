import re
import xml.etree.ElementTree as ET


def pd(s):
    if not s:
        return 0
    m = re.match(r"P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", s)
    if not m:
        return 0
    d, h, mi, se = [int(x) if x else 0 for x in m.groups()]
    return d * 86400 + h * 3600 + mi * 60 + se


root = ET.parse("data/raw/battery-report.xml").getroot()
ns = {"b": "http://schemas.microsoft.com/battery/2012"}
for i, h in enumerate(root.findall(".//b:History/b:HistoryEntry", ns)):
    a = h.attrib
    ac = pd(a.get("ActiveAcTime")) / 3600
    dc = pd(a.get("ActiveDcTime")) / 3600
    print(f"{i:2d}: {a['LocalStartDate'][:16]} -> {a['LocalEndDate'][:16]} | AC={ac:6.2f}h DC={dc:5.2f}h TOT={ac+dc:6.2f}h | Cyc={a.get('CycleCount')}")
