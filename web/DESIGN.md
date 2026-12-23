# What each screen shows, and the rules it follows

A reader for Will Cook’s paper *What Pairwise Accuracy Misses in a Language Model Intervention*.

**The reader arrives cold.** They have never heard of an attention head, a logit, a nat, a margin, top-1 accuracy or an ablation. They have not
read the paper or any other page of the site, because a link can bring them straight to this one. They must still understand what they are
looking at. A researcher is served by the same page, since the paper’s own terms stand beside the plain words. This comes before every other rule here.

The look is that of the Frontier Essay Reader and the Constitution Reader: warm paper, violet ink, STIX Two Text for the
paper’s words and for headlines, Source Sans 3 for names, labels and controls. The behaviour of the charts is that of the Weekly
Markets terminal: one lead chart to a page, a “?” that explains it, and charts that answer together.

## Pages

| Page | Address | What is on it |
| --- | --- | --- |
| Overview | `#/` | The study explained in nine short steps for a reader who knows nothing about it. Every step is acted out by the same four players, one of them the model, with the same card of words, one sentence at a time (`overview/Scene.tsx` plays the beats, `Round.tsx` is the game, `scenes.tsx` the other eight). Each beat shows one thing. The same two rounds return throughout: Toy Story, which doubling corrects, and Carbon, which it makes wrong). Each links to its figure and its section |
| Figures | `#/figure/<id>?…` | One figure in full. What is chosen in it is in the address |
| Paper, Supplement | `#/paper/<passage>` | The text, one passage lit, and beside it the live figure for that passage |
| Glossary | `#/glossary` | The paper’s terms |

A figure is a folder, `src/explore/<id>/`, whose `index.tsx` exports `{ Page, Panel }` (`explore/views.ts`). `Page` has a window
of its own. `Panel` stands beside the paper in a column 420 to 760 px wide and about 780 px high. Both take the same state `q`, so
a passage of the paper can open its figure at the very prompt it talks about. They share their drawings and differ in layout.

## Data

- `src/study/score.ts` and `bets.ts` compute every measure of the paper from the sixteen scores, and `score.test.ts` checks them against
  the numbers the paper prints. **Never type a result into a component.** Every count, percentage and rank in a title, a label or an
  explanation is computed from the data that is drawn. If you need a new measure, put it in a file in your own folder with a test
  against the printed number (`~/src/pairwise-accuracy/paper/evidence.tex`, `report.tex`, `supplement.tex`).
- `src/study/load.ts` has `useRun("original" | "rerun" | "new4b" | "new17b")`, `useBets()`, `useHeads()`, `useBoards()`.
- `original` is the first run of the 48 prompts (Figure 1, Table 1). `rerun` is the second, with the controls and the patches (Figure 3,
  Tables S6 and S9). A figure uses one run and never mixes baselines from two. The two runs differ slightly, which the paper says.
- Only the measured settings exist: a head’s output times 0, 1 or 2. Nothing between is drawn or interpolated. Where the reader changes
  something by arithmetic alone (temperature, one answer’s score, the payment for a miss), the page says that this is arithmetic on
  the measured scores, in as few words as possible.

## Rules

1. **The window is filled and nothing scrolls sideways.** Check 1440×860, 1024×760, 2000×1125, 2560×1313 and a phone at 390×844. On the three
   larger a figure’s page fits the window without scrolling, with no blank block taller than about 120 px. Type is set in `rem`, which
   grows with the window. Drawings are measured (`useSize`) and drawn in real pixels, so their type is never scaled.
2. **One lead drawing to a page**, clearly the largest. Others beside it answer the same choice: choosing a mark in one shows that
   mark’s value in all of them. Say a thing once.
3. **Titles say what is drawn or what was measured**, literally, and change with the choice. Under it one line on what is drawn.
4. **Both axes have a title** in plain words with the unit. `AxisX` and `AxisY` require one.
5. **Every mark is named or plainly background.** Names stand beside marks, and a legend only where that is impossible. No text prints
   over other text at any width. Nothing smaller than 13 px.
6. **A “?” on every figure** (`Fig`, `explain`): what it shows, how to read it, one mark read out with its own numbers, and the mistake a
   newcomer would make. Written for someone who has never seen that kind of chart. The rest of the page then needs no instructions.
7. **Colour means one thing** (`styles/tokens.css`). `--target` the correct answer, `--rival` the answer that is correct on the other
   prompt, `--third` any other answer that comes first, `--other` the rest. `--before` the unedited model, `--after` the edited one. **Amber (`--lit`,
   `--lit-line`) marks what the reader has chosen, and nothing else is amber.** `--tone` is the figure’s own colour, for its name, never data. Never colour alone: corrections carry `+`, new errors `−`, and the first choice says so.
8. **Movement carries meaning.** When the model is changed, an answer moves from its old place to its new one, 300 to 600 ms, `--ease-move`.
   Nothing moves by itself except the scenes on the overview. Each plays once when it comes into sight, never two at a time, and can be paused or stepped through. Nothing jumps, nothing goes empty on the way, and with `prefers-reduced-motion` nothing moves at all.
9. **Every choice is in the address** through `set({ … })`. A default is left out of it. An unknown value falls back to the default.
10. **Keys and touch.** Every mark that can be pressed is a button or has a role, a name and a focus outline. Arrow keys go along a row of marks.
    On a phone a control is at least 44 px high, and pressing does whatever pointing does.
11. **Parts:** `Fig`, `Seg`, `Slider`, `AxisX`, `AxisY`, `tip`, `useSize`, `linear`, `ticks`, `around`, `fmt`, `percent`, from `src/chart`. The sentence at the top of a page uses the class
    `.finding`, with no coloured words. No browser `<select>`, checkbox or range input. No new dependency.

## Writing

This replaces any earlier instruction about words. The site explains. It never advertises, teases, or tries to sound clever.

1. **Say the thing literally, in full sentences.** What was given to the model, what was done, what was measured, what the number was, and what that number
   means. If a sentence could stand on a poster, rewrite it as an explanation.
   - No: “Its answer is still wrong.” “Bigger lead, same answers.” “What the margin misses.”
   - Yes: “The model gave Titanic the highest probability. The correct answer is Toy Story, so the model’s answer is wrong.”
2. **A title names its subject or states the measured result.** “The model’s probability for each of the sixteen films.” “Doubling the selected group changed 12 of
   the 96 answers.” No questions as titles, no contrast built for effect, no words coloured for emphasis. Colour in text only ties a word to its mark.
3. **Use the literature’s term, and define it where it first appears on each page.** The definition comes first or in the same sentence, in everyday words, with an
   example from the figure: “The pairwise margin is how much higher the model scores the correct answer than the rival.” After that use the term, always the
   same one. Do not replace a term with an invented word (“lead”, “parts”, “stronger”, “switched off”). The terms are *attention head, layer, output,
   doubling, zeroing (ablating), activation patching, log probability, target (the correct answer), rival, pairwise win, pairwise accuracy, pairwise margin,
   top-1 accuracy, selected group, control group, temperature scaling, matched and swapped targets, random assignment, matching benefit, expected payout*. Their
   definitions, each with the paper it comes from, are in `public/data/glossary.json`. A page’s wording agrees with that file.
4. **Assume nothing.** The reader has not seen another page, the paper, or any paper. Order: the task, one example worked in full with its names and numbers, what
   was measured, what was changed, what happened, what it means. No step is skipped because it seems obvious.
5. **Say why each measurement was made** in one sentence before showing it.
6. **A drawing can be read from its labels alone.** An axis title says what is measured, its unit and which way is more. A mark that matters has its name and value beside
   it. Show fewer things first. Detail for a researcher stands lower or behind a control with a literal name.
7. **Test:** a person who knows nothing reads the page once and can say what was done, what was measured, what happened and what it means, without guessing at any word.

- Name who does what. The model gives probabilities, chooses, bets. The study selects, doubles, measures. In the site’s own words say “the study”, never “we”, which a
  reader cannot place. “We” stands only in the paper’s text.
- Short plain sentences, British spelling. No em dashes. No sentence of the form “not X, but Y”. No “rests on”, “leaves out”, “silent”,
  “reveals”, “crucial”, “key insight”. No instruction lines such as “Click a row to…”. A control is named for what it changes.
- Keep every limit the paper states: two models of one family, hand-written prompts, groups that share heads and prompts.

## Looking at it

`node tools/shot.mjs <folder> '[{"name":"a","hash":"#/figure/prompt","w":1440,"h":860,"do":[{"click":"text=Doubled"},{"shot":"b"}]}]'` takes pictures of
the running site (port 5293) and prints console errors. Look at every picture you take, in light and dark, and at the states between.
Before you finish: `npx tsc --noEmit`, `npx vitest run`.
