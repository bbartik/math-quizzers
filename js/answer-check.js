// Fill-in-the-blank answer checking.
// Works in the browser (window.AnswerCheck) and in Node (module.exports) for tests.
(function (root) {
  const SUPERSCRIPTS = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-" };

  // Turn whatever a kid types into a canonical string.
  function normalize(raw) {
    let s = String(raw == null ? "" : raw).trim().toLowerCase();
    s = s.replace(/[−–—]/g, "-");            // unicode minus / dashes
    s = s.replace(/≤|=</g, "<=").replace(/≥|=>/g, ">=");
    // superscript runs -> ^digits  (x² -> x^2, 2⁻³ -> 2^-3)
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => "^" + [...m].map((c) => SUPERSCRIPTS[c]).join(""));
    s = s.replace(/\s*⁄\s*/g, "/");          // fraction slash
    // mixed numbers: "2 1/2" -> "2&1/2" (before spaces are stripped)
    s = s.replace(/^([-+]?\d+)\s+(\d+)\s*\/\s*(\d+)$/, "$1&$2/$3");
    s = s.replace(/[\s*·×]/g, "");           // spaces and multiplication signs
    s = s.replace(/^\+/, "");
    return s;
  }

  // Parse "5", "-2.5", "3/4", "-1/8", ".5" into a number; otherwise null.
  function toNumber(s) {
    if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return parseFloat(s);
    const mixed = s.match(/^([-+]?)(\d+)&(\d+)\/(\d+)$/);
    if (mixed) {
      if (+mixed[4] === 0) return null;
      return (mixed[1] === "-" ? -1 : 1) * (+mixed[2] + +mixed[3] / +mixed[4]);
    }
    const m = s.match(/^([-+]?)(\d+\.?\d*|\.\d+)\/(\d+\.?\d*|\.\d+)$/);
    if (m) {
      const den = parseFloat(m[3]);
      if (den === 0) return null;
      return (m[1] === "-" ? -1 : 1) * parseFloat(m[2]) / den;
    }
    return null;
  }

  // "x=5" -> "5" so a kid who writes the whole equation still gets credit.
  function stripVariable(s) {
    const m = s.match(/^[a-z]=(.+)$/);
    return m ? m[1] : s;
  }

  // exact = true: only the listed forms count (e.g. "simplest form" questions,
  // so 6/16 is not accepted for 3/8).
  function isCorrect(input, accepted, exact = false) {
    const given = normalize(input);
    if (!given) return false;
    const candidates = [given, stripVariable(given)];
    for (const ans of accepted) {
      const want = normalize(ans);
      const wantNum = toNumber(want);
      for (const g of candidates) {
        if (g === want) return true;
        if (!exact && wantNum !== null) {
          const gNum = toNumber(g);
          if (gNum !== null && Math.abs(gNum - wantNum) < 1e-9) return true;
        }
      }
    }
    return false;
  }

  const api = { normalize, toNumber, isCorrect };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AnswerCheck = api;
})(typeof window !== "undefined" ? window : globalThis);
