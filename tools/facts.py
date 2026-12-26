"""Everything known about Yusof, read from content/. The pages and the CV both start here, so a fact is only typed once.

A record can keep its numbers in `facts = { students = "260,000" }` and use them in its sentences as {students}.
{members} and {ever} come from the study community and work everywhere.
"""
import pathlib
import re
import tomllib

ROOT = pathlib.Path(__file__).resolve().parent.parent


def fill(value, facts, where):
    """Put the facts into every sentence of a record."""
    if isinstance(value, dict):
        return {k: v if k in ("facts", "source") else fill(v, facts, where) for k, v in value.items()}
    if isinstance(value, list):
        return [fill(v, facts, where) for v in value]
    if not isinstance(value, str):
        return value

    def one(m):
        if m[1] not in facts:
            raise SystemExit(f"{where}: there is no fact called {m[0]}")
        return str(facts[m[1]])
    return re.sub(r"\{(\w+)\}", one, value)


def read(name):
    return tomllib.loads((ROOT / "content" / f"{name}.toml").read_text())


def load():
    activities = read("activities")
    c = activities["community"]
    shared = {"members": c["members"], "ever": c["ever"]}
    records = lambda items: [fill(i, {**shared, **i.get("facts", {})}, i.get("id", "?")) for i in items if not i.get("draft")]
    return {
        "person": fill(read("person"), shared, "person.toml"), "activities": fill(activities, shared, "activities.toml"),
        "projects": records(read("projects")["project"]), "entries": records(read("achievements")["entry"]),
    }
