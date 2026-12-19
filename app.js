"use strict";
/* HashiKhela: Bangla fun hub. Everything runs in the browser.
   Friend-test quizzes travel inside the share link itself, no server needed. */

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { el.hidden = true; }, 3200);
}
function hashCode(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
const pick = (arr, seed) => arr[seed % arr.length];

/* ---------- Navigation ---------- */
function show(view) {
  document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== "view-" + view; });
  window.scrollTo({ top: 0, behavior: "smooth" });
  recordToolUse(view);
  if (view === "quiz") renderQuizList();
  if (view === "riddle") startRiddles();
  if (view === "friend") startFriend();
}
document.addEventListener("click", (e) => {
  const nav = e.target.closest("[data-nav]");
  if (nav) { e.preventDefault(); show(nav.dataset.nav); }
});

/* ---------- Tool usage counts (how many people played each tool) ----------
   Anonymous counter only: no name, no personal data is sent.
   Each browser counts once per tool, so the number means people, not clicks. */
const HK_TOOLS = ["quiz", "love", "name", "riddle", "friend"];
const HK_RPC = "https://rmagavbbldewnxnndafv.supabase.co/rest/v1/rpc/";
const HK_KEY = "sb_publishable_PeJZtl7FSE0XG-HGMeE4Kg__-tlqija";
const bnNum = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const toolCounts = {};
function renderToolCounts() {
  document.querySelectorAll("[data-users]").forEach((el) => {
    const n = toolCounts[el.dataset.users];
    el.textContent = typeof n === "number" ? `👥 ${bnNum(n)} জন খেলেছে` : "";
  });
}
async function hkRpc(fn, body) {
  const r = await fetch(HK_RPC + fn, {
    method: "POST",
    headers: { apikey: HK_KEY, Authorization: "Bearer " + HK_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  if (!r.ok) throw new Error("count failed");
  return r.json();
}
async function loadToolCounts() {
  try {
    const rows = await hkRpc("hashikhela_tool_counts");
    rows.forEach((row) => { toolCounts[row.tool] = Number(row.uses); });
    renderToolCounts();
  } catch (_) { /* counts are decoration; never break the games */ }
}
async function recordToolUse(view) {
  if (!HK_TOOLS.includes(view)) return;
  const flag = "hk_used_" + view;
  try {
    if (localStorage.getItem(flag)) return;
    localStorage.setItem(flag, "1");
  } catch (_) { return; }
  try {
    const n = await hkRpc("hashikhela_use_tool", { p_tool: view });
    if (typeof n === "number") { toolCounts[view] = n; renderToolCounts(); }
  } catch (_) {
    try { localStorage.removeItem(flag); } catch (_) {}
  }
}
loadToolCounts();

/* ---------- Share helpers ---------- */
function shareRow(text, url) {
  const u = encodeURIComponent(url || location.href.split("?")[0]);
  const t = encodeURIComponent(text);
  return `<div class="share-row">
    <a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${t}%20${u}">WhatsApp-এ পাঠাও</a>
    <a class="fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${t}">Facebook-এ শেয়ার</a>
    <button type="button" data-copy="${esc(text)}">লেখা কপি করো</button>
  </div>`;
}
document.addEventListener("click", async (e) => {
  const copyBtn = e.target.closest("[data-copy]");
  if (copyBtn) {
    try { await navigator.clipboard.writeText(copyBtn.dataset.copy + " " + location.href.split("?")[0]); toast("কপি হয়ে গেছে! 🎉"); }
    catch (_) { toast("কপি করা যায়নি, স্ক্রিনশট নাও 📸"); }
  }
  const dl = e.target.closest("[data-download]");
  if (dl) downloadCard(dl.dataset.download, dl.dataset.lines || "");
});
function downloadCard(emoji, linesText) {
  const canvas = $("shareCanvas"), ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
  grad.addColorStop(0, "#ff4d7e"); grad.addColorStop(1, "#7c3aed");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1080, 1080);
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.font = "200px serif"; ctx.fillText(emoji, 540, 330);
  const lines = linesText.split("|");
  ctx.font = "bold 72px 'Hind Siliguri', sans-serif";
  lines.slice(0, 3).forEach((line, i) => ctx.fillText(line, 540, 520 + i * 105));
  ctx.font = "bold 46px 'Hind Siliguri', sans-serif";
  ctx.fillText("😂 HashiKhela · হাসিখেলা", 540, 980);
  const a = document.createElement("a");
  a.download = "hashikhela-result.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
  toast("ছবি ডাউনলোড হচ্ছে 📸");
}

/* ---------- Daily card ---------- */
const DAILY = [
  { e: "🧠", t: "আজকের মজা: হাজারটা কুইজ আর ধাঁধা!", p: "যেকোনো একটা খেলো, বন্ধুদেরও পাঠিয়ে দাও!", v: "quiz" },
  { e: "❤️", t: "আজকের মজা: লাভ % টেস্ট", p: "ক্রাশের নাম দিয়ে দেখো তো কত আসে!", v: "love" },
  { e: "✨", t: "আজকের মজা: নামের গোপন টেস্ট", p: "তোমার নাম আজ তোমার ভাগ্য সম্পর্কে কী বলছে?", v: "name" },
  { e: "👯", t: "আজকের মজা: বন্ধু টেস্ট", p: "নিজের কুইজ বানাও, দেখো কে তোমাকে সবচেয়ে ভালো চেনে!", v: "friend" }
];
(function daily() {
  const day = Math.floor(Date.now() / 86400e3);
  const d = DAILY[day % DAILY.length];
  $("dailyCard").innerHTML = `<span class="d-emoji">${d.e}</span>
    <div><h3>${d.t}</h3><p>${d.p}</p></div>
    <button type="button" data-nav="${d.v}">এখনই খেলো ▶</button>`;
})();

/* ---------- Personality quiz ---------- */
const TYPES = {
  leader:    { e: "👑", name: "নেতা টাইপ", grad: "linear-gradient(140deg,#ff8a00,#ff4d7e)",
               desc: "তুমি দলের প্রাণ! সিদ্ধান্ত নিতে ভয় পাও না, সবাই তোমার কথায় ভরসা করে। মাঝে মাঝে একটু ধৈর্য ধরলেই তুমি অপ্রতিরোধ্য।",
               tags: ["আত্মবিশ্বাসী", "সিদ্ধান্তে পাকা", "দলের প্রাণ"] },
  hasi:      { e: "😂", name: "হাসিখুশি টাইপ", grad: "linear-gradient(140deg,#ffc400,#ff8a00)",
               desc: "তুমি থাকলেই আড্ডা জমে ওঠে! মন খারাপের দিনেও তুমি সবাইকে হাসাতে পারো। তোমার হাসিই তোমার সুপারপাওয়ার।",
               tags: ["মজার মানুষ", "আড্ডাবাজ", "মন ভালো করে দেয়"] },
  chinta:    { e: "🦉", name: "চিন্তাশীল টাইপ", grad: "linear-gradient(140deg,#2563eb,#7c3aed)",
               desc: "তুমি গভীরভাবে ভাবো, কম কথা বলো কিন্তু কাজের কথা বলো। বন্ধুরা বিপদে পড়লে তোমার কাছেই পরামর্শ চায়।",
               tags: ["বুদ্ধিমান", "শান্ত", "ভরসার মানুষ"] },
  adventure: { e: "🚀", name: "অভিযাত্রী টাইপ", grad: "linear-gradient(140deg,#00a896,#2563eb)",
               desc: "একঘেয়ে জীবন তোমার জন্য নয়! নতুন জায়গা, নতুন খাবার, নতুন অভিজ্ঞতা, সবকিছুতেই তুমি সবার আগে।",
               tags: ["সাহসী", "ঘুরতে ভালোবাসে", "নতুন কিছু চায়"] }
};
const QUIZ = [
  { q: "ছুটির দিনে তুমি কী করতে সবচেয়ে ভালোবাসো?", o: [
    ["বন্ধুদের নিয়ে আড্ডা আর খাওয়াদাওয়া", "hasi"], ["নতুন কোনো জায়গায় ঘুরতে যাওয়া", "adventure"],
    ["বই পড়া বা সিনেমা দেখা একা একা", "chinta"], ["পরিবার/বন্ধুদের নিয়ে প্ল্যান বানানো", "leader"]] },
  { q: "বন্ধুরা বিপদে পড়লে তুমি কী করো?", o: [
    ["সবার আগে এগিয়ে গিয়ে সমাধান বের করি", "leader"], ["হাসিয়ে মন ভালো করে দিই", "hasi"],
    ["ঠান্ডা মাথায় ভেবে পরামর্শ দিই", "chinta"], ["বলি, চলো বাইরে ঘুরে আসি, মন ভালো হবে", "adventure"]] },
  { q: "তোমার প্রিয় খাবার কোনটা?", o: [
    ["বিরিয়ানি, সবার সাথে ভাগ করে", "hasi"], ["নতুন নতুন রেস্টুরেন্টের খাবার", "adventure"],
    ["মায়ের হাতের রান্না", "chinta"], ["যা-ই হোক, আমি অর্ডার দিই সবার জন্য", "leader"]] },
  { q: "দলগত কাজে তোমার ভূমিকা কী?", o: [
    ["আমিই পরিকল্পনা করি, সবাই মানে", "leader"], ["কাজের ফাঁকে মজা করে পরিবেশ হালকা রাখি", "hasi"],
    ["চুপচাপ নিজের অংশটা নিখুঁতভাবে করি", "chinta"], ["কঠিন/ঝুঁকির অংশটা আমি নিই", "adventure"]] },
  { q: "হঠাৎ ১০ হাজার টাকা পেলে কী করবে?", o: [
    ["বন্ধুদের ট্রিট দেবো", "hasi"], ["ছোট্ট একটা ট্যুরে বেরিয়ে পড়বো", "adventure"],
    ["সঞ্চয় করে রাখবো, কাজে লাগবে", "chinta"], ["কিছু একটা শুরু করার চেষ্টা করবো", "leader"]] },
  { q: "তোমাকে সবচেয়ে ভালো বর্ণনা করে কোনটা?", o: [
    ["সবাই আমার কথা শোনে", "leader"], ["আমি থাকলেই হাসি", "hasi"],
    ["আমি কম বলি, বেশি ভাবি", "chinta"], ["আমি এক জায়গায় থাকতে পারি না", "adventure"]] },
  { q: "পরীক্ষা/কাজের চাপ এলে তুমি...", o: [
    ["রুটিন বানিয়ে সবাইকে নিয়ে এগোই", "leader"], ["টেনশন না নিয়ে হাসিমুখে থাকি", "hasi"],
    ["একা মনোযোগ দিয়ে শেষ করি", "chinta"], ["শেষ মুহূর্তের থ্রিলটাই মজা", "adventure"]] },
  { q: "তোমার স্বপ্নের জীবন কেমন?", o: [
    ["নিজের কিছু একটা গড়ে তোলা", "leader"], ["প্রিয় মানুষদের নিয়ে হাসিখুশি থাকা", "hasi"],
    ["শান্ত, গোছানো, নিজের মতো জীবন", "chinta"], ["সারা দেশ/বিশ্ব ঘুরে বেড়ানো", "adventure"]] }
];
const ALL_QUIZZES = [
  { id:"personality", e:"🧠", title:"তুমি কোন টাইপের মানুষ?", desc:"৮টা প্রশ্নে জেনে নাও তোমার আসল টাইপ",
    grad:"linear-gradient(140deg,#7c3aed,#b04dff)", questions:QUIZ, results:TYPES },
  ...EXTRA_QUIZZES,
  ...GENERATED_QUIZZES
];
let currentQuiz = null, quizIdx = 0, quizScore = {};
let quizListShown = 60, quizSearch = "";
function renderQuizList() {
  currentQuiz = null;
  quizListShown = 60;
  $("quizBox").innerHTML = `
    <p class="sub">মোট <strong>${ALL_QUIZZES.length}টা</strong> মজার কুইজ! খুঁজে নাও বা যেকোনো একটা খেলো।</p>
    <div class="link-box" style="margin:0 0 14px">
      <input id="quizSearch" type="text" placeholder="কুইজ খুঁজো... যেমন: প্রাণী, খাবার, প্রেম">
      <button type="button" id="randomQuiz">🎲 যেকোনো একটা</button>
    </div>
    <div class="quiz-list" id="quizList"></div>
    <div style="text-align:center;margin-top:16px">
      <button class="again-btn" type="button" id="moreQuizzes">আরো কুইজ দেখাও ↓</button>
    </div>`;
  const draw = () => {
    const q = quizSearch.trim();
    const filtered = q ? ALL_QUIZZES.filter((x) => (x.title + x.desc).includes(q)) : ALL_QUIZZES;
    $("quizList").innerHTML = filtered.slice(0, quizListShown).map((x) => `
      <button class="quiz-item" type="button" data-start-quiz="${x.id}">
        <span class="qi-emoji">${x.e}</span>
        <span><strong>${x.title}</strong><small>${x.desc}</small></span>
        <span class="qi-play">খেলো ▶</span>
      </button>`).join("") || `<p class="sub">এই নামে কোনো কুইজ পাওয়া যায়নি 🙈</p>`;
    $("moreQuizzes").hidden = filtered.length <= quizListShown;
    $("moreQuizzes").textContent = `আরো কুইজ দেখাও ↓ (${Math.min(quizListShown, filtered.length)}/${filtered.length})`;
  };
  draw();
  $("quizSearch").addEventListener("input", (e) => { quizSearch = e.target.value; quizListShown = 60; draw(); });
  $("moreQuizzes").addEventListener("click", () => { quizListShown += 60; draw(); });
  $("randomQuiz").addEventListener("click", () => {
    const pickQ = ALL_QUIZZES[Math.floor(Math.random() * ALL_QUIZZES.length)];
    startQuiz(pickQ.id);
  });
}
function startQuiz(id) {
  if (id && id.startsWith("gen-")) {
    const [, ti, si] = id.split("-").map(Number);
    currentQuiz = buildGeneratedQuiz(ti, si);
  } else {
    currentQuiz = ALL_QUIZZES.find((q) => q.id === id) || ALL_QUIZZES[0];
  }
  quizIdx = 0;
  quizScore = {};
  Object.keys(currentQuiz.results).forEach((k) => { quizScore[k] = 0; });
  renderQuizQ();
}
function renderQuizQ() {
  const box = $("quizBox");
  const questions = currentQuiz.questions;
  if (quizIdx >= questions.length) {
    const winner = Object.entries(quizScore).sort((a, b) => b[1] - a[1])[0][0];
    const t = currentQuiz.results[winner];
    const text = `${currentQuiz.title} আমি ${t.e} ${t.name}! তোমার কী আসে? হাসিখেলায় টেস্ট করো 😂`;
    box.innerHTML = `<div class="result-card" style="background:${t.grad || currentQuiz.grad}">
        <div class="r-emoji">${t.e}</div>
        <p>${currentQuiz.title}</p><h3>${t.name}</h3><p>${t.desc}</p>
        <div class="result-tags">${(t.tags || []).map((x) => `<span>${x}</span>`).join("")}</div>
        ${shareRow(text)}
        <div class="share-row"><button class="dl" type="button" data-download="${t.e}" data-lines="আমি ${t.name}!|${currentQuiz.title}">📸 ছবি ডাউনলোড</button></div>
      </div>
      <div style="text-align:center">
        <button class="again-btn" type="button" data-start-quiz="${currentQuiz.id}">আবার খেলো ↻</button>
        <button class="again-btn" type="button" id="allQuizzes">সব কুইজ দেখো 🧠</button>
      </div>`;
    $("allQuizzes").addEventListener("click", renderQuizList);
    return;
  }
  const item = questions[quizIdx];
  box.innerHTML = `
    <div class="q-count">${currentQuiz.e} ${currentQuiz.title} · প্রশ্ন ${quizIdx + 1} / ${questions.length}</div>
    <div class="progress"><div style="width:${(quizIdx / questions.length) * 100}%"></div></div>
    <div class="q-text">${item.q}</div>
    <div class="options">${item.o.map(([label, type]) =>
      `<button class="option-btn" type="button" data-quiz="${type}">${label}</button>`).join("")}</div>
    <div style="text-align:center"><button class="again-btn" type="button" id="backQuizzes">← সব কুইজ</button></div>`;
  $("backQuizzes").addEventListener("click", renderQuizList);
}
document.addEventListener("click", (e) => {
  const start = e.target.closest("[data-start-quiz]");
  if (start) { startQuiz(start.dataset.startQuiz); return; }
  const b = e.target.closest("[data-quiz]");
  if (!b || !currentQuiz) return;
  quizScore[b.dataset.quiz]++;
  quizIdx++;
  renderQuizQ();
});

/* ---------- Riddles ---------- */
let riddleOrder = [], riddleIdx = 0, riddleRight = 0, riddleSeen = 0, riddleRevealed = false;
function startRiddles() {
  riddleOrder = RIDDLES.map((_, i) => i).sort(() => Math.random() - 0.5);
  riddleIdx = 0; riddleRight = 0; riddleSeen = 0;
  renderRiddle();
}
function renderRiddle() {
  const box = $("riddleBox");
  if (riddleIdx >= riddleOrder.length) {
    const text = `আমি হাসিখেলার ধাঁধায় ${RIDDLES.length}টার মধ্যে ${riddleRight}টা পেরেছি! তুমি কয়টা পারবে? 🧩`;
    box.innerHTML = `<div class="result-card" style="background:linear-gradient(140deg,#2563eb,#00a896)">
        <div class="r-emoji">🏆</div><h3>সব ধাঁধা শেষ!</h3>
        <div class="result-big">${riddleRight}/${RIDDLES.length}</div>
        <p>${riddleRight >= 45 ? "তুমি ধাঁধার রাজা/রানি! 👑" : riddleRight >= 30 ? "দারুণ বুদ্ধি তোমার! 😍" : riddleRight >= 15 ? "ভালোই পারো, আরেকবার চেষ্টা করো 😄" : "আবার খেললেই ভালো হবে! 💪"}</p>
        ${shareRow(text)}
      </div>
      <div style="text-align:center"><button class="again-btn" type="button" id="riddleAgain">আবার খেলো ↻</button></div>`;
    $("riddleAgain").addEventListener("click", startRiddles);
    return;
  }
  riddleRevealed = false;
  const [q, a] = RIDDLES[riddleOrder[riddleIdx]];
  box.innerHTML = `
    <div class="riddle-score">
      <span>🧩 ধাঁধা ${riddleIdx + 1} / ${RIDDLES.length}</span>
      <span>✅ পেরেছো: ${riddleRight}</span>
    </div>
    <div class="progress"><div style="width:${(riddleIdx / RIDDLES.length) * 100}%"></div></div>
    <div class="riddle-q">${q}</div>
    <div id="riddleAnswer"></div>
    <button class="big-btn teal" type="button" id="revealBtn">উত্তর দেখাও 👀</button>`;
  $("revealBtn").addEventListener("click", () => {
    if (riddleRevealed) return;
    riddleRevealed = true;
    $("riddleAnswer").innerHTML = `<div class="riddle-a">উত্তর: ${a}</div>
      <div class="share-row">
        <button type="button" id="riddleYes" style="background:#22b45e">✅ আমি পেরেছিলাম</button>
        <button type="button" id="riddleNo" style="background:#ff4d7e">❌ পারিনি</button>
      </div>`;
    $("revealBtn").hidden = true;
    $("riddleYes").addEventListener("click", () => { riddleRight++; riddleIdx++; renderRiddle(); });
    $("riddleNo").addEventListener("click", () => { riddleIdx++; renderRiddle(); });
  });
}

/* ---------- Love calculator ---------- */
$("loveBtn").addEventListener("click", () => {
  const n1 = $("loveName1").value.trim(), n2 = $("loveName2").value.trim();
  if (!n1 || !n2) return toast("দুজনের নামই লেখো ❤️");
  const key = [n1.toLowerCase(), n2.toLowerCase()].sort().join("+");
  // Match first name with first name and last name with last name, then combine
  const parts = (n) => n.trim().split(/\s+/);
  const p1 = parts(n1), p2 = parts(n2);
  const partPct = (a, b) => 42 + (hashCode([a.toLowerCase(), b.toLowerCase()].sort().join("+")) % 58);
  const firstPct = partPct(p1[0], p2[0]);
  const hasLast = p1.length > 1 && p2.length > 1;
  // Akter/Begum/Mrs/Miss type endings count as the same kind of name;
  // family names like Islam, Sarkar, Chowdhury are matched and shown separately.
  const TITLE_GROUP = ["akter","begum","begom","khatun","bibi","mrs","miss","ms","mises","আক্তার","বেগম","খাতুন","বিবি","মিসেস","মিস"];
  const SURNAMES = [...TITLE_GROUP,"islam","sarkar","chowdhury","rahman","hossain","ahmed","ali","khan","uddin","sheikh","shekh","mia","miah","talukder","biswas","das","paul","barua","ইসলাম","সরকার","চৌধুরী","রহমান","হোসেন","আহমেদ","আলী","খান","উদ্দিন","শেখ","মিয়া","তালুকদার","বিশ্বাস","দাস"];
  const lastToken = (p) => p[p.length - 1].toLowerCase().replace(/[^\p{L}]/gu, "");
  const lt1 = hasLast ? lastToken(p1) : "", lt2 = hasLast ? lastToken(p2) : "";
  const sameTitle = hasLast && TITLE_GROUP.includes(lt1) && TITLE_GROUP.includes(lt2);
  // Goshthi/family names (Islam, Sarkar, Chowdhury...) identify the person:
  // same family name matches high, different family names count as different.
  const bothSurnames = hasLast && SURNAMES.includes(lt1) && SURNAMES.includes(lt2) && !sameTitle;
  const lastPct = !hasLast ? null
    : sameTitle || lt1 === lt2 ? 96
    : bothSurnames ? 42 + (hashCode([lt1, lt2].sort().join("+")) % 14)
    : partPct(lt1, lt2);
  const lastLabel = SURNAMES.includes(lt1) || SURNAMES.includes(lt2) ? "পদবির মিল" : "শেষ অংশের মিল";
  const pct = hasLast ? Math.round((firstPct + lastPct) / 2) : 42 + (hashCode(key) % 58); // 42-99, always hopeful
  const bnL = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  const breakdown = hasLast ? `<p style="opacity:.92">নামের প্রথম অংশের মিল ${bnL(firstPct)}% · ${lastLabel} ${bnL(lastPct)}%</p>` : "";
  const msg = pct >= 90 ? "ওয়াও! এ তো সিনেমার মতো জুটি! 💞" :
              pct >= 75 ? "দারুণ মিল! একসাথে থাকলে হাসি থামবে না 😍" :
              pct >= 60 ? "ভালোই মিল আছে, একটু যত্ন নিলেই জমে যাবে 🥰" :
                          "মিল কম হলেও চেষ্টা করলে সব হয়! 💪";
  const hearts = "❤️".repeat(Math.max(1, Math.round(pct / 20)));
  const note = LOVE_NOTES[hashCode(key + pct) % LOVE_NOTES.length];
  const text = `${n1} ❤️ ${n2} = ${pct}% প্রেম! তোমাদের কত আসে? হাসিখেলায় মাপো 😍`;
  $("loveResult").innerHTML = `<div class="result-card" style="background:linear-gradient(140deg,#ff4d7e,#b04dff)">
      <p><strong>${esc(n1)}</strong> 💘 <strong>${esc(n2)}</strong></p>
      <div class="result-big">${pct}%</div>
      ${breakdown}
      <div style="font-size:26px">${hearts}</div>
      <p>${msg}</p>
      <div class="love-note"><div class="love-note-label">💌 প্রেমের লাইন</div><span id="loveNoteText">${note}</span></div>
      <div class="share-row"><button class="dl" type="button" id="moreNote">আরেকটা লাইন 💌</button></div>
      ${shareRow(text)}
      <div class="share-row"><button class="dl" type="button" data-download="❤️" data-lines="${esc(n1)} + ${esc(n2)}|প্রেম ${pct}%">📸 ছবি ডাউনলোড</button></div>
    </div>`;
  $("moreNote").addEventListener("click", () => {
    $("loveNoteText").textContent = LOVE_NOTES[Math.floor(Math.random() * LOVE_NOTES.length)];
  });
});

/* ---------- Name test ---------- */
const TRAITS = ["মনটা খুব নরম, কিন্তু রাগ উঠলে থামানো কঠিন", "সবার সাথে সহজে মিশে যেতে পারো",
  "মাথায় সবসময় নতুন নতুন আইডিয়া ঘোরে", "বন্ধুদের কাছে তুমি সবচেয়ে ভরসার মানুষ",
  "হাসি দিয়ে সব সমস্যা হালকা করে দাও", "একবার মন দিলে সেই কাজ শেষ না করে ছাড়ো না",
  "তোমার উপস্থিতিতেই পরিবেশ প্রাণবন্ত হয়ে ওঠে", "চুপচাপ থাকলেও সবকিছু খেয়াল করো"];
const STRENGTHS = ["ধৈর্য", "হাসিমুখ", "বুদ্ধি", "সাহস", "দয়ালু মন", "পরিশ্রম", "সৃজনশীলতা", "নেতৃত্ব"];
const WEAKNESSES = ["ঘুম থেকে উঠতে দেরি", "মোবাইলে বেশি সময়", "খাবার দেখলেই মন গলে যায়",
  "রাগটা একটু বেশি", "সব কাজ শেষ মুহূর্তে", "না বলতে পারো না"];
const COLORS = [["লাল 🔴", "#ff4d4d"], ["নীল 🔵", "#2563eb"], ["সবুজ 🟢", "#00a896"],
  ["হলুদ 🟡", "#eab308"], ["বেগুনি 🟣", "#7c3aed"], ["গোলাপি 🌸", "#ff4d7e"], ["কমলা 🟠", "#ff8a00"]];
const FORTUNES = ["আজ পুরনো বন্ধুর সাথে দেখা হতে পারে", "আজ ছোট্ট একটা সুখবর অপেক্ষা করছে",
  "আজ তোমার হাসি কারো মন ভালো করে দেবে", "আজ নতুন কিছু শেখার দিন",
  "আজ প্রিয় খাবার খাওয়ার যোগ আছে", "আজ টাকা-পয়সার ব্যাপারে সতর্ক থাকো, বাকি সব ভালো",
  "আজ তোমার কোনো পুরনো ইচ্ছা পূরণের পথ খুলবে", "আজ ঘুরতে বেরোলেই মন ফুরফুরে হবে"];
$("nameBtn").addEventListener("click", () => {
  const name = $("nameInput").value.trim();
  if (!name) return toast("আগে তোমার নাম লেখো ✨");
  const seed = hashCode(name.toLowerCase());
  const today = new Date().toDateString();
  const trait = pick(TRAITS, seed), strength = pick(STRENGTHS, seed >> 3),
        weak = pick(WEAKNESSES, seed >> 5), color = pick(COLORS, seed >> 7),
        lucky = (seed % 99) + 1, fortune = pick(FORTUNES, hashCode(name + today));
  const text = `আমার নাম ${name}, আমার লাকি নম্বর ${lucky}! তোমার নাম কী বলে? হাসিখেলায় টেস্ট করো ✨`;
  $("nameResult").innerHTML = `<div class="result-card" style="background:linear-gradient(140deg,#7c3aed,#2563eb)">
      <div class="r-emoji">✨</div><h3>${esc(name)}</h3>
      <p>${trait}।</p>
      <div class="result-tags">
        <span>💪 শক্তি: ${strength}</span><span>🙈 দুর্বলতা: ${weak}</span>
        <span>🍀 লাকি নম্বর: ${lucky}</span><span>🎨 লাকি রং: ${color[0]}</span>
      </div>
      <p>🔮 <strong>আজকের ভাগ্য:</strong> ${fortune}।</p>
      ${shareRow(text)}
      <div class="share-row"><button class="dl" type="button" data-download="✨" data-lines="${esc(name)}|লাকি নম্বর ${lucky}">📸 ছবি ডাউনলোড</button></div>
    </div>`;
});

/* ---------- Friend test (quiz travels inside the link) ---------- */
const FRIEND_Q = [
  { q: "আমার প্রিয় খাবার কোনটা?", o: ["বিরিয়ানি", "ভাত-মাছ", "ফুচকা/চটপটি", "বার্গার/পিজা"] },
  { q: "ছুটি পেলে আমি কী করি?", o: ["ঘুমাই", "ঘুরতে যাই", "বন্ধুদের সাথে আড্ডা", "মোবাইল/গেম"] },
  { q: "আমার প্রিয় রং কোনটা?", o: ["নীল", "কালো", "লাল/গোলাপি", "সবুজ"] },
  { q: "আমি রাগ করলে কী করি?", o: ["চুপ হয়ে যাই", "চিৎকার করি", "হেসে উড়িয়ে দিই", "একা থাকতে চাই"] },
  { q: "আমার প্রিয় ঋতু কোনটা?", o: ["শীত", "বর্ষা", "বসন্ত", "গ্রীষ্ম"] },
  { q: "আমি সবচেয়ে বেশি সময় কাটাই কোথায়?", o: ["ফেসবুক/ইউটিউব", "বন্ধুদের সাথে", "পরিবারের সাথে", "একা নিজের মতো"] },
  { q: "আমার স্বপ্ন কী?", o: ["বড় চাকরি/ব্যবসা", "বিদেশ ঘোরা", "পরিবার নিয়ে সুখে থাকা", "নিজের নাম করা"] },
  { q: "আমি কোনটা ছাড়া থাকতে পারি না?", o: ["মোবাইল", "চা/কফি", "বন্ধুরা", "ঘুম"] },
  { q: "আমার প্রিয় খেলা/বিনোদন কোনটা?", o: ["ক্রিকেট", "ফুটবল", "সিনেমা/নাটক", "গান"] },
  { q: "বন্ধুরা আমাকে কোন নামে ডাকে বেশি?", o: ["আসল নামেই", "ডাকনামে", "মজার কোনো নামে", "ভাই/আপু বলে"] }
];
const encodeData = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj))))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decodeData = (str) => JSON.parse(decodeURIComponent(escape(atob(str.replace(/-/g, "+").replace(/_/g, "/")))));

let friendMode = null; // {type:'create'|'play', name, answers, idx, score, player}
function startFriend() {
  const param = new URLSearchParams(location.search).get("bondhu");
  if (param && !friendMode) {
    try {
      const data = decodeData(param);
      friendMode = { type: "play", name: data.n, answers: data.a, idx: 0, score: 0, player: "" };
      renderFriendIntro();
      return;
    } catch (_) { /* bad link, fall through to create */ }
  }
  if (!friendMode || friendMode.type !== "create") {
    friendMode = { type: "create", name: "", answers: [], idx: 0 };
  }
  renderFriendCreate();
}
function renderFriendIntro() {
  $("friendBox").innerHTML = `
    <p class="sub"><strong>${esc(friendMode.name)}</strong> তোমার জন্য একটা বন্ধু টেস্ট বানিয়েছে!
    ১০টা প্রশ্নের উত্তর দাও, দেখো তুমি তাকে কতটা চেনো 👯</p>
    <label>তোমার নাম</label>
    <input id="playerName" type="text" maxlength="40" placeholder="তোমার নাম লেখো">
    <button class="big-btn teal" type="button" id="playStart">খেলা শুরু করো ▶</button>`;
  $("playStart").addEventListener("click", () => {
    friendMode.player = $("playerName").value.trim() || "বন্ধু";
    renderFriendQ();
  });
}
function renderFriendCreate() {
  if (friendMode.idx === 0 && !friendMode.name) {
    $("friendBox").innerHTML = `
      <p class="sub">নিজের সম্পর্কে ১০টা প্রশ্নের উত্তর দাও। তারপর একটা লিংক পাবে,
      সেটা বন্ধুদের পাঠালে তারা উত্তর দিয়ে স্কোর পাবে!</p>
      <label>তোমার নাম</label>
      <input id="creatorName" type="text" maxlength="40" placeholder="যেমন: হেক্সা">
      <button class="big-btn teal" type="button" id="createStart">আমার কুইজ বানাও 👯</button>`;
    $("createStart").addEventListener("click", () => {
      const name = $("creatorName").value.trim();
      if (!name) return toast("আগে তোমার নাম লেখো 👯");
      friendMode.name = name;
      renderFriendQ();
    });
    return;
  }
  renderFriendQ();
}
function renderFriendQ() {
  const box = $("friendBox");
  const total = FRIEND_Q.length;
  if (friendMode.idx >= total) return renderFriendResult();
  const item = FRIEND_Q[friendMode.idx];
  const who = friendMode.type === "create" ? "তোমার সম্পর্কে" : `${esc(friendMode.name)} সম্পর্কে`;
  box.innerHTML = `
    <div class="q-count">${who} · প্রশ্ন ${friendMode.idx + 1} / ${total}</div>
    <div class="progress"><div style="width:${(friendMode.idx / total) * 100}%"></div></div>
    <div class="q-text">${item.q}</div>
    <div class="options">${item.o.map((label, i) =>
      `<button class="option-btn" type="button" data-friend="${i}">${label}</button>`).join("")}</div>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-friend]");
  if (!b || !friendMode) return;
  const choice = Number(b.dataset.friend);
  if (friendMode.type === "create") friendMode.answers.push(choice);
  else if (friendMode.answers[friendMode.idx] === choice) friendMode.score++;
  friendMode.idx++;
  renderFriendQ();
});
function renderFriendResult() {
  const box = $("friendBox");
  if (friendMode.type === "create") {
    const link = location.href.split("?")[0] + "?bondhu=" +
      encodeData({ n: friendMode.name, a: friendMode.answers });
    const text = `আমি ${friendMode.name}! আমাকে কতটা চেনো? আমার বন্ধু টেস্টে স্কোর করে দেখাও 👯`;
    box.innerHTML = `<div class="result-card" style="background:linear-gradient(140deg,#00a896,#38c6a5)">
        <div class="r-emoji">🎉</div><h3>তোমার কুইজ তৈরি!</h3>
        <p>নিচের লিংকটা বন্ধুদের পাঠাও। তারা উত্তর দিয়ে স্কোর পাবে, আর তুমি জানতে পারবে কে তোমাকে সবচেয়ে ভালো চেনে!</p>
        <div class="link-box"><input id="friendLink" type="text" readonly value="${esc(link)}">
        <button type="button" id="copyLink">কপি</button></div>
        ${shareRow(text, link)}
      </div>`;
    $("copyLink").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(link); toast("লিংক কপি হয়ে গেছে! বন্ধুদের পাঠাও 🎉"); }
      catch (_) { $("friendLink").select(); toast("লিংকটা সিলেক্ট করে কপি করো"); }
    });
    friendMode = null;
    return;
  }
  const score = friendMode.score, total = FRIEND_Q.length;
  const msg = score >= 9 ? "অসাধারণ! তুমি সত্যিকারের কাছের বন্ধু! 🏆" :
              score >= 7 ? "দারুণ! তুমি তাকে খুব ভালো চেনো 😍" :
              score >= 5 ? "মোটামুটি চেনো, আরেকটু আড্ডা দিলেই হবে 😄" :
              score >= 3 ? "হুম, তোমাদের আরো সময় কাটানো উচিত 🙈" :
                           "তোমরা কি আসলেই বন্ধু? 😂 আবার চেষ্টা করো!";
  const dots = "⭐".repeat(score) + "☆".repeat(total - score);
  const text = `আমি ${friendMode.name}-এর বন্ধু টেস্টে ${total}-এর মধ্যে ${score} পেয়েছি! তুমি কত পাবে? 👯`;
  box.innerHTML = `<div class="result-card" style="background:linear-gradient(140deg,#00a896,#2563eb)">
      <div class="r-emoji">👯</div>
      <p>${esc(friendMode.player)}, তোমার স্কোর</p>
      <div class="result-big">${score}/${total}</div>
      <div class="score-dots">${dots}</div>
      <p>${msg}</p>
      <div class="love-note"><div class="love-note-label">💌 প্রেমের লাইন</div><span id="loveNoteText">${note}</span></div>
      <div class="share-row"><button class="dl" type="button" id="moreNote">আরেকটা লাইন 💌</button></div>
      ${shareRow(text)}
    </div>
    <div style="text-align:center">
      <button class="big-btn teal" type="button" id="ownQuiz">এবার তোমার নিজের কুইজ বানাও 👯</button>
    </div>`;
  $("ownQuiz").addEventListener("click", () => {
    history.replaceState(null, "", location.pathname);
    friendMode = null;
    startFriend();
  });
  friendMode = null;
}

/* ---------- Boot: open friend test directly if link has ?bondhu= ---------- */
if (new URLSearchParams(location.search).get("bondhu")) show("friend");

/* Live counts on homepage (auto-updates as content grows) */
(function counts() {
  const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  const total = 21 + GENERATED_QUIZZES.length;
  const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  set("statQuiz", "🧠 মজার কুইজ");
  set("statRiddle", `🧩 ${bn(RIDDLES.length)}টা ধাঁধা`);
  set("cardQuizTitle", "মজার কুইজ");
  set("cardRiddleTitle", `মজার ধাঁধা (${bn(RIDDLES.length)}টা!)`);
})();
