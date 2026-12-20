"""Regenerate the checked-in POSIX rules from IANA TZif files."""
import json
import re
import sys
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv)>1 else '/usr/share/zoneinfo')
zones = {}
for f in sorted(root.rglob('*')):
    if not f.is_file() or f.relative_to(root).parts[0] in ('posix','right','SystemV'):
        continue
    data = f.read_bytes()
    if not data.startswith(b'TZif') or not data.endswith(b'\n'):
        continue
    rule = data.split(b'\n')[-2].decode('ascii')
    # Newlib accepts alphabetic names. Preserve offsets and DST transitions.
    rule = re.sub('<[^>]+>', lambda m:'LOC' if m.start()==0 else 'DST', rule)
    if rule and len(rule)<64:
        zones[str(f.relative_to(root))] = rule
Path(__file__).with_name('zones.json').write_text(json.dumps(zones,indent=2)+'\n')
