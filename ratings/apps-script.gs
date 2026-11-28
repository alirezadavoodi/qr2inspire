// QR2Inspire ratings collector. Paste into Extensions > Apps Script of a Google Sheet.
function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) sheet.appendRow(["time", "rating", "title", "tags", "type", "id", "mode"]);
  const d = JSON.parse(e.postData.contents);
  sheet.appendRow([d.at, d.rating > 0 ? "👍" : "👎", d.title, (d.tags || []).join(", "), d.type, d.id, d.mode || "inspire"]);
  return ContentService.createTextOutput("ok");
}
