#!/usr/bin/env python3
"""Write every page of the site from tools/pages/pages/*.html.

    python3 tools/pages/build.py

Each source file starts with a few "name: value" lines, then a blank line, then the page itself.
layout.html holds what every page shares. Plain Python, nothing to install.
"""
import pathlib
import re

HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent.parent / "site"
NAV = [("/projects/", "Projects"), ("/achievements/", "Achievements"), ("/about/", "About"), ("/contact/", "Contact")]
WHERE = {
    "home": "index.html", "projects": "projects/index.html", "talatna": "projects/talatna/index.html", "achievements": "achievements/index.html",
    "about": "about/index.html", "contact": "contact/index.html", "credits": "credits/index.html", "404": "404.html",
}


def links(url):
    out = []
    for to, name in NAV:
        here = ' aria-current="page"' if url == to else ' aria-current="true"' if url.startswith(to) else ""
        out.append(f'<li><a href="{to}"{here}>{name}</a></li>')
    return "\n      ".join(out)


def build():
    layout = (HERE / "layout.html").read_text()
    for name, path in WHERE.items():
        head, body = (HERE / "pages" / f"{name}.html").read_text().split("\n\n", 1)
        data = dict(line.split(": ", 1) for line in head.splitlines())
        url = "/" + path.removesuffix("index.html")
        page = layout
        for k, v in {**data, "nav": links(url), "main": body.rstrip(), "page": name}.items():
            page = page.replace("{{" + k + "}}", v)
        left = re.findall(r"\{\{.*?\}\}", page)
        if left:
            raise SystemExit(f"{name}: nothing to put in {left}")
        out = SITE / path
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page + "\n")
        print(f"{url:22}{len(page) / 1024:5.1f} KB")


if __name__ == "__main__":
    build()
