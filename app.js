// ---- Config ----
const CFG = Object.assign({ content: "content.json", ns: "", mode: "inspire",
  ask: "Did that inspire you?", barAsk: "Inspiring?", liked: "Glad it landed. 🌱", disliked: "Noted. Next time will be different." }, window.QR || {});
const CONTENT_URL = CFG.content;
if (CFG.loading) document.querySelector("#loading .big").textContent = CFG.loading;
const RATINGS_URL = "https://script.google.com/macros/s/AKfycbxeiPkfcDSYie7crggD4ruLc5GkyZpE3Vs0k0CYWG2qWPNHmmojTVyom-vvmZmKI3SBRw/exec";          // set in step 3 (remote ratings store); empty = local only
const EVENTS_ENABLED = false;   // turn on once the v2 Apps Script (events + stats) is deployed
const RECENT_MAX = 10;           // don't repeat the last N items
const AUTOPLAY_WAIT_MS = 1800;   // show "Tap to play" if autoplay hasn't started by then

// ---- Safe local storage ----
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(CFG.ns + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(CFG.ns + k, JSON.stringify(v)); } catch {} }
};

// Anonymous tester id (random, stays in this browser only)
let uid = store.get("uid", null);
if (!uid) { uid = Math.random().toString(36).slice(2, 10); store.set("uid", uid); }
function send(event, extra) {
  if (!RATINGS_URL || (event !== "rate" && !EVENTS_ENABLED)) return;
  const it = current || {};
  fetch(RATINGS_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(Object.assign({ event, mode: CFG.mode, user: uid, id: it.id, title: it.title,
      tags: it.tags, type: it.type, at: new Date().toISOString() }, extra || {})) }).catch(() => {});
}

let items = [], current = null, finished = false, player = null, started = false, rated = false, tried = new Set();
const $ = id => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle("hidden", !on);

// ---- Weighted random pick ----
// Each item starts at weight 1. Ratings nudge its tags and type up or down.
function weightOf(item) {
  const prefs = store.get("prefs", {});
  let w = 1;
  for (const t of [...item.tags, "type:" + item.type, "src:" + item.source]) w *= Math.pow(1.4, prefs[t] || 0);
  const own = store.get("ratings", {})[item.id];
  if (own === -1) w *= 0.05;      // you disliked this exact item
  return Math.max(w, 0.01);
}
function pick() {
  const recent = store.get("recent", []);
  let pool = items.filter(i => !tried.has(i.id) && !recent.includes(i.id));
  if (!pool.length) pool = items.filter(i => !tried.has(i.id));
  if (!pool.length) return null;
  const ws = pool.map(weightOf), total = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) { if ((r -= ws[i]) <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

// ---- Playback ----
function playNext() {
  show("rateLayer", false); show("tapLayer", false); show("loading", true);
  current = pick();
  if (!current) { $("loading").innerHTML = '<div class="big">Nothing to play right now. Try again later.</div>'; return; }
  tried.add(current.id);
  started = false; finished = false; rated = false; show("bar", false);
  $("bar").querySelector(".q").textContent = CFG.barAsk;
  $("bar").querySelectorAll("[data-r]").forEach(b => b.classList.remove("hidden"));
  const vid = current.id.replace(/^yt-/, "");
  if (!player) {
    player = new YT.Player("player", {
      videoId: vid,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
      events: { onReady, onStateChange, onError }
    });
  } else {
    player.loadVideoById(vid);
    armTapFallback();
  }
}
function onReady() { show("loading", false); player.playVideo(); armTapFallback(); }
function armTapFallback() {
  show("loading", false);
  setTimeout(() => { if (!started) show("tapLayer", true); }, AUTOPLAY_WAIT_MS);
}
function onStateChange(e) {
  if (e.data === YT.PlayerState.PLAYING) {
    if (!started) send("play");
    started = true; show("tapLayer", false); show("bar", !rated);
    const recent = store.get("recent", []).filter(x => x !== current.id);
    recent.unshift(current.id); store.set("recent", recent.slice(0, RECENT_MAX));
  }
  if (e.data === YT.PlayerState.ENDED) { if (!finished) { finished = true; send("finish"); } show("bar", false); if (rated) { $("rateLayer").querySelector(".big").textContent = "Want another one?"; $("rateLayer").querySelector(".rate").classList.add("hidden"); } show("rateLayer", true); }
}
function onError() { playNext(); }  // removed, private, or not embeddable: quietly skip

// ---- Rating ----
function rate(r) {
  if (rated) return; rated = true;
  $("bar").querySelector(".q").textContent = r > 0 ? "Saved 🌱" : "Noted";
  $("bar").querySelectorAll("[data-r]").forEach(b => b.classList.add("hidden"));
  const ratings = store.get("ratings", {}); ratings[current.id] = r; store.set("ratings", ratings);
  const prefs = store.get("prefs", {});
  for (const t of [...current.tags, "type:" + current.type, "src:" + current.source]) {
    prefs[t] = Math.max(-5, Math.min(5, (prefs[t] || 0) + r));
  }
  store.set("prefs", prefs);
  send("rate", { rating: r });
  $("rateLayer").querySelector(".big").textContent = r > 0 ? CFG.liked : CFG.disliked;
  $("rateLayer").querySelector(".rate").classList.add("hidden");
}

$("tap").onclick = () => { show("tapLayer", false); player && player.playVideo(); };
$("again").onclick = () => {
  $("rateLayer").querySelector(".big").textContent = CFG.ask;
  $("rateLayer").querySelector(".rate").classList.remove("hidden");
  playNext();
};
$("skip").onclick = () => { if (started && !finished) send("skip"); playNext(); };
document.querySelectorAll("[data-r]").forEach(b => b.onclick = () => rate(+b.dataset.r));

// ---- Boot ----
let ytReady = false, dataReady = false;
send("open");
window.onYouTubeIframeAPIReady = () => { ytReady = true; if (dataReady) playNext(); };
fetch(CONTENT_URL, { cache: "no-store" }).then(r => r.json()).then(d => {
  document.querySelector("#rateLayer .big").textContent = CFG.ask;
  document.querySelector("#bar .q").textContent = CFG.barAsk;
  items = d.items.filter(i => i.source === "youtube");
  dataReady = true; if (ytReady) playNext();
}).catch(() => { $("loading").innerHTML = '<div class="big">Couldn\'t load content. Please scan again.</div>'; });
const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
