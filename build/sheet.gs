/* Saves each search of the course finder as one row of a Google Sheet. Free, no Netlify form limit.
   Setup (once): new Google Sheet > Extensions > Apps Script > paste this file > run setup() >
   Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone > copy the /exec URL into SHEET in build/pages.py.
   The endpoint is public, so every value is checked and cut short, and nothing can become a formula. */
var FIELDS = ['language', 'stream', 'district', 'subjects', 'zscore', 'district_rank_range', 'island_rank_range', 'very_likely', 'possible', 'unlikely', 'not_open'];
var STREAMS = ['Biology', 'Maths', 'Commerce', 'Arts', 'Engineering Technology', 'Biosystems Technology'];

function setup() {
  var book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName('searches') || book.insertSheet('searches');
  sheet.getRange(1, 1, 1, FIELDS.length + 1).setValues([['time'].concat(FIELDS)]); sheet.setFrozenRows(1);
}

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (['en', 'si', 'ta'].indexOf(p.language) < 0 || STREAMS.indexOf(p.stream) < 0 || !/^[a-z-]{4,14}$/.test(p.district || '') || !/^-?\d\.\d\d$/.test(p.zscore || '')) return ContentService.createTextOutput('no');
  var row = [new Date()].concat(FIELDS.map(function (f) {
    var v = String(p[f] == null ? '' : p[f]).slice(0, 40);
    if (f === 'zscore' || /^(very_likely|possible|unlikely|not_open)$/.test(f)) return Number(v) || 0;
    return /^[=+\-@]/.test(v) ? "'" + v : v;   // a value starting with = could run as a formula in the sheet
  }));
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { SpreadsheetApp.getActiveSpreadsheet().getSheetByName('searches').appendRow(row); } finally { lock.releaseLock(); }
  return ContentService.createTextOutput('ok');
}
