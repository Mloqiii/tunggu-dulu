import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check, LIMIT, links, SIGNS } from "../site/checker.js";
import { EXAMPLES, SIGNS as WORDING } from "../site/text.js";

const kind = text => links(text).map(l => l.kind);
const ids = text => check(text).signs.map(s => s.id);

test("a link is official only if the end of its address is", () => {
  assert.deepEqual(kind("mybayar.rmp.gov.my"), ["official"]);
  assert.deepEqual(kind("https://rmp.gov.my.pay-contoh.top/saman"), ["unknown"]);
  assert.deepEqual(kind("https://mybayar-rmp-gov-my.com"), ["unknown"]);
  assert.deepEqual(kind("http://notgov.my/x"), ["unknown"]);
  assert.deepEqual(kind("https://maybank2u.com.my@pay-contoh.top"), ["unknown"]);
  assert.deepEqual(kind("https://pay-contoh.top/www.maybank2u.com.my"), ["unknown"]);
  assert.deepEqual(kind("bit.ly/abc"), ["short"]);
});
test("a missing space or an email address is not a link", () => {
  assert.deepEqual(kind("i will send you.my mom is out"), []);
  assert.deepEqual(kind("email ali@contoh.com"), []);
});
test("real advice not to share a code is not a warning sign", () => {
  assert.equal(check("Jangan kongsi TAC ini dengan sesiapa").level, "none");
  assert.equal(check("Never share your OTP with anyone").level, "none");
  assert.ok(ids("Tolong hantar kod TAC kepada saya").includes("code"));
});
test("short risky requests are caught, ordinary messages are not", () => {
  for (const m of ["give me 300", "Give me RM300", "bagi aku 300", "pinjam duit", "boleh pinjam 200?", "lend me 50 ringgit", "nak pinjam duit sikit", "send me money", "tolong hantar rm50", "transfer 300", "pay me 300", "bayar 300 sekarang", "top up 50 for me",
    "what is your pin", "whats your password", "apa kod tac awak", "send ic number", "hantar gambar ic", "click this link", "tekan pautan ini", "you win 1000"])
    assert.notEqual(check(m).level, "none", m), assert.ok(["some", "high"].includes(check(m).level), m);
  for (const m of ["give me 10 minutes", "bagi saya 15 minit", "jumpa pukul 300", "send me the photos", "need 20 people for the event", "what's the wifi password", "bawa kad pengenalan esok", "jangan klik pautan ini", "you won't believe this", "bayar parking dulu", "never send money to strangers"])
    assert.equal(check(m).level, "none", m);
});
test("invisible and styled letters do not hide a scam", () => {
  assert.ok(ids("Tolong hantar kod T\u200BA\u200BC kepada saya").includes("code"));
  assert.ok(ids("𝐒𝐞𝐰𝐚 𝐚𝐤𝐚𝐮𝐧 𝐛𝐚𝐧𝐤 anda").includes("mule"));
});
test("messages in other scripts are not called clean", () => {
  assert.equal(check("恭喜您中奖了请点击领取奖金谢谢").level, "unread");
  assert.equal(check("300").level, "unread");
  assert.equal(check("ok").level, "short");
});
test("every sign has wording in both languages", () => {
  for (const lang of ["ms", "en"]) assert.deepEqual(Object.keys(WORDING[lang]).sort(), SIGNS.map(s => s.id).sort());
});
test("the examples on the page behave as labelled", () => {
  for (const id of ["summons", "family", "job"]) assert.equal(check(EXAMPLES[id]).level, "high", id);
  assert.equal(check(EXAMPLES.bank).level, "none");
});
test("accuracy stays at least as good as published", () => {
  const messages = JSON.parse(readFileSync(new URL("messages.json", import.meta.url), "utf8"));
  const hidden = kind => messages[kind].filter((_, i) => i % 2).map(m => check(m).level);
  assert.ok(hidden("scam").filter(l => l !== "none").length >= 23);
  assert.equal(hidden("genuine").filter(l => l === "high").length, 0);
});
test("a message over the limit says so, and one at the limit is fully checked", () => {
  const risky = " hantar kod TAC", filler = "a b ".repeat(LIMIT);
  const full = check(filler.slice(0, LIMIT - risky.length) + risky);
  assert.equal(full.cut, false);
  assert.ok(full.signs.some(s => s.id === "code"));
  assert.equal(check(filler.slice(0, LIMIT) + risky).cut, true);
});
test("app files are still found", () => {
  for (const m of ["KadKahwin.apk", "buka https://contoh.top/files/kad.v2.apk", "muat turun apk ini"]) assert.ok(ids(m).includes("app"), m);
});
test("a very long message is checked quickly", () => {
  for (const part of ["bayar ", "a.", "jangan hantar kod ", "0123456789", "a", "a-", "http://a.b/", "PDRM http://a.b/ "]) {
    const start = performance.now();
    check(part.repeat(LIMIT / part.length + 1));
    assert.ok(performance.now() - start < 500, part);
  }
});
