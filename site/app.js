import { check, LIMIT } from "./checker.js";
import { EXAMPLES, LEVELS, SIGNS, WORDS } from "./text.js";

const $ = id => document.getElementById(id);
const box = $("message");
let last = null;
const lang = () => document.documentElement.lang;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function marked({ text, signs }) {
  const spans = signs.flatMap(s => s.hits).sort((a, b) => a.start - b.start), parts = [];
  let at = 0;
  for (const { start, end } of spans) {
    if (end <= at) continue;
    const from = Math.max(at, start);
    parts.push(text.slice(at, from), el("mark", {}, text.slice(from, end)));
    at = end;
  }
  return [...parts, text.slice(at)];
}

function show(result) {
  last = result;
  const words = WORDS[lang()], [title, advice] = LEVELS[lang()][result.level];
  const signs = [...result.signs].sort((a, b) => b.strength - a.strength);
  $("result").className = `result ${result.level}`;
  $("verdict").textContent = title;
  $("advice").textContent = advice;
  $("cut").textContent = words.cut;
  $("cut").hidden = !result.cut;
  $("count").textContent = signs.length ? words.found(signs.length) : "";
  $("signs").replaceChildren(...signs.map(s => el("li", {}, el("strong", {}, SIGNS[lang()][s.id][0]), el("p", {}, SIGNS[lang()][s.id][1]))));
  $("quote").replaceChildren(...marked(result));
  $("result").hidden = false;
}

function run() {
  $("hint").textContent = "";
  if (!box.value.trim()) {
    $("hint").textContent = WORDS[lang()].empty;
    box.focus();
    return;
  }
  show(check(box.value));
  $("verdict").focus({ preventScroll: true });
  $("result").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

box.addEventListener("input", () => { $("hint").textContent = box.value.length > LIMIT ? WORDS[lang()].cut : ""; });
$("form").addEventListener("submit", event => { event.preventDefault(); run(); });
$("paste").addEventListener("click", async () => {
  try {
    box.value = await navigator.clipboard.readText();
    run();
  } catch {
    $("hint").textContent = WORDS[lang()].paste;
    box.focus();
  }
});
for (const id of ["clear", "again"]) $(id).addEventListener("click", () => {
  box.value = ""; last = null;
  $("hint").textContent = ""; $("result").hidden = true;
  box.focus({ preventScroll: true });
  $("form").scrollIntoView({ block: "center" });
});
for (const button of document.querySelectorAll("[data-example]")) button.addEventListener("click", () => {
  box.value = EXAMPLES[button.dataset.example];
  run();
});
// The message itself is left out, so a scam link is never passed on.
$("share").addEventListener("click", async () => {
  const signs = last.signs.map(s => `• ${SIGNS[lang()][s.id][0]}`).join("\n");
  const text = WORDS[lang()].share(LEVELS[lang()][last.level][0], signs);
  try {
    if (navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    $("shared").textContent = WORDS[lang()].copied;
  } catch { /* the person closed the share menu */ }
});

function setLanguage(choice) {
  document.documentElement.lang = choice;
  document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === choice));
  $("hint").textContent = $("shared").textContent = "";
  if (last) show(last);
}
document.querySelectorAll("[data-lang]").forEach(button => button.addEventListener("click", () => {
  setLanguage(button.dataset.lang);
  try { localStorage.setItem("lang", button.dataset.lang); } catch { /* private browsing */ }
}));
let saved;
try { saved = localStorage.getItem("lang"); } catch { /* private browsing */ }
setLanguage(saved === "en" ? "en" : "ms");
