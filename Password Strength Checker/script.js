"use strict";

/* ==========================================================
   Password Strength Checker: logic
   1. User types a password.
   2. analyze() checks it against the rules.
   3. render() updates the padlock, bar, checklist and tips.
   Everything runs in the browser. Nothing is sent anywhere.
   ========================================================== */

// ---------- Page theme (light / dark) ----------
// Bootstrap 5.3 reads data-bs-theme, so we copy the visitor's system setting into it.
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
const applyTheme = () =>
  document.documentElement.setAttribute("data-bs-theme", darkQuery.matches ? "dark" : "light");
applyTheme();
darkQuery.addEventListener("change", applyTheme);

// ---------- Shortcuts to page elements ----------
const $ = (id) => document.getElementById(id);
const main = $("main");
const input = $("password");
const hint = $("hint");

// ---------- Data ----------
const COMMON_WORDS = [
  "password", "passw0rd", "123456", "12345678", "qwerty", "letmein", "admin",
  "welcome", "iloveyou", "abc123", "monkey", "dragon", "login", "football",
  "summer", "winter", "111111", "000000", "princess", "master"
];

// Rows of keys and characters that make easy-to-guess sequences (abc, 123, qwe ...)
const SEQUENCES = [
  "qwertyuiop", "asdfghjkl", "zxcvbnm", "0123456789", "abcdefghijklmnopqrstuvwxyz"
];

const EXAMPLES = [
  { value: "password1", tag: "weak" },
  { value: "sunshine2024", tag: "medium" },
  { value: "Blue!Falcon92", tag: "strong" },
  { value: "mango-Lantern-47-Orbit#", tag: "very strong" }
];

const LEVEL_NAME = {
  none: "Start typing",
  weak: "Weak",
  medium: "Medium",
  strong: "Strong",
  very: "Very Strong"
};
const LEVEL_CAPTION = {
  none: "Waiting for input",
  weak: "Weak / Poor",
  medium: "Medium / Fair",
  strong: "Strong / Secure",
  very: "Very Strong / Excellent"
};
const LEVEL_TEXT = {
  none: "",
  weak: "Easy to guess. Change it before using it anywhere.",
  medium: "Acceptable for low-risk accounts, but it can be better.",
  strong: "Good. A few more characters would make it excellent.",
  very: "Long, varied and hard to guess."
};
// Each level fills the bar within its own range (in %)
const LEVEL_RANGE = {
  none: [0, 0], weak: [8, 30], medium: [35, 60], strong: [65, 85], very: [90, 100]
};

// ---------- Password checks ----------
const hasLower = (p) => /[a-z]/.test(p);
const hasUpper = (p) => /[A-Z]/.test(p);
const hasNumber = (p) => /[0-9]/.test(p);
const hasSymbol = (p) => /[^A-Za-z0-9]/.test(p);
const hasRepeat = (p) => /(.)\1\1/.test(p); // same character 3 times in a row
const isCommon = (p) => COMMON_WORDS.some((word) => p.toLowerCase().includes(word));

function hasSequence(p) {
  const lower = p.toLowerCase();
  for (let i = 0; i + 3 <= lower.length; i++) {
    const piece = lower.slice(i, i + 3);
    const reversed = [...piece].reverse().join("");
    if (SEQUENCES.some((row) => row.includes(piece) || row.includes(reversed))) return true;
  }
  return false;
}

const countTypes = (p) =>
  [hasLower(p), hasUpper(p), hasNumber(p), hasSymbol(p)].filter(Boolean).length;

// The requirements shown in the checklist
const REQUIREMENTS = [
  { id: "len8",  text: "At least 8 characters",   test: (p) => p.length >= 8 },
  { id: "len12", text: "At least 12 characters",  test: (p) => p.length >= 12, note: "recommended" },
  { id: "lower", text: "A lowercase letter (a-z)", test: hasLower },
  { id: "upper", text: "An uppercase letter (A-Z)", test: hasUpper },
  { id: "num",   text: "A number (0-9)",           test: hasNumber },
  { id: "sym",   text: "A symbol (such as ! ? # $ %)", test: hasSymbol },
  {
    id: "pattern",
    text: "No common word, sequence or repeated run",
    test: (p) => !isCommon(p) && !hasSequence(p) && !hasRepeat(p)
  }
];

// ---------- Strength calculation ----------
function getLevel(p) {
  if (!p) return "none";
  const types = countTypes(p);
  const patterns = hasSequence(p) || hasRepeat(p);

  if (isCommon(p) || p.length < 8 || types < 2) return "weak";
  if (p.length >= 14 && types === 4 && !patterns) return "very";
  if (p.length >= 10 && types >= 3 && !patterns) return "strong";
  return "medium";
}

// Rough "bits of entropy" estimate, used only to move the percentage inside a level
function estimateBits(p) {
  if (!p) return 0;
  const pool =
    (hasLower(p) ? 26 : 0) + (hasUpper(p) ? 26 : 0) + (hasNumber(p) ? 10 : 0) + (hasSymbol(p) ? 33 : 0);
  let length = p.length;
  if (hasRepeat(p)) length -= 2;
  if (hasSequence(p)) length -= 3;
  let bits = Math.max(length, 1) * Math.log2(pool || 1);
  if (isCommon(p)) bits = Math.min(bits, 14);
  return bits;
}

function getPercent(level, bits) {
  const [low, high] = LEVEL_RANGE[level];
  const t = Math.min(bits, 100) / 100;
  return Math.round(low + (high - low) * t);
}

// ---------- Suggestions ----------
function getSuggestions(p, level) {
  if (!p) return ["Type a password above to get feedback."];
  if (level === "very") {
    return ["Nothing to fix. Store it in a password manager and use it for one account only."];
  }

  const tips = [];
  if (isCommon(p)) tips.push('Avoid common words like "password", "summer" or "qwerty". Attackers try them first.');
  if (p.length < 8) tips.push(`Use at least 8 characters. ${8 - p.length} more to reach the minimum.`);
  else if (p.length < 14) tips.push("Make it 14 or more characters. Length helps more than any other change.");
  if (!hasUpper(p)) tips.push("Add an uppercase letter.");
  if (!hasLower(p)) tips.push("Add a lowercase letter.");
  if (!hasNumber(p)) tips.push("Add a number.");
  if (!hasSymbol(p)) tips.push("Add a symbol such as ! ? # or %.");
  if (hasSequence(p)) tips.push('Avoid sequences like "abc", "123" or "qwe".');
  if (hasRepeat(p)) tips.push("Avoid repeating the same character three times in a row.");
  if (!tips.length) tips.push("Try a longer passphrase made of several unrelated words.");
  return tips;
}

// ---------- Build the parts of the page that never change ----------
// Requirements checklist
REQUIREMENTS.forEach((req) => {
  const li = document.createElement("li");
  li.id = `req-${req.id}`;
  li.className = "list-group-item";
  li.innerHTML =
    `<span class="mark" aria-hidden="true">&#10003;</span><span>${req.text}</span>` +
    (req.note ? `<span class="opt">${req.note}</span>` : "");
  $("checklist").appendChild(li);
});

// Example password buttons
EXAMPLES.forEach((example) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-sm btn-outline-secondary";
  btn.append(example.value);
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = example.tag;
  btn.appendChild(tag);
  btn.addEventListener("click", () => {
    input.value = example.value;
    hint.textContent = "Example loaded. Replace it with your own password.";
    render();
  });
  $("examples").appendChild(btn);
});

// ---------- Update the page ----------
function render() {
  const password = input.value;
  const level = getLevel(password);
  const percent = getPercent(level, estimateBits(password));

  // Colors come from data-level (see styles.css)
  main.setAttribute("data-level", level);

  // Padlock: open for none/weak, closed for everything else
  const open = level === "none" || level === "weak";
  $("lock-use").setAttribute("href", open ? "#lock-open" : "#lock-closed");

  // Text
  $("level-label").textContent = LEVEL_NAME[level];
  $("level-text").textContent = LEVEL_TEXT[level];
  $("caption").textContent = LEVEL_CAPTION[level];
  $("percent").textContent = `${percent}%`;

  // Bar: 10 segments
  const filled = percent ? Math.max(1, Math.round(percent / 10)) : 0;
  [...$("bar").children].forEach((segment, i) => segment.classList.toggle("on", i < filled));

  // Checklist
  REQUIREMENTS.forEach((req) => {
    const li = $(`req-${req.id}`);
    const state = !password ? "" : req.test(password) ? "ok" : "fail";
    li.className = `list-group-item ${state}`.trim();
    li.querySelector(".mark").innerHTML = state === "fail" ? "&#10005;" : "&#10003;";
  });

  // Suggestions
  const list = $("suggestions");
  list.innerHTML = "";
  getSuggestions(password, level).forEach((tip) => {
    const li = document.createElement("li");
    if (level === "very") li.className = "good";
    li.textContent = tip;
    list.appendChild(li);
  });
}

// ---------- Events ----------
// Re-check on every key press
input.addEventListener("input", () => {
  hint.textContent = "Your password stays in this browser and is never sent anywhere.";
  render();
});

// Random password generator (uses the browser's secure random numbers)
function randomInt(max) {
  const limit = Math.floor(4294967296 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

function generatePassword(length = 18) {
  const groups = [
    "abcdefghijkmnopqrstuvwxyz",
    "ABCDEFGHJKLMNPQRSTUVWXYZ",
    "23456789",
    "!@#$%^&*?-_+="
  ];
  const all = groups.join("");
  // One character from every group first, so all 4 types are always present
  const chars = groups.map((group) => group[randomInt(group.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  // Shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

$("generate-btn").addEventListener("click", () => {
  let password = generatePassword();
  if (hasSequence(password) || hasRepeat(password)) password = generatePassword();
  input.value = password;
  hint.textContent = "Generated in your browser. Copy it into a password manager.";
  render();
});

// Copy to clipboard (the button briefly shows the result)
$("copy-btn").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  const flash = (text) => {
    button.textContent = text;
    setTimeout(() => (button.textContent = "Copy"), 2000);
  };
  if (!input.value) return flash("Nothing to copy");
  try {
    await navigator.clipboard.writeText(input.value);
    flash("Copied!");
  } catch (error) {
    input.select();
    flash("Press Ctrl+C");
  }
});

// Page render
render();
