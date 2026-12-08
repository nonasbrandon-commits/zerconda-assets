#!/usr/bin/env python3
"""Build world-v5-upgrade/about.html: what Zerconda is, then every credit.

Credits come from two places so nothing is missed:
  1. the licence data Sketchfab and other tools embed in each .glb (asset.extras / asset.copyright)
  2. every credit, attribution, source and licence text file in the repository
Run from the repository root:  python3 tools/build_about.py
"""
import glob, html, json, os, re, struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "about.html")
os.chdir(ROOT)

def glb_asset(path):
    try:
        with open(path, "rb") as f:
            head = f.read(20)
            if head[:4] != b"glTF": return None
            n = struct.unpack("<I", head[12:16])[0]
            return json.loads(f.read(n)).get("asset", {})
    except Exception:
        return None

def skip(path):
    base = os.path.basename(path)
    return base.startswith("zz-") or "/node_modules/" in path

# 1. models with embedded licence data
models = {}
for path in sorted(glob.glob("**/*.glb", recursive=True)):
    if skip(path): continue
    a = glb_asset(path)
    if not a: continue
    ex = a.get("extras") or {}
    key = ex.get("source") or a.get("copyright") or ""
    if not key or "kblood/CharacterCreator" in key: continue  # generated CC0 bodies, credited below
    m = models.setdefault(key, {"title": ex.get("title", ""), "author": ex.get("author", ""),
                                "license": ex.get("license", ""), "source": ex.get("source", ""),
                                "note": "" if ex.get("source") else a.get("copyright", ""), "files": []})
    m["files"].append(os.path.basename(path))

def link(text):
    """Escape text and turn bare URLs and [text](url) into links."""
    out, pos = [], 0
    for mt in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+)\)|(https?://[^\s<>\")]+[^\s<>\").,;])", text):
        out.append(html.escape(text[pos:mt.start()]))
        label, url = (mt.group(1), mt.group(2)) if mt.group(2) else (mt.group(3), mt.group(3))
        out.append(f'<a href="{html.escape(url)}" target="_blank" rel="noopener">{html.escape(label)}</a>')
        pos = mt.end()
    out.append(html.escape(text[pos:]))
    s = "".join(out)
    return re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s).replace("`", "")

def author_link(author):
    mt = re.match(r"\s*(.*?)\s*\((https?://[^)]+)\)\s*$", author or "")
    if mt: return f'<a href="{html.escape(mt.group(2))}" target="_blank" rel="noopener">{html.escape(mt.group(1))}</a>'
    return html.escape(author or "")

def licence_label(lic):
    mt = re.match(r"\s*([^()]+?)\s*\((https?://[^)]+)\)", lic or "")
    if mt: return f'<a href="{html.escape(mt.group(2))}" target="_blank" rel="noopener">{html.escape(mt.group(1))}</a>'
    return link(lic or "")

rows = []
for m in sorted(models.values(), key=lambda m: (m["title"] or m["note"]).lower()):
    if m["source"]:
        name = m["title"]
        if not name:
            slug = m["source"].rstrip("/").split("/")[-1]
            slug = re.sub(r"-[0-9a-f]{32}$", "", slug)
            name = "MakeHuman base body (CharacterCreator baseline)" if "makehuman" in (m["source"] + m["license"]).lower() else slug.replace("-", " ").replace("_", " ").title()
        title = f'<a href="{html.escape(m["source"])}" target="_blank" rel="noopener">{html.escape(name)}</a>'
        rows.append(f"<tr><td>{title}</td><td>{author_link(m['author'])}</td><td>{licence_label(m['license'])}</td></tr>")
    else:
        rows.append(f'<tr><td colspan="3">{link(m["note"])}</td></tr>')

# 2. credit and licence files
pattern = re.compile(r"(CREDIT|ATTRIBUTION|SOURCE|LICENSE|LICENCE)", re.I)
files = [p for p in sorted(glob.glob("**/*.md", recursive=True) + glob.glob("**/*.txt", recursive=True))
         if pattern.search(os.path.basename(p)) and not skip(p) and not p.startswith("tools/")]

def file_section(path):
    text = open(path, encoding="utf-8", errors="replace").read().strip()
    long_licence = re.search(r"LICEN[SC]E", os.path.basename(path), re.I) and len(text) > 1500
    paras = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    body = []
    for p in paras:
        lines = [l.rstrip() for l in p.splitlines()]
        if lines and lines[0].startswith("#"):
            body.append(f"<h4>{link(lines[0].lstrip('# '))}</h4>")
            lines = lines[1:]
        items = [l for l in lines if re.match(r"\s*[-*] ", l)]
        if lines and len(items) == len(lines):
            body.append("<ul>" + "".join(f"<li>{link(re.sub(r'^\s*[-*] ', '', l))}</li>" for l in lines) + "</ul>")
        elif lines:
            body.append(f"<p>{'<br>'.join(link(l) for l in lines)}</p>")
    name = html.escape(path)
    inner = "".join(body)
    if long_licence:
        return f'<details class="file"><summary>{name} <span class="muted">(full licence text)</span></summary>{inner}</details>'
    return f'<section class="file"><h3>{name}</h3>{inner}</section>'

sections = "\n".join(file_section(p) for p in files)

page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>About Zerconda</title>
<style>
:root{{--bg:#0b1524;--panel:#111e33;--line:#24365a;--text:#e9eef7;--muted:#9fb0c8;--blue:#3d8bff;--gold:#e8b84a}}
*{{box-sizing:border-box}}
body{{margin:0;background:radial-gradient(1200px 600px at 70% -10%,#1c3a6b 0,transparent 60%),var(--bg);color:var(--text);
 font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}}
a{{color:#8fbaff}} a:hover{{color:#fff}}
header{{display:flex;align-items:center;justify-content:space-between;padding:18px 28px;border-bottom:1px solid var(--line)}}
header .brand{{font:800 22px system-ui,sans-serif;letter-spacing:.09em;color:#f3f1e7;text-decoration:none}}
header nav a{{margin-left:20px;color:var(--muted);text-decoration:none;font-weight:600}}
header nav a:hover{{color:#fff}}
main{{max-width:980px;margin:0 auto;padding:40px 24px 80px}}
h1{{font-family:Georgia,"Times New Roman",serif;font-variant:small-caps;font-size:46px;line-height:1.1;margin:0 0 8px}}
h1 span{{color:var(--blue)}}
.lead{{font-size:20px;color:var(--muted);margin:0 0 32px}}
h2{{font-family:Georgia,"Times New Roman",serif;font-variant:small-caps;font-size:30px;margin:56px 0 12px;border-bottom:2px solid var(--gold);padding-bottom:6px;display:inline-block}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:20px 0}}
.card{{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:16px}}
.card b{{display:block;color:#fff;margin-bottom:4px}}
.card p{{margin:0;color:var(--muted);font-size:15px}}
table{{width:100%;border-collapse:collapse;font-size:15px;margin:12px 0}}
th,td{{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}}
th{{color:var(--gold);font-weight:700}}
.file{{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px 18px;margin:12px 0;font-size:14px;overflow-wrap:anywhere}}
.file h3{{font-size:14px;margin:0 0 6px;color:var(--gold);font-family:ui-monospace,Menlo,monospace}}
.file h4{{margin:10px 0 4px;font-size:15px}}
.file p,.file ul{{margin:6px 0;color:#cfd8e6}}
details.file summary{{cursor:pointer;color:var(--gold);font-family:ui-monospace,Menlo,monospace}}
.muted{{color:var(--muted)}}
a.play{{display:inline-block;padding:11px 20px;border-radius:8px;background:var(--gold);color:#1b1407;font-weight:800;text-decoration:none}}
footer{{border-top:1px solid var(--line);padding:22px 28px;color:var(--muted);font-size:14px;text-align:center}}
</style></head>
<body>
<header><a class="brand" href="./">ZERCONDA</a>
<nav><a href="./">Home</a><a href="#explore">Explore</a><a href="#community">Community</a><a href="#help">Help</a><a href="#credits">Credits</a><a href="https://nonasbrandon-commits.github.io/zerconda-assets/world-v5-upgrade/index.html?avatars=shared">Play</a></nav></header>
<main>
<section id="about">
<h1>About <span>Zerconda</span></h1>
<p class="lead">The virtual world and game of survival.</p>
<p>Zerconda is a living city you explore with your own character. Build a home and make it yours, explore every corner of the world,
choose the life you want to lead, and complete objectives to earn and spend Zer Bucks as you go.</p>
<div class="grid">
 <div class="card"><b>Make your Zercondian</b><p>Choose from 30 starting characters, then change hair, skin, eyes, facial hair and clothes in your profile.</p></div>
 <div class="card"><b>Meet new people</b><p>Town Plaza, Club Zerconda, the pier and the boardwalk are always busy with residents and visitors.</p></div>
 <div class="card"><b>Find a home</b><p>Start in an apartment, then look at homes across town and customise the one you choose.</p></div>
 <div class="card"><b>Get around</b><p>Walk or run, hire a scooter, or call a Z Cab to take you across the city.</p></div>
 <div class="card"><b>Things to do</b><p>Bowling, darts, the carnival, the skate park, fishing, golf and the view from the top of the Z-View needle.</p></div>
 <div class="card"><b>Earn &amp; spend Zer Bucks</b><p>Pick up rewards as you play and spend them on clothes, items and your home.</p></div>
</div>
</section>

<section id="explore">
<h2>Explore</h2>
<p>A whole city to walk, ride and drive through, from Town Plaza and the Z-View needle to the pier, the woods and the airfield.</p>
<div class="grid">
 <div class="card"><b>Town Plaza &amp; Z-View</b><p>Start at the fountain, then ride the elevator to the top of the Z-View needle for the view over the city and mountains.</p></div>
 <div class="card"><b>Beach, pier &amp; boardwalk</b><p>Rent a scooter, take a watercraft out from the pier or just walk the boardwalk.</p></div>
 <div class="card"><b>Neighbourhoods</b><p>Apartments, family homes and estates, each with its own streets, yards and neighbours.</p></div>
 <div class="card"><b>Out of town</b><p>Forest trails, the campground, the airfield and more beyond the city limits.</p></div>
</div>
</section>
<section id="community">
<h2>Community</h2>
<p>Zerconda is about the people in it. Make your character, meet residents and other players, and spend time together.</p>
<div class="grid">
 <div class="card"><b>Make your Zercondian</b><p>Pick from 30 starting characters and change hair, skin, eyes, facial hair and clothes whenever you like.</p></div>
 <div class="card"><b>Club Zerconda</b><p>Music, lights and a dance floor for nights out.</p></div>
 <div class="card"><b>Games together</b><p>Bowling at Luxe Lanes, darts, the carnival, the skate park and the golf club.</p></div>
</div>
</section>
<section id="rewards">
<h2>Rewards</h2>
<p>Earn Zer Bucks as you play: complete objectives, try the activities around town and keep coming back.</p>
<div class="grid">
 <div class="card"><b>Objectives</b><p>Goals around the city that pay out as you complete them.</p></div>
 <div class="card"><b>Activities</b><p>Bowling, fishing, darts and more, each with its own bests to beat.</p></div>
</div>
</section>
<section id="store">
<h2>Store</h2>
<p>Spend Zer Bucks on what makes your Zercondian yours.</p>
<div class="grid">
 <div class="card"><b>Clothing &amp; style</b><p>New looks at Thread &amp; Coast, cuts at Z Style Cuts and ink at Z Tattoo.</p></div>
 <div class="card"><b>Homes</b><p>Move up from your first apartment to a house you can make your own.</p></div>
 <div class="card"><b>Vehicles</b><p>From rental scooters to the dealership showroom.</p></div>
</div>
</section>
<section id="help">
<h2>Help</h2>
<p>Walk with W A S D or the left stick, look around with the mouse or right stick, and use the on-screen buttons for doors, rides and activities. Controller and mouse guides are in the game’s lower-left corner.</p>
<p><a class="play" href="https://nonasbrandon-commits.github.io/zerconda-assets/world-v5-upgrade/index.html?avatars=shared">Play Zerconda</a></p>
</section>

<section id="credits">
<h2>Credits</h2>
<p>Zerconda is built with help from many artists who share their work. Thank you to every one of them.
Assets marked CC0 are public domain; CC BY and similar licences ask for the credit below, which we give gladly.
Models listed here were adapted for the game (simplified, rigged, refitted or retextured) unless noted otherwise.</p>

<h3>3D models</h3>
<table><thead><tr><th>Model</th><th>Creator</th><th>Licence</th></tr></thead><tbody>
{''.join(rows)}
</tbody></table>

<h3>Characters, clothing and hair</h3>
<p>The shared player bodies are built from the MakeHuman base mesh, targets and rig (MakeHuman community, CC0 1.0) with
the MPFB tools, and from character files generated by <a href="https://github.com/kblood/CharacterCreator" target="_blank" rel="noopener">CharacterCreator</a>
by Kasper Olesen (generated files released as CC0 1.0).</p>

<h3>Full credit and licence notes</h3>
{sections}
</section>
</main>
<footer>© <span id="year">2026</span> Zerconda. Third-party assets remain the property of their creators and are used under the licences listed above.</footer>
<script>document.getElementById("year").textContent=new Date().getFullYear();</script>
</body></html>
"""
open(OUT, "w", encoding="utf-8").write(page)
print("wrote", OUT, len(rows), "models,", len(files), "credit files")
