#!/usr/bin/env python3
"""Sets your site address and name in every page, and can switch the fonts to self-hosted.

Run from the folder that holds index.html:

  python3 tools/set-site.py --url https://yourname.github.io/gym-site/ --name "Campus Iron Gym"
  python3 tools/set-site.py --self-host-fonts        (after putting the font files in fonts/)

You can run it more than once. Needs only Python 3, no installs.
"""
import argparse, glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = glob.glob(os.path.join(ROOT, "*.html")) + [os.path.join(ROOT, n) for n in ("manifest.webmanifest", "robots.txt", "sitemap.xml")]
MARK = os.path.join(ROOT, ".site-settings")  # remembers the last values so a second run can replace them

def read_marks():
    d = {"url": "https://YOUR-USERNAME.github.io/gym-site/", "name": "College Gym"}
    if os.path.exists(MARK):
        for line in open(MARK, encoding="utf-8").read().splitlines():
            if "=" in line:
                k, v = line.split("=", 1); d[k] = v
    return d

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url"); ap.add_argument("--name"); ap.add_argument("--self-host-fonts", action="store_true")
    a = ap.parse_args()
    if not (a.url or a.name or a.self_host_fonts):
        ap.print_help(); return 1
    cur = read_marks()
    new = dict(cur)
    if a.url:
        if not re.match(r"^https://[^\s\"'<>]+/$", a.url):
            sys.exit("The address must start with https:// and end with a slash, like https://yourname.github.io/gym-site/")
        new["url"] = a.url
    if a.name:
        if re.search(r'[<>"&]', a.name):
            sys.exit('Please leave out the characters < > " & in the name.')
        new["name"] = a.name.strip()
    for f in FILES:
        if not os.path.exists(f): continue
        t = open(f, encoding="utf-8").read(); o = t
        t = t.replace(cur["url"], new["url"])
        if cur["name"] != new["name"]:
            t = t.replace(cur["name"], new["name"])
        if a.self_host_fonts and f.endswith(".html"):
            t = re.sub(r"<!-- fonts:start -->.*?<!-- fonts:end -->",
                       '<!-- fonts:start -->\n<link rel="stylesheet" href="css/fonts-selfhosted.css">\n<!-- fonts:end -->', t, flags=re.S)
            t = re.sub(r"\s*<li data-google-fonts-note>.*?</li>", "", t, flags=re.S)
        if t != o:
            open(f, "w", encoding="utf-8").write(t)
    open(MARK, "w", encoding="utf-8").write("url=%s\nname=%s\n" % (new["url"], new["name"]))
    if a.self_host_fonts:
        need = ["BigShouldersDisplay.ttf", "Hind-Regular.ttf", "Hind-Medium.ttf", "Hind-SemiBold.ttf", "Hind-Bold.ttf"]
        miss = [n for n in need if not os.path.exists(os.path.join(ROOT, "fonts", n))]
        if miss: print("Warning: these font files are not in fonts/ yet:", ", ".join(miss))
    print("Done. Address:", new["url"], "| Name:", new["name"])
    return 0

if __name__ == "__main__":
    sys.exit(main())
