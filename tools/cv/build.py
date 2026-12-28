#!/usr/bin/env python3
"""Make the CV from content/, then check the finished file before letting it out.

    python3 tools/cv/build.py                 site/cv/Yusof-Jalal-CV.pdf and the picture of each page
    python3 tools/cv/build.py --look FOLDER   also large pictures of every page, for reading closely
    python3 tools/cv/build.py --text          also print the words the way a scanner reads them
    python3 tools/cv/build.py --deploy        what Cloudflare runs: see deploy() below

content/cv.toml decides what goes in and how it's worded. cv.typ is the design. Python 3.11 or newer. The two packages it
needs go into .cache/ the first time, so nothing is installed on the computer itself.
"""
import datetime
import hashlib
import html
import io
import json
import pathlib
import re
import subprocess
import sys
from urllib.parse import urlsplit

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE.parent))
import facts  # noqa: E402

OUT = ROOT / "site" / "cv"
NAME = "Yusof-Jalal-CV.pdf"
STAMP = HERE / "made.json"
INPUTS = [*(ROOT / "content").glob("*.toml"), HERE / "cv.typ", HERE / "build.py", HERE / "requirements.txt", HERE.parent / "facts.py", *(HERE / "fonts").glob("*.ttf")]
A4 = (595.276, 841.89)


class Wrong(SystemExit):
    """Something to fix before the CV can go out. Says what, and stops."""


def tools():
    """The typesetter and the PDF reader, at the exact versions in requirements.txt."""
    want = hashlib.sha256((HERE / "requirements.txt").read_bytes()).hexdigest()[:10]
    at = ROOT / ".cache" / f"cv-{sys.version_info.major}.{sys.version_info.minor}-{want}"
    if not (at / "done").exists():
        subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", "--no-deps", "--only-binary=:all:", "--require-hashes",
                        "--upgrade", "--target", str(at), "-r", str(HERE / "requirements.txt")], check=True, stdout=sys.stderr)
        (at / "done").touch()
    sys.path.insert(0, str(at))
    import pypdf
    import typst
    return typst, pypdf


# ---------- What goes in ----------
def plan(known=None, cv=None):
    """Every section, item and line, in order, with its facts filled in."""
    known, cv = known or facts.load(), cv or facts.read("cv")
    person, community = known["person"], known["activities"]["community"]
    shared = {"website": person["site"], "members": community["members"], "ever": community["ever"]}
    records = {r["id"]: r for r in known["projects"] + known["entries"]}
    records |= {"school": person["school"], "community": community}

    def say(text, record, where):
        loose = re.search(r"(?<![\w{.])\d[\d,.]*%?(?!\w)", text)
        if loose:
            raise Wrong(f"cv.toml, {where}: write {loose[0]} as a fact in its record and use it here in braces")
        plain = {k: v for k, v in record.items() if isinstance(v, (str, int))}
        out = facts.fill(text, {**shared, **plain, **record.get("facts", {})}, f"cv.toml, {where}")
        return html.unescape(re.sub(r"<[^>]+>", "", out)).strip()

    def record(name):
        if name not in records:
            raise Wrong(f"cv.toml: there is no record called {name}")
        if not records[name].get("source"):
            raise Wrong(f"{name}: needs a source before it can go on the CV")
        used.add(name)
        return records[name]

    def going(r):
        """Still under way? Then the date says so, whatever the wording."""
        return next((r[k] for k in ("result", "when") if str(r.get(k, "")).lower() in ("in progress", "in development")), None)

    def item(i):
        r, name = record(i["from"]), i["from"]
        detail = say(i.get("detail", ""), r, name)
        if i.get("done") and not going(r):
            detail += ", " + say(i["done"], r, name)
        points = []
        for p in i.get("points", []):
            p = {"text": p} if isinstance(p, str) else p
            points.append({"text": say(p["text"], record(p["from"]) if "from" in p else r, name), "give": p.get("give")})
        date = going(r) or say(i.get("date", "{when}"), r, name)
        url = facts.fill(i.get("url"), {**shared, **r.get("facts", {})}, name)
        if url and (urlsplit(url).scheme != "https" or not urlsplit(url).hostname or re.search(r"\s", url)):
            raise Wrong(f"cv.toml, {name}: expected an absolute HTTPS link")
        return {"id": name, "title": say(i["title"], r, name), "detail": detail, "date": re.sub(r"(?<=\d) to (?=present|\d)", " – ", date), "url": url, "points": points, "give": i.get("give")}

    used, sections = set(), []
    for s in cv["section"]:
        if s.get("style") == "skills":
            items = [{"id": k["name"], "title": k.get("cv_name", k["name"]), "detail": k["cv"], "date": "", "url": None, "points": [], "give": None} for k in person["skill"] if "cv" in k]
            items.extend(item(i) for i in s.get("item", []))
        else:
            items = [item(i) for i in s["item"]]
        sections.append({"title": s["title"], "style": s.get("style", "entries"), "takes": s.get("takes", []), "items": items})

    # Anything new joins by itself, in plain words, and is the first to go if the page is full.
    left = cv.get("left_out", {})
    for name, r in records.items():
        if name in used or name in left or not r.get("resume"):
            continue
        kind = r.get("kind", "project")
        home = next((s for s in sections if kind in s["takes"]), None)
        if not home:
            raise Wrong(f"{name}: no section in cv.toml takes a {kind}")
        lines = home["style"] == "lines"
        detail = r.get("role") or (r.get("org", "") if lines else ", ".join(filter(None, [r.get("result"), r.get("org")])))
        home["items"].append({"id": name, "title": say_plain(r["name"]), "detail": say_plain("" if detail == going(r) else detail), "date": going(r) or r["when"], "url": None,
                              "points": [] if lines else [{"text": say_plain(r["line"]), "give": None}], "give": 1})
    ghosts = [n for n in left if n not in records]
    if ghosts:
        raise Wrong(f"cv.toml: left_out names records that don't exist: {', '.join(ghosts)}")
    bare = lambda u: re.sub(r"^https?://(www\.)?|/$", "", u)
    contacts = [{"text": person["school"]["place"], "url": None}, {"text": person["email"], "url": f"mailto:{person['email']}"}]
    contacts += [{"text": bare(person[k]), "url": person[k]} for k in ("site", "github", "linkedin")]
    return {"name": person["name"], "line": say(cv["line"], {}, "line"), "contacts": contacts, "sections": sections}, cv["pages"]


def say_plain(text):
    return html.unescape(re.sub(r"<[^>]+>", "", text)).strip()


def spare(cv):
    """What may be left out, first to go first: the lowest `give`, and the one furthest down."""
    out = []
    for a, s in enumerate(cv["sections"]):
        for b, i in enumerate(s["items"]):
            if i["give"]:
                out.append((i["give"], -a, -b, 0, i["title"], s["items"], i))
            out += [(p["give"], -a, -b, -c, p["text"], i["points"], p) for c, p in enumerate(i["points"]) if p["give"]]
    return sorted(out, key=lambda x: x[:4])


# ---------- Setting it ----------
def options(cv, date):
    words = {**cv, "date": dict(zip(("year", "month", "day"), map(int, date.split("-")))),
             "sections": [{**s, "items": [{**i, "points": [p["text"] for p in i["points"]]} for i in s["items"]]} for s in cv["sections"]]}
    return {"sys_inputs": {"data": json.dumps(words, ensure_ascii=False)}, "font_paths": [str(HERE / "fonts")], "ignore_system_fonts": True}


def fit(typst, cv, pages, date):
    """Leave out what cv.toml allows, one thing at a time, until it fits. Never anything else, and never quietly."""
    gone, extent = [], None
    while True:
        try:
            extent = json.loads(typst.query(str(HERE / "cv.typ"), "<end>", field="value", one=True, **options(cv, date)))
        except Exception as e:
            raise Wrong(f"The CV could not be set: {e}")
        if extent["page"] <= pages:
            return gone, extent
        can = spare(cv)
        if not can:
            raise Wrong(f"The CV needs {extent['page']} pages and cv.toml allows {pages}. Shorten something, give an item a `give` number, or set pages = {extent['page']}.")
        *_, words, shelf, thing = can[0]
        shelf.remove(thing)
        gone.append(words)


# ---------- Checking the finished file ----------
def check(pypdf, data, cv, pages, person):
    """Open the PDF as a stranger would and make sure it's whole."""
    pdf, wrong = pypdf.PdfReader(io.BytesIO(data)), []
    say = wrong.append
    if len(pdf.pages) > pages:
        say(f"{len(pdf.pages)} pages, not {pages}")
    for k, page in enumerate(pdf.pages, 1):
        w, h = float(page.mediabox.width), float(page.mediabox.height)
        if abs(w - A4[0]) > 0.5 or abs(h - A4[1]) > 0.5:
            say(f"page {k} isn't A4: {w:.1f} x {h:.1f}")
        for f in (page["/Resources"].get("/Font") or {}).values():
            f = f.get_object()
            inner = f["/DescendantFonts"][0].get_object() if "/DescendantFonts" in f else f
            if not any(x in inner["/FontDescriptor"] for x in ("/FontFile", "/FontFile2", "/FontFile3")) or "/ToUnicode" not in f:
                say(f"the font {f['/BaseFont']} isn't fully embedded")
    text = "\n".join(p.extract_text() for p in pdf.pages)
    flat = re.sub(r"\s+", " ", text)
    if re.search("[\ufb00-\ufb06\ufffd\u00ad]", text):
        say("some letters can't be copied")
    # Every word that went in comes out, in the same order.
    at = 0
    for words in [cv["name"], *(c["text"] for c in cv["contacts"]), cv["line"]] + [w for s in cv["sections"] for w in [s["title"], *(w for i in s["items"] for w in [i["title"], i["detail"], i["date"], *(p["text"] for p in i["points"])])]]:
        found = flat.find(re.sub(r"\s+", " ", words), at)
        if found < 0:
            say(f"missing or out of order: {words[:70]}")
        else:
            at = found + len(words)
    links = [a.get_object()["/A"]["/URI"] for p in pdf.pages for a in p.get("/Annots") or [] if "/A" in a.get_object()]
    asked = [c["url"] for c in cv["contacts"] if c["url"]] + [i["url"] for s in cv["sections"] for i in s["items"] if i["url"]]
    if sorted(links) != sorted(asked):
        say("link destinations or counts differ")
    if not (pdf.trailer["/Root"].get("/MarkInfo") or {}).get("/Marked") or pdf.trailer["/Root"].get("/Lang") != "en":
        say("it isn't tagged for screen readers")
    meta = {k: str(v) for k, v in (pdf.metadata or {}).items()}
    # Nothing private, in the words or behind them.
    everything = " ".join([text, *links, *meta.values(), (pdf.trailer["/Root"].get("/Metadata").get_data().decode("utf8", "ignore") if "/Metadata" in pdf.trailer["/Root"] else "")])
    secret = ROOT / "private" / "never-publish.txt"
    for name in secret.read_text().split("\n") if secret.exists() else []:
        if name and re.search(rf"\b{re.escape(name)}\b", everything, re.I):
            say("a name from private/never-publish.txt")
    if re.search(r"/Users/|/home/|/opt/buildhome|localhost", everything):
        say("a path from this computer")
    if re.search(r"(?:\+|\b00)\d[\d \-]{8,}|\b05\d{8}\b", flat):
        say("something that looks like a phone number")
    if set(re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", everything)) - {person["email"]}:
        say("an email address other than the public one")
    if len(data) > 400_000:
        say(f"too heavy: {len(data) // 1000} KB")
    if wrong:
        raise Wrong("The CV isn't ready:\n  " + "\n  ".join(wrong))
    return text


# ---------- Running it ----------
def fingerprint():
    h = hashlib.sha256()
    for p in sorted(INPUTS):
        h.update(p.name.encode() + b"\0" + p.read_bytes() + b"\0")
    return h.hexdigest()


def stamp():
    return json.loads(STAMP.read_text()) if STAMP.exists() else {}


def fresh():
    """Is the PDF in site/ the one these facts make?"""
    was, pdf = stamp(), OUT / NAME
    return was.get("from") == fingerprint() and pdf.exists() and hashlib.sha256(pdf.read_bytes()).hexdigest() == was.get("pdf")


def make(known=None, cv=None, date=None):
    """The PDF as bytes, with its pictures. Writes nothing, so tests can use it too."""
    typst, pypdf = tools()
    was = stamp()
    # The same facts always carry the same date, so building twice gives the same file.
    date = date or (was["date"] if was.get("from") == fingerprint() else datetime.date.today().isoformat())
    known = known or facts.load()
    planned, pages = plan(known, cv)
    gone, extent = fit(typst, planned, pages, date)
    o, noon = options(planned, date), datetime.datetime.fromisoformat(date + "T12:00:00+00:00")
    data = typst.compile(str(HERE / "cv.typ"), format="pdf", pdf_standards=["ua-1"], timestamp=noon, **o)
    text = check(pypdf, data, planned, pages, known["person"])
    return {"data": data, "text": text, "gone": gone, "extent": extent, "date": date, "options": o, "typst": typst}


def pictures(cv, **how):
    out = cv["typst"].compile(str(HERE / "cv.typ"), **how, **cv["options"])
    return out if isinstance(out, list) else [out]


def write():
    cv = make()
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("page-*"):
        old.unlink()
    (OUT / NAME).write_bytes(cv["data"])
    drawn = pictures(cv, format="svg")
    for k, page in enumerate(drawn, 1):
        (OUT / f"page-{k}.svg").write_bytes(page)
    STAMP.write_text(json.dumps({"from": fingerprint(), "pdf": hashlib.sha256(cv["data"]).hexdigest(), "date": cv["date"], "pages": len(drawn), "bytes": len(cv["data"]), "left out": cv["gone"]}, indent=2, ensure_ascii=False) + "\n")
    full = cv["extent"]["y"] / A4[1]
    print(f"site/cv/{NAME}  {len(drawn)} page{'s' * (len(drawn) > 1)}, {len(cv['data']) / 1000:.0f} KB, last page {full:.0%} full")
    for words in cv["gone"]:
        print(f"  left out to fit: {words}")
    return cv


def deploy():
    """On Cloudflare. If the facts changed without a rebuild, make the CV here. If not, publish the one that was reviewed, after
    proving it can still be made. A stale CV never goes out: if it can't be made, the deployment stops."""
    if not fresh():
        print("CV: the facts have changed since it was made. Making it now.")
        write()
        return
    try:
        same = make()["data"] == (OUT / NAME).read_bytes()
        print(f"CV: up to date. Made again here to check: {'identical' if same else 'same words, different bytes'}.")
    except Wrong:
        raise
    except Exception as e:  # the package site is down, say. The file in site/ is still the right one.
        print(f"CV: up to date. Could not make it again here ({type(e).__name__}).")


if __name__ == "__main__":
    if "--deploy" in sys.argv:
        deploy()
    else:
        cv = write()
        if "--text" in sys.argv:
            print("\n" + cv["text"])
        if "--look" in sys.argv:
            to = pathlib.Path(sys.argv[sys.argv.index("--look") + 1])
            to.mkdir(parents=True, exist_ok=True)
            for k, page in enumerate(pictures(cv, format="png", ppi=300), 1):
                (to / f"Yusof-Jalal-CV-page-{k}.png").write_bytes(page)
