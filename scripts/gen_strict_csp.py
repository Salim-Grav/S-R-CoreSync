# -*- coding: utf-8 -*-
import subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
py = ROOT / ".venv" / "Scripts" / "python.exe"
out = subprocess.run([str(py), str(ROOT / "scripts" / "build_csp.py")],
                     capture_output=True, text=True, cwd=ROOT)
text = out.stdout + out.stderr
csp = None
for line in text.splitlines():
    line = line.strip()
    if line.startswith("default-src"):
        csp = line
        break
if not csp:
    print(text[-2000:])
    sys.exit("CSP line not found in build_csp output")
# تأكد: script-src بلا unsafe-inline، وstyle-src ما زالت مؤقتة
seg = csp.split(";")[1]
assert "'unsafe-inline'" not in seg, seg
(ROOT / "CSP-STRICT-VALUE.txt").write_text(csp + "\n", encoding="utf-8")
print("OK len=", len(csp))
print("script-src الآن:", seg[:140], "...")
