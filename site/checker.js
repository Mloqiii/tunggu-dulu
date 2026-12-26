// Finds warning signs in a message. Every sign can be explained, and nothing is sent anywhere.

// Only the end of an address shows who owns it: "rmp.gov.my.pay.top" belongs to pay.top.
const OFFICIAL = ["gov.my", "edu.my", "mil.my", "maybank2u.com.my", "maybank.com", "maybank.com.my", "cimb.com.my", "cimbclicks.com.my",
  "pbebank.com", "publicbankgroup.com", "rhbgroup.com", "hlb.com.my", "ambank.com.my", "ambankgroup.com", "bankislam.com", "bankislam.com.my",
  "bankrakyat.com.my", "mybsn.com.my", "bsn.com.my", "pos.com.my", "dhl.com", "tnb.com.my", "mytnb.com.my", "touchngo.com.my",
  "tngdigital.com.my", "shopee.com.my", "lazada.com.my", "grab.com", "unifi.com.my", "celcomdigi.com", "maxis.com.my", "u.com.my",
  "airasia.com", "petronas.com", "netflix.com", "whatsapp.com", "google.com", "youtube.com", "facebook.com", "instagram.com", "tiktok.com"];
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy", "is.gd", "s.id", "shorturl.at", "ow.ly", "goo.gl", "tiny.cc", "rebrand.ly"];
const CHAT = ["wa.me", "wasap.my", "t.me", "telegram.me", "api.whatsapp.com", "chat.whatsapp.com"];
const ENDINGS = "com|net|org|my|info|biz|co|io|me|ly|gl|at|gd|cc|top|xyz|vip|site|online|shop|store|click|live|win|buzz|icu|club|link|app|page|dev|work|loan|cfd|sbs|cyou|rest|monster|pw|ru|cn|asia|life|world|today|pro|fun|space|website|tk|ml|ga|cf|gq|id|sg";
const LINK = new RegExp(String.raw`(?:https?:\/\/|www\.)[^\s<>"']+|(?<![@\w.-])(?:[a-z0-9-]+\.)+(?:${ENDINGS})(?![\w-])(?:[\/?#][^\s<>"']*)?`, "gi");

// "send you.my mom" is a missing space, not a web address.
const MISSED_SPACE = /^[a-z]+\.(?:my|me|id|at|is|io|co|app|link|live|life|world|today|work|space|fun|pro|win|rest|page|shop|store|click|info)$/i;

const belongsTo = (host, list) => list.some(d => host === d || host.endsWith("." + d));

export function links(text) {
  return [...text.matchAll(LINK)].filter(match => !MISSED_SPACE.test(match[0])).map(match => {
    const url = match[0].replace(/[.,;:!?)\]]+$/, "");
    const address = url.replace(/^https?:\/\//i, "").split(/[\/?#]/)[0];
    // "maybank.com@pay.top" opens pay.top
    const host = address.split("@").pop().split(":")[0].toLowerCase().replace(/\.$/, "");
    const kind = belongsTo(host, CHAT) ? "chat" : belongsTo(host, SHORTENERS) ? "short" : belongsTo(host, OFFICIAL) ? "official" : "unknown";
    return { start: match.index, end: match.index + url.length, host, kind };
  });
}

const find = pattern => text => [...text.matchAll(pattern)].map(m => ({ start: m.index, end: m.index + m[0].length }));
const NEVER = /\b(?:jangan|jgn|never|not|don'?t|won'?t|tidak|takkan|tak)\b[^.!?\n]{0,60}$/i;
// Skips real advice such as "never share your TAC".
const unlessWarned = search => text => search(text).filter(hit => !NEVER.test(text.slice(Math.max(0, hit.start - 90), hit.start)));

const CODE = String.raw`(?:\b(?:otp|tac|pin|cvv|password|kata\s?laluan)\b|\b(?:\d|six|enam)[\s-]?digits?\b|\b(?:kod|codes?)\b|card (?:number|details)|(?:nombor|no\.?|maklumat) kad\b(?! pengenalan)|(?:nombor|no\.?) akaun bank)`;
const GIVE = String.raw`\b(?:send|give|share|tell|forward|enter|update|provide|bagi|beri|berikan|bg|hantar|kongsi|masukkan|isi|serahkan|diserahkan|tuntut)\b`;

const NAMES = /\b(?:pdrm|polis|police|jpj|lhdn|hasil|kwsp|epf|perkeso|socso|bank negara|bnm|mysejahtera|mcmc|maybank|cimb|public bank|rhb|hong leong|ambank|bank islam|bank rakyat|bsn|pos (?:malaysia|laju)|dhl|j&t|tnb|touch ?(?:'?n'?|and) ?go|tng|shopee|lazada|celcom|digi|maxis|u mobile|unifi|petronas|netflix|whatsapp|bantuan str|kastam|customs)\b/gi;

// "give me 300" and "pinjam duit" ask for money without writing RM. "give me 10 minutes" does not.
const AMOUNT = String.raw`(?:(?:rm|myr|\$) ?\d[\d,.]*|\d[\d,]*(?:\.\d+)? ?(?:ringgit|bucks|dollars?|hengget)\b|\d{2,}[\d,.]*k?\b(?! ?(?:%|am\b|pm\b|min|sec|saat|hours?|hrs?|jam|days?|hari|weeks?|minggu|months?|bulan|years?|tahun|people|orang|pcs|keping|biji|kg|km|x\b|\/|:|-)))`;
const ASK = String.raw`\b(?:(?:give|lend|send|loan|borrow|spare)(?: (?:me|us))?|need|pay|transfer|bank[ -]?in|top ?up|reload|bayar|bagi|beri|hantar|pinjam(?:kan)?|minta|hulur(?:kan)?|tolong)\b(?: (?:me|us|saya|sy|aku|i|kat|dekat|kepada|duit|wang|sikit|dulu|sebanyak|dalam|about|some|you|your|a|quick)){0,4} ${AMOUNT}|\b(?:lend|borrow|give|send|need|pinjam(?:kan)?|minta|hulur(?:kan)?|perlu(?:kan)?|bagi)\b(?: (?:me|us|saya|sy|aku|some|a little|sikit|the|your|sedikit|nak|guna|pakai|quick)){0,3} (?:money|cash|duit|wang)\b`;

// Strengths are added up: 4 or more is a strong warning, 2 or 3 is "check first", 1 alone says nothing.
export const SIGNS = [
  { id: "code", strength: 4, find: unlessWarned(find(new RegExp(`${GIVE}[^.!?\\n]{0,45}?${CODE}|${CODE}[^.!?\\n]{0,30}?${GIVE}|\\b(?:what(?:'?s| is)|tell me) your (?:otp|tac|pin|cvv|password)\\b|\\bapa (?:kod |no\\.? |nombor )?(?:otp|tac|pin|password|kata laluan)\\b`, "gi"))) },
  { id: "app", strength: 4, find: find(/[^\s.]{0,60}\.apk\b|\b(?:install|muat turun|download|pasang)\b[^.!?\n]{0,30}\bapk\b/gi) },
  { id: "link", strength: 3, find: text => links(text).filter(l => l.kind === "unknown" || l.kind === "short") },
  { id: "family", strength: 3, find: find(/\b(?:new (?:phone )?number|(?:nombor|no\.?|number) (?:telefon )?baru|(?:phone|telefon|hp|handphone)(?: \w+)? (?:broke|broken|rosak|hilang|lost))\b/gi) },
  { id: "mule", strength: 4, find: find(/\b(?:sewa|beli|jual|pinjam|rent|sell)\b[^.!?\n]{0,20}(?:akaun bank|bank accounts?|kad atm)/gi) },
  { id: "secret", strength: 4, find: text => find(/\b(?:jangan|jgn|do not|don'?t)\b (?:beritahu|bagitahu|bagitau|maklumkan|tell|inform)\b[^.!?\n]{0,45}/gi)(text).filter(h => !/\b(?:tac|otp|pin|code|kod|password|kata laluan)\b/i.test(text.slice(h.start, h.end))) },
  { id: "safeAccount", strength: 4, find: find(/\bakaun (?:selamat|sementara)\b|\bsafe account\b/gi) },
  { id: "giftcard", strength: 4, find: find(/\b(?:gift ?cards?|kad hadiah|steam cards?)\b/gi) },
  { id: "invest", strength: 4, find: find(/\b(?:guaranteed|dijamin|pasti)\b[^.!?\n]{0,25}\b(?:profits?|returns?|untung|pulangan)\b|\b(?:profits?|untung|keuntungan|pulangan)\b[^.!?\n]{0,25}(?:\bguaranteed|\bdijamin|\d+ ?%)|\bpulangan (?:sebanyak )?rm ?[\d,.]+/gi) },
  { id: "recover", strength: 4, find: find(/\b(?:recover|dapatkan (?:semula|balik)|get back)\b[^.!?\n]{0,30}\b(?:money|duit|wang|funds?)\b[^.!?\n]{0,30}\b(?:scam\w*|tipu|lost|hilang)\b/gi) },
  { id: "job", strength: 3, find: find(/\b(?:rm ?[\d,.]+(?: ?(?:-|hingga|to) ?(?:rm ?)?[\d,.]+)?) ?(?:sehari|se ?jam|per day|a day|daily|per hour)\b|\blike videos?\b|\b(?:simple|easy) tasks?\b|\btugasan mudah\b|\bunlock your commission\b|\b(?:dapat|earn) komis[ie]n\b/gi) },
  { id: "fee", strength: 3, find: find(/\b(?:bayar|pay|just pay)\b[^.!?\n]{0,30}\b(?:yuran (?:proses\w*|peguam|pendaftaran|pelepasan)|processing fee|upfront fee|release|clearance|duty fee|delivery|penghantaran)\b/gi) },
  { id: "prize", strength: 2, find: find(/\b(?:you have won|you'?ve won|you w[io]n(?!') ?(?:a|an|the|rm ?[\d,.]*|\d[\d,.]*)|you won(?!')|lucky winner|(?:telah |anda )(?:me)?menang\w*|memenangi|anda (?:telah )?(?:terpilih|layak menerima)|bertuah|giveaway|hadiah wang)\b/gi) },
  { id: "threat", strength: 3, find: find(/\b(?:waran|warrant|arrest(?:ed)?|ditangkap|tangkap|tindakan (?:mahkamah|undang-undang)|legal action|high court|pengubahan wang haram|money laundering|senarai hitam|blacklist(?:ed)?)\b/gi) },
  { id: "blocked", strength: 2, find: find(/\b(?:(?:akan |telah |akan di|telah di)(?:digantung|disekat|dibatalkan|ditamatkan|dipotong|ditutup|dibekukan)|(?:has been|will be|is) (?:locked|suspended|deactivated|blocked|closed|disabled)|avoid suspension)\b/gi) },
  { id: "debt", strength: 2, find: find(/\b(?:saman tertunggak|unpaid (?:toll|fines?|summons(?:es)?))\b/gi) },
  { id: "loan", strength: 2, find: find(/\b(?:tanpa (?:ctos|dokumen|penjamin)|no ctos|loan\b[^.!?\n]{0,25}\bapproved|pinjaman\b[^.!?\n]{0,25}\blulus)\b/gi) },
  { id: "money", strength: 2, find: unlessWarned(find(/\b(?:bank[ -]?in|transfer|pindahkan|deposit|top[ -]?up|bayar(?:an)?|pay|derma)\b[^.!?\n]{0,40}?(?:rm ?[\d,.]*\d|\bakaun\b|\baccount\b)/gi)) },
  { id: "ask", strength: 2, find: unlessWarned(find(new RegExp(ASK, "gi"))) },
  { id: "verify", strength: 2, find: unlessWarned(find(/\b(?:sahkan|verify|kemas ?kini|update)\b[^.!?\n]{0,25}\b(?:akaun|account|details|maklumat|nombor|number|alamat|registration)\b/gi)) },
  { id: "pretend", strength: 2, find: text => {
    const found = links(text);
    if (!found.some(l => l.kind === "unknown" || l.kind === "short")) return [];
    return find(NAMES)(text).filter(h => !found.some(l => h.start >= l.start && h.end <= l.end));
  } },
  { id: "officer", strength: 1, find: find(/\b(?:saya|hubungi|bercakap dengan|i am|this is|speak (?:to|with)|contact)\b[^.!?\n]{0,15}\b(?:pegawai|sarjan|inspektor|koperal|polis|kastam|officer|police|sergeant|inspector|customs|court)\b/gi) },
  { id: "payFirst", strength: 1, find: find(/\b(?:transfer|bank[ -]?in|bayar|deposit|pay)\b[^.!?\n]{0,30}\b(?:dulu|dahulu|first|upfront|untuk booking)\b/gi) },
  { id: "identity", strength: 2, find: unlessWarned(find(new RegExp(`${GIVE}[^.!?\\n]{0,25}?\\b(?:ic|mykad|kad pengenalan|passport|pasport)\\b`, "gi"))) },
  { id: "click", strength: 2, find: unlessWarned(find(/\b(?:click|tap|open|tekan|klik|buka)\b (?:on )?(?:(?:this|the|here|pautan|link|di)\b ?){1,3}(?:link|here|below|ini|sini|bawah)\b/gi)) },
  { id: "chat", strength: 1, find: text => [...links(text).filter(l => l.kind === "chat"), ...find(/\b(?:join|contact|hubungi)\b[^.!?\n]{0,20}\btelegram\b/gi)(text)] },
  { id: "urgent", strength: 1, find: find(/\b(?:segera|serta[- ]merta|urgent|immediately|hari ini (?:juga|sahaja)|(?:bayar|pay|tutup|claim|today)[^.!?\n]{0,15}(?:hari ini|sekarang|now|today)|(?:dalam masa|within) \d+ (?:jam|minit|hours?|minutes?)|before it expires|limited slots?|slot terhad|banyak orang nak|ramai tanya)\b/gi) },
];

export const LIMIT = 20000;

export function readable(text) {
  const letters = text.match(/\p{L}/gu) || [];
  return letters.length > 0 && letters.filter(c => /[a-z]/i.test(c)).length / letters.length > .6;
}

// Removes invisible characters and look-alike styled letters used to dodge filters.
export const clean = text => text.normalize("NFKC").replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, "").replace(/[\u2018\u2019]/g, "'").trim();

export function check(raw) {
  const text = clean(raw.slice(0, LIMIT));
  const signs = SIGNS.map(s => ({ id: s.id, strength: s.strength, hits: s.find(text) })).filter(s => s.hits.length)
    // "money" and "ask" are the same evidence, so they count once.
    .filter((s, _, all) => s.id !== "ask" || !all.some(o => o.id === "money"));
  const score = signs.reduce((total, s) => total + s.strength, 0);
  const tooShort = (text.match(/\p{L}/gu) || []).length < 8;
  const level = signs.length ? (score >= 4 ? "high" : score >= 2 ? "some" : "none") : !readable(text) ? "unread" : tooShort ? "short" : "none";
  return { text, level, score, signs, cut: raw.length > LIMIT };
}
