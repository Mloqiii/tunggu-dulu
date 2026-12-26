// Measures the checker. Even-numbered messages were used to improve the rules; odd-numbered ones were kept hidden until the end.
import { readFileSync } from "node:fs";
import { check } from "../site/checker.js";

const messages = JSON.parse(readFileSync(new URL("messages.json", import.meta.url), "utf8"));
const set = process.argv[2] === "hidden" ? 1 : 0;
for (const kind of ["scam", "genuine"]) {
  const results = messages[kind].filter((_, i) => i % 2 === set).map(m => ({ m, ...check(m) }));
  const count = level => results.filter(r => r.level === level).length;
  console.log(`${kind}: ${results.length} messages, high ${count("high")}, some ${count("some")}, none ${count("none")}`);
  for (const r of results) if (kind === "scam" ? r.level !== "high" : r.level !== "none") console.log(`  ${r.level} [${r.signs.map(s => s.id)}] ${r.m}`);
}
