// Math Quizzers — a tiny, dependency-free quiz engine.
// Topics are listed in data/topics.json; each topic has its own question bank JSON.

const app = document.getElementById("app");
const state = { topics: [], topic: null, bank: null, quiz: null };

// ---------- storage (best scores) ----------
function loadBest(topicId) {
  try { return JSON.parse(localStorage.getItem("mq-best-" + topicId)) || {}; } catch { return {}; }
}
function saveBest(topicId, unitKey, pct) {
  try {
    const best = loadBest(topicId);
    if (!(unitKey in best) || pct > best[unitKey]) best[unitKey] = pct;
    localStorage.setItem("mq-best-" + topicId, JSON.stringify(best));
  } catch { /* storage unavailable: ignore */ }
}

// ---------- helpers ----------
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function el(tag, attrs = {}, html = "") {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  if (html) e.innerHTML = html; // content comes from our own repo JSON
  return e;
}
async function getJSON(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(url + ": " + r.status);
  return r.json();
}

// ---------- figures (number lines, tables) ----------
function renderFigure(fig) {
  if (!fig) return null;
  if (fig.type === "numberline") return numberLine(fig);
  if (fig.type === "table") {
    const t = el("table", { class: "fig-table" });
    fig.rows.forEach((row, i) => {
      const tr = el("tr");
      row.forEach((cell) => tr.appendChild(el(i === 0 || fig.header === "col" ? "th" : "td", {}, String(cell))));
      t.appendChild(tr);
    });
    return t;
  }
  return null;
}

function numberLine({ min = -5, max = 5, point, open, dir }) {
  const W = 420, H = 70, pad = 24, y = 34;
  const x = (v) => pad + ((v - min) / (max - min)) * (W - 2 * pad);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="fig-numberline" role="img" aria-label="number line">`;
  const px = x(point);
  const endX = dir === "left" ? pad - 6 : W - pad + 6;
  s += `<line x1="${pad - 10}" y1="${y}" x2="${W - pad + 10}" y2="${y}" class="nl-axis"/>`;
  s += `<line x1="${px}" y1="${y}" x2="${endX}" y2="${y}" class="nl-ray"/>`;
  s += dir === "left"
    ? `<polygon points="${pad - 14},${y} ${pad - 4},${y - 6} ${pad - 4},${y + 6}" class="nl-arrow"/>`
    : `<polygon points="${W - pad + 14},${y} ${W - pad + 4},${y - 6} ${W - pad + 4},${y + 6}" class="nl-arrow"/>`;
  for (let v = min; v <= max; v++) {
    s += `<line x1="${x(v)}" y1="${y - 6}" x2="${x(v)}" y2="${y + 6}" class="nl-tick"/>`;
    s += `<text x="${x(v)}" y="${y + 24}" class="nl-label">${v < 0 ? "−" + -v : v}</text>`;
  }
  s += `<circle cx="${px}" cy="${y}" r="7" class="${open ? "nl-open" : "nl-closed"}"/>`;
  return el("div", { class: "figure" }, s + "</svg>");
}

// ---------- screens ----------
async function showHome() {
  state.quiz = null;
  app.innerHTML = "";
  app.appendChild(el("section", { class: "hero" },
    `<h1>Ready to practice?</h1><p>Pick a subject, choose what to work on, and go!</p>`));
  const grid = el("div", { class: "topic-grid" });
  for (const t of state.topics) {
    const card = el("button", { class: "topic-card" + (t.available ? "" : " disabled"), type: "button" },
      `<span class="topic-emoji">${t.emoji}</span><span class="topic-title">${t.title}</span>
       <span class="topic-desc">${t.available ? t.description : "Coming soon"}</span>`);
    if (t.available) card.addEventListener("click", () => showSetup(t));
    else card.disabled = true;
    grid.appendChild(card);
  }
  app.appendChild(grid);
}

async function showSetup(topic) {
  state.topic = topic;
  state.bank = state.bank && state.bank.id === topic.id ? state.bank : await getJSON(topic.file);
  const bank = state.bank;
  const best = loadBest(topic.id);
  app.innerHTML = "";

  const wrap = el("section", { class: "card setup" });
  wrap.appendChild(el("h1", {}, `${topic.emoji} ${bank.title}`));
  wrap.appendChild(el("p", { class: "muted" }, "Choose the units you want to practice."));

  const units = el("div", { class: "unit-list" });
  for (const u of bank.units) {
    const count = bank.questions.filter((q) => q.unit === u.id).length;
    const bestTxt = best[u.id] != null ? `<span class="best">Best ${best[u.id]}%</span>` : "";
    units.appendChild(el("label", { class: "unit" },
      `<input type="checkbox" value="${u.id}" checked>
       <span class="unit-name">${u.name}</span><span class="unit-count">${count} Qs</span>${bestTxt}`));
  }
  wrap.appendChild(units);

  const quick = el("div", { class: "row" });
  quick.appendChild(el("button", { class: "link", type: "button", onclick: () => units.querySelectorAll("input").forEach((i) => (i.checked = true)) }, "Select all"));
  quick.appendChild(el("button", { class: "link", type: "button", onclick: () => units.querySelectorAll("input").forEach((i) => (i.checked = false)) }, "Clear"));
  wrap.appendChild(quick);

  const opts = el("div", { class: "options" },
    `<label>Questions
       <select id="opt-count"><option value="10">10</option><option value="20" selected>20</option><option value="0">All</option></select>
     </label>
     <label>Type
       <select id="opt-type"><option value="all">Both</option><option value="mc">Multiple choice</option><option value="fill">Fill in the blank</option></select>
     </label>`);
  wrap.appendChild(opts);

  const err = el("p", { class: "error", role: "alert" });
  wrap.appendChild(err);

  wrap.appendChild(el("button", { class: "btn primary big", type: "button", onclick: () => {
    const picked = [...units.querySelectorAll("input:checked")].map((i) => i.value);
    const type = document.getElementById("opt-type").value;
    const count = parseInt(document.getElementById("opt-count").value, 10);
    let pool = bank.questions.filter((q) => picked.includes(q.unit) && (type === "all" || q.type === type));
    if (!pool.length) { err.textContent = "Pick at least one unit with questions of that type."; return; }
    pool = shuffle(pool);
    if (count) pool = pool.slice(0, count);
    startQuiz(pool, picked.length === 1 ? picked[0] : "mixed");
  } }, "Start quiz →"));

  wrap.appendChild(el("button", { class: "link back", type: "button", onclick: showHome }, "← All subjects"));
  app.appendChild(wrap);
}

function startQuiz(questions, unitKey) {
  state.quiz = {
    unitKey,
    questions: questions.map((q) => {
      if (q.type !== "mc") return q;
      // shuffle choices but remember where the right one went
      const order = shuffle(q.choices.map((_, i) => i));
      return { ...q, choices: order.map((i) => q.choices[i]), answer: order.indexOf(q.answer) };
    }),
    i: 0, correct: 0, missed: [],
  };
  showQuestion();
}

function showQuestion() {
  const qz = state.quiz;
  const q = qz.questions[qz.i];
  const unit = state.bank.units.find((u) => u.id === q.unit);
  let answered = false;
  app.innerHTML = "";

  const pct = Math.round((qz.i / qz.questions.length) * 100);
  app.appendChild(el("div", { class: "progress" }, `<div class="bar" style="width:${pct}%"></div>`));
  app.appendChild(el("div", { class: "q-meta" },
    `<span>Question ${qz.i + 1} of ${qz.questions.length}</span><span class="tag">${unit ? unit.name : ""}</span>`));

  const card = el("section", { class: "card question" });
  card.appendChild(el("div", { class: "prompt" }, fmt(q.prompt)));
  const fig = renderFigure(q.figure);
  if (fig) card.appendChild(fig);

  const feedback = el("div", { class: "feedback", "aria-live": "polite" });
  const next = el("button", { class: "btn primary hidden", type: "button" },
    qz.i + 1 < qz.questions.length ? "Next question →" : "See my score →");
  next.addEventListener("click", () => { qz.i++; qz.i < qz.questions.length ? showQuestion() : showResults(); });

  function finish(ok, correctText, note = "") {
    answered = true;
    if (ok) qz.correct++;
    else qz.missed.push({ q, correctText });
    feedback.className = "feedback " + (ok ? "good" : "bad");
    feedback.innerHTML = `<strong>${ok ? pick(["Nice!", "Correct!", "You got it!", "Great work!"]) : note ? "So close!" : "Not quite."}</strong>
      ${note ? `<div>${note}</div>` : ""}
      ${ok ? "" : `<div>Answer: <b>${fmt(correctText)}</b></div>`}
      ${q.explanation ? `<div class="explain">${fmt(q.explanation)}</div>` : ""}`;
    hintBtn.classList.add("hidden");
    next.classList.remove("hidden");
    next.focus();
  }

  if (q.type === "mc") {
    const list = el("div", { class: "choices" });
    q.choices.forEach((c, idx) => {
      const b = el("button", { class: "choice", type: "button" },
        `<span class="letter">${"ABCD"[idx] || idx + 1}</span><span>${fmt(c)}</span>`);
      b.addEventListener("click", () => {
        if (answered) return;
        const ok = idx === q.answer;
        list.querySelectorAll(".choice").forEach((x, j) => {
          x.disabled = true;
          if (j === q.answer) x.classList.add("right");
        });
        if (!ok) b.classList.add("wrong");
        finish(ok, q.choices[q.answer]);
      });
      list.appendChild(b);
    });
    card.appendChild(list);
  } else {
    const form = el("form", { class: "fill", autocomplete: "off" });
    const input = el("input", { type: "text", class: "answer", "aria-label": "Your answer",
      placeholder: q.placeholder || "Type your answer", inputmode: q.inputmode || "text", spellcheck: "false" });
    form.appendChild(input);
    form.appendChild(el("button", { class: "btn primary", type: "submit" }, "Check"));

    const keys = el("div", { class: "keys" });
    (state.bank.keys || ["−", "≤", "≥", "²", "³", "/", "(", ")", "x"]).forEach((k) => {
      keys.appendChild(el("button", { type: "button", class: "key", onclick: () => {
        const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? s;
        input.value = input.value.slice(0, s) + k + input.value.slice(e);
        input.focus(); input.setSelectionRange(s + k.length, s + k.length);
      } }, k));
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (answered || !input.value.trim()) return;
      const simplest = q.simplest ?? !!state.bank.simplest;
      const ok = AnswerCheck.isCorrect(input.value, q.answer, simplest);
      input.disabled = true;
      input.classList.add(ok ? "right" : "wrong");
      form.querySelector("button[type=submit]").disabled = true;
      keys.querySelectorAll("button").forEach((b) => (b.disabled = true));
      const unsimplified = !ok && simplest && AnswerCheck.isCorrect(input.value, q.answer, false);
      finish(ok, q.display || q.answer[0],
        unsimplified ? "That's the right amount, but it isn't in simplest form yet." : "");
    });
    card.appendChild(form);
    card.appendChild(keys);
    setTimeout(() => input.focus(), 0);
  }

  const hintBtn = el("button", { class: "link hint" + (q.hint ? "" : " hidden"), type: "button" }, "💡 Show a hint");
  hintBtn.addEventListener("click", () => { hintBtn.outerHTML = `<div class="hint-text">💡 ${fmt(q.hint)}</div>`; });
  card.appendChild(hintBtn);
  card.appendChild(feedback);
  card.appendChild(next);
  app.appendChild(card);
  app.appendChild(el("button", { class: "link back", type: "button", onclick: () => {
    if (confirmQuit()) showSetup(state.topic);
  } }, "← Quit quiz"));
}

function confirmQuit() {
  // Inline confirm without browser dialogs: second click within 3s confirms.
  const now = Date.now();
  if (state.quitArmed && now - state.quitArmed < 3000) { state.quitArmed = 0; return true; }
  state.quitArmed = now;
  const b = document.querySelector(".back");
  if (b) { b.textContent = "Click again to quit"; setTimeout(() => b && (b.textContent = "← Quit quiz"), 3000); }
  return false;
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// Banks with "prettyFractions": true show a/b as a stacked fraction.
function fmt(text) {
  if (text == null || !state.bank || !state.bank.prettyFractions) return text;
  return String(text).replace(/(\d+)\/(\d+)/g,
    '<span class="frac"><span class="num">$1</span><span class="den">$2</span></span>');
}

function showResults() {
  const qz = state.quiz;
  const total = qz.questions.length;
  const pct = Math.round((qz.correct / total) * 100);
  saveBest(state.topic.id, qz.unitKey, pct);
  const msg = pct === 100 ? "Perfect score! 🏆" : pct >= 80 ? "Awesome job! 🌟" : pct >= 60 ? "Good effort — keep going! 💪" : "Practice makes progress. Try again! 🚀";
  app.innerHTML = "";

  const card = el("section", { class: "card results" });
  card.appendChild(el("div", { class: "score-ring", style: `--pct:${pct}` }, `<span>${pct}%</span>`));
  card.appendChild(el("h1", {}, msg));
  card.appendChild(el("p", { class: "muted" }, `You got ${qz.correct} out of ${total} correct.`));

  if (qz.missed.length) {
    card.appendChild(el("h2", {}, "Let's review"));
    const list = el("ol", { class: "review" });
    for (const m of qz.missed) {
      list.appendChild(el("li", {}, `<div class="r-q">${fmt(m.q.prompt)}</div>
        <div class="r-a">Answer: <b>${fmt(m.correctText)}</b></div>
        ${m.q.explanation ? `<div class="explain">${fmt(m.q.explanation)}</div>` : ""}`));
    }
    card.appendChild(list);
  }

  const row = el("div", { class: "row actions" });
  if (qz.missed.length) {
    row.appendChild(el("button", { class: "btn primary", type: "button", onclick: () => {
      const orig = qz.missed.map((m) => state.bank.questions.find((q) => q.id === m.q.id));
      startQuiz(shuffle(orig), qz.unitKey);
    } }, "Retry missed"));
  }
  row.appendChild(el("button", { class: "btn", type: "button", onclick: () => showSetup(state.topic) }, "New quiz"));
  card.appendChild(row);
  app.appendChild(card);
}

// ---------- boot ----------
document.getElementById("home-link").addEventListener("click", (e) => { e.preventDefault(); showHome(); });

(async function init() {
  try {
    state.topics = await getJSON("data/topics.json");
    showHome();
  } catch (e) {
    app.innerHTML = `<div class="card"><h1>Couldn't load quizzes</h1>
      <p class="muted">If you opened this file directly, run a local server instead:
      <code>python3 -m http.server</code> and visit <code>http://localhost:8000</code>.</p></div>`;
    console.error(e);
  }
})();
