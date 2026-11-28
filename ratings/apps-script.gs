// QR2Inspire events + stats (v2). Paste into Extensions > Apps Script of your Google Sheet,
// then Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy. The URL stays the same.

const HEAD = ["time", "event", "rating", "mode", "title", "tags", "type", "id", "user"];

function eventsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("events");
  if (!sh) { sh = ss.insertSheet("events"); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const event = d.event || "rate";
  const rating = event === "rate" ? (d.rating > 0 ? "👍" : "👎") : "";
  eventsSheet_().appendRow([d.at || new Date().toISOString(), event, rating, d.mode || "inspire",
    d.title || "", (d.tags || []).join(", "), d.type || "", d.id || "", d.user || ""]);
  return ContentService.createTextOutput("ok");
}

// GET returns aggregate stats as JSON for the stats page (no personal data: users are random ids).
function doGet() {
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
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
