#!/usr/bin/env python3
"""Write every page of the site from content/ (the facts) and tools/pages/pages/ (the layout).

    python3 tools/pages/build.py

The CV is made from the same facts by tools/cv/build.py.

Each page starts with a few "name: value" lines, then a blank line, then the page itself. {{name}} is replaced by a
value from the page, or by one of the lists made below. Plain Python 3.11 or newer, nothing to install.
"""
import datetime
import gzip
import hashlib
import html
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import facts

ROOT = HERE.parent.parent
SITE = ROOT / "site"
NAV = [("/", "Home"), ("/projects/", "Projects"), ("/achievements/", "Achievements"), ("/about/", "About"), ("/cv/", "CV"), ("/contact/", "Contact")]
WHERE = {
    "home": "index.html", "projects": "projects/index.html", "talatna": "projects/talatna/index.html", "achievements": "achievements/index.html",
    "about": "about/index.html", "cv": "cv/index.html", "contact": "contact/index.html", "credits": "credits/index.html", "404": "404.html",
}
KINDS = ["competition", "certificate", "program", "school"]
# The departures board that closes Home. Each destination, what's there, its name in Arabic, and stops worth knowing about.
BOARD = [
    ("/projects/", "Projects", "المشاريع", "Software, data, AI and custom hardware",
     [("Talatna’s live demo", "/projects/talatna/#try"), ("Mizan", "/projects/#mizan"), ("JARVIS", "/projects/#jarvis"), ("Fabrication", "/projects/#prints")]),
    ("/achievements/", "Achievements", "الإنجازات", "Olympiads, certificates and academic awards",
     [("Certificate wall", "/achievements/#wall"), ("Competitions", "/achievements/#competitions"), ("Mawhiba", "/achievements/#programs")]),
    ("/about/", "About", "عني", "My story, from Halifax to Saudi Arabia",
     [("Leading the study network", "/about/#community"), ("Skills", "/about/#skills"), ("CV", "/cv/")]),
    ("/contact/", "Contact", "تواصل", "The best ways to reach me", []),
]


known = facts.load()
person, activities = known["person"], known["activities"]
# Some records are for the CV only.
projects, entries = ([i for i in known[k] if i.get("site", True)] for k in ("projects", "entries"))


def check():
    """Stop before writing anything that isn't ready."""
    wrong, seen = [], set()
    for item in projects + entries:
        name = item.get("id", "?")
        if name in seen:
            wrong.append(f"{name}: used twice")
        seen.add(name)
        wrong += [f"{name}: needs {k}" for k in ("name", "when", "line", "source") if not item.get(k)]
    for e in entries:
        if e["kind"] not in KINDS:
            wrong.append(f"{e['id']}: kind should be one of {', '.join(KINDS)}")
        if "proof" in e:
            image = SITE / "proof" / e["proof"]["image"]
            if image.exists() != small(image).exists():
                wrong.append(f"{e['id']}: expected both certificate sizes or neither")
            if not e["proof"].get("alt"):
                wrong.append(f"{e['id']}: describe the certificate in alt")
    if wrong:
        raise SystemExit("\n".join(wrong))


def small(image):
    return image.with_name(f"{image.stem}-small{image.suffix}")


def anchors(pairs, first="solid"):
    return "".join(f'<a class="{first if k == 0 else "plain"}" href="{to}">{name}</a> ' for k, (name, to) in enumerate(pairs)).strip()


def paragraphs(lines):
    return "".join(f"<p>{t}</p>" for t in lines)


# ---------- Lists the pages can ask for ----------
# Where the 3D medal hangs. stage.js finds it by data-object.
HANGING = ('<div class="hanging"><button class="slot medal" type="button" data-object="medal" data-pose="hang" data-act="turn" data-tip="Give it a spin">Spin the ATHKA 2024 medal</button>'
           '<p class="fine">My ATHKA medal, modeled from photos of the real one.</p></div>')


def entry(e):
    """One line you can read at a glance. It opens if there's more to say."""
    head = f'<span class="when">{e["when"]}</span><h3>{e["name"]}<small>{e.get("result", "")}</small></h3><span class="line">{e["line"]}</span>'
    more = paragraphs(e.get("more", []))
    if "links" in e:
        more += f'<p class="go">{anchors(e["links"], "plain")}</p>'
    if "proof" in e and (SITE / "proof" / e["proof"]["image"]).exists():
        p = e["proof"]
        w, h = p["size"]
        thumb = small(pathlib.Path(p["image"])).name
        more += (f'<figure class="proof"><a href="/proof/{p["image"]}" data-proof data-w="{w}" data-h="{h}"><img src="/proof/{thumb}" width="560" height="{round(560 * h / w)}" loading="lazy" alt="{html.escape(p["alt"])}">'
                 f'<span>Look closer</span></a><figcaption>{p.get("note", "")}</figcaption></figure>')
    if not more:
        return f'<li class="entry" id="{e["id"]}"><div class="head">{head}</div></li>'
    org = f'<p class="org">{e["org"]}</p>'
    return f'<li class="entry" id="{e["id"]}"><details><summary class="head">{head}</summary><div class="more">{org}{more}</div></details></li>'


def wall():
    """Every certificate in a frame, in the order given by wall in the TOML."""
    out = []
    for e in sorted((e for e in entries if "wall" in e), key=lambda e: e["wall"]):
        p = e["proof"]
        w, h = p["size"]
        orientation = ' class="portrait"' if h > w else ''
        if not (SITE / "proof" / p["image"]).exists():
            # Keep the wall functional in a clone without distributing documents.
            out.append(f'<li{orientation}><a class="frame year" href="#{e["id"]}" aria-label="Read about {html.escape(e["name"])}">{e["year"]}</a>'
                       f'<p><b>{e["name"]}</b> <span>{e.get("result", "")}</span></p></li>')
            continue
        out.append(f'<li{orientation}><a class="frame" href="/proof/{p["image"]}" data-proof data-w="{w}" data-h="{h}"><img src="/proof/{small(pathlib.Path(p["image"])).name}" width="560" height="{round(560 * h / w)}" alt="{html.escape(p["alt"])}"></a>'
                   f'<p><b>{e["name"]}</b> <span>{e.get("result", "")}</span></p></li>')
    return '<ul class="frames">\n    ' + "\n    ".join(out) + "\n  </ul>"


def entry_list(kind):
    return '<ul class="entries">\n    ' + "\n    ".join(entry(e) for e in entries if e["kind"] == kind) + "\n  </ul>"


def home_awards():
    """The result comes first, then where it was earned."""
    out = [f'<li><a href="/achievements/#{e["id"]}"><b>{e.get("home_title", e["name"])}</b><span>{e.get("home_line", e["line"])}</span><span class="when">{e["when"]}</span></a></li>' for e in sorted((e for e in entries if "home" in e), key=lambda e: e["home"])]
    return '<ul class="years">\n    ' + "\n    ".join(out) + "\n  </ul>"


def project_list():
    out = []
    for p in projects:
        icon = f'<img src="{p["icon"]}" alt="" width="96" height="96">' if "icon" in p else ""
        name = f'<a href="{p["href"]}">{p["name"]}</a>' if "href" in p else p["name"]
        go = f'<p class="go">{anchors(p["links"])}</p>' if "links" in p else ""
        more = f'<details class="extra"><summary>{p["more_title"]}</summary><div>{paragraphs(p["more"])}</div></details>' if "more" in p else ""
        out.append(f'<article class="project" id="{p["id"]}">\n    <header>{icon}<h2>{name}</h2><p class="role"><span class="when">{p["when"]}</span> {p["role"]}</p></header>\n'
                   f'    <div><p class="lead">{p["line"]}</p>{paragraphs(p["body"])}{more}{go}</div>\n  </article>')
    return "\n  ".join(out)


def jobs():
    return '<ul class="rows">\n    ' + "\n    ".join(f"<li><b>{a}</b><span>{b}</span></li>" for a, b in activities["community"]["jobs"]) + "\n  </ul>"


def skills():
    return '<dl class="skills">\n    ' + "\n    ".join(f"<div><dt>{s['name']}</dt><dd>{s['text']}</dd></div>" for s in person["skill"]) + "\n  </dl>"


def board():
    """Real links in real text. living.js turns the names into flaps."""
    out = []
    for k, (to, name, arabic, what, stops) in enumerate(BOARD):
        links_to = " ".join(f'<a href="{t}">{n}</a>' for n, t in stops)
        via = f'<p class="via"><span>Via</span> {links_to}</p>' if stops else ""
        out.append(f'<li><a class="to" href="{to}"><i class="gate" aria-hidden="true">{k + 1}</i><b data-flap>{name}</b><span class="ar" lang="ar" dir="rtl" aria-hidden="true">{arabic}</span><span class="what">{what}</span></a>{via}</li>')
    return '<ul class="rows-of">\n      ' + "\n      ".join(out) + "\n    </ul>"


def onward(text):
    """The way to the next page, at the end of each one: "/achievements/ Achievements | one line about it"."""
    if not text:
        return ""
    to, rest = text.split(" ", 1)
    name, line = rest.split(" | ")
    return f'<section class="wrap onward">\n  <a href="{to}"><span class="when">Next stop</span><b>{name}</b><span>{line}</span></a>\n</section>'


def cv():
    """The finished CV: tools/cv/build.py makes it and notes what it made."""
    made = json.loads((ROOT / "tools" / "cv" / "made.json").read_text())
    n, day = made["pages"], datetime.date.fromisoformat(made["date"])
    sheets = "".join(f'<li><a href="/cv/Yusof-Jalal-CV.pdf" aria-label="Open the CV, page {k}"><img src="/cv/page-{k}.svg" width="595" height="842" alt="Page {k} of the CV. The PDF has the same words as text."></a></li>' for k in range(1, n + 1))
    actions = ('<p class="go"><a class="solid" href="/cv/Yusof-Jalal-CV.pdf">View local sample CV</a></p>'
               f'<p class="fine">Local build with sample contact and school details. <a href="{person["site"]}/cv/">Open the live CV</a></p>')
    if not (SITE / "cv" / "Yusof-Jalal-CV.pdf").exists():
        sheets = ""
        actions = f'<p class="go"><a class="solid" href="{person["site"]}/cv/">View CV on the live site</a></p>'
    return {"cv-actions": actions, "cv-sheets": f'<ul class="sheets">{sheets}</ul>' if sheets else "", "cv-length": ["one page", "two pages", "three pages"][n - 1], "cv-size": f'{made["bytes"] / 1000:.0f} KB', "cv-date": f"{day.day} {day:%B %Y}"}


def lists():
    c = activities["community"]
    talatna = next(p for p in projects if p["id"] == "talatna")
    return {
        **{f"talatna-{key}": value for key, value in talatna["facts"].items()},
        **{f"entries:{k}": entry_list(k) for k in KINDS}, "home-awards": home_awards(), "board": board(), "wall": wall(), "medal": HANGING, "project-list": project_list(), "jobs": jobs(), "skills": skills(),
        **cv(), "name": person["name"], "site": person["site"], "email": person["email"], "github": person["github"], "linkedin": person["linkedin"], "name-ar": person["name_ar"], "lead": person["lead"], "members": str(c["members"]), "community-note": c["note"], "community-line": c["line"], "community-about": c["about"], "community-name": c["name"], "community-role": c["role"], "community-when": c["when"],
    }


# ---------- Pages ----------
def links(url):
    out = []
    for to, name in NAV:
        here = ' aria-current="page"' if url == to else ' aria-current="true"' if to != "/" and url.startswith(to) else ""
        out.append(f'<li><a href="{to}"{here}>{name}</a></li>')
    return "\n      ".join(out)


def build():
    check()
    layout, made = (HERE / "layout.html").read_text(), lists()
    # Names that must never appear. The list itself is private, so it's only checked on Yusof's own computer.
    secret = ROOT / "private" / "never-publish.txt"
    never = (secret.read_text().split("\n") if secret.exists() else []) + [person["school"]["name"]]
    # Same GLBs, packaged for CDNs that send model/gltf-binary uncompressed.
    models = {}
    packed = SITE / "models" / "packed"
    packed.mkdir(exist_ok=True)
    for model in sorted((SITE / "models").glob("*.glb")):
        raw = model.read_bytes()
        version = hashlib.sha256(raw).hexdigest()[:16]
        target = packed / f"{model.stem}-{version}.bin"
        target.write_bytes(gzip.compress(raw, compresslevel=6, mtime=0))
        models[model.stem] = "/" + target.relative_to(SITE).as_posix()
    for old in packed.glob("*.bin"):
        if "/" + old.relative_to(SITE).as_posix() not in models.values():
            old.unlink()
    pages = {}
    for name, path in WHERE.items():
        head, body = (HERE / "pages" / f"{name}.html").read_text().split("\n\n", 1)
        data = dict(line.split(": ", 1) for line in head.splitlines())
        url = "/" + path.removesuffix("index.html")
        page = layout
        way = onward(data.pop("next", ""))
        for k, v in {"main": body.rstrip() + ("\n\n" + way if way else ""), **data, "nav": links(url), "page": name, **made}.items():
            page = page.replace("{{" + k + "}}", v)
        # The stage survives navigation, so keep all device URLs on the initial document.
        page = page.replace("{{models}}", html.escape(json.dumps(models, separators=(",", ":"))))
        eager = [asset for slot, asset in (("mac", "air11" if name == "about" else "macbook"), ("phone", "iphone"))
                 if f'data-object="{slot}"' in page]
        page = page.replace("{{eager}}", json.dumps(eager))
        left = re.findall(r"\{\{.*?\}\}", page)
        if left:
            raise SystemExit(f"{name}: nothing to put in {left}")
        found = [w for w in never if w and re.search(rf"\b{re.escape(w)}\b", page)]
        if found:
            raise SystemExit(f"{name}: contains a name that never goes on a page ({len(found)}). See private/never-publish.txt and [school] in person.toml")
        pages[path] = page + "\n"
    for path, page in pages.items():
        out = SITE / path
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page)
        print(f"{'/' + path.removesuffix('index.html'):22}{len(page) / 1024:5.1f} KB")


if __name__ == "__main__":
    build()
