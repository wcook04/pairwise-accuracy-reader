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
| Overview | `#/` | First a round of the game that the visitor plays in the Chameleon’s seat (`overview/Play.tsx`, from the study’s 96 rounds in `public/data/play.json`, its sentences in `rounds.ts`). The visitor’s guess stands beside the two that the model gave to the same clues, unchanged and with eight heads doubled, and the cards then show the model’s probabilities. One round is enough: the button then leads to all 96 as dots (`Field.tsx`), to the same dots with the model changed, and to the 12 guesses that changed. Across is how many times as probable the secret word is as its rival, correct guesses stand in the upper row and wrong ones in the lower, and a dot opens its round on the cards beside it. Under it the study in nine short steps, with a row of nine numbered buttons that stays in sight. Every step is acted out by the same four players behind one table, one of them the model, with the same card of words, one sentence at a time (`Scene.tsx` plays the beats, `Round.tsx` is the game, `scenes.tsx` the other eight). Each beat shows one thing, and a scene never changes height between sentences. The same two rounds return throughout: Toy Story, which doubling corrects, and Carbon, which it makes wrong. Each step links to its figure and its section |
| Figures | `#/figure/<id>?…` | One figure in full. What is chosen in it is in the address |
| Paper, Supplement | `#/paper/<passage>` | The text, one passage lit, and beside it the live figure for that passage |
| Glossary | `#/glossary` | The paper’s terms |

Beside or above a figure’s drawing, `Steps` (`explore/heads/Steps.tsx`) gives the task, the measure, the change and the result. It starts with the round drawn small
(`RoundOf`). Each part is one or two sentences that define their terms, and “More” opens the full paragraph, one at a time.

The players, their table and the cards are drawn in `overview/play.css`. The felt (`--felt`) belongs to the game and is used for nothing else. Cards stay paper in the dark theme.
A word must fit its card in every round and at every width from 320 px.
A card shows its probability as a thin bar along its foot, clear of the words. Play, Back and Next stand beside a step’s heading, so they stay in sight and in place
while the scene changes. The whole first round fits a laptop window of 1440×790. On the first screen the changed model is called “changed by the study”, and what was changed
is said in full beneath, because a visitor has not yet met an attention head. The round is Carbon, which the change made wrong, so a visitor’s first
round already agrees with the study’s result. No second round is offered: the game wears out after one. The panel keeps its height from one view and one dot to the next, and
`tools/check.mjs` presses every dot in every view to check it.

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
2. **A title names its subject or states the measured result.** “The model’s probability for each of the sixteen films.” “Correct answers before and after doubling: 46 and 44
   of 96.” No questions as titles, no contrast built for effect, no words coloured for emphasis. Colour in text only ties a word to its mark.
3. **Use the literature’s term, and define it where it first appears on each page.** The definition comes first or in the same sentence, in everyday words, with an
   example from the figure: “The pairwise margin is how much higher the model scores the correct answer than the rival.” After that use the term, always the
   same one. Do not replace a term with an invented word (“lead”, “parts”, “stronger”, “switched off”). The terms are *attention head, layer, output,
   doubling, zeroing (ablating), activation patching, log probability, target (the correct answer), rival, pairwise win, pairwise accuracy, pairwise margin,
   top-1 accuracy, selected group, control group, temperature scaling, matched and swapped targets, random assignment, matching benefit, expected payout*. Their
   definitions, each with the paper it comes from, are in `public/data/glossary.json`. A page’s wording agrees with that file.
4. **Assume nothing.** The reader has not seen another page, the paper, or any paper. Order: the task, one example worked in full with its names and numbers, what
   was measured, what was changed, what happened, what it means. No step is skipped because it seems obvious.
   **Name the quantity and its two values, never the position of a mark.** No: “Oxygen went above it.” Yes: “The probability of Oxygen rose from 30% to 59%.”
   No: “has an effect”, “hardly changes”, “helps”. Yes: what was counted or measured, and the number.
5. **Say why each measurement was made** in one sentence before showing it.
   **And end by saying what the result means.** Every step of the overview has a last sentence that says what follows from the result, what it cannot show, or what the
   next step tests because of it. A before-and-after table or a ranking shows it. A figure ends on “Interpretation”. State it as a fact with its numbers, never as a hook.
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

## The explanations beside the text

One for each passage, in `public/data/plain.json`. A reader who knows nothing sees the passage on the left and the explanation on the right, and
may have opened this passage first. After one reading they can say what the passage says, what each symbol, column and number in it means, and
why the passage is there. Layout (`src/read/note.ts`), blocks parted by a blank line:

- **First, a statement of one or two sentences, at most 45 words**, set large: what this passage reports, defines or shows. It can be read alone.
- `- name: meaning`, one line for each symbol, column, row, step or thing compared, in the order of the passage. The name is what the passage prints.
  The meaning is at most 40 words and starts in lower case unless it is a full sentence.
- `= sum = result words`, one line for each sum. Work the passage’s claim through with its real numbers, or with the example rounds that return
  through the site: Toy Story against Finding Nemo with Titanic first, and Carbon against Hydrogen. `/` divides, `×` multiplies, `−` is a minus.
  A test works every sum out.
- Paragraphs of at most 65 words, sentences of at most 34 words, 260 words in all. Most need 90 to 200. A short passage has a short explanation.

Style: as in the papers that the study cites (Wang et al., Zhang and Nanda, Guo et al., Gardner et al.).

- A heading or title is a noun phrase that names its subject: “Pairwise margin”, “Head selection and controls”, “Results on six held-out boards”. No questions, no “why X
  matters”, no result put as a hook. A result goes in a sentence.
- Use their verbs and nouns: an answer *scores higher than* or *ranks above* another, a margin *increases*, a prompt is *scored against* a target, targets are *swapped with
  probability one half* (random assignment), log loss is *the negative log probability of the correct answer*, heads are *components* of the model.
- Not: ahead of, beats, moves away from, wins over, first place, a coin toss, marked, a penalty, does the work, small parts.

What to write:

1. Explain what the passage takes for granted: why this was measured, what a number is out of, which way is better, what it is compared with, and what the
   result means for the study’s question. Say how the passage follows from the one before it where a reader would otherwise be lost.
2. Give a number something to be judged against: out of how many, before and after, the best control, what guessing would give. Turn nats into a ratio where it helps.
3. Do not retell the passage in other words, and do not add a line that says nothing new. Cut any sentence that a reader would not miss.
4. A list only for things that are parallel. An argument is a paragraph. Not every explanation needs a list or a sum.
5. Define a term in the same sentence where it is first used, in the glossary’s meaning. The paper’s symbols stand as printed, in `<i>`, `<sub>`, `<sup>`.
6. State no more than the passage and the data support. A reason that the paper does not give is not given as a fact.
7. A number is printed in the paper, or is the result of a sum shown in the note, or has a source in `src/read/noteSources.json`.
