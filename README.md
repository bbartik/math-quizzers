# Math Quizzers

A small, no-build practice quiz site for middle-school math. It's plain HTML/CSS/JS, so it runs on GitHub Pages as is.

Two subjects so far, each mixing multiple choice with fill-in-the-blank:

- **Algebra I:** 68 questions across 7 units
- **Fractions:** 34 questions on multiplying and dividing (Multiplying, Dividing, Mixed Numbers, Word Problems). Fractions display stacked, and fill-in answers must be in simplest form. Mixed numbers such as `1 1/8` work. An answer that's the right amount but not simplified gets a "So close!" nudge.

### Algebra I units

| Unit | Questions |
|---|---|
| Expressions & Order of Operations | 10 |
| Solving Equations | 12 |
| Inequalities (with number lines) | 9 |
| Linear Functions & Slope | 11 |
| Systems of Equations | 7 |
| Exponents & Polynomials | 10 |
| Factoring & Quadratics | 9 |

## Features
- Choose units, how many questions, and which question type
- Questions and answer choices are shuffled every time
- Optional hints, plus an explanation after every answer
- Fill-in answers are forgiving: `x = 5`, `5.0` and `5` all count, and so do `1/8` and `0.125`, `x<=4` and `x ≤ 4`, or `8x^3` and `8x³`
- A symbol keypad (− ≤ ≥ ² ³ …) so you can answer on a phone or tablet
- A results screen that reviews missed questions and has a "Retry missed" button
- Each unit's best score is saved in the browser (localStorage)

## Run locally
```bash
python3 -m http.server
# open http://localhost:8000
```
(The question banks are JSON loaded with `fetch`, so opening `index.html` straight from disk won't work.)

## Publish on GitHub Pages
Go to Settings → Pages, choose **Deploy from a branch**, then `main` / `(root)`. The site will be at `https://bbartik.github.io/math-quizzers/`.

## Adding questions
Edit `data/algebra1.json` or `data/fractions.json`. Every question needs an `id`, `unit`, `type`, `prompt` and `answer`.

```jsonc
// multiple choice: answer is the index of the correct choice (choices get shuffled at runtime)
{ "id": "eq-13", "unit": "eq", "type": "mc",
  "prompt": "Solve: x − 3 = 4", "choices": ["7", "1", "−7", "12"], "answer": 0,
  "hint": "Add 3 to both sides.", "explanation": "x = 4 + 3 = 7." }

// fill in the blank: answer is a list of accepted answers; display is what gets shown as correct
{ "id": "eq-14", "unit": "eq", "type": "fill",
  "prompt": "Solve: 2x = 9", "answer": ["4.5", "9/2"], "display": "4.5",
  "hint": "Divide by 2.", "explanation": "x = 9 ÷ 2 = 4.5" }
```

Bank-level options (top of the JSON file):
- `prettyFractions: true`: show a/b as stacked fractions
- `simplest: true`: fill-in answers must match a listed form exactly, so 6/16 isn't accepted for 3/8. A single question can override this with its own `simplest`.
- `keys`: the symbol keypad buttons for this subject, e.g. `["/", "−"]`

Optional fields on a question:
- `figure`: either a number line `{ "type": "numberline", "point": 2, "open": true, "dir": "left" }` or a table `{ "type": "table", "rows": [[...],[...]], "header": "col" }`
- `placeholder`: example text shown in the answer box
- `inputmode`: set to `"numeric"` to bring up a number pad on phones. Only use it when the answer is a positive number, because the pad has no minus key.

## Adding a subject
1. Create `data/<subject>.json` using the same format.
2. Add the subject to `data/topics.json` and set `"available": true`.

## Checks
```bash
python3 tools/validate_bank.py      # structure: ids, units, answer indexes
node tools/test_answer_check.js     # answer matcher + every fill answer matches itself
```
