/**
 * Google Apps Script Web App for Wedding RSVP
 *
 * Thamodya & Dineth — 11 March 2027
 *
 * Spreadsheet:
 * https://docs.google.com/spreadsheets/d/1nUA1wXs9Rg4wtekXUHa0k8o8Vozyw30d7YxOd10KzAA/edit
 *
 * Sheet "rsvp" is created automatically on the first submission.
 */

const SPREADSHEET_ID = "1nUA1wXs9Rg4wtekXUHa0k8o8Vozyw30d7YxOd10KzAA";
const RSVP_SHEET_NAME = "rsvp";

function doPost(e) {
  return handleRequest_(e);
}

function doGet(e) {
  return handleRequest_(e);
}

function handleRequest_(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const params = parseParams_(e);
    const action = String(params.action || "").trim().toLowerCase();

    if (!action) {
      return jsonResponse_({ ok: false, message: "Missing action" });
    }

    if (action === "rsvp") {
      return jsonResponse_(saveRsvp_(params));
    }

    return jsonResponse_({ ok: false, message: "Invalid action" });
  } catch (error) {
    return jsonResponse_({
      ok: false,
      message: error && error.message ? error.message : "Unexpected error",
    });
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

function saveRsvp_(params) {
  const sheet = getSheet_(RSVP_SHEET_NAME);

  ensureHeader_(sheet, [
    "timestamp",
    "name",
    "guests",
    "attendance",
    "dietaryNotes",
    "invitedAs",
  ]);

  const name = String(params.name || "").trim();
  const guests = String(params.guests || "").trim();
  const dietaryNotes = String(params.dietaryNotes || "").trim();
  const invitedAs = String(params.invitedAs || "").trim();

  if (!name) {
    return { ok: false, message: "Name is required" };
  }

  const attendance = guests === "0" ? "Declined" : "Attending";

  sheet.appendRow([
    new Date(),
    name,
    guests || "1",
    attendance,
    dietaryNotes,
    invitedAs,
  ]);

  return { ok: true, message: "RSVP saved" };
}

function getSheet_(sheetName) {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(sheetName);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }

  return sheet;
}

function ensureHeader_(sheet, headers) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }
}

function parseParams_(e) {
  const params = Object.assign({}, (e && e.parameter) || {});

  if (!(e && e.postData && e.postData.contents)) {
    return params;
  }

  const contents = String(e.postData.contents || "").trim();
  if (!contents) {
    return params;
  }

  if (contents.charAt(0) === "{") {
    const json = JSON.parse(contents);
    return Object.assign(params, json);
  }

  const parsed = parseFormEncoded_(contents);
  return Object.assign(params, parsed);
}

function parseFormEncoded_(raw) {
  const result = {};
  const pairs = String(raw || "").split("&");

  for (var i = 0; i < pairs.length; i++) {
    if (!pairs[i]) continue;
    var parts = pairs[i].split("=");
    var key = decodeURIComponent((parts[0] || "").replace(/\+/g, " "));
    var value = decodeURIComponent((parts.slice(1).join("=") || "").replace(/\+/g, " "));
    if (key) {
      result[key] = value;
    }
  }

  return result;
}

function jsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
