"""Write the reader's data files from the paper's own CSVs. No number is typed here: every value is copied
at full precision from ~/src/pairwise-accuracy/data (or the folder given), and the page computes the rest.

    python3 tools/build_data.py [path to the pairwise-accuracy checkout]
"""
import csv
import hashlib
import json
import subprocess
import sys
from pathlib import Path

PAPER = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path.home() / "src/pairwise-accuracy"
OUT = Path(__file__).resolve().parents[1] / "web/public/data"


def read(name):
    with open(PAPER / "data" / f"{name}.csv", newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(x):
    return None if x == "" else float(x)


design = json.loads((PAPER / "data/design.json").read_text())


def key(r):
    return f"{int(r['pair'])}-{r['order']}-{r['side']}"


def prompts(name):
    return [
        {"id": key(r), "pair": int(r["pair"]), "order": r["order"], "side": int(r["side"]), "topic": r["topic"],
         "clues": [c.strip() for c in r["clues"].split(",")], "target": r["target"], "rival": r["rival"]}
        for r in read(name)
    ]


def scores(name, cases, skip=("pair", "order", "side", "name", "cell")):
    """{arm: [[sixteen scores] for each prompt]}, prompts in the order of `cases`, names in board order."""
    rows, names = {}, {}
    for r in read(name):
        rows.setdefault(key(r), []).append(r)
    arms = [c for c in next(iter(rows.values()))[0] if c not in skip]
    for c in cases:
        got = rows[c["id"]]
        assert len(got) == 16 and {c["target"], c["rival"]} <= {r["name"] for r in got}, c
        names[c["id"]] = [r["name"] for r in got]
    return names, {a: [[float(r[a]) for r in rows[c["id"]]] for c in cases] for a in arms}


def dump(name, value):
    body = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    (OUT / name).write_text(body, encoding="utf-8")
    return {"file": name, "bytes": len(body.encode()), "sha256": hashlib.sha256(body.encode()).hexdigest()}


OUT.mkdir(parents=True, exist_ok=True)
original, new = prompts("clues"), prompts("ood_clues")
assert (len(original), len(new)) == (48, 96)
files = []


def run(ident, cases, *sources):
    arms, names = {}, None
    for source in sources:
        n, a = scores(source, cases)
        assert names in (None, n)
        names = n
        arms.update(a)
    prompts_ = [{**c, "names": names[c["id"]]} for c in cases]
    files.append(dump(f"run-{ident}.json", {"id": ident, "prompts": prompts_, "arms": arms}))


run("original", original, "scores")                                    # the first run, tables 1 and S2
run("rerun", original, "controls_16way", "mechanisms_scores")          # its repeat with controls and patches
run("new4b", new, "ood_scores_4b")
run("new17b", new, "ood_scores_17b")

four, small = design["qwen3_4b_clue_arms"], design["qwen3_17b_clue_arms"]


def groups(d):
    return {"selected": d["ood"]["doubled"]["heads"], "early": d["ood"]["E_2x"]["heads"], "late": d["ood"]["L_2x"]["heads"],
            "controls": {f"ctrl_{k}": v for k, v in d["matched_groups_by_seed"].items()}}


anatomy = [{k: (v if k in ("kind", "key", "group", "note") else num(v)) for k, v in r.items()} for r in read("head_anatomy")]
files.append(dump("heads.json", {
    "new4b": {**groups(four), "layers": 36, "heads": 32}, "new17b": {**groups(small), "layers": 28, "heads": 16},
    "anatomy": anatomy, "discovery17b": read("qwen17b_discovery")}))

bets = [r for r in read("bets") if r["split"] == "validation"]
KEYS = ("grid", "table", "frame", "favourite")
pairs = {}
for r in bets:
    pairs.setdefault(tuple(r[k] for k in KEYS), {})[r["wrong_pay"]] = r
RULES = ("top", "target_1", "control_1", "target_joint", "control_joint", "target_transfer", "control_transfer", "clean_without_fish")
bet_scores = read("bet_scores")
foods = [k for k in bet_scores[0] if k not in (*KEYS, "wrong_pay", "arm")]
by = {(*[r[k] for k in KEYS], r["wrong_pay"], r["arm"]): [float(r[f]) for f in foods] for r in bet_scores}
files.append(dump("bets.json", {
    "foods": foods,
    "arms": design["bets"]["archived_food_export"]["arms"],
    "pairs": [{**dict(zip(KEYS, k)), "optimal": [p["0"]["optimal"], p["3"]["optimal"]],
               "bets": {a: [p["0"][a], p["3"][a]] for a in RULES},
               "scores": {a: [by[(*k, w, a)] for w in ("0", "3")] for a in ("clean", "target_1")}} for k, p in pairs.items()],
    "screen": [{k: float(v) if k == "mean_change" else v for k, v in r.items()} for r in read("screen")]}))

board = []
for r in read("multiboard_bets"):
    s = [num(r[c]) for c in ("s_A", "s_D", "s_B", *[f"s_o{i}" for i in range(13)])]
    names = [r["item_A"], r["item_D"], r["item_B"]]
    rest = [n for n in design["bets"]["cards"][r["card"]]["items"] if n not in names]
    s = [x for x in s if x is not None]
    board.append({"model": r["model"], "mode": r["mode"], "card": r["card"], "grid": r["grid"], "table": r["table"], "favourite": r["favourite"],
                  "miss": int(r["wrong_pay"]), "optimal": r["optimal"], "arm": r["arm"], "trio": names, "bet": (names + rest)[s.index(max(s))]})
files.append(dump("boards.json", board))

commit = subprocess.run(["git", "-C", str(PAPER), "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
files.append(dump("clue-replies.json", [{**{k: v for k, v in r.items() if k not in ("pair", "order", "side")}, "id": key(r)} for r in read("clues")]))
(OUT / "manifest.json").write_text(json.dumps({"paper": "https://github.com/wcook04/pairwise-accuracy", "commit": commit, "files": files}, indent=1))
for f in files:
    print(f["file"], f["bytes"])
