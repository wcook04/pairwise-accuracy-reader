# Pairwise Accuracy Reader

**Read it at https://wcook04.github.io/pairwise-accuracy-reader/**

[![The study’s 96 rounds as dots, after the change to the model. 44 guesses are correct and 52 are wrong. The secret word is 268 times as probable as its rival in a typical round. Beside the dots are the sixteen words of one round, with the probability that the model gave each.](web/public/link-preview.png)](https://wcook04.github.io/pairwise-accuracy-reader/)

This site explains Will Cook’s paper [*What Pairwise Accuracy Misses in a Language Model Intervention*](https://github.com/wcook04/pairwise-accuracy). It is written for a reader who knows nothing about the subject. It begins with a round of the party game that the study is based on, The Chameleon. You guess a secret word from three clues, and then see what the language model guessed from the same clues. The study’s 96 rounds then appear together as dots, which move when the model is changed, and every dot opens its round. The players then act out the study in nine short steps. The site also has six figures to work through, the full text of the paper and its supplement with an explanation beside each passage, and a glossary with sources.

The paper is about a common test of language models. The test checks whether a model gives the correct answer a higher probability than one particular wrong answer. A model can pass it and still choose a third answer. In the study, the outputs of eight attention heads, which are small units of the model Qwen3-4B, were multiplied by two. On average the correct answer became more probable compared with that one wrong answer. The model did not choose the correct answer more often. It did so on 44 of 96 prompts, compared with 46 before the change.

## Run it

```bash
cd web
npm install
npm run dev
```

`npm test` checks the site’s arithmetic against the numbers printed in the paper. `npm run build` writes a static site to `web/dist`.

## Where things are

| Folder | What it has |
| --- | --- |
| `tools/build_data.py`, `tools/build_text.py` | Turn the paper’s repository into the data and text the site reads |
| `web/public/data` | The scores the models gave to every answer, and the text |
| `web/src/study` | The paper’s measures, worked out from those scores, with their tests |
| `web/src/explore` | The six figures |
| `web/src/read`, `web/src/graph`, `web/src/glossary` | The paper beside its figures, its claims and its terms |
| `web/DESIGN.md` | What each page shows, and the rules it follows |

The two build scripts expect a copy of [`wcook04/pairwise-accuracy`](https://github.com/wcook04/pairwise-accuracy) beside this folder.

`node tools/check.mjs 1440 860`, run from `web` while the site is running, presses the controls of every page and prints any errors.

## The game

The Chameleon is published by Big Potato Games ([rules](https://www.bsbwlibrary.org/wp-content/uploads/2025/02/The-Chameleon.pdf)). This site is not connected with the publisher. The drawings of the players are original.

## Licence

The code and the text written for this site are released under the [Apache License 2.0](LICENSE), as are the paper’s text and data. The typefaces, STIX Two Text and Source Sans 3, are under the SIL Open Font License 1.1. AI tools were used to write the code and the explanations.
