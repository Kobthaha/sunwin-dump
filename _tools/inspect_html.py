import re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
p = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\index.html"
t = open(p, encoding="utf-8", errors="replace").read()
print("LEN", len(t))
print(t[:700])
print("---REFS---")
for x in sorted(set(re.findall(r'(?:src|href)=["\']([^"\']+)', t))):
    print(x)
print("---SYSTEM.IMPORT---")
for x in re.findall(r'System\.import\(\s*["\']([^"\']+)', t):
    print(x)
