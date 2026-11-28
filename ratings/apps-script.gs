// QR2Inspire events + stats + reflections (v3). Paste into Extensions > Apps Script of your Google Sheet,
// then Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy. The URL stays the same.

const HEAD = ["time", "event", "rating", "mode", "title", "tags", "type", "id", "user"];

function eventsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("events");
  if (!sh) { sh = ss.insertSheet("events"); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

const REF_HEAD = ["time", "date", "theme", "question", "written answer", "voice answer", "seconds", "quote", "quote by", "user"];

function reflectionsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("reflections");
  if (!sh) { sh = ss.insertSheet("reflections"); sh.appendRow(REF_HEAD); sh.setFrozenRows(1); }
  return sh;
}

function audioFolder_() {
  const it = DriveApp.getFoldersByName("QR2Inspire reflections");
  return it.hasNext() ? it.next() : DriveApp.createFolder("QR2Inspire reflections");
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function saveReflection_(d) {
  let link = "";
  if (d.audio) {
    const mime = String(d.mime || "audio/webm").split(";")[0];
    const ext = mime.indexOf("mp4") >= 0 ? "m4a" : mime.indexOf("ogg") >= 0 ? "ogg" : "webm";
    const bytes = Utilities.base64Decode(d.audio);
    if (bytes.length > 8 * 1024 * 1024) return json_({ ok: false, error: "too large" });
    const name = (d.date || "") + " " + (d.theme || "") + " " + (d.user || "") + "." + ext;
    link = audioFolder_().createFile(Utilities.newBlob(bytes, mime, name)).getUrl();
  }
  reflectionsSheet_().appendRow([d.at || new Date().toISOString(), d.date || "", d.theme || "", d.prompt || "",
    String(d.text || "").slice(0, 2000), link, d.seconds || "", d.quote || "", d.quoteBy || "", d.user || ""]);
  return json_({ ok: true });
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.kind === "reflection") return saveReflection_(d);
  const event = d.event || "rate";
  const rating = event === "rate" ? (d.rating > 0 ? "👍" : "👎") : "";
  eventsSheet_().appendRow([d.at || new Date().toISOString(), event, rating, d.mode || "inspire",
    d.title || "", (d.tags || []).join(", "), d.type || "", d.id || "", d.user || ""]);
  return json_({ ok: true });
}

// GET returns aggregate stats as JSON for the stats page (no personal data: users are random ids).
function doGet(e) {
  if (e && e.parameter && e.parameter.ping) return json_({ ok: true, v: 3 });
  const rows = eventsSheet_().getDataRange().getValues().slice(1);
  const modes = {};
  const M = m => modes[m] || (modes[m] = { open: 0, play: 0, finish: 0, skip: 0, like: 0, dislike: 0,
    users: {}, days: {}, items: {} });
  const daily = {};
  rows.forEach(r => {
    const [time, ev, rating, mode, title, tags, type, id, user] = r;
    const m = M(mode || "inspire");
    const day = String(time instanceof Date ? time.toISOString() : time).slice(0, 10);
    if (ev === "open") { m.open++; daily[day] = (daily[day] || 0) + 1;
      if (user) { (m.users[user] = m.users[user] || {})[day] = 1; } }
    if (ev === "play") m.play++;
    if (ev === "finish") m.finish++;
    if (ev === "skip") m.skip++;
    if (ev === "rate") { rating === "👍" ? m.like++ : m.dislike++; }
    if (id && ev !== "open") {
      const it = m.items[id] || (m.items[id] = { title, play: 0, finish: 0, skip: 0, like: 0, dislike: 0 });
      if (ev === "play") it.play++; if (ev === "finish") it.finish++; if (ev === "skip") it.skip++;
      if (ev === "rate") rating === "👍" ? it.like++ : it.dislike++;
    }
  });
  const out = { updated: new Date().toISOString(), daily, modes: {} };
  Object.keys(modes).forEach(k => {
    const m = modes[k], users = Object.keys(m.users);
    out.modes[k] = { open: m.open, play: m.play, finish: m.finish, skip: m.skip, like: m.like, dislike: m.dislike,
      testers: users.length, returning: users.filter(u => Object.keys(m.users[u]).length > 1).length,
      items: Object.keys(m.items).map(id => Object.assign({ id }, m.items[id])) };
  });
  return json_(out);
}
