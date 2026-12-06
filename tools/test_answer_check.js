// Run with:  node tools/test_answer_check.js
// Checks the answer matcher, then confirms every fill-in answer in every bank matches itself.
const fs = require("fs");
const path = require("path");
const { isCorrect } = require("../js/answer-check.js");

const cases = [
  ["5", ["5"], true],
  [" x = 5 ", ["5"], true],
  ["5.0", ["5"], true],
  ["−5", ["-5"], true],
  ["-5", ["5"], false],
  ["0.125", ["1/8"], true],
  [".125", ["1/8"], true],
  ["2/16", ["1/8"], true],
  ["x ≤ 4", ["x<=4"], true],
  ["x =< 4", ["x<=4"], true],
  ["x<4", ["x<=4"], false],
  ["8x³", ["8x^3"], true],
  ["8 * x^3", ["8x^3"], true],
  ["12 - 2x", ["-2x+12", "12-2x"], true],
  ["-2X + 12", ["-2x+12"], true],
  ["4 (x + 2)", ["4(x+2)"], true],
  ["(0, −5)", ["-5", "(0,-5)"], true],
  ["", ["5"], false],
  ["abc", ["5"], false],
  // mixed numbers and simplest-form (exact) mode
  ["1 1/8", ["9/8"], true],
  ["1  1 / 8", ["1 1/8"], true],
  ["11/8", ["1 1/8"], false],
  ["-2 1/2", ["-5/2"], true],
  ["6/16", ["3/8"], true],
  ["6/16", ["3/8"], false, true],
  ["3/8", ["3/8"], true, true],
  ["1 1/8", ["9/8", "1 1/8"], true, true],
  ["x = 3/8", ["3/8"], true, true],
];

let fail = 0;
for (const [input, accepted, want, exact = false] of cases) {
  const got = isCorrect(input, accepted, exact);
  if (got !== want) { fail++; console.log(`FAIL  ${JSON.stringify(input)} vs ${JSON.stringify(accepted)}: got ${got}`); }
}

const root = path.join(__dirname, "..");
const topics = JSON.parse(fs.readFileSync(path.join(root, "data/topics.json"), "utf8"));
for (const t of topics.filter((t) => t.available)) {
  const bank = JSON.parse(fs.readFileSync(path.join(root, t.file), "utf8"));
  for (const q of bank.questions.filter((q) => q.type === "fill")) {
    const exact = q.simplest ?? !!bank.simplest;
    const display = q.display && !q.display.includes("(or") ? [q.display] : [];
    for (const a of q.answer.concat(display)) {
      if (!isCorrect(a, q.answer, exact)) { fail++; console.log(`FAIL  ${q.id}: "${a}" does not match its own answers`); }
    }
  }
}

console.log(fail ? `${fail} failure(s)` : "All answer-check tests passed.");
process.exit(fail ? 1 : 0);
