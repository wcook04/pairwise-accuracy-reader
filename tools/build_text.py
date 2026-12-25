"""Write the text of the paper and of its supplement as passages for the reader: web/public/data/text-paper.json and
text-supplement.json, from report.tex, supplement.tex and evidence.tex. Then compare every word with the TeX (as
pandoc reads it) and with the PDFs, and print what differs.

    python3 tools/build_text.py [path to the pairwise-accuracy checkout]

It reads only the TeX that these two files use, and stops at a command it does not know. Mathematics is set
by KaTeX here, so that the page need not load it.
"""
import difflib
import html
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

PAPER = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else Path.home() / "src/pairwise-accuracy"
WEB = Path(__file__).resolve().parents[1] / "web"
OUT = WEB / "public/data"
REPO = "https://github.com/wcook04/pairwise-accuracy/blob/v1.11.1/"
STUDY = "https://github.com/wcook04/chameleon-active-design/blob/v0.1.1/"
DOCS = {"paper": ("report", ""), "supplement": ("supplement", "S")}
NAMED = {"fig": "Figure", "tab": "Table", "sec": "Section", "app": "Section", "eq": "Eq."}

# ---- Reading TeX ----


def group(s, i, a="{", b="}"):
    """The text inside the group that opens at s[i], and the place after it."""
    assert s[i] == a, s[i:i + 60]
    depth, j = 0, i
    while True:
        c = s[j]
        if c == "\\":
            j += 2
            continue
        depth += (c == a) - (c == b)
        j += 1
        if depth == 0:
            return s[i + 1:j - 1], j


def strip_comments(s):
    return re.sub(r"(?<!\\)%.*\n?", "", s)


MACRO = {}
for m in re.finditer(r"\\newcommand\{\\(\w+)\}", ev := strip_comments((PAPER / "paper/evidence.tex").read_text())):
    MACRO[m[1]] = group(ev, m.end())[0]


def expand(s):
    return re.sub(r"\\([A-Za-z]+)(\{\})?", lambda m: MACRO[m[1]] if m[1] in MACRO else m[0], s)


# ---- Mathematics ----

maths = {}  # (tex, display) -> its place in the list given to KaTeX


def plain_maths(tex):
    """Arithmetic with nothing but numbers in it is printed in the text's own figures."""
    t = tex.strip()
    if not re.fullmatch(r"(?:[\d+\-/=().,\[\]\s]|\\times|\\to|\\cdot|\^\{?-?\d+\}?)+", t) or not re.search(r"\d", t):
        return None
    t = re.sub(r"\^\{?(-?\d+)\}?", lambda m: f"<sup>{m[1].replace('-', '−')}</sup>", t)
    t = re.sub(r"\s+", "", t.replace(r"\times", "×").replace(r"\to", "→").replace(r"\cdot", "·"))
    t = re.sub(r"(?<=[\d)])([+\-])(?=[\d(])", lambda m: f" {m[1]} ", t)
    t = re.sub(r"([=×→·])", r" \1 ", t).replace("-", "−")
    return re.sub(r",(?=[\d+−])", ", ", t).replace(" ", " ")


def maths_html(tex, display=False):
    raw = html.escape(re.sub(r"\s+", " ", tex.strip()), quote=True)
    simple = None if display else plain_maths(tex)
    if simple:
        return f'<span class="num" data-tex="{raw}">{simple}</span>'
    return f'<span class="mx" data-tex="{raw}">\x01{maths.setdefault((tex.strip(), display), len(maths))}\x01</span>'


def lines_of(tex):
    """A long displayed equation breaks before the relations that begin a line of the TeX."""
    rows = re.split(r"\n\s*(?==|\+ ?\\underbrace)", tex.strip())
    if len(rows) < 2:
        return tex.strip()
    first, rest = rows[0], rows[1:]
    if first.count("=") == 0:
        return r"\begin{aligned}" + first + r" &" + r" \\ &".join(rest) + r"\end{aligned}"
    head, tail = first.split("=", 1)
    return r"\begin{aligned}" + head + "&=" + tail + "".join(r"\\ &" + r for r in rest) + r"\end{aligned}"


# ---- Words ----

ACCENT = {("'", "a"): "á", ("'", "i"): "í", ("'", "e"): "é"}
SKIP = {"noindent", "small", "normalsize", "footnotesize", "smallskip", "clearpage", "begingroup", "endgroup", "centering", "relax", "maketitle"}


def external(url, inner):
    return f'<a class="cite" href="{html.escape(url.replace(chr(92) + "#", "#"), quote=True)}" target="_blank" rel="noopener">{inner}</a>'


def resource(path, inner):
    path = path.replace("\\#", "#")
    for doc, (file, _) in DOCS.items():
        if path == f"paper/{file}.pdf":
            return f'<a class="ref" href="#/{doc}">{inner}</a>'
    return external(REPO + path, inner)


class Doc:
    def __init__(self, doc):
        self.doc, (self.file, self.mark) = doc, DOCS[doc]
        self.tex = strip_comments((PAPER / f"paper/{self.file}.tex").read_text())
        self.cites = {k: str(i + 1) for i, k in enumerate(re.findall(r"\\bibitem\{(\w+)\}", self.tex))}
        self.labels = {}  # label -> (number, passage)
        self.sections = []
        self.count = Counter()

    # -- inline --
    def link(self, label, words):
        """Filled in when every label has its passage."""
        return f"\x02{label}|{words}\x02"

    def inline(self, s):
        s = expand(s)
        # The kind of a thing and its number are one link: “Figure 3b”, “Section S11”, “Eq. (1)”.
        s = re.sub(r"(Figure|Table|Section|Eq\.)~?\\(eq)?ref\{([^}]+)\}([a-c]?)(?![a-z])", lambda m: f"\\xref{{{m[3]}}}{{{m[1]}~{'(' if m[2] else ''}@{')' if m[2] else ''}{m[4]}}}", s)
        out, i = [], 0
        while i < len(s):
            c = s[i]
            if c == "\\":
                m = re.compile(r"\\([A-Za-z]+)\*?\s*|\\(.)", re.S).match(s, i)
                name, i = m[1] or m[2], m.end()
                if m[1] is None:
                    if name in "&%#_$":
                        out.append(html.escape(name))
                    elif name == "'":
                        a = s[i] if s[i] != "{" else s[i + 1]
                        out.append(ACCENT["'", a])
                        i += 1 if s[i] != "{" else 3
                    elif name == "(":
                        j = s.index("\\)", i)
                        out.append(maths_html(s[i:j]))
                        i = j + 2
                    elif name in " \n":
                        out.append(" ")
                    elif name == "\\":
                        out.append("<br>")
                    elif name == ",":
                        out.append(" ")
                    else:
                        raise SystemExit(f"unknown \\{name}: {s[i - 20:i + 40]!r}")
                    continue
                if name in SKIP:
                    continue
                if name in ("quad", "qquad", "enspace"):
                    out.append('<span class="gap"> </span>')
                    continue
                args = []
                for _ in range({"href": 2, "resource": 2, "studyfile": 2, "xref": 2}.get(name, 1)):
                    while s[i].isspace():
                        i += 1
                    a, i = group(s, i)
                    args.append(a)
                a = args[-1]
                if name in ("emph", "textbf", "texttt"):
                    tag = {"emph": "em", "textbf": "strong", "texttt": "code"}[name]
                    out.append(f"<{tag}>{self.inline(a)}</{tag}>")
                elif name == "href":
                    out.append(external(args[0], self.inline(a)))
                elif name == "resource":
                    out.append(resource(args[0], self.inline(a)))
                elif name == "studyfile":
                    out.append(external(STUDY + args[0], self.inline(a)))
                elif name == "supp":
                    out.append(f'<a class="ref" href="#/supplement/S{a}">Section S{a}</a>')
                elif name == "xref":
                    out.append(self.link(args[0], a.replace("~", " ")))
                elif name == "cite":
                    keys = [k.strip() for k in a.split(",")]
                    if out:
                        out[-1] = out[-1].rstrip(" ")
                    links = ", ".join(f'<a class="ref ref--cite" data-cite="ref.{self.cites[k]}" href="#/{self.doc}/ref.{self.cites[k]}">{self.cites[k]}</a>' for k in keys)
                    out.append(f' <span class="cites">[{links}]</span>')
                elif name == "label":
                    pass
                else:
                    raise SystemExit(f"unknown \\{name} in {s[max(0, i - 60):i + 20]!r}")
            elif c == "$":
                j = s.index("$", i + 1)
                out.append(maths_html(s[i + 1:j]))
                i = j + 1
            elif c == "{":
                a, i = group(s, i)
                out.append(self.inline(a))
            elif c == "~":
                out.append(" ")
                i += 1
            else:
                j = i
                while j < len(s) and s[j] not in "\\${}~":
                    j += 1
                if j == i:
                    raise SystemExit(f"stray {c!r}: {s[max(0, i - 40):i + 20]!r}")
                t = s[i:j].replace("---", "—").replace("--", "–").replace("``", "“").replace("''", "”").replace("`", "‘").replace("'", "’")
                out.append(html.escape(re.sub(r"\s+", " ", t), quote=False))
                i = j
        text = "".join(out)
        # A place that the supplement names in words is a link as well.
        text = re.sub(r"(?<![>\w])Section S(\d+)(?!</a>)(?!\d)", r'<a class="ref" href="#/supplement/S\1">Section S\1</a>', text)
        text = re.sub(r"Figure 5 of the main paper", "\x03\\g<0>\x03", text)
        return re.sub(r" {2,}", " ", text)

    # -- blocks --
    def add(self, kind, body, **more):
        """A passage. Its number is its place in its section."""
        sec = self.sections[-1]
        sec["n"] = sec.get("n", 0) + (kind != "ref")
        pid = more.pop("id", None) or (sec["id"] if sec["id"] == "abstract" else f"{sec['id']}.{sec['n']}")
        p = {"id": pid, "kind": kind, **more, "html": body}
        sec["passages"].append(p)
        return p

    def section(self, title, sid=None, number=None):
        if sid is None:
            self.count["sec"] += 1
            sid = number = f"{self.mark}{self.count['sec']}"
        self.sections.append({"id": sid, "number": number, "title": self.inline(title), "passages": []})

    def label(self, tex, number, passage):
        for m in re.finditer(r"\\label\{([^}]+)\}", tex):
            self.labels[m[1]] = (number, passage)

    def build(self):
        s = self.tex
        body = s[s.index(r"\maketitle", s.index(r"\begin{document}")) + 10:s.index(r"\end{document}")]
        body = re.sub(r"\\renewcommand\{\\the\w+\}\{[^}]*\{\w+\}\}|\\captionsetup\{[^}]*\}|\\setlength\{\\\w+\}\{[^}]*\}", "", body)
        open_ = None  # the passage of text that is being read
        head = ""
        i = 0
        token = re.compile(r"\\begin\{(abstract|figure|table|equation|thebibliography)\}(\[[^\]]*\])?|\\\[|\\(section|paragraph)\{|\n[ \t]*\n|\\noindent\s*\\textbf\{")

        def text(t, parts):
            t = self.inline(t.strip()).strip() if t.strip() else ""
            if t and re.sub(r"<[^>]*>|\s", "", t):
                parts.append(("p", t))

        parts = []

        def flush():
            nonlocal parts, head
            if not self.sections:
                # The links under the supplement's title.
                self.front = self.front or "".join(p[1] for p in parts)
                parts = []
                return
            if parts or head:
                run = f'<strong class="runin">{head}</strong> ' if head else ""
                out, first = [], True
                links = len(parts) == 1 and re.sub(r'<a [^>]*>.*?</a>|<span class="gap"> </span>|<br>|\s', "", parts[0][1]) in ("", "AItoolsassistedwithdesign,experiments,analysis,literaturereview,codeandwriting.")
                eq = None
                for kind, t in parts:
                    if kind == "p":
                        out.append(f"<p>{run if first else ''}{t}</p>")
                    else:
                        out.append(t)
                        eq = t
                    first = False
                p = self.add("links" if links else "equation" if eq else "text", "".join(out), **({"head": re.sub("<[^>]*>", "", head)} if head else {}))
                for t in pending:
                    self.labels[t[0]] = (t[1], p["id"])
                pending.clear()
            parts, head = [], ""

        pending = []
        while i < len(body):
            m = token.search(body, i)
            if not m:
                text(body[i:], parts)
                break
            text(body[i:m.start()], parts)
            i = m.end()
            if m[1] == "abstract":
                j = body.index(r"\end{abstract}", i)
                self.sections.append({"id": "abstract", "number": None, "title": "Abstract", "passages": []})
                parts = [("p", self.inline(body[i:j].strip()))]
                flush()
                i = j + 14
            elif m[1] in ("figure", "table"):
                flush()
                end = f"\\end{{{m[1]}}}"
                j = body.index(end, i)
                (self.figure if m[1] == "figure" else self.table)(body[i:j])
                i = j + len(end)
            elif m[1] == "thebibliography":
                flush()
                j = body.index(r"\end{thebibliography}", i)
                self.sections.append({"id": "ref", "number": None, "title": "References", "passages": []})
                for k, item in enumerate(re.split(r"\\bibitem\{\w+\}", body[body.index("}", i) + 1:j])[1:], 1):
                    self.add("ref", f'<p><span class="refno">[{k}]</span> {self.inline(item.strip())}</p>', id=f"ref.{k}")
                i = j + 21
            elif m[1] == "equation" or m[0] == "\\[":
                end = r"\end{equation}" if m[1] else r"\]"
                j = body.index(end, i)
                tex = body[i:j]
                number = ""
                if m[1]:
                    self.count["eq"] += 1
                    number = f"({self.count['eq']})"
                    pending.append((re.search(r"\\label\{([^}]+)\}", tex)[1], str(self.count["eq"])))
                    tex = re.sub(r"\n?\\label\{[^}]+\}", "", tex)
                raw = html.escape(re.sub(r"\s+", " ", tex.strip()), quote=True)
                n = maths.setdefault((lines_of(tex), True), len(maths))
                parts.append(("eq", f'<div class="eq"><div class="eq__m" data-tex="{raw}">\x01{n}\x01</div>{f"<span class=eq__n>{number}</span>" if number else ""}</div>'))
                i = j + len(end)
                # A new sentence after the equation is the next passage.
                if re.match(r"\s*(?:[A-Z]|\\studyfile)", body[i:]):
                    after = body[i:].lstrip()
                    if not after.startswith(("If we hold",)) or True:
                        flush()
            elif m[3]:
                flush()
                t, i = group(body, i - 1)
                if m[3] == "section":
                    self.section(t)
                    lab = re.match(r"\s*(?:\\small)?\s*\\label\{([^}]+)\}", body[i:])
                    if lab:
                        self.labels[lab[1]] = (self.sections[-1]["number"], self.sections[-1]["id"])
                else:
                    head = self.inline(t)
            elif m[0].endswith("textbf{"):
                flush()
                t, i = group(body, i - 1)
                head = self.inline(t)
            else:
                flush()
        flush()

    def caption(self, tex, kind):
        k = re.search(r"\\caption\{", tex)
        cap, _ = group(tex, k.end() - 1)
        self.count[kind] += 1
        n = f"{self.mark}{self.count[kind]}"
        return n, f'<strong class="capno">{"Figure" if kind == "fig" else "Table"} {n}.</strong> {self.inline(cap.strip())}'

    def figure(self, tex):
        n, cap = self.caption(tex, "fig")
        p = self.add("figure", f"<p>{cap}</p>", n=n)
        self.label(tex, n, p["id"])

    def table(self, tex):
        n, cap = self.caption(tex, "tab")
        k = tex.index(r"\begin{tabular*}")
        _, i = group(tex, k + 16)
        spec, i = group(tex, i)
        cols = re.sub(r"@\{(?:[^{}]|\{[^}]*\})*\}", "", spec)
        rows_tex = expand(tex[i:tex.index(r"\end{tabular*}")])
        rows_tex = re.sub(r"\\(toprule|bottomrule)", "", rows_tex)
        head_tex, body_tex = rows_tex.split(r"\midrule", 1)
        p = self.add("table", self.grid(cols, head_tex, body_tex, cap), n=n)
        self.label(tex, n, p["id"])

    def cells(self, row):
        out = []
        for c in re.split(r"(?<!\\)&", row):
            c = c.strip()
            m = re.match(r"\\multicolumn\{(\d+)\}\{\w\}", c)
            out.append((group(c, m.end())[0], int(m[1])) if m else (c, 1))
        return out

    def grid(self, cols, head_tex, body_tex, cap):
        lead = len(re.match(r"l*", cols)[0]) or 1
        head = []
        rules = []
        for row in re.split(r"\\\\", head_tex):
            # A rule under a group belongs to the row above it.
            rules.append({int(a) for a in re.findall(r"\\cmidrule(?:\(\w+\))?\{(\d+)-\d+\}", row)})
            row = re.sub(r"\\cmidrule(\(\w+\))?\{[\d-]+\}", "", row).strip()
            if row:
                head.append(self.cells(row))
        out = [f'<table data-cols="{len(cols)}"><caption>{cap}</caption><thead>']
        for r, row in enumerate(head):
            out.append("<tr>")
            at = 1
            for c, span in row:
                under = r + 1 < len(rules) and at in rules[r + 1]
                attrs = f' colspan="{span}"' if span > 1 else ""
                kind = "grp" if under else "l" if cols[at - 1] == "l" else "c" if cols[at - 1] == "c" else "r"
                if c:
                    out.append(f'<th class="{kind}" scope="{"colgroup" if span > 1 else "col"}"{attrs}><span>{self.inline(c)}</span></th>')
                else:
                    out.append(f"<td{attrs}></td>")
                at += span
            out.append("</tr>")
        out.append("</thead><tbody>")
        rows, breaks = [], set()
        for row in re.split(r"\\\\", body_tex):
            if r"\midrule" in row:
                breaks.add(len(rows))
                row = row.replace(r"\midrule", "")
            if row.strip():
                rows.append([c for c, _ in self.cells(row)])
        assert all(len(r) == len(cols) for r in rows), [len(r) for r in rows]
        num = r"[+\-]?\d[\d,]*(?:\.\d+)?"
        tail = []  # in each column, the most figures after a point: a shorter number is moved left by the rest
        for k in range(len(cols)):
            vals = [r[k] for r in rows if re.fullmatch(num, r[k])]
            tail.append(max([len(v.partition(".")[2]) for v in vals] or [0]))
        for r, row in enumerate(rows):
            sub = row[0].startswith(r"\quad")
            out.append(f'<tr{" class=" + chr(34) + "brk" + chr(34) if r in breaks else ""}>')
            for k, c in enumerate(row):
                neat = c.replace(r"\quad", "").strip()
                pad = ""
                if re.fullmatch(num, neat):
                    have = len(neat.partition(".")[2])
                    if tail[k] > have:
                        pad = f' data-pad="{"" if have else "."}{"0" * (tail[k] - have)}"'
                    cell = neat.replace("-", "−")
                else:
                    cell = self.inline(neat)
                    # A sign before a figure is a minus.
                    cell = re.sub(r"(?<![\w<=\"/])-(?=\d)", "−", cell)
                cls = {"l": "l", "r": "r", "c": "c"}[cols[k]]
                if k == 0 and cols[0] == "l":
                    out.append(f'<th scope="row" class="l{" sub" if sub else ""}">{cell}</th>')
                else:
                    out.append(f'<td class="{cls}"{pad}>{cell}</td>')
            out.append("</tr>")
        out.append("</tbody></table>")
        return f'<div class="tbl" data-lead="{lead}">{"".join(out)}</div>'


# ---- The two texts, their links and their mathematics ----

docs = {d: Doc(d) for d in DOCS}
for d in docs.values():
    d.front = ""
    d.build()

rendered = json.loads(subprocess.run(
    ["node", "--input-type=module", "-e", """
import katex from "katex"; import { readFileSync } from "node:fs";
const list = JSON.parse(readFileSync(0, "utf8"));
process.stdout.write(JSON.stringify(list.map(([tex, displayMode]) => katex.renderToString(tex, { displayMode, throwOnError: true, strict: "error" }))));
"""], input=json.dumps([[k[0].replace(r"\mbox", r"\text"), k[1]] for k in maths]), stdout=subprocess.PIPE, text=True, check=True, cwd=WEB).stdout)

def finish(d, s):
    def ref(m):
        label, words = m[1].split("|", 1)
        number, passage = d.labels[label]
        return f'<a class="ref" data-label="{label}" href="#/{d.doc}/{passage}">{words.replace("@", number)}</a>'
    s = re.sub("\x02([^\x02]*)\x02", ref, s)
    s = re.sub("\x03([^\x03]*)\x03", lambda m: f'<a class="ref" href="#/paper/{docs["paper"].labels["fig:controls"][1]}">{m[1]}</a>', s)
    # No line ends between a bracket and the formula it opens with.
    s = re.sub('([(\\[])(<span class="mx"[^>]*>\x01\\d+\x01</span>)', r'<span class="mx__open">\1\2</span>', s)
    return re.sub("\x01(\\d+)\x01", lambda m: rendered[int(m[1])], s)


for d in docs.values():
    d.front = finish(d, d.front)
    for sec in d.sections:
        sec.pop("n", None)
        sec["title"] = finish(d, sec["title"])
        for p in sec["passages"]:
            p["html"] = finish(d, p["html"])

# ---- The check: every word, against the TeX and against the PDF ----

FOLD = str.maketrans({"−": "-", "–": "-", "—": "-", "’": "'", "‘": "'", "“": '"', "”": '"', " ": " ", " ": " "})
WORD = re.compile(r"[^\W_]+(?:['.][^\W_]+)*|[%+/$&]", re.U)


def cut(s, start, put):
    """Takes out each element whose opening tag matches, with all that is nested in it."""
    out, i = [], 0
    while m := re.compile(start).search(s, i):
        out += [s[i:m.start()], put(m)]
        depth, i = 1, m.end()
        while depth:
            t = re.compile(r"<(/?)\w+[^>]*?(/?)>").search(s, i)
            depth += 0 if t[2] else -1 if t[1] else 1
            i = t.end()
    return "".join(out) + s[i:]


def words_of(s, tex=False):
    """The words a reader sees. With `tex`, mathematics is its TeX and a link to a numbered thing is its label."""
    if tex:
        s = re.sub(r'<a class="ref" data-label="([^"]+)"[^>]*>.*?</a>', lambda m: f" REF{m[1]} ", s)
        s = re.sub(r'<a class="ref ref--cite"[^>]*>(\d+)</a>', r" CITE\1 ", s)
        s = re.sub(r'<strong class="capno">.*?</strong>|<span class="refno">.*?</span>|<span class="?eq__n"?>.*?</span>', " ", s)
        s = cut(s, r'<(?:span|div) class="(?:mx|num|eq__m)" data-tex="([^"]*)">', lambda m: f" {html.unescape(m[1])} ")
    else:
        s = re.sub(r'<span class="katex-mathml">.*?</math></span>', " ", s, flags=re.S)
    s = re.sub(r"</?(?:p|div|td|th|tr|br|caption)\b[^>]*>", " ", s)
    s = html.unescape(re.sub(r"<[^>]*>", "", s)).translate(FOLD)
    return WORD.findall(re.sub(r"\\to(?=\d)", r"\\to ", s))


def from_pandoc(d):
    """The TeX as pandoc reads it. The class file's own commands are given their meaning first."""
    s = d.tex
    body = s[s.index(r"\maketitle", s.index(r"\begin{document}")) + 10:]
    body = re.sub(r"\\renewcommand\{\\the\w+\}\{[^}]*\{\w+\}\}|\\captionsetup\{[^}]*\}|\\setlength\{\\\w+\}\{[^}]*\}", "", body)
    body = re.sub(r"(?:Figure|Table|Section|Eq\.)~\\(?:eq)?ref\{([^}]+)\}[a-c]?", r"\\texttt{REF\1}", body)
    body = re.sub(r"\\cite\{([^}]+)\}", lambda m: "~" + " ".join(f"\\texttt{{CITE{d.cites[k.strip()]}}}" for k in m[1].split(",")), body)
    body = re.sub(r"\\begin\{tabular\*\}\{[^}]*\}(?=\{)", r"\\begin{tabular}", body).replace(r"\end{tabular*}", r"\end{tabular}")
    body = re.sub(r"@\{\\extracolsep\{\\fill\}\}|@\{\}", "", body)
    body = re.sub(r"\\bibitem\{\w+\}", "\n\n", re.sub(r"\\(?:begin|end)\{thebibliography\}(?:\{99\})?", "\n\n", body))
    body = re.sub(r"\\label\{[^}]*\}|\\cmidrule(?:\(\w+\))?\{[\d-]+\}", "", body)
    # pandoc drops the space that \\qquad makes between two links.
    body = body.replace(r"\qquad\resource", r" \resource")
    # pandoc runs a cell into a rule between two rows and drops the first word after it.
    evidence = strip_comments((PAPER / "paper/evidence.tex").read_text()).replace(r"\midrule ", "")
    pre = r"\newcommand{\resource}[2]{#2}\newcommand{\studyfile}[2]{#2}\newcommand{\supp}[1]{Section~S#1}"
    done = subprocess.run(["pandoc", "-f", "latex", "-t", "json"], input=f"{evidence}\n{pre}\n\\begin{{document}}\n{body}", capture_output=True, text=True, check=True)
    if done.stderr:
        print(done.stderr)
    tree = json.loads(done.stdout)
    out = []

    def walk(x):
        if isinstance(x, list):
            for y in x:
                walk(y)
        elif isinstance(x, dict):
            t, c = x.get("t"), x.get("c")
            if t == "Str":
                out.append(c)
            elif t in ("Space", "SoftBreak", "LineBreak"):
                out.append(" ")
            elif t == "Math":
                out.append(" " + re.sub(r"\s+", " ", c[1]).strip() + " ")
            elif t == "Code":
                out.append(" " + c[1] + " " if re.match("REF|CITE", c[1]) else c[1])
            elif t == "Quoted":
                walk(c[1])
            elif t in ("Header",):
                walk(c[2])
                out.append(" ")
            elif t == "Link":
                walk(c[1])
            elif t in ("Span", "Div"):
                walk(c[1])
                out.append(" ")
            elif t in ("Figure", "Table"):
                # A table's cells and a caption, which pandoc keeps after them or before.
                walk(c[1:])
                out.append(" ")
            elif c is not None:
                walk(c)
                if t in ("Para", "Plain"):
                    out.append(" ")
    walk(tree["meta"].get("abstract", []))
    out.append(" ")
    walk(tree["blocks"])
    text = re.sub(r"\\to(?=\d)", r"\\to ", re.sub(r"\\(?:begin|end)\{equation\}", " ", "".join(out))).translate(FOLD)
    return WORD.findall(text)


def compare(name, ours, theirs, show=40):
    """What one has and the other does not, in order."""
    diff = [(op, ours[a:b], theirs[c:e], ours[max(0, a - 4):a]) for op, a, b, c, e in difflib.SequenceMatcher(None, ours, theirs, autojunk=False).get_opcodes() if op != "equal"]
    print(f"{name}: {len(ours)} words here, {len(theirs)} there, {len(diff)} differences")
    for op, a, b, before in diff[:show]:
        print(f"   after “{' '.join(before)}”: here {' '.join(a)!r}, there {' '.join(b)!r}")
    return diff


def stream(d, tex):
    out = []
    if d.front:
        out += words_of(d.front, tex)
    for sec in d.sections:
        out += [] if tex and sec["id"] in ("abstract", "ref") else words_of(f"{sec['number'] or ''} {sec['title']}" if not tex else sec["title"], tex)
        for p in sec["passages"]:
            out += words_of(p["html"], tex)
    return out


def pages(d):
    """The words of the PDF, each with its page; then the page on which each passage begins."""
    raw = subprocess.run(["pdftotext", str(PAPER / f"paper/{d.file}.pdf"), "-"], capture_output=True, text=True, check=True).stdout
    theirs, at = [], []
    for n, page in enumerate(raw.split("\f"), 1):
        # A word broken at the end of a line is one word.
        page = re.sub(r"([a-z])[-\u00ad]\n([a-z])", r"\1\2", page).replace("ﬃ", "ffi").replace("ﬄ", "ffl").replace("ﬀ", "ff").replace("ﬁ", "fi").replace("ﬂ", "fl").translate(FOLD)
        # A sum sign comes out as a P against the word beside it.
        page = re.sub(r"\bP(?=(?:The|active)\b)", "P ", page)
        # The line at the head of a page, and its number at the foot.
        page = re.sub(r"\A(?:What Pairwise Accuracy Misses\n+)?(?:Will Cook|Supplement) · \d+\n", "", page)
        w = WORD.findall(page)
        theirs += w
        at += [n] * len(w)
    ours, owner = [], []
    prose = []
    for sec in d.sections:
        for p in sec["passages"]:
            # Mathematics comes out of a PDF in pieces, so it is left to the comparison with the TeX.
            w = words_of(cut(p["html"], r'<(?:span|div) class="(?:mx|eq__m)"[^>]*>', lambda m: " "))
            ours += w
            owner += [p] * len(w)
    match = difflib.SequenceMatcher(None, ours, theirs, autojunk=False)
    found = [False] * len(ours)
    for a, b, n in match.get_matching_blocks():
        for k in range(n):
            found[a + k] = True
    for sec in d.sections:
        for p in sec["passages"]:
            # LaTeX sets figures and tables before or after the text around them, so the order of the words is no guide.
            # The page is the one with most of the runs of three words that the passage begins with, or else holds.
            mine = [w for w, o in zip(ours, owner) if o is p]
            for part in (mine[:24], mine):
                runs = {tuple(part[k:k + 3]) for k in range(len(part) - 2)}
                on = Counter(at[k] for k in range(len(theirs) - 2) if tuple(theirs[k:k + 3]) in runs)
                if on:
                    break
            else:
                raise SystemExit(f"no page for {p['id']}")
            p["page"] = on.most_common(1)[0][0]
    # A PDF gives a table column by column, and a heading or a drawing's words among the text. A word that is on the
    # passage's own pages, and was not used for another, is found there whatever its order.
    left = Counter(zip(at, theirs))
    for a, b, n in match.get_matching_blocks():
        left.subtract((at[b + k], theirs[b + k]) for k in range(n))
    moved = 0
    for k, w in enumerate(ours):
        if not found[k]:
            # A page of figures and tables can stand between the two parts of a paragraph.
            for page in (owner[k]["page"], owner[k]["page"] + 1, owner[k]["page"] - 1, owner[k]["page"] + 2):
                if left[page, w] > 0:
                    left[page, w] -= 1
                    found[k] = True
                    moved += 1
                    break
                # Two words with a hyphen between them are one word there where the line ends at the hyphen.
                for a in (k - 1, k):
                    if 0 <= a < len(ours) - 1 and left[page, ours[a] + ours[a + 1]] > 0:
                        found[k] = True
                if found[k]:
                    moved += 1
                    break
    return ours, owner, found, moved


for name, d in docs.items():
    here, there = stream(d, True), from_pandoc(d)
    compare(f"{name}, against the TeX", here, there)
    if Counter(here) != Counter(there):
        a, b = Counter(here), Counter(there)
        print("   whatever their order, only here:", dict(a - b), "only there:", dict(b - a))
    ours, owner, found, moved = pages(d)
    lost = [(owner[k]["id"], ours[k]) for k in range(len(ours)) if not found[k]]
    print(f"{name}, against the PDF: {len(ours)} words, {moved} in another order on their page, {len(lost)} not found")
    by = {}
    for pid, w in lost:
        by.setdefault(pid, []).append(w)
    for pid, w in by.items():
        print(f"   {pid}: {' '.join(w)}")

listing = []
for name, d in docs.items():
    meta = re.search(r"\\title\{(.*?)\\\\(.*?)\}", d.tex)
    data = {"doc": name, "title": [meta[1], meta[2]], "author": "Will Cook", "date": "December 2026", "front": d.front,
            "pdf": f"{REPO}paper/{d.file}.pdf", "sections": d.sections}
    file = OUT / f"text-{name}.json"
    file.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(file.name, file.stat().st_size)
    for sec in d.sections:
        for p in sec["passages"]:
            t = re.sub(r'<span class="katex-mathml">.*?</math></span>', "", p["html"], flags=re.S)
            t = re.sub(r"</?(?:p|div|td|th|tr|br|caption)\b[^>]*>", " ", t)
            t = " ".join(html.unescape(re.sub(r"<[^>]*>", "", t)).split())
            listing.append(f"{name}\t{p['id']}\t{p['kind']}\t{t[:90]}")
(Path(__file__).parent / "passages.txt").write_text("\n".join(listing) + "\n")
