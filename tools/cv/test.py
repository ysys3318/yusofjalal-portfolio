#!/usr/bin/env python3
"""Does the CV survive the future? Tries made-up changes in memory. Nothing here is saved or published.

    python3 tools/cv/test.py
"""
import copy
import io

import build
import facts

KNOWN, CV = facts.load(), facts.read("cv")
NEW = {"id": "test", "kind": "competition", "name": "Made-up Olympiad", "result": "Gold medal", "when": "May 2031", "org": "Test League", "line": "A made-up result for testing.", "source": "Test", "resume": True}


def attempt(change, date="2030-01-01"):
    known, cv = copy.deepcopy(KNOWN), copy.deepcopy(CV)
    change(known, cv)
    return build.make(known, cv, date)


def record(known, name):
    return next(r for r in known["entries"] + known["projects"] if r["id"] == name)


def stops(change, words):
    try:
        attempt(change)
    except SystemExit as e:
        assert words in str(e), f"stopped for another reason: {e}"
        return
    raise AssertionError("it should have stopped")


def item(cv, name):
    return next(i for s in cv["section"] for i in s.get("item", []) if i["from"] == name)


def finish(known, cv):
    record(known, "cs50x").update(result="Harvard, verified certificate", when="March 2027")


def test_same_facts_same_file():
    assert attempt(lambda k, c: None)["data"] == attempt(lambda k, c: None)["data"]


def test_a_new_achievement_joins_by_itself():
    out = attempt(lambda k, c: (k["entries"].append(dict(NEW)), c.update(pages=2)))
    assert "Made-up Olympiad, Gold medal, Test League" in out["text"] and "May 2031" in out["text"]


def test_a_finished_course_says_so():
    before, after = attempt(lambda k, c: None)["text"], attempt(finish)["text"]
    assert "(CS50x), HarvardX In progress" in before and "(CS50x), HarvardX, verified certificate March 2027" in after


def test_a_new_number_or_address_reaches_the_cv():
    def change(k, c):
        k["activities"]["community"]["members"] = 63
        k["person"]["email"] = "new@example.com"
    text = attempt(change)["text"]
    assert text.count("63") == 2 and "47" not in text and "new@example.com" in text


def test_language_result_follows_achievement():
    def change(k, c):
        record(k, "det").update(result="135/160 · CEFR C1 (Advanced)", when="August 2030")
    text = " ".join(attempt(change)["text"].split())
    assert text.count("Duolingo English Test") == 1
    assert "Duolingo English Test: 135/160 · CEFR C1 (Advanced) · August 2030" in text


def test_a_removed_entry_leaves():
    def change(k, c):
        for s in c["section"]:
            s["item"] = [i for i in s.get("item", []) if i["from"] != "jarvis"]
        c["left_out"]["jarvis"] = "Test"
    assert "JARVIS" not in attempt(change)["text"]


def test_a_full_page_drops_only_what_it_may_and_says_so():
    out = attempt(lambda k, c: k["entries"].extend({**NEW, "id": f"t{n}", "name": f"Olympiad {n}"} for n in range(6)))
    assert out["extent"]["page"] == 1 and out["gone"] and "National bronze medal" in out["text"]


def test_too_much_stops_the_build():
    stops(lambda k, c: item(c, "athka")["points"].extend(["A long line about nothing in particular, over and over. " * 3] * 20), "pages")


def test_two_pages_work():
    def change(k, c):
        c["pages"] = 2
        item(c, "athka")["points"].extend(["A long line about nothing in particular, over and over. " * 3] * 12)
    out = attempt(change)
    assert out["extent"]["page"] == 2 and not out["gone"] and "Yusof Jalal 1 / 2" in out["text"].replace("\n", " ")


def test_a_word_wider_than_the_page_stops_the_build():
    stops(lambda k, c: item(c, "jarvis")["points"].append("w" * 160), "too wide")


def test_unbreakable_intro_contacts_and_dates_stop_the_build():
    stops(lambda k, c: c.update(line="w" * 160), "too wide")
    stops(lambda k, c: k["person"].update(linkedin="https://example.org/" + "w" * 150), "too wide")
    stops(lambda k, c: item(c, "school").update(date="a long date " * 20), "too wide")


def test_project_links_follow_their_sources():
    known = copy.deepcopy(KNOWN)
    known["person"]["site"] = "https://example.org"
    out = build.make(known, CV)
    _, pypdf = build.tools()
    pdf = pypdf.PdfReader(io.BytesIO(out["data"]))
    urls = [a.get_object()["/A"]["/URI"] for page in pdf.pages for a in page["/Annots"]]
    assert urls.count(known["person"]["site"]) == 2  # contact and portfolio, even though site = false
    for name in ("talatna", "mizan"):
        assert record(known, name)["links"][-1][1] in urls
    stops(lambda k, c: item(c, "portfolio").update(url="False"), "absolute HTTPS")


def test_mistakes_stop_the_build():
    stops(lambda k, c: item(c, "athka")["points"].append("One of 40 medalists."), "write 40 as a fact")
    stops(lambda k, c: item(c, "athka")["points"].append("One of {nothing}."), "no fact called")
    stops(lambda k, c: record(k, "athka").pop("source"), "needs a source")
    stops(lambda k, c: item(c, "athka")["points"].append("Call me on +966 50 000 0000."), "")


if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
            print("ok  ", name[5:].replace("_", " "))
