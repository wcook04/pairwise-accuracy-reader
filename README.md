# Pairwise Accuracy Reader

An interactive reader for Will Cook’s paper [*What Pairwise Accuracy Misses in a Language Model Intervention*](https://github.com/wcook04/pairwise-accuracy). It has the paper’s full text, six figures to work through, and a plain explanation beside each passage.

The paper asks a question about how language models are tested. A model can score the right answer above one wrong answer, and still answer with something else. Making eight small parts of Qwen3-4B twice as strong increased the right answer’s lead over that one wrong answer. The model then got fewer questions right, 44 of 96 instead of 46.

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

Claude wrote the site’s code and explanations. The paper and its data are Will Cook’s.
