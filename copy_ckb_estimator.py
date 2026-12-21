from pathlib import Path

src = Path("K:/I-Ai/App/S&R CoreSync/Project/estimator.html")
dst = Path("K:/I-Ai/App/S&R CoreSync/Project/ckb/estimator.html")
content = src.read_text(encoding="utf-8", errors="replace")
content = content.replace('<html lang="ar" dir="rtl"', '<html lang="ckb" dir="rtl"', 1)
dst.write_text(content, encoding="utf-8")
print("✅ تم نسخ estimator.html إلى ckb/ مع lang=\"ckb\" dir=\"rtl\"")
