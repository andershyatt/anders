/**
 * Wedding Planner backend (Google Apps Script)
 * Bound to the planner spreadsheet. Deploy as Web app: Execute as Me, access Anyone.
 */

// CHANGE THIS if your planner page lives at a different address.
var PAGE_URL = 'https://andershyatt.github.io/anders/planner/';

var SPREADSHEET_ID = '1qi3JkuJ2FS-5RH-JXcK7L-8nt-M_0QsWleOo4zYUaXs';
var LEAD_SOURCES_ID = '1lbyktWt-15ixT9ukohe__1brg6U0o4rATtH7lJF95o4';
var LEAD_SOURCES_TAB = 'Lead sources';
var LEAD_TRACKING_ID = '1d1Zc7IvGHfT_R4enRglFaXxkVXD6XRWvZVhhcFYqaj8';
var LEAD_TRACKING_TAB = 'Data';
var LEAD_NEW_HEADERS = ['Stage', 'Stage date', 'Partner name', 'Email', 'Venue', 'Archive reason', 'Pipeline token', 'Referred by'];
var LEAD_STAGES = {
  'Inquiry': true,
  'Follow up': true,
  'Brochure sent': true,
  'Brochure submitted': true,
  'Contract sent': true,
  'Booked': true,
  'Completed': true,
  'Archive': true
};
var GIG_HEADERS = ['Gig type', 'More info', 'Lead source', 'Planner lock days', 'Total fee', 'Total fee paid', 'Retainer', 'Retainer paid', 'Balance', 'Balance paid', 'Team pay', 'Photo booth start', 'Photo booth end', 'Photo booth attendant', 'PSK referral paid', 'Booking tasks', 'Contract link', 'Date booked', 'Client email', 'Client phone'];
var NOTIFY_EMAIL = 'anders@andershyattmusic.com';
var CHANGE_LOG_SHEET = 'ChangeLog';
var CHANGE_HEADERS = ['When', 'Token', 'Couple', 'By', 'Field', 'Before', 'After'];
var COUPLES_SHEET = 'Couples';
var PLANNER_SHEET = 'Planner';

var PRIVATE_NOTES_HEADER = 'Private notes';
var COUPLES_HEADERS = ['Token', 'Couple Names', 'Event Date', 'Venue', 'Planner Link', 'Created', 'Last Updated', 'Status',
  'Live music', 'DJ', 'Photo booth',
  'Event Type', 'Venue Address', 'Start Time', 'Length of Service', 'Guest Count', 'Who did you book?', 'Known venue', 'Gender neutral', 'Booking status', 'Updated by', 'Lock override', PRIVATE_NOTES_HEADER];
var PLANNER_FIELDS = [
  'Couple photo', 'Names', 'Event type', 'Event date', 'Venue', 'Venue address', 'Start time', 'Length of service',
  'Guest count', 'Who did you book?', 'Wedding website', 'Wedding website password', 'Social media permission', 'IG handle',
  'High school graduation year(s)', 'Wedding colors', 'Dress code', 'Crowd party rating', 'Basic notes', 'Planner (name/contact)', 'Venue manager',
  'Photographer', 'Videographer',
  'Venue contact info', 'Caterer info', 'Floor plan PDF', 'Internet access', 'WiFi network and password', 'Cell reception', 'Ceremony location', 'Ceremony power',
  'Ceremony rain plan', 'Cocktail hour location', 'Cocktail hour power', 'Cocktail hour rain plan', 'Dinner location',
  'Things to remember', 'Songs to learn', 'Timeline', 'Timeline PDF',
  'Photo Booth start/end', 'Photo Booth backdrop', 'Photo Booth template', 'Photo Booth logo/text',
  'Photo Booth props', 'Pre-ceremony music', 'Wedding party processional song',
  'Wedding party processional style (instrumental/vocals)', 'Bridal processional song',
  'Bridal processional style', 'Recessional song', 'Recessional style', 'Recessional cue', 'Live music requests', 'Cocktail hour timing notes', 'Cocktail hour music type', 'Cocktail hour vibe', 'Cocktail hour songs', 'Cocktail hour playlist link',
  'Introductions', 'Toasts/speeches', "Couple's first dance song",
  'First dance format (live/DJ, full/shortened)', 'Father/daughter dance song',
  'Father/daughter format', 'Mother/son dance song', 'Mother/son format', 'DJ music requests',
  'Last song of the night with guests', 'Private last dance', 'Do-not-play list', 'Notes',
  'Pre-ceremony performance', 'Pre-ceremony music type', 'Introductions happening', 'Who is being introduced', 'Couple introduction name', 'First dance choreographed', 'First dance start cue', 'First dance stop cue', 'First dance fade out', 'Father of the bride name', 'Father of the bride dance choreographed', 'Father of the bride start cue', 'Father of the bride stop cue', 'Father of the bride fade out', 'Mother of the groom name', 'Mother of the groom dance choreographed', 'Mother of the groom start cue', 'Mother of the groom stop cue', 'Mother of the groom fade out', 'Other special dance', 'Other announcement notes', 'Dinner music type', 'Dinner songs', 'Dinner music notes', 'Clean music edits', 'Open dancing songs', 'Slow songs preference', 'Slow dance songs', 'Dance floor lighting', 'Private last dance wanted', 'Do not play songs',
  'Introduction songs', 'First dance section', 'Having a first dance', 'Father-daughter section', 'Having a father-daughter dance', 'Mother-son section', 'Having a mother-son dance', 'Private last dance section',
  'Cocktail hour Anders chooses', 'Dinner Anders chooses', 'Open dancing Anders chooses', 'Introductions section',
  'Photo Booth: Names', 'Photo Booth: Event date', 'Photo Booth: Event location', 'Photo Booth: Load-in time', 'Photo Booth: Load-in instructions', 'Photo Booth: Day-of contact', 'Photo Booth: Space', 'Photo Booth: Ceiling height', 'Photo Booth: Weather plan', 'Photo Booth: Terrain', 'Photo Booth: Power', 'Photo Booth: Connectivity', 'Photo Booth: WiFi details', 'Photo Booth: Attendant food', 'Photo Booth: Other info', 'Photo Booth: Backdrop', 'Photo Booth: Print size', 'Photo Booth: Template', 'Photo Booth: Personalization', 'Photo Booth: Props',
  'Wedding party processional notes',
  'Bridal processional notes',
  'Additional processional song',
  'Additional processional style',
  'Additional processional notes',
  'Recessional notes',
  'Officiant microphone',
  'Other ceremony speakers',
  'How late is the photographer scheduled?',
  'How late is the videographer scheduled?',
  'Removed sections',
  'Reception music notes',
  'Reception music Anders chooses',
  'Reception music songs',
  'Collapsed sections',
  'Have a wedding website',
  'Wedding website password protected',
  'Officiant microphone notes',
  'Other ceremony speakers notes',
  'Having parent dances',
  'Parent dances notes',
  'Extra parent dances',
  'Introduction no music',
  'Section renames',
  'Last song of the night notes',
  'Private last dance notes',
  'Last song format',
  'Private last dance format',
  'Learn live requests',
  'Event music notes',
  'Event songs'
];
var PHOTO_FIELD = 'Couple photo';
var FLOORPLAN_FIELD = 'Floor plan PDF';
var FLOORPLAN_FOLDER_NAME = 'Anders Hyatt Music - Floor Plans';
var TIMELINE_FIELD = 'Timeline PDF';
var TIMELINE_FOLDER_NAME = 'Anders Hyatt Music - Timelines';
var FLOORPLAN_MAX_BYTES = 10 * 1024 * 1024;
var PHOTO_FOLDER_NAME = 'Anders Hyatt Music - Couple Photos';
var PHOTO_MAX_BYTES = 8 * 1024 * 1024;
var PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' };
var PLANNER_HEADERS = ['Token', 'Last Updated'].concat(PLANNER_FIELDS);
// Basics: set by Anders in the Couples tab, read-only for the couple. Planner key -> basics key.
var LOCKED_FIELDS = {
  'Names': 'names', 'Event type': 'eventType', 'Event date': 'date', 'Venue': 'venue', 'Venue address': 'venueAddress',
  'Start time': 'startTime', 'Length of service': 'length', 'Guest count': 'guestCount', 'Who did you book?': 'booked'
};
var PLACES_REFERER = 'https://andershyatt.github.io/';

/* ---------- helpers ---------- */

var SS_HANDLE_ = null;
var LEAD_SS_HANDLE_ = null;

function ss_() {
  if (SS_HANDLE_) return SS_HANDLE_;
  try { SS_HANDLE_ = SpreadsheetApp.openById(SPREADSHEET_ID); }
  catch (e) { SS_HANDLE_ = SpreadsheetApp.getActiveSpreadsheet(); }
  return SS_HANDLE_;
}

function sheet_(name, headers) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  return sh;
}

/** Appends any missing headers at the end of row 1 (never reorders existing columns). */
function ensureHeaders_(sh, headers) {
  var have = sh.getLastColumn() > 0 ? headerRow_(sh) : [];
  var missing = headers.filter(function (h) { return have.indexOf(h) === -1; });
  if (missing.length) sh.getRange(1, have.length + 1, 1, missing.length).setValues([missing]);
  return sh;
}

function couplesSheet_() {
  return ensureHeaders_(
    sheet_(COUPLES_SHEET, COUPLES_HEADERS),
    COUPLES_HEADERS.concat(GIG_HEADERS).concat([
      'Partner name', 'Stage date', 'Archive reason', 'Client full name', 'Partner full name',
      'Retainer pending', 'Balance pending',
      'Team', SHORT_LINK_HEADER, LAST_SECTIONS_HEADER, 'Admin done', 'Photo booth price', 'Brochure note',
      'Referred by', 'Brochure opened'
    ])
  );
}

/** Pipeline lead stages. Old "Not booked" rows become Inquiry. */
function leadStage_(value) {
  var text = String(value == null ? '' : value).trim();
  if (LEAD_STAGES[text]) return text;
  if (text === 'Not yet booked' || text === 'Not booked' || text === '') return 'Inquiry';
  return 'Inquiry';
}

/** Couple-facing planner status. Lead stages stay private to the Pipeline. */
function bookingStage_(value) {
  var stage = leadStage_(value);
  if (stage === 'Booked' || stage === 'Completed') return stage;
  return 'Not booked';
}

function coupleFacingStage_(value) {
  return bookingStage_(value);
}

function todayIso_() {
  return Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd');
}

/** Couples Created stamp in America/New_York wall time, never a UTC Date serial. */
function coupleCreatedStamp_() {
  return Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd HH:mm');
}

function mappedLeadSource_(value) {
  var text = String(value == null ? '' : value).trim();
  if (/^google(\s+search)?$/i.test(text)) return 'Google';
  return text;
}

function gigTypeOf_(value) {
  var text = norm_(value);
  if (text === 'party') return 'Party';
  if (text === 'corporate' || text === 'corporate event') return 'Corporate';
  return 'Wedding';
}

function lockDaysOf_(value, gigType) {
  var text = String(value == null ? '' : value).trim();
  var fallback = gigType === 'Wedding' ? 7 : 3;
  if (!text) return fallback;
  var n = parseInt(text, 10);
  if (!isFinite(n) || n < 0) return fallback;
  return Math.min(n, 365);
}

function yesFlag_(value) {
  var text = norm_(value);
  return value === true || text === 'yes' || text === 'true' || text === 'y';
}

function jsonObject_(value) {
  if (value && typeof value === 'object') return value;
  var text = String(value == null ? '' : value).trim();
  if (!text) return {};
  try {
    var parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

var LEAD_SOURCES_CACHE_KEY = 'leadSources';
var LEAD_SOURCES_CACHE_TTL = 600;

function readLeadSourcesSheet_() {
  var book = SpreadsheetApp.openById(LEAD_SOURCES_ID);
  var sh = book.getSheetByName(LEAD_SOURCES_TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  var seen = {};
  var list = [];
  values.forEach(function (row) {
    var text = String(row[0] == null ? '' : row[0]).trim();
    if (!text || seen[text]) return;
    seen[text] = true;
    list.push(text);
  });
  return list;
}

function leadSources_() {
  try {
    var cache = CacheService.getScriptCache();
    var hit = cache.get(LEAD_SOURCES_CACHE_KEY);
    if (hit) {
      try {
        var parsed = JSON.parse(hit);
        if (Object.prototype.toString.call(parsed) === '[object Array]') return withGoogleLeadSource_(parsed);
      } catch (parseErr) {}
    }
  } catch (cacheErr) {}
  try {
    var list = readLeadSourcesSheet_();
    try {
      CacheService.getScriptCache().put(LEAD_SOURCES_CACHE_KEY, JSON.stringify(list), LEAD_SOURCES_CACHE_TTL);
    } catch (putErr) {}
    return withGoogleLeadSource_(list);
  } catch (err) {
    console.error('lead sources failed: ' + err);
    return ['Google'];
  }
}

function withGoogleLeadSource_(list) {
  var options = Array.isArray(list) ? list.slice() : [];
  var hasGoogle = options.some(function (item) { return /^google$/i.test(String(item || '').trim()); });
  if (hasGoogle) return options;
  var insertAt = 0;
  for (var i = 0; i < options.length; i++) {
    if (/^internet research$/i.test(String(options[i] || '').trim())) {
      insertAt = i + 1;
      break;
    }
  }
  options.splice(insertAt, 0, 'Google');
  return options;
}

/** Blank = booked (true); only an explicit No/n/false = false. */
function booked_(v) {
  var t = norm_(v);
  return !(t === 'no' || t === 'n' || t === 'false');
}

function norm_(t) { return String(t == null ? '' : t).trim().toLowerCase(); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function fmtDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, sheetTz_(), 'yyyy-MM-dd');
  return v == null ? '' : String(v);
}

function cellOut_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, sheetTz_(), 'yyyy-MM-dd HH:mm');
  return v == null ? '' : String(v);
}

function isNumericTimestampText_(value) {
  return /^[+-]?\d+(?:\.\d+)?$/.test(String(value == null ? '' : value).trim());
}

function isoFromDate_(date) {
  if (!date || isNaN(date.getTime())) return '';
  if (typeof date.toISOString === 'function') return date.toISOString();
  return Utilities.formatDate(date, 'UTC', "yyyy-MM-dd'T'HH:mm:ss'Z'");
}

function zoneOffsetMs_(date, tz) {
  var utc = Utilities.formatDate(date, 'UTC', "yyyy-MM-dd'T'HH:mm:ss");
  var local = Utilities.formatDate(date, tz, "yyyy-MM-dd'T'HH:mm:ss");
  return new Date(local + 'Z').getTime() - new Date(utc + 'Z').getTime();
}

function wallTimeToDate_(year, month, day, hour, minute, second, tz) {
  var guess = new Date(Date.UTC(year, month - 1, day, hour, minute, second || 0));
  if (isNaN(guess.getTime())) return null;
  var offset = zoneOffsetMs_(guess, tz);
  var adjusted = new Date(guess.getTime() - offset);
  var offset2 = zoneOffsetMs_(adjusted, tz);
  if (offset2 !== offset) adjusted = new Date(guess.getTime() - offset2);
  return isNaN(adjusted.getTime()) ? null : adjusted;
}

/** Sheets serials are wall-clock days in the spreadsheet time zone. Serial 0 is 1899-12-30. */
function sheetSerialToDate_(serial) {
  var n = Number(serial);
  if (!isFinite(n) || n < 30000 || n >= 80000) return null;
  var whole = Math.floor(n);
  var frac = n - whole;
  var millis = Math.round(frac * 86400000);
  var wall = new Date(Date.UTC(1899, 11, 30) + whole * 86400000 + millis);
  if (isNaN(wall.getTime())) return null;
  return wallTimeToDate_(
    wall.getUTCFullYear(),
    wall.getUTCMonth() + 1,
    wall.getUTCDate(),
    wall.getUTCHours(),
    wall.getUTCMinutes(),
    wall.getUTCSeconds(),
    sheetTz_()
  );
}

function numericTimestamp_(value) {
  var n = Number(value);
  if (!isFinite(n)) return null;
  if (n >= 1e11) {
    var millis = new Date(n);
    return isNaN(millis.getTime()) ? null : millis;
  }
  if (n >= 1e9 && n < 1e11) {
    var seconds = new Date(n * 1000);
    return isNaN(seconds.getTime()) ? null : seconds;
  }
  return sheetSerialToDate_(n);
}

function parseTimestamp_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return value;
  if (typeof value === 'number') return numericTimestamp_(value);
  var raw = String(value == null ? '' : value).trim();
  if (!raw) return null;
  if (isNumericTimestampText_(raw)) return numericTimestamp_(raw);
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)) {
    var zoned = new Date(raw);
    return isNaN(zoned.getTime()) ? null : zoned;
  }
  var iso = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(raw);
  if (iso) {
    return wallTimeToDate_(Number(iso[1]), Number(iso[2]), Number(iso[3]), Number(iso[4]), Number(iso[5]), Number(iso[6] || 0), 'UTC');
  }
  var stamp = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw);
  if (stamp) {
    var tz = stamp[4] ? sheetTz_() : 'UTC';
    return wallTimeToDate_(Number(stamp[1]), Number(stamp[2]), Number(stamp[3]), Number(stamp[4] || 0), Number(stamp[5] || 0), Number(stamp[6] || 0), tz);
  }
  var parsed = new Date(raw);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/** Normalize Last Updated and similar stamps to ISO-8601 UTC. Never returns a raw serial. */
function timestampIso_(value) {
  if (value == null || value === '') return '';
  var date = parseTimestamp_(value);
  if (date) return isoFromDate_(date);
  return isNumericTimestampText_(value) ? '' : String(value).trim();
}

function writeUpdatedStamp_(range, when) {
  var stamp = when instanceof Date && !isNaN(when.getTime()) ? when : new Date();
  range.setNumberFormat('yyyy-mm-dd hh:mm');
  range.setValue(stamp);
}

function stampPlannerUpdated_(sheet, row) {
  if (!sheet || row < 2) return;
  try {
    var cell = sheet.getRange(row, 2);
    if (cell && cell.setNumberFormat) cell.setNumberFormat('yyyy-mm-dd hh:mm');
  } catch (err) {}
}

/** Clock fields only. Timeline text contains the word time and must stay as written. */
function isTimeField_(header) {
  var name = String(header || '').trim();
  if (/timeline/i.test(name)) return false;
  return /time$/i.test(name);
}

function timeLabel_(hour, minute) {
  var suffix = hour < 12 ? 'AM' : 'PM';
  var hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return hour12 + ':' + ('0' + minute).slice(-2) + ' ' + suffix;
}

function clockText_(text) {
  var twelve = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])$/.exec(text);
  if (twelve) {
    var hour = Number(twelve[1]);
    var suffix = twelve[3].toUpperCase();
    if (suffix === 'AM') hour = hour === 12 ? 0 : hour;
    else hour = hour === 12 ? 12 : hour + 12;
    if (hour > 23) return '';
    return timeLabel_(hour, Number(twelve[2]));
  }
  var plain = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(text);
  if (!plain || Number(plain[1]) > 23) return '';
  return timeLabel_(Number(plain[1]), Number(plain[2]));
}

/** Sheets stores a time-only cell as a Date on 1899-12-30. The planner options are 9:30 PM. */
function plannerTime_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    var clock = Utilities.formatDate(value, sheetTz_(), 'HH:mm');
    var parts = clock.split(':');
    return timeLabel_(Number(parts[0]), Number(parts[1]));
  }
  var text = String(value == null ? '' : value).trim();
  if (!text) return '';
  var plain = clockText_(text);
  if (plain) return plain;
  if (!/1899|1900/.test(text) || !/\d{1,2}:\d{2}/.test(text)) return text;
  if (/Z$/i.test(text)) {
    var parsed = new Date(text);
    if (!isNaN(parsed.getTime())) {
      var zoned = Utilities.formatDate(parsed, sheetTz_(), 'HH:mm').split(':');
      return timeLabel_(Number(zoned[0]), Number(zoned[1]));
    }
  }
  var withSuffix = /(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])/.exec(text);
  if (withSuffix) {
    var hour12 = Number(withSuffix[1]);
    var suffix12 = withSuffix[3].toUpperCase();
    if (suffix12 === 'AM') hour12 = hour12 === 12 ? 0 : hour12;
    else hour12 = hour12 === 12 ? 12 : hour12 + 12;
    if (hour12 <= 23) return timeLabel_(hour12, Number(withSuffix[2]));
  }
  var embedded = /(?:^|[\sT])(\d{1,2}):(\d{2})/.exec(text);
  if (embedded && Number(embedded[1]) <= 23) return timeLabel_(Number(embedded[1]), Number(embedded[2]));
  return text;
}

function fieldOut_(header, value) {
  if (isTimeField_(header)) return plannerTime_(value);
  // A time-only cell on any column is still a Date in 1899 or 1900, not a wedding date.
  if (value instanceof Date && !isNaN(value.getTime())) {
    var year = Number(Utilities.formatDate(value, sheetTz_(), 'yyyy'));
    if (year <= 1900) return plannerTime_(value);
  }
  return cellOut_(value);
}

function headerRow_(sh) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  return sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
}

/** Returns {row (1-based), values, headers} or null. Scans the Token column, then reads that one row. */
function findByToken_(sh, token) {
  var t = norm_(token);
  if (!t) return null;
  var last = sh.getLastRow();
  if (last < 2) return null;
  var headers = headerRow_(sh);
  var tokens = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < tokens.length; i++) {
    if (norm_(tokens[i][0]) !== t) continue;
    var row = i + 2;
    var width = Math.max(headers.length, 1);
    return {
      row: row,
      values: sh.getRange(row, 1, 1, width).getValues()[0],
      display: sh.getRange(row, 1, 1, width).getDisplayValues()[0],
      headers: headers
    };
  }
  return null;
}

function findCouple_(token) {
  var sh = couplesSheet_();
  var hit = findByToken_(sh, token);
  if (!hit) return null;
  var get = function (h) { var i = hit.headers.indexOf(h); return i === -1 ? '' : hit.values[i]; };
  var txt = function (h) { var i = hit.headers.indexOf(h); return i === -1 ? '' : String(hit.display[i] == null ? '' : hit.display[i]).trim(); };
  if (norm_(get('Status')) === 'closed') return null;
  var date = dayOf_(get('Event Date'), hit.display[hit.headers.indexOf('Event Date')]);
  return {
    basics: {
      names: String(get('Couple Names') || '').trim(), eventType: txt('Event Type'), date: date,
      venue: String(get('Venue') || '').trim(), venueAddress: txt('Venue Address'), startTime: plannerTime_(txt('Start Time')),
      length: txt('Length of Service'), guestCount: txt('Guest Count'), booked: plannerTeamText_(txt)
    },
    sheet: sh, row: hit.row, token: String(get('Token')).trim(),
    lastUpdatedCol: hit.headers.indexOf('Last Updated') + 1,
    names: String(get('Couple Names') || ''), date: dayOf_(get('Event Date'), hit.display[hit.headers.indexOf('Event Date')]), venue: String(get('Venue') || ''),
    services: { live: booked_(get('Live music')), dj: booked_(get('DJ')), photobooth: booked_(get('Photo booth')),
      venueQuestions: norm_(get('Known venue')) === 'no' || norm_(get('Known venue')) === 'n' || norm_(get('Known venue')) === 'false' },
    genderNeutral: norm_(get('Gender neutral')) === 'yes',
    bookingStatus: leadStage_(get('Booking status')),
    knownVenue: !(norm_(get('Known venue')) === 'no' || norm_(get('Known venue')) === 'n' || norm_(get('Known venue')) === 'false'),
    lockOverride: norm_(get('Lock override')) === 'unlocked' ? 'Unlocked' : '',
    gigType: gigTypeOf_(get('Gig type') || txt('Event Type')),
    lockDays: lockDaysOf_(get('Planner lock days'), gigTypeOf_(get('Gig type') || txt('Event Type')))
  };
}

/* ---------- GET ---------- */

function doGet(e) {
  try { maybeEnsureCachePullTrigger_(); } catch (cacheTriggerErr) {}
  try {
    var p = (e && e.parameter) || {};
    if (p.action === 'brochurePrefill') {
      try { return json_(brochurePrefill_(p.c || p.token)); }
      catch (err) { return json_({ ok: false, error: 'prefill_failed' }); }
    }
    if (p.action === 'brochureOpened') {
      try { return json_(brochureOpened_(p)); }
      catch (err) { return json_({ ok: false, error: 'open_failed' }); }
    }
    if (p.action === 'stripeCheckout') {
      try { return json_(stripeCheckout_(p)); }
      catch (err) { return json_({ ok: false, error: 'checkout_failed', message: String(err && err.message ? err.message : err) }); }
    }
    if (p.action === 'stripeConfirm') {
      try { return json_(confirmStripeCheckout_(p)); }
      catch (err) { return json_({ ok: false, error: 'confirm_failed', message: String(err && err.message ? err.message : err) }); }
    }
    if (p.action === 'payment') return paymentResponse_(p.c || p.token || p.code);
    if (p.action !== 'load') return json_({ ok: false, error: 'unknown_action' });
    return loadResponse_(p.c || p.code);
  } catch (err) {
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

/** Couples-sheet amounts for the planner Basics card. Never written by a planner save. */
function paymentFor_(couple) {
  var headers = headerRow_(couple.sheet);
  var width = Math.max(headers.length, 1);
  var values = couple.sheet.getRange(couple.row, 1, 1, width).getValues()[0];
  var display = couple.sheet.getRange(couple.row, 1, 1, width).getDisplayValues()[0];
  var txt = function (name) {
    var i = headers.indexOf(name);
    return i === -1 ? '' : String(display[i] == null ? '' : display[i]).trim();
  };
  var raw = function (name) {
    var i = headers.indexOf(name);
    return i === -1 ? '' : values[i];
  };
  var retainerPaid = headers.indexOf('Retainer paid') !== -1 && yesFlag_(raw('Retainer paid'));
  var balancePaid = headers.indexOf('Balance paid') !== -1 && yesFlag_(raw('Balance paid'));
  var payment = {
    total: txt('Total fee'),
    retainer: txt('Retainer'),
    balance: txt('Balance'),
    retainerPaid: retainerPaid,
    balancePaid: balancePaid,
    retainerPending: !retainerPaid && couplePaymentPending_(couple, 'retainer', headers, raw),
    balancePending: !balancePaid && couplePaymentPending_(couple, 'balance', headers, raw)
  };
  payment.balanceDueDate = plannerBalanceDueDate_(couple, headers, raw, txt);
  return payment;
}

/** Stored contract date, or the same default the contract uses. */
function plannerBalanceDueDate_(couple, headers, raw, txt) {
  var stored = '';
  if (headers.indexOf('Balance due date') !== -1) {
    var shown = String(txt('Balance due date') || '').trim();
    if (/^upon signing$/i.test(shown)) stored = 'Upon signing';
    else stored = dayOf_(raw('Balance due date'), shown);
    if (!stored && /^upon signing$/i.test(String(raw('Balance due date') || '').trim())) stored = 'Upon signing';
  }
  if (stored) return stored;
  var eventType = (couple.basics && couple.basics.eventType) || couple.gigType || '';
  return contractDefaultBalanceDue_(couple.date, eventType);
}

/** Couple-facing team: Pipeline Team, then Who did you book?. Names and roles only. */
function plannerTeamText_(txt) {
  var team = String(txt('Team') || '').trim();
  return team || String(txt('Who did you book?') || '').trim();
}

function couplePaymentPending_(couple, kind, headers, raw) {
  var header = kind === 'balance' ? 'Balance pending' : 'Retainer pending';
  if (headers && headers.indexOf(header) !== -1 && yesFlag_(raw(header))) return true;
  return Boolean(pendingPaymentFor_(couple && couple.token, kind));
}

/**
 * Additive planner-load field. Live deploy: add this helper and
 * `contract: plannerContractFor_(couple)` on the existing load JSON.
 * Do not replace the live script wholesale.
 */
function plannerContractUrl_(value) {
  var text = String(value == null ? '' : value).trim();
  if (!text || /\s/.test(text)) return '';
  if (/^https?:\/\//i.test(text)) return text;
  if (/^[a-z0-9.-]+\.[a-z]{2,}([/?#].*)?$/i.test(text)) return 'https://' + text;
  return '';
}

function plannerContractFor_(couple) {
  var headers = headerRow_(couple.sheet);
  var width = Math.max(headers.length, 1);
  var values = couple.sheet.getRange(couple.row, 1, 1, width).getValues()[0];
  var display = couple.sheet.getRange(couple.row, 1, 1, width).getDisplayValues()[0];
  var txt = function (name) {
    var i = headers.indexOf(name);
    return i === -1 ? '' : String(display[i] == null ? '' : display[i]).trim();
  };
  var raw = function (name) {
    var i = headers.indexOf(name);
    return i === -1 ? '' : values[i];
  };
  var tasks = normalizedTasks_(jsonObject_(raw('Booking tasks')));
  var signed = tasks['Contract signed & linked to card'] === true;
  var link = plannerContractUrl_(txt('Contract link'));
  var status = signed ? 'signed' : link ? 'ready' : 'pending';
  return { status: status, signed: signed, link: link };
}

var PLANNER_PAYMENTS_ENABLED_PROP = 'PLANNER_PAYMENTS_ENABLED';

/** Planner Stripe buttons stay off until this Script Property is true. Missing means off. */
function plannerPaymentsEnabled_() {
  var raw = '';
  try { raw = String(PropertiesService.getScriptProperties().getProperty(PLANNER_PAYMENTS_ENABLED_PROP) || '').trim(); }
  catch (err) { raw = ''; }
  if (!raw) return false;
  var text = raw.toLowerCase();
  return text === 'true' || text === '1' || text === 'yes' || text === 'on';
}

/** Live Couples-sheet payment flags. Planner and /pay/ read this from Apps Script so a stale cache cannot hide a payment. */
function paymentResponse_(token) {
  try {
    var couple = findCouple_(token);
    if (!couple) return json_({ ok: false, error: 'invalid_token' });
    try { refreshCoupleStripePayments_(couple); } catch (refreshErr) {
      Logger.log('paymentResponse_ stripe refresh failed: ' + (refreshErr && refreshErr.message ? refreshErr.message : refreshErr));
    }
    couple = findCouple_(token) || couple;
    try { pushCoupleToCache_(couple.token || token); } catch (cacheErr) {}
    return json_({
      ok: true,
      payment: paymentFor_(couple),
      bookingStatus: coupleFacingStage_(couple.bookingStatus),
      plannerPaymentsEnabled: plannerPaymentsEnabled_()
    });
  } catch (err) {
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

function loadResponse_(token) {
  try {
    try { flushLeadSyncQueue_(); } catch (leadFlushErr) {}
    var couple = findCouple_(token);
    if (!couple) return json_({ ok: false, error: 'invalid_token' });
    var refreshed = false;
    try { refreshed = refreshCoupleStripePayments_(couple) === true; } catch (refreshErr) {
      Logger.log('loadResponse_ stripe refresh failed: ' + (refreshErr && refreshErr.message ? refreshErr.message : refreshErr));
    }
    if (refreshed) {
      couple = findCouple_(token) || couple;
      pushCoupleToCache_(couple.token || token);
    }

    var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
    var hit = findByToken_(psh, couple.token);
    var fields = {};
    PLANNER_FIELDS.forEach(function (f) { fields[f] = ''; });
    var lastUpdated = '';
    if (hit) {
      hit.headers.forEach(function (h, i) {
        if (fields.hasOwnProperty(h)) fields[h] = fieldOut_(h, hit.values[i]);
      });
      if (fields['Event date']) fields['Event date'] = dayOf_(hit.values[hit.headers.indexOf('Event date')], hit.display[hit.headers.indexOf('Event date')]);
      lastUpdated = timestampIso_(hit.values[1]);
    } else {
      fields['Names'] = couple.names;
      fields['Event date'] = couple.date;
      fields['Venue'] = couple.venue;
    }
    Object.keys(LOCKED_FIELDS).forEach(function (f) {
      var v = couple.basics[LOCKED_FIELDS[f]];
      if (v) fields[f] = v;
    });
    var facingNames = plannerFacingNames_(couple.basics.names || couple.names, couple.gigType);
    couple.basics.names = facingNames;
    fields['Names'] = facingNames;
    return json_({
      ok: true,
      basics: couple.basics,
      payment: paymentFor_(couple),
      contract: plannerContractFor_(couple),
      lockedFields: Object.keys(LOCKED_FIELDS),
      couple: { names: facingNames, date: couple.date, venue: couple.venue },
      fields: fields,
      photo: null,
      photoKey: photoKey_(fields[PHOTO_FIELD] || ''),
      floorPlan: fields[FLOORPLAN_FIELD] ? floorPlanInfo_(fields[FLOORPLAN_FIELD], couple.token) : null,
      timelinePdf: fields[TIMELINE_FIELD] ? floorPlanInfo_(fields[TIMELINE_FIELD], couple.token) : null,
      services: couple.services,
      genderNeutral: couple.genderNeutral === true,
      bookingStatus: coupleFacingStage_(couple.bookingStatus),
      team: couple.basics.booked || '',
      knownVenue: couple.knownVenue === true,
      lockOverride: couple.lockOverride === 'Unlocked' ? 'Unlocked' : '',
      gigType: couple.gigType || 'Wedding',
      lockDays: couple.lockDays,
      lastUpdated: lastUpdated,
      plannerPaymentsEnabled: plannerPaymentsEnabled_()
    });
  } catch (err) {
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

/* ---------- POST ---------- */

function doPost(e) {
  try { maybeEnsureCachePullTrigger_(); } catch (cacheTriggerErr) {}
  var lock = LockService.getScriptLock();
  try {
    var body = {};
    try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
    catch (x) { return json_({ ok: false, error: 'bad_json' }); }
    if (body.action === 'publicPlaylist') {
      try { return json_(publicPlaylist_(body)); }
      catch (err) { return json_({ ok: false, error: 'send_failed' }); }
    }
    if (body.action === 'searchVenues') {
      // Public, read-only venue autocomplete for the brochure. Reuses the server-side
      // Places search so the API key never leaves the server. Sends no email.
      try { return json_(publicSearchVenues_(body)); }
      catch (err) { return json_({ ok: false, error: 'search_failed' }); }
    }
    if (body.action === 'brochureSelection') {
      try { return json_(brochureSelection_(body)); }
      catch (err) { return json_({ ok: false, error: 'send_failed' }); }
    }
    if (body.action === 'brochurePrefill') {
      try { return json_(brochurePrefill_(body.token || body.c)); }
      catch (err) { return json_({ ok: false, error: 'prefill_failed' }); }
    }
    if (body.action === 'brochureOpened') {
      try { return json_(brochureOpened_(body)); }
      catch (err) { return json_({ ok: false, error: 'open_failed' }); }
    }
    if (body.action === 'contactInquiry') {
      try { return json_(contactInquiry_(body)); }
      catch (err) { return json_({ ok: false, error: 'send_failed', message: String(err) }); }
    }
    if (body.action === 'contactQuickMessage') {
      try { return json_(contactQuickMessage_(body)); }
      catch (err) { return json_({ ok: false, error: 'send_failed', message: String(err) }); }
    }
    if (body.action === 'leadSources') {
      // Public, read-only list for the unlisted contact form. Sends no email.
      try { return json_({ ok: true, options: leadSources_() }); }
      catch (err) { return json_({ ok: false, error: 'lead_sources_failed', options: [] }); }
    }
    if (body.action === 'resolveSlug') return resolveSlug_(body.slug);
    if (body.action === 'load') return loadResponse_(body.c);
    if (body.action === 'payment') return paymentResponse_(body.c || body.token);
    if (body.action === 'stripeCheckout') {
      try { return json_(stripeCheckout_(body)); }
      catch (err) { return json_({ ok: false, error: 'checkout_failed', message: String(err && err.message ? err.message : err) }); }
    }
    if (body.action === 'stripeConfirm') {
      try { return json_(confirmStripeCheckout_(body)); }
      catch (err) { return json_({ ok: false, error: 'confirm_failed', message: String(err && err.message ? err.message : err) }); }
    }
    if (body.action === 'loadPhoto') return loadPhoto_(body.c);
    if (body.action === 'importPlaylist') return importPlaylist_(body);
    if (body.action === 'searchSongs') return searchSongs_(body);
    if (body.action === 'adminList' || body.action === 'adminCouple' || body.action === 'adminAddCouple' || body.action === 'adminSetStatus' || body.action === 'adminDeleteCouple' || body.action === 'makeClientDoc' || body.action === 'plannersBatch' || body.action === 'adminPhotos' || body.action === 'postBookingAdmin' || body.action === 'adminReminders' || body.action === 'adminReminderDone') {
      return adminDispatch_(body);
    }

    var couple = findCouple_(body.c);
    if (!couple) return json_({ ok: false, error: 'invalid_token' });
    if (body.action === 'uploadPhoto') return uploadPhoto_(couple, body, lock);
    if (body.action === 'uploadFloorPlan') return uploadPdf_(couple, body, lock, FLOORPLAN_FIELD, FLOORPLAN_FOLDER_NAME, 'floorPlanFolderId');
    if (body.action === 'uploadTimeline') return uploadPdf_(couple, body, lock, TIMELINE_FIELD, TIMELINE_FOLDER_NAME, 'timelineFolderId');
    if (body.action !== 'uploadPhoto' && body.action !== 'uploadFloorPlan' && body.action !== 'uploadTimeline' && body.action !== 'load' && body.action !== 'importPlaylist') {
      var lockDate = couple.date instanceof Date ? Utilities.formatDate(couple.date, 'America/New_York', 'yyyy-MM-dd') : String(couple.date || '').trim();
      var lockedOn = lockoutIso_(lockDate, couple.lockDays);
      var today = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd');
      if (couple.lockDays !== 0 && couple.lockOverride !== 'Unlocked' && lockedOn && today >= lockedOn && !adminOk_(body.adminKey)) return json_({ ok: false, error: 'locked' });
    }
    var incoming = (body.fields && typeof body.fields === 'object') ? body.fields : {};

    if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });

    var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
    var headers = headerRow_(psh);
    var now = new Date();
    var hit = findByToken_(psh, couple.token);
    var row = hit ? hit.values.slice() : headers.map(function () { return ''; });
    while (row.length < headers.length) row.push('');

    if (!hit) {
      // Prefill from Couples for a new row
      var pre = { 'Names': couple.names, 'Event date': couple.date, 'Venue': couple.venue };
      headers.forEach(function (h, i) { if (pre.hasOwnProperty(h)) row[i] = pre[h]; });
    }
    headers.forEach(function (h, i) {
      if (h === 'Token' || h === 'Last Updated') return;
      if (LOCKED_FIELDS.hasOwnProperty(h)) {
        if (h === 'Who did you book?' && couple.gigType !== 'Wedding' && Object.prototype.hasOwnProperty.call(incoming, h)) {
          var teamIn = String(incoming[h] == null ? '' : incoming[h]).slice(0, 5000);
          if (/^[=+\-@]/.test(teamIn)) teamIn = "'" + teamIn;
          row[i] = teamIn;
          writeCoupleTeam_(couple, teamIn);
          return;
        }
        // Locked basics: ignore the couple's value, mirror the Couples tab instead
        var b = couple.basics[LOCKED_FIELDS[h]];
        if (b) row[i] = /^[=+\-@]/.test(b) ? "'" + b : b;
        return;
      }
      if (PLANNER_FIELDS.indexOf(h) !== -1 && Object.prototype.hasOwnProperty.call(incoming, h)) {
        var v = incoming[h];
        v = v == null ? '' : String(v).slice(0, 50000);
        // Never wipe the stored photo link from a save
        if ((h === PHOTO_FIELD || h === FLOORPLAN_FIELD || h === TIMELINE_FIELD) && !v.trim()) return;
        // Prevent formula injection
        if (isTimeField_(h)) v = plannerTime_(v);
        if (/^[=+\-@]/.test(v)) v = "'" + v;
        row[i] = v;
      }
    });
    row[0] = couple.token;
    row[1] = now;

    // Plain text so Sheets does not turn "9:30 PM" back into an 1899 date.
    var targetRow = hit ? hit.row : psh.getLastRow() + 1;
    headers.forEach(function (h, i) {
      if (!isTimeField_(h)) return;
      psh.getRange(targetRow, i + 1).setNumberFormat('@');
      row[i] = plannerTime_(row[i]);
    });
    psh.getRange(targetRow, 1, 1, headers.length).setValues([row]);
    stampPlannerUpdated_(psh, targetRow);

    var editor = editorFrom_(body);
    logChanges_(couple.token, couple.names, editor, diffRows_(headers, hit ? hit.values : [], row, incoming));
    stampCouple_(couple, editor, now);
    SpreadsheetApp.flush();
    lock.releaseLock();
    pushCoupleToCache_(couple.token);

    return json_({ ok: true, lastUpdated: timestampIso_(now) });
  } catch (err) {
    try { lock.releaseLock(); } catch (x) {}
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

/* ---------- Photo upload ---------- */

var PHOTO_INLINE_MAX = 1.5 * 1024 * 1024;

function dataUrl_(blob) {
  return 'data:' + (blob.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

function thumbDataUrl_(file) {
  try {
    var t = file.getThumbnail();
    if (t && t.getBytes().length > 0 && t.getBytes().length <= PHOTO_INLINE_MAX) return dataUrl_(t);
  } catch (e) {}
  return null;
}

/** Drive's default thumbnail is about 160px. A card hero needs closer to 1600px or it looks soft on retina screens. */
function driveThumbDataUrl_(file, size) {
  try {
    var response = UrlFetchApp.fetch('https://drive.google.com/thumbnail?id=' + encodeURIComponent(file.getId()) + '&sz=w' + size, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true
    });
    if (response.getResponseCode() < 200 || response.getResponseCode() >= 300) return null;
    var blob = response.getBlob();
    var bytes = blob ? blob.getBytes() : [];
    if (!bytes.length || bytes.length > PHOTO_INLINE_MAX) return null;
    return 'data:' + (blob.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(bytes);
  } catch (e) {
    return null;
  }
}

function wideThumbDataUrl_(file) {
  return driveThumbDataUrl_(file, 1600) || driveThumbDataUrl_(file, 1000);
}

/** Cheap photo identity from the sheet URL. Does not open Drive. */
function photoKey_(url) {
  var raw = String(url || '').trim();
  if (!raw) return '';
  var m = /\/d\/([\w-]{10,})/.exec(raw) || /[?&]id=([\w-]{10,})/.exec(raw);
  return m ? m[1] : raw;
}

/** Small inline preview for a stored Drive URL; null on any problem. */
function photoPreview_(url) {
  try {
    var m = /\/d\/([\w-]{10,})/.exec(String(url || '')) || /[?&]id=([\w-]{10,})/.exec(String(url || ''));
    if (!m) return null;
    var file = DriveApp.getFileById(m[1]);
    // Prefer the full photo (sharp enough for a banner); then a large Drive thumbnail; then the small fallback.
    var type = String(file.getMimeType() || '');
    if (file.getSize() > 0 && file.getSize() <= PHOTO_INLINE_MAX && !/heic|heif/i.test(type)) return { dataUrl: dataUrl_(file.getBlob()) };
    var wide = wideThumbDataUrl_(file);
    if (wide) return { dataUrl: wide };
    var thumb = thumbDataUrl_(file);
    if (thumb) return { dataUrl: thumb };
  } catch (e) { console.error('photo preview failed: ' + e); }
  return null;
}

function photoFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('photoFolderId');
  if (id) {
    try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  }
  var it = DriveApp.getFoldersByName(PHOTO_FOLDER_NAME);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(PHOTO_FOLDER_NAME);
  props.setProperty('photoFolderId', folder.getId());
  return folder;
}

function uploadPhoto_(couple, body, lock) {
  try {
    var mime = norm_(body.mimeType);
    var ext = PHOTO_TYPES[mime];
    if (!ext) return json_({ ok: false, error: 'bad_type' });
    var data = String(body.data || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
    if (!data) return json_({ ok: false, error: 'no_data' });
    // Cheap pre-check before decoding (base64 is ~4/3 the size)
    if (data.length > Math.ceil(PHOTO_MAX_BYTES * 4 / 3) + 4) return json_({ ok: false, error: 'too_large' });
    var bytes;
    try { bytes = Utilities.base64Decode(data); } catch (x) { return json_({ ok: false, error: 'bad_data' }); }
    if (!bytes.length) return json_({ ok: false, error: 'no_data' });
    if (bytes.length > PHOTO_MAX_BYTES) return json_({ ok: false, error: 'too_large' });

    var now = new Date();
    var name = couple.token + '-' + Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss') + '.' + ext;
    var file = photoFolder_().createFile(Utilities.newBlob(bytes, mime, name)); // stays private
    var url = file.getUrl();

    if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
    var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
    var headers = headerRow_(psh);
    var hit = findByToken_(psh, couple.token);
    var row = hit ? hit.values.slice() : headers.map(function () { return ''; });
    while (row.length < headers.length) row.push('');
    if (!hit) {
      var pre = { 'Names': couple.names, 'Event date': couple.date, 'Venue': couple.venue };
      headers.forEach(function (h, i) { if (pre.hasOwnProperty(h)) row[i] = pre[h]; });
    }
    var pi = headers.indexOf(PHOTO_FIELD);
    if (pi !== -1) row[pi] = url;
    row[0] = couple.token;
    row[1] = now;
    if (hit) psh.getRange(hit.row, 1, 1, headers.length).setValues([row]);
    else psh.appendRow(row);
    stampPlannerUpdated_(psh, hit ? hit.row : psh.getLastRow());
    var editor = editorFrom_(body);
    var previousPhoto = hit && pi !== -1 ? cellOut_(hit.values[pi]) : '';
    if (previousPhoto !== url) logChanges_(couple.token, couple.names, editor, [{ field: PHOTO_FIELD, before: previousPhoto, after: url }]);
    stampCouple_(couple, editor, now);
    SpreadsheetApp.flush();
    lock.releaseLock();
    pushCoupleToCache_(couple.token);

    var dataUrl = null;
    try {
      dataUrl = bytes.length <= PHOTO_INLINE_MAX
        ? 'data:' + mime + ';base64,' + Utilities.base64Encode(bytes)
        : (wideThumbDataUrl_(file) || thumbDataUrl_(file));
    } catch (x) { dataUrl = null; }
    return json_({ ok: true, photo: { url: url, name: name, dataUrl: dataUrl } });
  } catch (err) {
    try { lock.releaseLock(); } catch (x) {}
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

function editorFrom_(body) {
  return adminOk_(body && body.adminKey) ? 'Anders' : 'couple';
}

function stampCouple_(couple, editor, now) {
  if (couple.lastUpdatedCol > 0) {
    writeUpdatedStamp_(couple.sheet.getRange(couple.row, couple.lastUpdatedCol), now);
  }
  var headers = headerRow_(couple.sheet);
  var byCol = headers.indexOf('Updated by');
  if (byCol >= 0) couple.sheet.getRange(couple.row, byCol + 1).setValue(editor === 'Anders' ? 'Anders' : 'couple');
}

function clipChange_(value) {
  var text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  return text.length > 180 ? text.slice(0, 177) + '...' : text;
}

function cmpCell_(header, value) {
  var text = isTimeField_(header) ? plannerTime_(value) : cellOut_(value);
  return String(text == null ? '' : text).trim().replace(/ 00:00(?::00)?$/, '');
}

function diffRows_(headers, before, after, only) {
  var changes = [];
  headers.forEach(function (h, i) {
    if (!h || h === 'Token' || h === 'Last Updated' || h === 'Updated by' || h === PRIVATE_NOTES_HEADER) return;
    if (only && !Object.prototype.hasOwnProperty.call(only, h)) return;
    var prev = cmpCell_(h, before && before.length > i ? before[i] : '');
    var next = cmpCell_(h, after && after.length > i ? after[i] : '');
    if (prev === next) return;
    changes.push({ field: h, before: prev.slice(0, 500), after: next.slice(0, 500) });
  });
  return changes;
}

function logChanges_(token, names, editor, changes) {
  if (!changes || !changes.length) return;
  var sh = ensureHeaders_(sheet_(CHANGE_LOG_SHEET, CHANGE_HEADERS), CHANGE_HEADERS);
  var now = new Date();
  var who = editor === 'Anders' ? 'Anders' : 'couple';
  var rows = changes.map(function (change) {
    return [now, token, names || token, who, change.field, change.before, change.after];
  });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, CHANGE_HEADERS.length).setValues(rows);
  rememberSections_(token, changes);
}

/**
 * The Nov 5 script stopped the per-save "updated their planner" mail and
 * switched to this digest. Creating the clock trigger from a read request can
 * fail until the script is authorized for installable triggers, and that
 * failure used to be ignored, so the digest never ran. The daily digest and
 * installDailyDigestTrigger install or repair the trigger. Read requests no
 * longer look up project triggers. If the editor reports an authorization
 * error, run installDailyDigestTrigger once. Run sendDigestNow to mail a test.
 */
function installDailyDigestTrigger() {
  try { ensureDailyDigestTrigger_(); } catch (err) { rememberDigestTriggerError_(err); }
  runDailyMaintenance_();
}

/** Completions, short links, and the digest clock. Kept off planner/pipeline reads. */
function runDailyMaintenance_() {
  try { completePastBookings_(); } catch (completeErr) { console.error('complete past bookings failed: ' + completeErr); }
  try { backfillShortLinks_(); } catch (backfillErr) { console.error('short link backfill failed: ' + backfillErr); }
  try { triggerFullCachePull_(); } catch (cacheErr) { console.error('cache pull failed: ' + cacheErr); }
  try { maybeEnsureCachePullTrigger_(); } catch (cacheTriggerErr) { console.error('cache pull trigger failed: ' + cacheTriggerErr); }
}

function ensureDailyDigestTrigger_() {
  var spec = 'v2-daily-9-america-new-york';
  var props = PropertiesService.getScriptProperties();
  var triggers = ScriptApp.getProjectTriggers();
  var found = false;
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() !== 'sendDailyDigest') continue;
    if (props.getProperty('digestTriggerSpec') === spec) found = true;
    else ScriptApp.deleteTrigger(triggers[i]);
  }
  if (found) return;
  ScriptApp.newTrigger('sendDailyDigest')
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .inTimezone('America/New_York')
    .create();
  props.setProperty('digestTriggerSpec', spec);
  props.deleteProperty('digestTriggerError');
}

function rememberDigestTriggerError_(err) {
  try { PropertiesService.getScriptProperties().setProperty('digestTriggerError', String(err)); } catch (ignore) {}
}

function changeTime_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return value.getTime();
  if (typeof value === 'number' && isFinite(value)) return Math.round((value - 25569) * 86400000);
  var text = String(value || '').trim();
  if (!text) return NaN;
  var match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(text);
  if (!match) {
    var parsed = new Date(text);
    return isNaN(parsed.getTime()) ? NaN : parsed.getTime();
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4] || 0), Number(match[5] || 0)).getTime();
}

var DIGEST_LAST_SENT = 'digestLastSent';

/** Monday in America/New_York, from the calendar date rather than the script locale. */
function digestIsMonday_(when) {
  var ymd = Utilities.formatDate(when, 'America/New_York', 'yyyy-MM-dd');
  var parts = ymd.split('-');
  var utc = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return utc.getUTCDay() === 1;
}

/**
 * Tuesday through Sunday: the last 24 hours.
 * Monday: everything since the last digest email was actually sent.
 * A missing or unusable stamp falls back to 24 hours, including on Monday.
 */
function digestWindow_(now) {
  var fallback = now.getTime() - 24 * 60 * 60 * 1000;
  if (!digestIsMonday_(now)) return { cutoff: fallback, sinceLast: false };
  var sent = Number(PropertiesService.getScriptProperties().getProperty(DIGEST_LAST_SENT));
  if (!(sent > 0) || sent >= now.getTime()) return { cutoff: fallback, sinceLast: false };
  return { cutoff: sent, sinceLast: true };
}

function digestSame_(left, right) {
  var norm = function (value) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim(); };
  return norm(left) === norm(right);
}

/** One row per field: the first Before and the last After. Unchanged fields drop out. */
function collapseDigestChanges_(changes) {
  var byField = {};
  changes.forEach(function (change) {
    var item = byField[change.field];
    if (!item) {
      byField[change.field] = {
        time: change.time,
        firstTime: change.time,
        stamp: change.stamp,
        by: change.by,
        section: change.section,
        subsection: change.subsection,
        field: change.field,
        before: change.before,
        after: change.after
      };
      return;
    }
    if (change.time < item.firstTime) {
      item.firstTime = change.time;
      item.before = change.before;
    }
    if (change.time >= item.time) {
      item.time = change.time;
      item.stamp = change.stamp;
      item.by = change.by;
      item.after = change.after;
      item.section = change.section;
      item.subsection = change.subsection;
    }
  });
  var out = [];
  Object.keys(byField).forEach(function (key) {
    var item = byField[key];
    if (digestSame_(item.before, item.after)) return;
    out.push({
      time: item.time,
      stamp: item.stamp,
      by: item.by,
      section: item.section,
      subsection: item.subsection,
      field: item.field,
      before: clipChange_(item.before),
      after: clipChange_(item.after)
    });
  });
  return out;
}

function sendDailyDigest() {
  try { ensureDailyDigestTrigger_(); } catch (err) { rememberDigestTriggerError_(err); }
  runDailyMaintenance_();
  sendDailyDigest_(false);
}

/** Run once from the script editor to send the digest now, even if nothing changed. */
function sendDigestNow() {
  sendDailyDigest_(true);
}

function digestEscape_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function digestDate_(value) {
  var ymd = ymd_(value);
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return String(value || '').trim();
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return months[Number(match[2]) - 1] + ' ' + Number(match[3]) + ', ' + match[1];
}

function coupleDigestMeta_() {
  var map = {};
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var tokenCol = headers.indexOf('Token');
  var nameCol = headers.indexOf('Couple Names');
  var dateCol = headers.indexOf('Event Date');
  if (tokenCol < 0 || sh.getLastRow() < 2) return map;
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues();
  var display = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getDisplayValues();
  for (var i = 0; i < values.length; i++) {
    var token = String(values[i][tokenCol] || '').trim();
    if (!token) continue;
    map[token.toLowerCase()] = {
      name: nameCol >= 0 ? String(values[i][nameCol] || '').trim() : '',
      date: dateCol >= 0 ? digestDate_(dayOf_(values[i][dateCol], display[i][dateCol])) : '',
      planner: couplePlannerLink_(token)
    };
  }
  return map;
}

function digestStamp_(when) {
  return when instanceof Date ? Utilities.formatDate(when, 'America/New_York', 'MMM d, yyyy h:mm a') : String(when || '');
}

function sendDailyDigest_(force) {
  try {
    var sh = ensureHeaders_(sheet_(CHANGE_LOG_SHEET, CHANGE_HEADERS), CHANGE_HEADERS);
    var values = sh.getLastRow() < 2 ? [] : sh.getDataRange().getValues();
    var span = digestWindow_(new Date());
    var scannedAt = Date.now();
    var groups = {};
    var order = [];
    for (var i = 1; i < values.length; i++) {
      var when = values[i][0];
      var time = changeTime_(when);
      if (span.sinceLast) { if (!(time > span.cutoff)) continue; }
      else if (!(time >= span.cutoff)) continue;
      var token = String(values[i][1] || '').trim();
      if (!token) continue;
      if (!groups[token]) {
        groups[token] = { name: String(values[i][2] || token), changes: [] };
        order.push(token);
      }
      var place = placeFor_(String(values[i][4] || ''));
      groups[token].changes.push({
        time: time,
        stamp: digestStamp_(when),
        by: String(values[i][3] || '').trim() || 'someone',
        section: place.section,
        subsection: place.subsection,
        field: String(values[i][4] || '').trim(),
        before: values[i][5],
        after: values[i][6]
      });
    }
    order = order.filter(function (token) {
      groups[token].changes = collapseDigestChanges_(groups[token].changes);
      return groups[token].changes.length > 0;
    });
    if (!order.length) {
      if (sh.getLastRow() >= 2) pruneChangeLog_(sh);
      if (!force) return;
    }
    var meta = coupleDigestMeta_();
    var sheetUrl = 'https://docs.google.com/spreadsheets/d/' + SPREADSHEET_ID + '/edit';
    order.sort(function (a, b) {
      var left = (meta[a.toLowerCase()] && meta[a.toLowerCase()].name) || groups[a].name;
      var right = (meta[b.toLowerCase()] && meta[b.toLowerCase()].name) || groups[b].name;
      return left.localeCompare(right);
    });
    var textBlocks = [];
    var htmlBlocks = [];
    order.forEach(function (token) {
      var info = meta[token.toLowerCase()] || {};
      var name = info.name || groups[token].name || token;
      var date = info.date || '';
      var planner = info.planner || couplePlannerLink_(token);
      var changes = groups[token].changes.slice().sort(function (a, b) {
        var section = a.section.localeCompare(b.section);
        if (section) return section;
        var sub = a.subsection.localeCompare(b.subsection);
        if (sub) return sub;
        return a.time - b.time;
      });
      var who = {};
      var latest = '';
      var latestTime = 0;
      changes.forEach(function (change) {
        who[change.by] = true;
        if (change.time >= latestTime) {
          latestTime = change.time;
          latest = change.stamp;
        }
      });
      var whoList = Object.keys(who).join(', ');
      var lines = [
        name + (date ? ' — ' + date : ''),
        'Token: ' + token,
        'Planner: ' + planner,
        'Sheet: ' + sheetUrl,
        'Changed by: ' + whoList,
        'Latest change: ' + latest,
        ''
      ];
      var html = [
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;background:#fffdf8;border:1px solid #e4d8c8;border-radius:12px;">',
        '<tr><td style="padding:16px 16px 8px;font-family:Georgia,serif;">',
        '<div style="font-size:20px;line-height:1.3;color:#1c1916;font-weight:700;">' + digestEscape_(name) + '</div>',
        date ? '<div style="margin-top:2px;font-size:14px;color:#6f655b;">' + digestEscape_(date) + '</div>' : '',
        '<div style="margin-top:4px;font-size:12px;color:#8a7d72;">' + digestEscape_(token) + '</div>',
        '</td></tr>',
        '<tr><td style="padding:0 16px 8px;font-family:Helvetica,Arial,sans-serif;font-size:14px;line-height:1.45;">',
        '<div><a href="' + digestEscape_(planner) + '" style="color:#4e5c41;">Open planner</a></div>',
        '<div><a href="' + digestEscape_(sheetUrl) + '" style="color:#4e5c41;">Open sheet</a></div>',
        '<div style="margin-top:6px;color:#3c342c;">Changed by ' + digestEscape_(whoList) + '</div>',
        '<div style="color:#6f655b;">Latest change ' + digestEscape_(latest) + '</div>',
        '</td></tr>'
      ];
      var currentSection = '';
      var currentSub = '';
      changes.forEach(function (change) {
        if (change.section !== currentSection) {
          currentSection = change.section;
          currentSub = '';
          lines.push(change.section);
          html.push('<tr><td style="padding:10px 16px 2px;font-family:Helvetica,Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#4e5c41;">' + digestEscape_(change.section) + '</td></tr>');
        }
        if (change.subsection !== currentSub) {
          currentSub = change.subsection;
          lines.push('  ' + change.subsection);
          html.push('<tr><td style="padding:6px 16px 0;font-family:Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;color:#1c1916;">' + digestEscape_(change.subsection) + '</td></tr>');
        }
        lines.push('    ' + change.field + ': ' + change.after);
        lines.push('    was: ' + change.before);
        lines.push('    ' + change.by + ' · ' + change.stamp);
        html.push(
          '<tr><td style="padding:4px 16px 8px 24px;font-family:Helvetica,Arial,sans-serif;font-size:14px;line-height:1.4;color:#3c342c;">' +
          '<div><strong>' + digestEscape_(change.field) + ':</strong> ' + digestEscape_(change.after) + '</div>' +
          '<div style="color:#6f655b;font-size:13px;">was: ' + digestEscape_(change.before) + '</div>' +
          '<div style="color:#8a7d72;font-size:12px;">' + digestEscape_(change.by) + ' · ' + digestEscape_(change.stamp) + '</div>' +
          '</td></tr>'
        );
      });
      html.push('</table>');
      textBlocks.push(lines.join('\n'));
      htmlBlocks.push(html.join(''));
    });
    var summaryLines = ['Planners that changed'];
    var summaryHtml = [
      '<div style="margin:0 0 16px;padding:14px 16px;background:#fffdf8;border:1px solid #e4d8c8;border-radius:12px;font-family:Helvetica,Arial,sans-serif;">',
      '<div style="font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#4e5c41;">Planners that changed</div>',
      '<ul style="margin:8px 0 0;padding:0 0 0 18px;color:#1c1916;font-size:15px;line-height:1.45;">'
    ];
    order.forEach(function (token) {
      var info = meta[token.toLowerCase()] || {};
      var name = info.name || groups[token].name || token;
      var date = info.date || '';
      summaryLines.push(name + (date ? ' — ' + date : ''));
      summaryHtml.push('<li>' + digestEscape_(name) + (date ? ' — ' + digestEscape_(date) : '') + '</li>');
    });
    summaryHtml.push('</ul></div>');
    var quiet = span.sinceLast
      ? 'No planner changes since the last digest. This is a test of the daily digest.'
      : 'No planner changes in the last 24 hours. This is a test of the daily digest.';
    var text = order.length
      ? summaryLines.join('\n') + '\n\n' + textBlocks.join('\n\n') + '\n\nOpen the sheet: ' + sheetUrl
      : quiet + '\n\nOpen the sheet: ' + sheetUrl;
    var htmlBody = order.length
      ? '<div style="margin:0;padding:16px;background:#f4efe7;">' + summaryHtml.join('') + htmlBlocks.join('') + '</div>'
      : '<div style="margin:0;padding:16px;background:#f4efe7;font-family:Helvetica,Arial,sans-serif;color:#3c342c;">' + digestEscape_(quiet) + '<br><br><a href="' + digestEscape_(sheetUrl) + '">Open the sheet</a></div>';
    var subject = force && !order.length
      ? 'Planner digest test'
      : span.sinceLast
        ? 'Planner changes since the last digest'
        : 'Planner changes in the last 24 hours';
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: subject,
      body: text,
      htmlBody: htmlBody
    });
    PropertiesService.getScriptProperties().setProperty(DIGEST_LAST_SENT, String(scannedAt));
    if (sh.getLastRow() >= 2) pruneChangeLog_(sh);
  } catch (err) {
    console.error('daily digest failed: ' + err);
    if (force) throw err;
  }
}

function pruneChangeLog_(sh) {
  var cutoff = Date.now() - 60 * 24 * 60 * 60 * 1000;
  var last = sh.getLastRow();
  if (last < 2) return;
  var when = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = when.length - 1; i >= 0; i--) {
    var value = when[i][0];
    var time = value instanceof Date ? value.getTime() : new Date(value).getTime();
    if (time < cutoff) sh.deleteRow(i + 2);
  }
}

/* ---------- Floor plan upload ---------- */

function pdfFolder_(folderName, propKey) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(propKey);
  if (id) {
    try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {}
  }
  var it = DriveApp.getFoldersByName(folderName);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
  props.setProperty(propKey, folder.getId());
  return folder;
}

/** {name, url} for a stored floor plan URL (name without the token prefix). */
function floorPlanInfo_(url, token) {
  url = String(url || '').trim();
  if (!url) return null;
  var name = 'Floor plan.pdf';
  try {
    var m = /\/d\/([\w-]{10,})/.exec(url) || /[?&]id=([\w-]{10,})/.exec(url);
    if (m) name = DriveApp.getFileById(m[1]).getName();
  } catch (e) {}
  var pre = token + ' - ';
  if (name.indexOf(pre) === 0) name = name.slice(pre.length);
  return { name: name, url: url };
}

/** Shared PDF upload (floor plan, timeline). */
function uploadPdf_(couple, body, lock, field, folderName, propKey) {
  try {
    var raw = String(body.dataUrl || '');
    var mm = /^data:([^;,]*)[^,]*,/.exec(raw);
    var mime = norm_(mm ? mm[1] : body.mimeType);
    var orig = String(body.name || 'floor-plan.pdf').replace(/[\\\/:*?"<>|\r\n]+/g, ' ').trim().slice(0, 150) || 'floor-plan.pdf';
    if (mime !== 'application/pdf' && !(mime === '' || mime === 'application/octet-stream') ) return json_({ ok: false, error: 'bad_type' });
    var data = raw.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
    if (!data) return json_({ ok: false, error: 'no_data' });
    if (data.length > Math.ceil(FLOORPLAN_MAX_BYTES * 4 / 3) + 4) return json_({ ok: false, error: 'too_large' });
    var bytes;
    try { bytes = Utilities.base64Decode(data); } catch (x) { return json_({ ok: false, error: 'bad_data' }); }
    if (!bytes.length) return json_({ ok: false, error: 'no_data' });
    if (bytes.length > FLOORPLAN_MAX_BYTES) return json_({ ok: false, error: 'too_large' });
    // Must really be a PDF (%PDF magic bytes)
    if (!(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) return json_({ ok: false, error: 'bad_type' });
    if (!/\.pdf$/i.test(orig)) orig += '.pdf';

    var now = new Date();
    var file = pdfFolder_(folderName, propKey).createFile(Utilities.newBlob(bytes, 'application/pdf', couple.token + ' - ' + orig)); // stays private
    var url = file.getUrl();

    if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
    var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
    var headers = headerRow_(psh);
    var hit = findByToken_(psh, couple.token);
    var row = hit ? hit.values.slice() : headers.map(function () { return ''; });
    while (row.length < headers.length) row.push('');
    if (!hit) {
      var pre = { 'Names': couple.names, 'Event date': couple.date, 'Venue': couple.venue };
      headers.forEach(function (h, i) { if (pre.hasOwnProperty(h)) row[i] = pre[h]; });
    }
    var fi = headers.indexOf(field);
    if (fi !== -1) row[fi] = url;
    row[0] = couple.token;
    row[1] = now;
    if (hit) psh.getRange(hit.row, 1, 1, headers.length).setValues([row]);
    else psh.appendRow(row);
    stampPlannerUpdated_(psh, hit ? hit.row : psh.getLastRow());
    var editor = editorFrom_(body);
    var previousFile = hit && fi !== -1 ? cellOut_(hit.values[fi]) : '';
    if (previousFile !== url) logChanges_(couple.token, couple.names, editor, [{ field: field, before: previousFile, after: url }]);
    stampCouple_(couple, editor, now);
    SpreadsheetApp.flush();
    lock.releaseLock();
    pushCoupleToCache_(couple.token);

    return json_({ ok: true, name: orig, url: url });
  } catch (err) {
    try { lock.releaseLock(); } catch (x) {}
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

/* ---------- Menu ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Planner').addItem('Add couple', 'addCouple').addToUi();
}

function addCouple() {
  var html = HtmlService.createHtmlOutput(ADD_COUPLE_HTML_).setWidth(520).setHeight(720);
  SpreadsheetApp.getUi().showModalDialog(html, 'Add couple');
}

/** Called from the Add couple dialog. Returns {ok, token, link} or {ok:false, error}. */
function addCoupleSubmit(obj) {
  obj = obj || {};
  var clean = function (v, max) {
    v = String(v == null ? '' : v).trim().slice(0, max || 2000);
    return /^[=+\-@]/.test(v) ? "'" + v : v;
  };
  var names = clean(obj.names, 200);
  if (!names) return { ok: false, error: 'Couple names are required.' };
  var dateStr = String(obj.date || '').trim();
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return { ok: false, error: 'Event date is required (YYYY-MM-DD).' };
  var yn = function (v) { return v ? 'Yes' : 'No'; };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var created = null;
  try {
    var sh = couplesSheet_();
    ensureHeaders_(sh, [SHORT_LINK_HEADER]);
    var token = uniqueToken_(sh, baseToken_(names, m[2] + m[3]));
    var slug = uniqueShortLink_(sh, names, dateStr, 0);
    var link = couplePlannerLink_(token);
    var vals = {
      'Token': token, 'Couple Names': names, 'Event Date': dateStr, 'Venue': clean(obj.venue, 300), 'Planner Link': link,
      'Created': coupleCreatedStamp_(), 'Last Updated': '', 'Status': 'active',
      'Live music': yn(obj.live), 'DJ': yn(obj.dj), 'Photo booth': yn(obj.photobooth),
      'Event Type': clean(obj.eventType, 100) || 'Wedding', 'Venue Address': clean(obj.venueAddress, 500),
      'Start Time': plannerTime_(clean(obj.startTime, 100)), 'Length of Service': clean(obj.length, 100),
      'Guest Count': clean(obj.guestCount, 50), 'Who did you book?': clean(obj.booked, 5000),
      'Known venue': yn(obj.knownVenue), 'Gender neutral': yn(obj.genderNeutral),
      'Booking status': leadStage_(obj.bookingStatus || 'Inquiry'),
      'Short link': slug
    };
    var headers = headerRow_(sh);
    var rowNum = sh.getLastRow() + 1;
    var dCol = headers.indexOf('Event Date') + 1;
    var gCol = headers.indexOf('Guest Count') + 1;
    var startCol = headers.indexOf('Start Time') + 1;
    // Plain text so the date never shifts with time zones
    var createdCol = headers.indexOf('Created') + 1;
    if (dCol > 0) sh.getRange(rowNum, dCol).setNumberFormat('@');
    if (gCol > 0) sh.getRange(rowNum, gCol).setNumberFormat('@');
    if (startCol > 0) sh.getRange(rowNum, startCol).setNumberFormat('@');
    if (createdCol > 0) sh.getRange(rowNum, createdCol).setNumberFormat('@');
    sh.getRange(rowNum, 1, 1, headers.length).setValues([headers.map(function (h) { return vals.hasOwnProperty(h) ? vals[h] : ''; })]);
    SpreadsheetApp.flush();
    try { syncLeadFromCouple_(token); } catch (leadErr) {}
    created = { ok: true, token: token, link: link, slug: slug };
  } finally {
    lock.releaseLock();
  }
  if (created && created.token) pushCoupleToCache_(created.token);
  return created;
}

/** Public wrapper for the brochure venue autocomplete. Returns only name + address. */
function publicSearchVenues_(body) {
  var q = String((body && body.q) || '').trim().slice(0, 120);
  if (q.length < 2) return { ok: true, matches: [] };
  var found = searchVenues(q) || [];
  var matches = found.map(function (m) {
    return { name: String((m && m.name) || ''), address: String((m && m.address) || '') };
  }).filter(function (m) { return m.name; });
  return { ok: true, matches: matches };
}

/** Venue autocomplete for the Add couple dialog (server side; the Places key is referrer-restricted). */
function searchVenues(q) {
  q = String(q || '').trim();
  if (q.length < 2) return [];
  var cache = CacheService.getScriptCache();
  var cacheKey = 'venue:' + q.toLowerCase();
  var hit = cache.get(cacheKey);
  if (hit) {
    try { return JSON.parse(hit); } catch (e) {}
  }
  var key = PropertiesService.getScriptProperties().getProperty('GOOGLE_PLACES_API_KEY');
  if (!key) return [];
  var matches = venueAutocomplete_(q, key);
  if (!matches) matches = venueTextSearch_(q, key);
  if (!matches) return [];
  try { cache.put(cacheKey, JSON.stringify(matches), 21600); } catch (e2) {}
  return matches;
}

function venueFormattedAddress_(placeId, key) {
  if (!placeId || !key) return '';
  var res;
  try {
    res = UrlFetchApp.fetch('https://places.googleapis.com/v1/places/' + encodeURIComponent(placeId), {
      method: 'get',
      muteHttpExceptions: true,
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'formattedAddress',
        'Referer': PLACES_REFERER
      }
    });
  } catch (e) { return ''; }
  if (!res || res.getResponseCode() !== 200) return '';
  try {
    var place = JSON.parse(res.getContentText() || '{}');
    return String(place.formattedAddress || '').trim();
  } catch (parseErr) {
    return '';
  }
}

function venueAutocomplete_(q, key) {
  var res;
  try {
    res = UrlFetchApp.fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: {
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.text',
      'Referer': PLACES_REFERER
    },
    payload: JSON.stringify({
      input: q,
      includedRegionCodes: ['us'],
      locationBias: {
        circle: { center: { latitude: 40.2, longitude: -75.2 }, radius: 50000 }
      }
    })
  });
  } catch (e) { return null; }
  if (res.getResponseCode() !== 200) return null;
  var suggestions = (JSON.parse(res.getContentText()).suggestions) || [];
  return suggestions.map(function (item) {
    var prediction = item.placePrediction || {};
    var format = prediction.structuredFormat;
    var name = format && format.mainText && format.mainText.text;
    if (!name) return null;
    var secondary = (format.secondaryText && format.secondaryText.text) || '';
    var fullText = prediction.text && prediction.text.text ? String(prediction.text.text).trim() : '';
    var formatted = venueFormattedAddress_(prediction.placeId, key);
    var address = formatted || fullText || secondary;
    if (address && name && address.toLowerCase().indexOf(String(name).toLowerCase()) === 0) {
      address = address.slice(String(name).length).replace(/^[\s,]+/, '');
    }
    return { name: name, address: address };
  }).filter(Boolean).slice(0, 6);
}

function venueTextSearch_(q, key) {
  var res;
  try {
    res = UrlFetchApp.fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: {
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'places.displayName,places.formattedAddress',
      'Referer': PLACES_REFERER
    },
    payload: JSON.stringify({ textQuery: q, regionCode: 'US', pageSize: 6 })
  });
  } catch (e) { return null; }
  if (res.getResponseCode() !== 200) return null;
  var places = (JSON.parse(res.getContentText()).places) || [];
  return places.slice(0, 6).map(function (place) {
    return {
      name: (place.displayName && place.displayName.text) || '',
      address: place.formattedAddress || ''
    };
  }).filter(function (place) { return place.name; });
}

var ADD_COUPLE_HTML_ = [
  '<!DOCTYPE html><html><head><base target="_top"><style>',
  'body{font-family:Arial,sans-serif;font-size:13px;margin:0;padding:12px 16px;color:#222}',
  'label{display:block;font-weight:bold;margin:10px 0 3px}',
  'input[type=text],input[type=date],textarea{width:100%;box-sizing:border-box;padding:6px;font-size:13px;border:1px solid #bbb;border-radius:4px}',
  'textarea{height:70px}.row{display:flex;gap:10px}.row>div{flex:1}',
  '.checks label{display:inline-block;font-weight:normal;margin-right:14px}',
  '.wrap{position:relative}#sugg{position:absolute;left:0;right:0;top:100%;background:#fff;border:1px solid #bbb;z-index:9;max-height:220px;overflow:auto;display:none}',
  '#sugg div{padding:6px;cursor:pointer;border-bottom:1px solid #eee}#sugg div:hover{background:#eef4ff}#sugg small{color:#666;display:block}',
  'button{margin-top:14px;padding:8px 16px;font-size:13px;cursor:pointer}#err{color:#b00;margin-top:8px}',
  '#done{display:none}#link{width:100%;box-sizing:border-box;padding:6px}',
  '</style></head><body>',
  '<div id="form">',
  '<label>Couple names</label><input type="text" id="names" placeholder="Sarah & Mike">',
  '<div class="row"><div><label>Event type</label><input type="text" id="eventType" value="Wedding"></div>',
  '<div><label>Event date</label><input type="date" id="date"></div></div>',
  '<label>Venue</label><div class="wrap"><input type="text" id="venue" autocomplete="off" placeholder="Start typing to search"><div id="sugg"></div></div>',
  '<label>Venue address</label><input type="text" id="venueAddress">',
  '<div class="row"><div><label>Start time</label><input type="text" id="startTime" placeholder="5:00 PM"></div>',
  '<div><label>Length of service</label><input type="text" id="length" placeholder="5 hours"></div>',
  '<div><label>Guest count</label><input type="text" id="guestCount"></div></div>',
  '<label>Who did you book?</label><textarea id="booked" placeholder="Musicians, DJ, etc."></textarea>',
  '<label>Booking status</label><select id="bookingStatus"><option>Inquiry</option><option>Follow up</option><option>Brochure sent</option><option>Brochure submitted</option><option>Contract sent</option><option>Booked</option><option>Completed</option><option>Archive</option></select>',
  '<label>Services booked</label><div class="checks"><label><input type="checkbox" id="live"> Live music</label>',
  '<label><input type="checkbox" id="dj"> DJ</label><label><input type="checkbox" id="photobooth"> Photo booth</label></div>',
  '<div class="checks"><label><input type="checkbox" id="knownVenue"> Known venue (I\'ve played here)</label></div>',
  '<div class="checks"><label><input type="checkbox" id="genderNeutral"> Use gender neutral language for this couple?</label></div>',
  '<button id="go" onclick="submitForm()">Add couple</button> <button onclick="google.script.host.close()">Cancel</button>',
  '<div id="err"></div></div>',
  '<div id="done"><h3>Couple added</h3><p>Token: <b id="tok"></b></p><label>Planner link</label>',
  '<input id="link" readonly><button onclick="copyLink()">Copy link</button> <span id="copied"></span>',
  '<br><button onclick="google.script.host.close()">Close</button></div>',
  '<script>',
  'var $=function(i){return document.getElementById(i)};var t=null,seq=0,mem={};',
  'function hide(){$("sugg").style.display="none"}',
  'function remembered(q){',
  '  var key=q.toLowerCase();',
  '  if(mem[key]) return mem[key];',
  '  var best="",list=null;',
  '  Object.keys(mem).forEach(function(k){',
  '    if(key.indexOf(k)===0 && k.length>best.length){',
  '      best=k;',
  '      list=mem[k].filter(function(p){return (p.name+" "+p.address).toLowerCase().indexOf(key)!==-1});',
  '    }',
  '  });',
  '  return list && list.length ? list : null;',
  '}',
  'function show(list){var s=$("sugg");s.innerHTML="";if(!list.length){hide();return}',
  '  list.forEach(function(p){var d=document.createElement("div");var b=document.createElement("b");b.textContent=p.name;var sm=document.createElement("small");sm.textContent=p.address;',
  '  d.appendChild(b);d.appendChild(sm);d.onmousedown=function(e){e.preventDefault();$("venue").value=p.name;$("venueAddress").value=p.address;hide()};s.appendChild(d)});s.style.display="block"}',
  '$("venue").addEventListener("input",function(){clearTimeout(t);var q=this.value.trim();if(q.length<2){hide();return}',
  '  var local=remembered(q);',
  '  if(local) show(local); else {$("sugg").innerHTML="<div>Searching…</div>";$("sugg").style.display="block"}',
  '  t=setTimeout(function(){var my=++seq,key=q.toLowerCase();',
  '    if(mem[key]){if(my===seq) show(mem[key]);return}',
  '    google.script.run.withSuccessHandler(function(list){list=list||[];mem[key]=list;if(my!==seq)return;show(list)})',
  '      .withFailureHandler(function(){if(my===seq && !local) hide()}).searchVenues(q)},250)});',
  '$("venue").addEventListener("blur",function(){setTimeout(hide,200)});',
  'function submitForm(){$("err").textContent="";var o={};["names","eventType","date","venue","venueAddress","startTime","length","guestCount","booked","bookingStatus"].forEach(function(k){o[k]=$(k).value});',
  ' ["live","dj","photobooth","knownVenue","genderNeutral"].forEach(function(k){o[k]=$(k).checked});',
  ' if(!o.names.trim()){$("err").textContent="Couple names are required.";return}if(!o.date){$("err").textContent="Event date is required.";return}',
  ' $("go").disabled=true;google.script.run.withSuccessHandler(function(r){$("go").disabled=false;if(!r||!r.ok){$("err").textContent=(r&&r.error)||"Error";return}',
  ' $("form").style.display="none";$("done").style.display="block";$("tok").textContent=r.token;$("link").value=r.link})',
  ' .withFailureHandler(function(e){$("go").disabled=false;$("err").textContent=String(e&&e.message||e)}).addCoupleSubmit(o)}',
  'function copyLink(){var l=$("link");l.select();var ok=false;try{ok=document.execCommand("copy")}catch(e){}',
  ' if(navigator.clipboard){navigator.clipboard.writeText(l.value).then(function(){$("copied").textContent="Copied!"},function(){$("copied").textContent=ok?"Copied!":"Select and copy manually"})}else{$("copied").textContent=ok?"Copied!":"Select and copy manually"}}',
  '</script></body></html>'
].join('\n');

/** First word of a stored name. Used for couple-facing planner display only. */
function firstNameOf_(value) {
  var text = String(value == null ? '' : value).trim();
  if (!text) return '';
  return text.split(/\s+/)[0] || '';
}

/** Couple Names as first names, keeping the existing "Sara & Neal" style. Does not rewrite the sheet. */
function coupleFirstNames_(names) {
  var text = String(names == null ? '' : names).trim();
  if (!text) return '';
  var parts = text.split(/\s*(?:&|\band\b|\+)\s*/i).map(function (part) { return String(part || '').trim(); }).filter(function (part) { return part; });
  if (parts.length <= 1) return firstNameOf_(text);
  return parts.map(firstNameOf_).filter(function (part) { return part; }).join(' & ');
}

function plannerFacingNames_(names, gigType) {
  var stored = String(names == null ? '' : names).trim();
  if (gigType !== 'Wedding') return stored;
  return coupleFirstNames_(stored) || stored;
}

function splitCoupleFullNames_(names, partner) {
  var left = String(names == null ? '' : names).trim();
  var right = String(partner == null ? '' : partner).trim();
  if (!right) {
    var parts = left.split(/\s*(?:&|\band\b)\s*/i);
    if (parts.length >= 2) {
      left = String(parts[0] || '').trim();
      right = parts.slice(1).join(' & ').trim();
    }
  }
  return { client: left, partner: right };
}

function baseToken_(names, mmdd) {
  var words = names.toLowerCase().split(/\s*(?:&|\band\b|\+|,|\/)\s*/)
    .map(function (part) { return (part.trim().split(/\s+/)[0] || '').replace(/[^a-z0-9]/g, ''); })
    .filter(function (w) { return w; });
  if (!words.length) words = ['couple'];
  return words.slice(0, 2).join('-') + '-' + mmdd;
}

function uniqueToken_(sh, base) {
  var existing = {};
  if (sh.getLastRow() >= 2) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { existing[norm_(r[0])] = true; });
  }
  if (!existing[base]) return base;
  for (var n = 2; ; n++) { if (!existing[base + '-' + n]) return base + '-' + n; }
}

/** Run this once from the editor to grant Drive access for couple photos. */
function authorizeDrive() {
  var folder = photoFolder_();
  Logger.log('Drive access OK. Photos folder: ' + folder.getUrl());
}

/** Dates in the Sheet are midnight in the Sheet's own time zone, so format them in that zone (not the script's). */
function sheetTz_() {
  try { return ss_().getSpreadsheetTimeZone() || Session.getScriptTimeZone(); } catch (e) { return Session.getScriptTimeZone(); }
}

/** The calendar day exactly as the Sheet shows it (avoids time-zone shifts), as yyyy-MM-dd. */
function dayOf_(v, shown) {
  var t = String(shown || '').trim();
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(t);
  if (m) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2); }
  return fmtDate_(v);
}

var SHORT_LINK_HEADER = 'Short link';
var LAST_SECTIONS_HEADER = 'Last sections';

/** Sheet column -> [section, subsection] for the daily digest and pipeline cards. */
var FIELD_PLACE = {
  'Wedding party processional song': ['Ceremony', 'Wedding Party Processional'],
  'Wedding party processional style (instrumental/vocals)': ['Ceremony', 'Wedding Party Processional'],
  'Wedding party processional notes': ['Ceremony', 'Wedding Party Processional'],
  'Bridal processional song': ['Ceremony', 'Bridal Processional'],
  'Bridal processional style': ['Ceremony', 'Bridal Processional'],
  'Bridal processional notes': ['Ceremony', 'Bridal Processional'],
  'Recessional song': ['Ceremony', 'Recessional'],
  'Recessional style': ['Ceremony', 'Recessional'],
  'Recessional notes': ['Ceremony', 'Recessional'],
  'Recessional cue': ['Ceremony', 'Recessional'],
  'Pre-ceremony music': ['Ceremony', 'Pre-ceremony music'],
  'Pre-ceremony music type': ['Ceremony', 'Pre-ceremony music'],
  'Pre-ceremony performance': ['Ceremony', 'Pre-ceremony music'],
  'Officiant microphone': ['Ceremony', 'Ceremony details'],
  'Other ceremony speakers': ['Ceremony', 'Ceremony details'],
  "Couple's first dance song": ['Reception', 'First Dance'],
  'First dance format (live/DJ, full/shortened)': ['Reception', 'First Dance'],
  'First dance section': ['Reception', 'First Dance'],
  'Having a first dance': ['Reception', 'First Dance'],
  'First dance choreographed': ['Reception', 'First Dance'],
  'First dance start cue': ['Reception', 'First Dance'],
  'First dance stop cue': ['Reception', 'First Dance'],
  'First dance fade out': ['Reception', 'First Dance'],
  'Father/daughter dance song': ['Reception', 'Parent Dances'],
  'Father/daughter format': ['Reception', 'Parent Dances'],
  'Father-daughter section': ['Reception', 'Parent Dances'],
  'Having a father-daughter dance': ['Reception', 'Parent Dances'],
  'Mother/son dance song': ['Reception', 'Parent Dances'],
  'Mother/son format': ['Reception', 'Parent Dances'],
  'Mother-son section': ['Reception', 'Parent Dances'],
  'Having a mother-son dance': ['Reception', 'Parent Dances'],
  'Introduction songs': ['Reception', 'Introductions'],
  'Introductions': ['Reception', 'Introductions'],
  'Introductions happening': ['Reception', 'Introductions'],
  'Introductions section': ['Reception', 'Introductions'],
  'Cocktail hour songs': ['Cocktail Hour', 'Cocktail hour music'],
  'Cocktail hour music type': ['Cocktail Hour', 'Cocktail hour music'],
  'Cocktail hour vibe': ['Cocktail Hour', 'Cocktail hour music'],
  'Cocktail hour Anders chooses': ['Cocktail Hour', 'Cocktail hour music'],
  'Open dancing songs': ['Reception', 'Open Dancing'],
  'Open dancing Anders chooses': ['Reception', 'Open Dancing'],
  'Dinner songs': ['Reception', 'Dinner'],
  'Dinner music type': ['Reception', 'Dinner'],
  'Dinner Anders chooses': ['Reception', 'Dinner'],
  'Private last dance': ['Reception', 'Private last dance'],
  'Private last dance wanted': ['Reception', 'Private last dance'],
  'Private last dance section': ['Reception', 'Private last dance'],
  'Do-not-play list': ['Reception', 'Do Not Play'],
  'Do not play songs': ['Reception', 'Do Not Play'],
  'Have a wedding website': ['Details', 'Wedding website'],
  'Wedding website': ['Details', 'Wedding website'],
  'Wedding website password protected': ['Details', 'Wedding website'],
  'Wedding website password': ['Details', 'Wedding website'],
  'Officiant microphone': ['Ceremony', 'Ceremony details'],
  'Officiant microphone notes': ['Ceremony', 'Ceremony details'],
  'Other ceremony speakers': ['Ceremony', 'Ceremony details'],
  'Other ceremony speakers notes': ['Ceremony', 'Ceremony details'],
  'Having parent dances': ['Reception', 'Parent Dances'],
  'Parent dances notes': ['Reception', 'Parent Dances'],
  'Extra parent dances': ['Reception', 'Parent Dances'],
  'Introduction no music': ['Reception', 'Introductions'],
  'Last song of the night notes': ['Reception', 'Last song of the night'],
  'Private last dance notes': ['Reception', 'Private last dance'],
  'Planner (name/contact)': ['Details', 'Vendors'],
  'Venue manager': ['Details', 'Vendors'],
  'Photographer': ['Details', 'Vendors'],
  'How late is the photographer scheduled?': ['Details', 'Vendors'],
  'Videographer': ['Details', 'Vendors'],
  'How late is the videographer scheduled?': ['Details', 'Vendors'],
  'Caterer info': ['Details', 'Vendors']
};

function placeFor_(field) {
  var name = String(field || '');
  var known = FIELD_PLACE[name];
  if (known) return { section: known[0], subsection: known[1] };
  if (name.indexOf('Photo Booth') === 0) return { section: 'Photo Booth', subsection: name.replace(/^Photo Booth:?\s*/, '') || name };
  if (name.indexOf('Cocktail hour') === 0) return { section: 'Cocktail Hour', subsection: name };
  return { section: 'Planner', subsection: name };
}

function sectionSummary_(changes) {
  var seen = {};
  var parts = [];
  (changes || []).forEach(function (change) {
    var place = placeFor_(change.field);
    var label = place.section + ' › ' + place.subsection;
    if (seen[label]) return;
    seen[label] = true;
    parts.push(label);
  });
  return parts.join(', ');
}

function rememberSections_(token, changes) {
  var summary = sectionSummary_(changes);
  if (!summary) return;
  var sh = couplesSheet_();
  ensureHeaders_(sh, [LAST_SECTIONS_HEADER]);
  var hit = findByToken_(sh, token);
  if (!hit) return;
  var col = hit.headers.indexOf(LAST_SECTIONS_HEADER);
  if (col >= 0) sh.getRange(hit.row, col + 1).setValue(summary);
}

function camelName_(word) {
  var letters = String(word || '').replace(/[^A-Za-z]/g, '');
  if (!letters) return '';
  return letters.charAt(0).toUpperCase() + letters.slice(1).toLowerCase();
}

/** First names, alphabetical, CamelCase, joined. "Sarah & Mike Smith" -> MikeSarah. */
function firstNamesSlug_(names) {
  var parts = String(names || '').split(/\s+(?:&|and|\+|\/)\s+|,/i);
  var firsts = [];
  for (var i = 0; i < parts.length; i++) {
    var word = (parts[i].trim().split(/\s+/)[0] || '');
    var camel = camelName_(word);
    if (camel) firsts.push(camel);
  }
  firsts.sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
  return firsts.join('');
}

function ymd_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return Utilities.formatDate(value, sheetTz_(), 'yyyy-MM-dd');
  return dayOf_(value, String(value || ''));
}

function mmddyy_(value) {
  var ymd = ymd_(value);
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return '';
  return match[2] + match[3] + match[1].slice(2);
}

/** Public planner URL: always the direct token link. Short links still resolve as a fallback. */
function plannerUrlsByToken_() {
  var map = {};
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var tokenCol = headers.indexOf('Token');
  if (tokenCol < 0 || sh.getLastRow() < 2) return map;
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues();
  for (var i = 0; i < values.length; i++) {
    var token = String(values[i][tokenCol] || '').trim();
    if (!token) continue;
    map[token.toLowerCase()] = couplePlannerLink_(token);
  }
  return map;
}

function shortLinkBase_(names, dateValue) {
  var date = mmddyy_(dateValue);
  var who = firstNamesSlug_(names);
  if (!date || !who) return '';
  return date + who + 'Planner';
}

function takenSlugs_(sh, exceptRow) {
  var headers = headerRow_(sh);
  var col = headers.indexOf(SHORT_LINK_HEADER);
  var taken = {};
  if (col < 0 || sh.getLastRow() < 2) return taken;
  var values = sh.getRange(2, col + 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    if (exceptRow && i + 2 === exceptRow) continue;
    var slug = String(values[i][0] || '').trim().toLowerCase();
    if (slug) taken[slug] = true;
  }
  return taken;
}

/** MMDDYY + alphabetical CamelCase first names + Planner. Collisions append 2, 3, ... */
function uniqueShortLink_(sh, names, dateValue, exceptRow) {
  var base = shortLinkBase_(names, dateValue);
  if (!base) return '';
  var taken = takenSlugs_(sh, exceptRow);
  if (!taken[base.toLowerCase()]) return base;
  for (var n = 2; n < 1000; n++) {
    var candidate = base + String(n);
    if (!taken[candidate.toLowerCase()]) return candidate;
  }
  return '';
}

function backfillShortLinks_() {
  var sh = couplesSheet_();
  ensureHeaders_(sh, [SHORT_LINK_HEADER]);
  var headers = headerRow_(sh);
  var nameCol = headers.indexOf('Couple Names');
  var dateCol = headers.indexOf('Event Date');
  var slugCol = headers.indexOf(SHORT_LINK_HEADER);
  if (nameCol < 0 || dateCol < 0 || slugCol < 0 || sh.getLastRow() < 2) return 0;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getValues();
  var taken = {};
  for (var i = 0; i < rows.length; i++) {
    var existing = String(rows[i][slugCol] || '').trim().toLowerCase();
    if (existing) taken[existing] = true;
  }
  var count = 0;
  for (var r = 0; r < rows.length; r++) {
    if (String(rows[r][slugCol] || '').trim()) continue;
    var base = shortLinkBase_(rows[r][nameCol], rows[r][dateCol]);
    if (!base) continue;
    var slug = base;
    if (taken[slug.toLowerCase()]) {
      for (var n = 2; n < 1000; n++) {
        if (!taken[(base + n).toLowerCase()]) { slug = base + n; break; }
      }
    }
    taken[slug.toLowerCase()] = true;
    sh.getRange(r + 2, slugCol + 1).setValue(slug);
    count++;
  }
  if (count) SpreadsheetApp.flush();
  return count;
}

function resolveSlug_(slug) {
  try {
    var needle = String(slug || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
    if (!/^\d{6}[a-z]+planner\d*$/.test(needle)) return json_({ ok: false, error: 'not_found' });
    function findToken() {
      var sh = couplesSheet_();
      var headers = headerRow_(sh);
      var col = headers.indexOf(SHORT_LINK_HEADER);
      var tokenCol = headers.indexOf('Token');
      var last = sh.getLastRow();
      if (col < 0 || tokenCol < 0 || last < 2) return '';
      var rows = last - 1;
      var slugs = sh.getRange(2, col + 1, rows, 1).getValues();
      var tokens = sh.getRange(2, tokenCol + 1, rows, 1).getValues();
      for (var i = 0; i < slugs.length; i++) {
        if (String(slugs[i][0] || '').trim().toLowerCase() === needle) return String(tokens[i][0] || '').trim();
      }
      return '';
    }
    var token = findToken();
    if (!token) {
      backfillShortLinks_();
      token = findToken();
    }
    if (!token) return json_({ ok: false, error: 'not_found' });
    return json_({ ok: true, token: token });
  } catch (err) {
    return json_({ ok: false, error: 'server_error' });
  }
}

/* ---------- playlist import ---------- */

function htmlDecode_(value) {
  return String(value || '')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

/** Collapse nbsp and inner tags so an explicit badge does not split the artist. */
function spotifyText_(value) {
  return htmlDecode_(String(value || '')
    .replace(/<span\b[^>]*\bdata-testid="tag"[^>]*>[\s\S]*?<\/span>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\u00a0|&nbsp;|&#160;|&#x0*a0;/gi, ' ')
    .replace(/\s+/g, ' '));
}

function tracksFromHtml_(html, pattern) {
  var tracks = [];
  var match;
  var re = new RegExp(pattern, 'g');
  while ((match = re.exec(html)) && tracks.length < 100) {
    var title = spotifyText_(match[1]);
    var artist = spotifyText_(match[2]);
    if (title) tracks.push({ title: title, artist: artist, artwork: '' });
  }
  return tracks;
}

function spotifyTrackId_(value) {
  var match = /spotify:track:([A-Za-z0-9]+)/.exec(String(value || ''));
  return match ? match[1] : '';
}

function spotifyArtworkUrl_(value) {
  var url = String(value || '').trim();
  return /^https:\/\//i.test(url) ? url : '';
}

/** Playlist embeds list track ids, but not per-song album art. */
function attachSpotifyTrackIds_(html, tracks) {
  var ids = [];
  var seen = {};
  var re = /spotify:track:([A-Za-z0-9]+)/g;
  var match;
  while ((match = re.exec(html)) && ids.length < 100) {
    if (seen[match[1]]) continue;
    seen[match[1]] = true;
    ids.push(match[1]);
  }
  for (var i = 0; i < tracks.length; i++) {
    if (!tracks[i].id && ids[i]) tracks[i].id = ids[i];
    if (!tracks[i].artwork) tracks[i].artwork = '';
  }
  return tracks;
}

function spotifyOembedRequest_(id) {
  return {
    url: 'https://open.spotify.com/oembed?url=' + encodeURIComponent('https://open.spotify.com/track/' + id),
    muteHttpExceptions: true,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  };
}

function artworkFromSpotifyOembed_(response) {
  if (!response || response.getResponseCode() !== 200) return '';
  try {
    var data = JSON.parse(response.getContentText());
    return spotifyArtworkUrl_(data && data.thumbnail_url);
  } catch (e) {
    return '';
  }
}

/** Album art comes from Spotify oEmbed, keyed by the embed track id. */
function fillSpotifyArtwork_(tracks) {
  var pending = [];
  for (var i = 0; i < tracks.length; i++) {
    if (!tracks[i].artwork) tracks[i].artwork = '';
    if (!tracks[i].artwork && tracks[i].id) pending.push(i);
  }
  for (var start = 0; start < pending.length; start += 20) {
    var slice = pending.slice(start, start + 20);
    var requests = [];
    for (var s = 0; s < slice.length; s++) requests.push(spotifyOembedRequest_(tracks[slice[s]].id));
    var responses = null;
    try {
      responses = UrlFetchApp.fetchAll(requests);
    } catch (e) {
      responses = null;
    }
    for (var r = 0; r < slice.length; r++) {
      var artwork = '';
      if (responses && responses[r]) artwork = artworkFromSpotifyOembed_(responses[r]);
      else {
        try {
          artwork = artworkFromSpotifyOembed_(UrlFetchApp.fetch(requests[r].url, requests[r]));
        } catch (e2) {}
      }
      if (artwork) tracks[slice[r]].artwork = artwork;
    }
  }
  return tracks;
}

/** Embed playlists list tracks in __NEXT_DATA__, including explicit ones. */
function tracksFromSpotifyNextData_(html) {
  var data = scriptJson_(html, /<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
  var entity = data && data.props && data.props.pageProps && data.props.pageProps.state &&
    data.props.pageProps.state.data && data.props.pageProps.state.data.entity;
  var trackList = entity && entity.trackList;
  if (!trackList || !trackList.length) return [];
  var tracks = [];
  var limit = Math.min(trackList.length, 100);
  for (var i = 0; i < limit; i++) {
    var row = trackList[i] || {};
    var title = spotifyText_(row.title);
    if (!title) continue;
    tracks.push({
      title: title,
      artist: spotifyText_(row.subtitle),
      id: spotifyTrackId_(row.uri),
      artwork: ''
    });
  }
  return tracks;
}

function fetchSpotifyPlaylist_(id) {
  var response = UrlFetchApp.fetch('https://open.spotify.com/embed/playlist/' + id, {
    muteHttpExceptions: true,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (response.getResponseCode() !== 200) return [];
  var html = response.getContentText();
  var tracks = tracksFromSpotifyNextData_(html);
  if (!tracks.length) {
    tracks = tracksFromHtml_(
      html,
      'data-testid="tracklist-row-\\d+"[\\s\\S]*?<h3[^>]*>([\\s\\S]*?)</h3>[\\s\\S]*?<h4[^>]*>([\\s\\S]*?)</h4>'
    );
    attachSpotifyTrackIds_(html, tracks);
  }
  return fillSpotifyArtwork_(tracks);
}

/** Pull a music.apple.com playlist URL out of pasted share text. */
function applePlaylistUrl_(raw) {
  var text = String(raw || '').replace(/[\u0000-\u0020]+/g, ' ').trim();
  var match = text.match(/https?:\/\/(?:embed\.)?music\.apple\.com\/[^\s<>"']+/i);
  if (!match) return '';
  var url = match[0].replace(/[),.;]+$/g, '');
  url = url.replace(/^https?:\/\/embed\.music\.apple\.com\//i, 'https://music.apple.com/');
  if (!/\/playlist\/(?:[^/?#]+\/)?pl\.[A-Za-z0-9.-]+/i.test(url)) return '';
  return url;
}

function scriptJson_(html, pattern) {
  var match = pattern.exec(html);
  if (!match) return null;
  try { return JSON.parse(match[1]); } catch (e) { return null; }
}

function pushAppleTrack_(tracks, seen, title, artist) {
  title = htmlDecode_(String(title || '').replace(/\s+/g, ' '));
  artist = htmlDecode_(String(artist || '').replace(/\s+/g, ' '));
  if (!title || tracks.length >= 100) return;
  var key = (title + '\n' + artist).toLowerCase();
  if (seen[key]) return;
  seen[key] = true;
  tracks.push({ title: title, artist: artist });
}

/** User playlists put the track list in serialized-server-data. */
function tracksFromSerialized_(html) {
  var data = scriptJson_(html, /<script[^>]*id="serialized-server-data"[^>]*>([\s\S]*?)<\/script>/i);
  if (!data || !data.data) return [];
  var tracks = [];
  var seen = {};
  data.data.forEach(function (root) {
    var sections = (root && root.data && root.data.sections) || [];
    sections.forEach(function (section) {
      var id = String((section && section.id) || '');
      if (id.indexOf('track-list') !== 0 || id.indexOf('footer') !== -1) return;
      (section.items || []).forEach(function (item) {
        var artists = [];
        (item.subtitleLinks || []).forEach(function (link) {
          if (link && link.title) artists.push(String(link.title));
        });
        pushAppleTrack_(tracks, seen, item && item.title, artists.join(', '));
      });
    });
  });
  return tracks;
}

/** Editorial playlists list recordings in JSON-LD, without artist names. */
function tracksFromJsonLd_(html) {
  var data = scriptJson_(html, /<script[^>]*id=schema:music-playlist[^>]*>([\s\S]*?)<\/script>/i);
  if (!data || data['@type'] !== 'MusicPlaylist' || !data.track) return [];
  var list = Array.isArray(data.track) ? data.track : [data.track];
  var rows = [];
  list.forEach(function (track) {
    if (!track || track['@type'] !== 'MusicRecording' || rows.length >= 100) return;
    var idMatch = String(track.url || '').match(/\/(\d+)(?:\?|$)/);
    rows.push({ title: track.name || '', id: idMatch ? idMatch[1] : '' });
  });
  return rows;
}

function lookupAppleArtists_(ids) {
  var map = {};
  var unique = [];
  var seen = {};
  ids.forEach(function (id) {
    if (!id || seen[id]) return;
    seen[id] = true;
    unique.push(id);
  });
  for (var i = 0; i < unique.length; i += 40) {
    var slice = unique.slice(i, i + 40);
    try {
      var response = UrlFetchApp.fetch('https://itunes.apple.com/lookup?id=' + slice.join(','), {
        muteHttpExceptions: true,
        followRedirects: true
      });
      if (response.getResponseCode() !== 200) continue;
      var results = (JSON.parse(response.getContentText()).results) || [];
      results.forEach(function (row) {
        if (!row || row.trackId == null) return;
        map[String(row.trackId)] = String(row.artistName || '').trim();
      });
    } catch (e) {}
  }
  return map;
}

function fetchApplePlaylist_(url) {
  var page = applePlaylistUrl_(url);
  if (!page) return [];
  var response = UrlFetchApp.fetch(page, {
    muteHttpExceptions: true,
    followRedirects: true,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (response.getResponseCode() !== 200) return [];
  var html = response.getContentText();
  var serialized = tracksFromSerialized_(html);
  if (serialized.length) return serialized;
  var rows = tracksFromJsonLd_(html);
  if (!rows.length) return [];
  var artists = lookupAppleArtists_(rows.map(function (row) { return row.id; }));
  var tracks = [];
  var seen = {};
  rows.forEach(function (row) {
    pushAppleTrack_(tracks, seen, row.title, artists[row.id] || '');
  });
  return tracks;
}

function importPlaylist_(body) {
  try {
    var couple = findCouple_(body.c);
    if (!couple) return json_({ ok: false, error: 'invalid_token' });
    var url = String(body.url || '').trim();
    var spotify = /open\.spotify\.com\/(?:embed\/)?playlist\/([A-Za-z0-9]+)/.exec(url);
    var apple = applePlaylistUrl_(url);
    var tracks = [];
    if (spotify) tracks = fetchSpotifyPlaylist_(spotify[1]);
    else if (apple) tracks = fetchApplePlaylist_(apple);
    else return json_({ ok: false, error: 'unsupported_link' });
    if (!tracks.length) return json_({ ok: false, error: 'no_tracks' });
    return json_({ ok: true, tracks: tracks });
  } catch (err) {
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

function lockoutIso_(eventDate, days) {
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(eventDate || '').trim());
  if (!match) return '';
  var span = parseInt(days, 10);
  if (!isFinite(span) || span < 0) span = 7;
  if (span === 0) return '';
  span = Math.min(span, 365);
  var utc = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) - span));
  return Utilities.formatDate(utc, 'UTC', 'yyyy-MM-dd');
}


function searchSongs_(body) {
  var q = String(body.q || '').trim();
  if (q.length < 2 || q.length > 80) return json_({ ok: true, songs: [] });
  var cache = CacheService.getScriptCache();
  var key = 'song:' + q.toLowerCase();
  var hit = cache.get(key);
  if (hit) {
    try { return json_(JSON.parse(hit)); } catch (e) {}
  }
  try {
    var url = 'https://itunes.apple.com/search?term=' + encodeURIComponent(q) + '&media=music&entity=song&limit=8';
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return json_({ ok: false, error: 'search_failed' });
    var results = (JSON.parse(res.getContentText()).results) || [];
    var songs = [];
    results.slice(0, 8).forEach(function (track) {
      var title = String(track.trackName || '').trim();
      if (!title) return;
      songs.push({
        id: String(track.trackId || title),
        title: title,
        artist: String(track.artistName || '').trim(),
        artwork: String(track.artworkUrl60 || ''),
        trackViewUrl: String(track.trackViewUrl || '')
      });
    });
    var payload = { ok: true, songs: songs };
    try { cache.put(key, JSON.stringify(payload), 21600); } catch (e2) {}
    return json_(payload);
  } catch (err) {
    return json_({ ok: false, error: 'search_failed' });
  }
}


function adminOk_(key) {
  var expected = String(PropertiesService.getScriptProperties().getProperty('ADMIN_KEY') || '');
  var given = String(key || '');
  if (!expected) return false;
  var a = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, expected, Utilities.Charset.UTF_8);
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, given, Utilities.Charset.UTF_8);
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= (a[i] & 255) ^ (b[i] & 255);
  return diff === 0;
}

function adminDispatch_(body) {
  if (!adminOk_(body.key)) return json_({ ok: false, error: 'unauthorized' });
  if (body.action === 'adminList') return adminList_();
  if (body.action === 'adminCouple') return adminCouple_(body.token);
  if (body.action === 'adminAddCouple') return adminAddCouple_(body.couple || body);
  if (body.action === 'adminSetStatus') return adminSetStatus_(body);
  if (body.action === 'adminDeleteCouple') return adminDeleteCouple_(body);
  if (body.action === 'makeClientDoc') return makeClientDoc_(body);
  if (body.action === 'plannersBatch') return plannersBatch_(body);
  if (body.action === 'adminPhotos') return adminPhotos_(body);
  if (body.action === 'postBookingAdmin') return postBookingAdminAction_(body);
  if (body.action === 'adminReminders') return adminReminders_();
  if (body.action === 'adminReminderDone') return adminReminderDone_(body);
  return json_({ ok: false, error: 'unknown_action' });
}

/** Changed booked planners only. Photos are left out so a full list stays small. */
function plannersBatch_(body) {
  var list = body.planners;
  if (!list || !list.length) return json_({ ok: true, planners: [] });
  if (list.length > 80) list = list.slice(0, 80);
  var wanted = {};
  for (var n = 0; n < list.length; n++) {
    var item = list[n] || {};
    var asked = norm_(item.token);
    if (!asked) continue;
    wanted[asked] = String(item.lastUpdated == null ? '' : item.lastUpdated).trim();
  }
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var couples = [];
  if (sh.getLastRow() >= 2) {
    var count = sh.getLastRow() - 1;
    var values = sh.getRange(2, 1, count, headers.length).getValues();
    var display = sh.getRange(2, 1, count, headers.length).getDisplayValues();
    for (var r = 0; r < values.length; r++) {
      var token = norm_(values[r][0]);
      if (!wanted.hasOwnProperty(token)) continue;
      if (norm_(batchCell_(headers, values[r], 'Status')) === 'closed') continue;
      if (bookingStage_(batchCell_(headers, values[r], 'Booking status')) !== 'Booked') continue;
      couples.push({ token: String(values[r][0] || '').trim(), key: token, values: values[r], display: display[r] });
    }
  }
  var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
  var pHeaders = headerRow_(psh);
  var plannerRows = {};
  if (psh.getLastRow() >= 2) {
    var pCount = psh.getLastRow() - 1;
    var pValues = psh.getRange(2, 1, pCount, pHeaders.length).getValues();
    var pDisplay = psh.getRange(2, 1, pCount, pHeaders.length).getDisplayValues();
    for (var p = 0; p < pValues.length; p++) {
      var pToken = norm_(pValues[p][0]);
      if (!wanted.hasOwnProperty(pToken)) continue;
      plannerRows[pToken] = { values: pValues[p], display: pDisplay[p] };
    }
  }
  var planners = [];
  for (var i = 0; i < couples.length; i++) {
    var row = couples[i];
    var hit = plannerRows[row.key];
    var lastUpdated = hit ? timestampIso_(hit.values[1]) : '';
    if (wanted[row.key] && String(wanted[row.key]) === String(lastUpdated)) continue;
    planners.push(batchPlanner_(headers, row, hit, pHeaders, lastUpdated));
  }
  return json_({ ok: true, planners: planners });
}

function batchCell_(headers, row, name) {
  var index = headers.indexOf(name);
  return index === -1 ? '' : row[index];
}

function batchText_(headers, display, name) {
  var index = headers.indexOf(name);
  return index === -1 ? '' : String(display[index] == null ? '' : display[index]).trim();
}

function batchLink_(url, name) {
  url = String(url || '').trim();
  return url ? { name: name, url: url } : null;
}

function batchPlanner_(headers, row, hit, pHeaders, lastUpdated) {
  var values = row.values;
  var display = row.display;
  var get = function (name) { return batchCell_(headers, values, name); };
  var txt = function (name) { return batchText_(headers, display, name); };
  var dateIndex = headers.indexOf('Event Date');
  var date = dayOf_(get('Event Date'), dateIndex === -1 ? '' : display[dateIndex]);
  var gigType = gigTypeOf_(get('Gig type') || txt('Event Type'));
  var basics = {
    names: plannerFacingNames_(get('Couple Names'), gigType),
    eventType: txt('Event Type'),
    date: date,
    venue: String(get('Venue') || '').trim(),
    venueAddress: txt('Venue Address'),
    startTime: plannerTime_(txt('Start Time')),
    length: txt('Length of Service'),
    guestCount: txt('Guest Count'),
    booked: plannerTeamText_(txt)
  };
  var fields = {};
  PLANNER_FIELDS.forEach(function (field) { fields[field] = ''; });
  if (hit) {
    pHeaders.forEach(function (header, index) {
      if (fields.hasOwnProperty(header)) fields[header] = fieldOut_(header, hit.values[index]);
    });
    var eventDate = pHeaders.indexOf('Event date');
    if (eventDate >= 0) fields['Event date'] = dayOf_(hit.values[eventDate], hit.display[eventDate]);
  } else {
    fields['Names'] = basics.names;
    fields['Event date'] = date;
    fields['Venue'] = basics.venue;
  }
  Object.keys(LOCKED_FIELDS).forEach(function (field) {
    var value = basics[LOCKED_FIELDS[field]];
    if (value) fields[field] = value;
  });
  var knownNo = norm_(get('Known venue')) === 'no' || norm_(get('Known venue')) === 'n' || norm_(get('Known venue')) === 'false';
  return {
    ok: true,
    token: row.token,
    basics: basics,
    lockedFields: Object.keys(LOCKED_FIELDS),
    couple: { names: basics.names, date: date, venue: basics.venue },
    fields: fields,
    photo: null,
    photoKey: photoKey_(fields[PHOTO_FIELD] || ''),
    floorPlan: batchLink_(fields[FLOORPLAN_FIELD], 'Floor plan.pdf'),
    timelinePdf: batchLink_(fields[TIMELINE_FIELD], 'Timeline.pdf'),
    services: {
      live: booked_(get('Live music')),
      dj: booked_(get('DJ')),
      photobooth: booked_(get('Photo booth')),
      venueQuestions: knownNo
    },
    genderNeutral: norm_(get('Gender neutral')) === 'yes',
    bookingStatus: coupleFacingStage_(get('Booking status')),
    team: basics.booked || '',
    knownVenue: !knownNo,
    lockOverride: norm_(get('Lock override')) === 'unlocked' ? 'Unlocked' : '',
    gigType: gigType,
    lockDays: lockDaysOf_(get('Planner lock days'), gigType),
    lastUpdated: lastUpdated,
    payment: batchPayment_(headers, get, txt, date, basics.eventType || gigType),
    contract: batchContract_(get, txt),
    plannerPaymentsEnabled: plannerPaymentsEnabled_()
  };
}

function batchPayment_(headers, get, txt, date, eventType) {
  var retainerPaid = headers.indexOf('Retainer paid') !== -1 && yesFlag_(get('Retainer paid'));
  var balancePaid = headers.indexOf('Balance paid') !== -1 && yesFlag_(get('Balance paid'));
  var payment = {
    total: txt('Total fee'),
    retainer: txt('Retainer'),
    balance: txt('Balance'),
    retainerPaid: retainerPaid,
    balancePaid: balancePaid,
    retainerPending: !retainerPaid && headers.indexOf('Retainer pending') !== -1 && yesFlag_(get('Retainer pending')),
    balancePending: !balancePaid && headers.indexOf('Balance pending') !== -1 && yesFlag_(get('Balance pending'))
  };
  var stored = '';
  if (headers.indexOf('Balance due date') !== -1) {
    var shown = String(txt('Balance due date') || '').trim();
    if (/^upon signing$/i.test(shown)) stored = 'Upon signing';
    else stored = dayOf_(get('Balance due date'), shown);
  }
  payment.balanceDueDate = stored || contractDefaultBalanceDue_(date, eventType);
  return payment;
}

function batchContract_(get, txt) {
  var tasks = normalizedTasks_(jsonObject_(get('Booking tasks')));
  var signed = tasks['Contract signed & linked to card'] === true;
  var link = plannerContractUrl_(txt('Contract link'));
  var status = signed ? 'signed' : link ? 'ready' : 'pending';
  return { status: status, signed: signed, link: link };
}


function teamText_(get) {
  var team = String(get('Team') || '').trim();
  return team || String(get('Who did you book?') || '').trim();
}

function updatedStamp_(v) {
  return timestampIso_(v);
}

/**
 * Brochure opened is stored as America/New_York wall time (yyyy-MM-dd HH:mm).
 * Serials, Date cells, and ISO strings become UTC ISO like Last Updated.
 * Keep the ET wall-clock text so a later display does not shift the hour.
 */
function brochureOpenedOut_(get, txt) {
  var raw = get('Brochure opened');
  if (raw instanceof Date || typeof raw === 'number' || (typeof raw === 'string' && isNumericTimestampText_(raw))) {
    return timestampIso_(raw);
  }
  var shown = txt('Brochure opened');
  var text = shown || String(raw == null ? '' : raw).trim();
  if (!text) return '';
  if (isNumericTimestampText_(text)) return timestampIso_(text);
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(text) || /^\d{4}-\d{2}-\d{2}T/.test(text)) {
    return timestampIso_(text) || text;
  }
  return text;
}

function coupleSummary_(get, txt, date) {
  var who = String(get('Updated by') || '').trim();
  return {
    token: String(get('Token') || '').trim(),
    names: String(get('Couple Names') || '').trim(),
    date: date,
    venue: String(get('Venue') || '').trim(),
    venueAddress: txt('Venue Address'),
    eventType: txt('Event Type'),
    startTime: plannerTime_(txt('Start Time')),
    length: txt('Length of Service'),
    guestCount: txt('Guest Count'),
    services: { live: booked_(get('Live music')), dj: booked_(get('DJ')), photobooth: booked_(get('Photo booth')) },
    team: teamText_(get),
    privateNotes: get(PRIVATE_NOTES_HEADER) == null ? '' : String(get(PRIVATE_NOTES_HEADER)),
    bookingStatus: leadStage_(get('Booking status')),
    partnerName: txt('Partner name'),
    clientFullName: txt('Client full name'),
    partnerFullName: txt('Partner full name') || txt('Partner name'),
    stageDate: dayOf_(get('Stage date'), txt('Stage date')),
    archiveReason: txt('Archive reason'),
    slug: String(get(SHORT_LINK_HEADER) || '').trim(),
    lastSections: String(get(LAST_SECTIONS_HEADER) || '').trim(),
    genderNeutral: norm_(get('Gender neutral')) === 'yes',
    knownVenue: !(norm_(get('Known venue')) === 'no' || norm_(get('Known venue')) === 'n' || norm_(get('Known venue')) === 'false'),
    lockOverride: norm_(get('Lock override')) === 'unlocked' ? 'Unlocked' : '',
    gigType: gigTypeOf_(get('Gig type') || txt('Event Type')),
    moreInfo: txt('More info'),
    leadSource: txt('Lead source'),
    referredBy: txt('Referred by'),
    brochureOpened: brochureOpenedOut_(get, txt),
    tip: txt('Tip'),
    lockDays: String(get('Planner lock days') == null ? '' : get('Planner lock days')).trim(),
    totalFee: txt('Total fee'),
    totalPaid: yesFlag_(get('Total fee paid')),
    retainer: txt('Retainer'),
    retainerPaid: yesFlag_(get('Retainer paid')),
    balance: txt('Balance'),
    balancePaid: yesFlag_(get('Balance paid')),
    balanceDueDate: (function () {
      var shown = String(txt('Balance due date') || '').trim();
      if (/^upon signing$/i.test(shown)) return 'Upon signing';
      var stored = shown ? dayOf_(get('Balance due date'), shown) : '';
      return stored || contractDefaultBalanceDue_(date, txt('Event Type') || gigTypeOf_(get('Gig type') || txt('Event Type')));
    })(),
    teamPay: canonicalPayObject_(get('Team pay')),
    boothStart: txt('Photo booth start'),
    boothEnd: txt('Photo booth end'),
    attendant: (function () {
      var attendant = jsonObject_(get('Photo booth attendant'));
      return { name: String(attendant.name || ''), pay: String(attendant.pay || ''), paid: yesFlag_(attendant.paid) };
    })(),
    pskPaid: yesFlag_(get('PSK referral paid')),
    bookingTasks: jsonObject_(get('Booking tasks')),
    contractLink: txt('Contract link'),
    dateBooked: dayOf_(get('Date booked'), txt('Date booked')),
    clientEmail: txt('Client email'),
    clientPhone: txt('Client phone'),
    photo: '',
    lastUpdated: updatedStamp_(get('Last Updated')),
    updatedBy: who === 'Anders' || who === 'couple' ? who : ''
  };
}

function plannerFieldsFor_(token) {
  var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
  var hit = findByToken_(psh, token);
  var fields = {};
  PLANNER_FIELDS.forEach(function (f) { fields[f] = ''; });
  if (hit) {
    hit.headers.forEach(function (h, i) {
      if (fields.hasOwnProperty(h)) fields[h] = fieldOut_(h, hit.values[i]);
    });
  }
  return fields;
}




function adminCouple_(token) {
  try { flushLeadSyncQueue_(); } catch (leadFlushErr) {}
  var couple = findCouple_(token);
  if (!couple) return json_({ ok: false, error: 'missing_couple' });
  var sh = couplesSheet_();
  ensureHeaders_(sh, ['Team']);
  var headers = headerRow_(sh);
  var row = sh.getRange(couple.row, 1, 1, headers.length).getValues()[0];
  var display = sh.getRange(couple.row, 1, 1, headers.length).getDisplayValues()[0];
  var get = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : row[i]; };
  var txt = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : String(display[i] == null ? '' : display[i]).trim(); };
  var fields = plannerFieldsFor_(couple.token);
  var summary = coupleSummary_(get, txt, couple.date);
  summary.photo = '';
  summary.photoKey = photoKey_(fields[PHOTO_FIELD] || '');
  return json_({ ok: true, couple: summary, fields: fields });
}

/** Inline planner photo, loaded after the planner fields so Drive reads do not block the first paint. */
function loadPhoto_(token) {
  try {
    var couple = findCouple_(token);
    if (!couple) return json_({ ok: false, error: 'invalid_token' });
    var fields = plannerFieldsFor_(couple.token);
    var photo = fields[PHOTO_FIELD] ? photoPreview_(fields[PHOTO_FIELD]) : null;
    return json_({ ok: true, photo: photo, photoKey: photoKey_(fields[PHOTO_FIELD] || '') });
  } catch (err) {
    return json_({ ok: false, error: 'server_error', message: String(err) });
  }
}

function adminAddCouple_(obj) {
  obj = obj || {};
  var clean = function (v, max) {
    v = String(v == null ? '' : v).trim().slice(0, max || 2000);
    return /^[=+\-@]/.test(v) ? "'" + v : v;
  };
  var names = clean(obj.names, 200);
  var gig = gigTypeOf_(obj.gigType || obj.eventType);
  if (!names) return json_({ ok: false, error: gig === 'Wedding' ? 'Couple names are required.' : 'Client name is required.' });
  var dateStr = String(obj.date || '').trim();
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return json_({ ok: false, error: 'Event date is required (YYYY-MM-DD).' });
  var yn = function (v) { return v ? 'Yes' : 'No'; };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var created = null;
  try {
    var sh = couplesSheet_();
    ensureHeaders_(sh, ['Team', SHORT_LINK_HEADER, 'Client full name', 'Partner full name', 'Venue Address', 'Referred by']);
    var token = uniqueToken_(sh, baseToken_(names, m[2] + m[3]));
    var slug = uniqueShortLink_(sh, names, dateStr, 0);
    var link = couplePlannerLink_(token);
    var team = clean(obj.team, 5000);
    var vals = {
      'Token': token, 'Couple Names': names, 'Event Date': dateStr, 'Venue': clean(obj.venue, 300), 'Planner Link': link,
      'Created': coupleCreatedStamp_(), 'Last Updated': '', 'Status': 'active',
      'Live music': yn(gig === 'Wedding' || obj.live != null ? obj.live : true), 'DJ': yn(gig === 'Wedding' || obj.dj != null ? obj.dj : false), 'Photo booth': yn(obj.photobooth),
      'Event Type': gig === 'Corporate' ? 'Corporate Event' : gig === 'Party' ? 'Party' : (clean(obj.eventType, 100) || 'Wedding'),
      'Venue Address': clean(obj.venueAddress, 500),
      'Start Time': plannerTime_(clean(obj.startTime, 100)), 'Length of Service': clean(obj.length, 100),
      'Guest Count': clean(obj.guestCount, 50), 'Who did you book?': team, 'Team': team,
      'Known venue': yn(obj.knownVenue), 'Gender neutral': yn(gig === 'Wedding' && obj.genderNeutral),
      'Booking status': leadStage_(obj.bookingStatus || 'Inquiry'),
      'Partner name': clean(obj.partnerName || obj.partnerFullName, 200),
      'Client full name': clean(obj.clientFullName, 200),
      'Partner full name': clean(obj.partnerFullName || obj.partnerName, 200),
      'Stage date': todayIso_(),
      'Archive reason': clean(obj.archiveReason, 500),
      'Client email': clean(obj.clientEmail, 200),
      'Short link': slug,
      'Gig type': gig,
      'More info': gig === 'Wedding' ? '' : clean(obj.moreInfo, 300),
      'Lead source': clean(mappedLeadSource_(obj.leadSource), 200),
      'Referred by': clean(obj.referredBy, 200),
      'Planner lock days': String(gig === 'Wedding' ? 7 : 3)
    };
    var headers = headerRow_(sh);
    var rowNum = sh.getLastRow() + 1;
    var dCol = headers.indexOf('Event Date') + 1;
    var gCol = headers.indexOf('Guest Count') + 1;
    var startCol = headers.indexOf('Start Time') + 1;
    var createdCol = headers.indexOf('Created') + 1;
    if (dCol > 0) sh.getRange(rowNum, dCol).setNumberFormat('@');
    if (gCol > 0) sh.getRange(rowNum, gCol).setNumberFormat('@');
    if (startCol > 0) sh.getRange(rowNum, startCol).setNumberFormat('@');
    if (createdCol > 0) sh.getRange(rowNum, createdCol).setNumberFormat('@');
    sh.getRange(rowNum, 1, 1, headers.length).setValues([headers.map(function (h) { return vals.hasOwnProperty(h) ? vals[h] : ''; })]);
    SpreadsheetApp.flush();
    try { syncLeadFromCouple_(token); } catch (leadErr) {}
    created = { ok: true, token: token, link: link, slug: slug };
  } finally {
    lock.releaseLock();
  }
  if (created && created.token) pushCoupleToCache_(created.token);
  return json_(created);
}

function payKey_(name) {
  return barePayName_(name).toLowerCase();
}

function barePayName_(name) {
  var text = String(name == null ? '' : name).trim();
  var next = text.replace(/\s*\([^()]*\)\s*$/, '').trim();
  while (next !== text) {
    text = next;
    next = text.replace(/\s*\([^()]*\)\s*$/, '').trim();
  }
  return text;
}

function payRow_(row) {
  row = row && typeof row === 'object' ? row : {};
  return { pay: String(row.pay == null ? '' : row.pay), added: yesFlag_(row.added), paid: yesFlag_(row.paid) };
}

/** Bare-name keys only. A full Team line for the same person is dropped. The bare key wins when both exist. */
function canonicalPayObject_(raw) {
  var saved = jsonObject_(raw);
  var chosen = {};
  Object.keys(saved).forEach(function (stored) {
    var label = barePayName_(stored);
    var key = payKey_(stored);
    if (!label || !key) return;
    var score = String(stored).trim().toLowerCase() === key ? 2 : 1;
    var existing = chosen[key];
    if (existing && existing.score > score) return;
    chosen[key] = { label: label, score: score, row: payRow_(saved[stored]) };
  });
  var next = {};
  Object.keys(chosen).forEach(function (key) { next[chosen[key].label] = chosen[key].row; });
  return next;
}

function normSpace_(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function numberKey_(value) {
  if (typeof value === 'number' && isFinite(value)) return String(Math.round(value * 100) / 100);
  var text = String(value == null ? '' : value).replace(/[$,\s]/g, '').trim();
  if (!/^-?\d+(\.\d+)?$/.test(text)) return null;
  return String(Math.round(Number(text) * 100) / 100);
}

function dateKey_(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return Utilities.formatDate(value, sheetTz_(), 'yyyy-MM-dd');
  var text = String(value == null ? '' : value).trim();
  var iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
  if (iso) return iso[1] + '-' + ('0' + iso[2]).slice(-2) + '-' + ('0' + iso[3]).slice(-2);
  var us = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(text);
  if (!us) return '';
  var year = us[3].length === 2 ? '20' + us[3] : us[3];
  return year + '-' + ('0' + us[1]).slice(-2) + '-' + ('0' + us[2]).slice(-2);
}

function sameTextOrNumber_(current, base) {
  if (normSpace_(current) === normSpace_(base)) return true;
  var left = numberKey_(current);
  var right = numberKey_(base);
  if (left != null && right != null && left === right) return true;
  var leftDate = dateKey_(current);
  var rightDate = dateKey_(base);
  return !!(leftDate && rightDate && leftDate === rightDate);
}

function payIndex_(raw) {
  var map = canonicalPayObject_(raw);
  var index = {};
  Object.keys(map).forEach(function (name) { index[name.toLowerCase()] = map[name]; });
  return index;
}

function sameTeamPay_(current, base) {
  var left = payIndex_(current);
  var right = payIndex_(base);
  var keys = {};
  Object.keys(left).forEach(function (name) { keys[name] = true; });
  Object.keys(right).forEach(function (name) { keys[name] = true; });
  var names = Object.keys(keys);
  for (var i = 0; i < names.length; i++) {
    var a = left[names[i]] || { pay: '', added: false, paid: false };
    var b = right[names[i]] || { pay: '', added: false, paid: false };
    if (!sameTextOrNumber_(a.pay, b.pay) || !!a.added !== !!b.added || !!a.paid !== !!b.paid) return false;
  }
  return true;
}

function sameAttendant_(current, base) {
  var a = current && typeof current === 'object' ? current : {};
  var b = base && typeof base === 'object' ? base : {};
  return sameTextOrNumber_(a.name, b.name) && sameTextOrNumber_(a.pay, b.pay) && yesFlag_(a.paid) === yesFlag_(b.paid);
}

function sameServices_(current, base) {
  var a = current && typeof current === 'object' ? current : {};
  var b = base && typeof base === 'object' ? base : {};
  var keys = Object.keys(b);
  for (var i = 0; i < keys.length; i++) {
    if (!!a[keys[i]] !== !!b[keys[i]]) return false;
  }
  return true;
}

var BOOKING_TASKS_ = {
  'Contract signed & linked to card': true,
  'Retainer received': true,
  'Added to calendar': true,
  'Added to gig log': true,
  'Lead tracking sheet updated': true,
  'Team confirmed': true,
  'Reminders created': true,
  'Post email booking & planner sent': true,
  'Archive reminder email': true,
  'Move contract file': true,
  'Booking processed': true
};
var TASK_ALIASES_ = {
  'Date added to the calendar': 'Added to calendar',
  'Contract signed': 'Contract signed & linked to card',
  'Planner sent': 'Post email booking & planner sent'
};

function normalizedTasks_(raw) {
  var next = {};
  var obj = raw && typeof raw === 'object' ? raw : {};
  Object.keys(obj).forEach(function (name) {
    var mapped = TASK_ALIASES_[name] || name;
    if (!BOOKING_TASKS_[mapped]) return;
    next[mapped] = next[mapped] === true || yesFlag_(obj[name]);
  });
  return next;
}

function sameTasks_(current, base) {
  var left = normalizedTasks_(current);
  var right = normalizedTasks_(base);
  var keys = {};
  Object.keys(left).forEach(function (name) { keys[name] = true; });
  Object.keys(right).forEach(function (name) { keys[name] = true; });
  var names = Object.keys(keys);
  for (var i = 0; i < names.length; i++) {
    if (!!left[names[i]] !== !!right[names[i]]) return false;
  }
  return true;
}

function sameField_(key, current, base) {
  if (key === 'teamPay') return sameTeamPay_(current, base);
  if (key === 'attendant') return sameAttendant_(current, base);
  if (key === 'services') return sameServices_(current, base);
  if (key === 'bookingTasks') return sameTasks_(current, base);
  if (key === 'totalPaid' || key === 'retainerPaid' || key === 'balancePaid' || key === 'pskPaid') return !!current === !!base;
  return sameTextOrNumber_(current, base);
}

/** Compare each edited field with the base the client last loaded. Missing base means an older client: save as usual. */
function saveConflict_(body, summary, plannerFields) {
  var base = body.base;
  if (!base || typeof base !== 'object' || Array.isArray(base)) return null;
  var fields = [];
  var current = {};
  Object.keys(base).forEach(function (key) {
    if (key === 'plannerFields') return;
    if (!Object.prototype.hasOwnProperty.call(body, key) || body[key] == null) return;
    var now = Object.prototype.hasOwnProperty.call(summary, key) ? summary[key] : '';
    if (sameField_(key, now, base[key])) return;
    fields.push(key);
    current[key] = now;
  });
  if (base.plannerFields && typeof base.plannerFields === 'object' && body.plannerFields && typeof body.plannerFields === 'object') {
    var nowFields = {};
    var changed = false;
    Object.keys(base.plannerFields).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(body.plannerFields, key)) return;
      var now = plannerFields[key] == null ? '' : String(plannerFields[key]);
      if (sameTextOrNumber_(now, base.plannerFields[key])) return;
      changed = true;
      nowFields[key] = now;
    });
    if (changed) {
      fields.push('plannerFields');
      current.plannerFields = nowFields;
    }
  }
  if (!fields.length) return null;
  return { fields: fields, current: current };
}

var LEAD_SYNC_QUEUE_KEY = 'leadSyncQueue';
var CARD_SAVE_BUSY_KEY = 'cardSaveBusy';
var CARD_SAVE_BUSY_TTL = 30;

function saveStepLog_(label, started) {
  try { cacheLog_(label + ' ' + (new Date().getTime() - started) + 'ms'); } catch (logErr) {}
}

function cardSaveBusy_() {
  try { return Boolean(CacheService.getScriptCache().get(CARD_SAVE_BUSY_KEY)); } catch (err) { return false; }
}

function markCardSaveBusy_() {
  try { CacheService.getScriptCache().put(CARD_SAVE_BUSY_KEY, '1', CARD_SAVE_BUSY_TTL); } catch (err) {}
}

function readLeadSyncQueue_() {
  var raw = '';
  try { raw = String(CacheService.getScriptCache().get(LEAD_SYNC_QUEUE_KEY) || ''); } catch (cacheErr) { raw = ''; }
  if (!raw) {
    try { raw = String(PropertiesService.getScriptProperties().getProperty(LEAD_SYNC_QUEUE_KEY) || ''); } catch (propErr) { raw = ''; }
  }
  var tokens = [];
  var seen = {};
  String(raw || '').split(',').forEach(function (token) {
    var trimmed = String(token || '').trim();
    var key = norm_(trimmed);
    if (!key || seen[key]) return;
    seen[key] = true;
    tokens.push(trimmed);
  });
  return tokens;
}

function writeLeadSyncQueue_(tokens) {
  var raw = (tokens || []).join(',');
  try {
    if (raw) CacheService.getScriptCache().put(LEAD_SYNC_QUEUE_KEY, raw, 21600);
    else CacheService.getScriptCache().remove(LEAD_SYNC_QUEUE_KEY);
  } catch (cacheErr) {}
  try {
    if (raw) PropertiesService.getScriptProperties().setProperty(LEAD_SYNC_QUEUE_KEY, raw);
    else PropertiesService.getScriptProperties().deleteProperty(LEAD_SYNC_QUEUE_KEY);
  } catch (propErr) {}
}

/** Lead tracking lives on another spreadsheet. Queue it so the card save can return first. */
function queueLeadSync_(token) {
  token = String(token || '').trim();
  if (!token) return;
  try {
    var tokens = readLeadSyncQueue_();
    if (tokens.map(norm_).indexOf(norm_(token)) === -1) tokens.push(token);
    writeLeadSyncQueue_(tokens);
  } catch (err) {
    try { syncLeadFromCouple_(token); } catch (leadErr) {}
  }
}

function flushLeadSyncQueue_() {
  var tokens = readLeadSyncQueue_();
  if (!tokens.length) return;
  writeLeadSyncQueue_([]);
  for (var i = 0; i < tokens.length; i++) {
    try { syncLeadFromCouple_(tokens[i]); } catch (leadErr) {
      cacheLog_('flushLeadSyncQueue_ failed for ' + tokens[i] + ': ' + (leadErr && leadErr.message ? leadErr.message : leadErr));
    }
  }
}

function putRowValue_(row, headers, header, value) {
  var col = headers.indexOf(header);
  if (col < 0) return;
  while (row.length <= col) row.push('');
  row[col] = value;
}

function saveNeedsPlannerFields_(body) {
  var base = body && body.base;
  return Boolean(
    body && body.plannerFields && typeof body.plannerFields === 'object'
    && base && typeof base === 'object' && base.plannerFields && typeof base.plannerFields === 'object'
  );
}

function adminSetStatus_(body) {
  var started = new Date().getTime();
  var step = started;
  markCardSaveBusy_();
  var couple = findCouple_(body.token);
  saveStepLog_('adminSetStatus_ find ' + String(body.token || ''), step);
  if (!couple) return json_({ ok: false, error: 'missing_couple' });
  var sh = couplesSheet_();
  ensureHeaders_(sh, ['Team', 'Updated by', PRIVATE_NOTES_HEADER]);
  var headers = headerRow_(sh);
  var beforeRow = sh.getRange(couple.row, 1, 1, headers.length).getValues()[0];
  var displayRow = sh.getRange(couple.row, 1, 1, headers.length).getDisplayValues()[0];
  var getCell = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : beforeRow[i]; };
  var txtCell = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : String(displayRow[i] == null ? '' : displayRow[i]).trim(); };
  step = new Date().getTime();
  var plannerFields = saveNeedsPlannerFields_(body) ? plannerFieldsFor_(couple.token) : {};
  var conflict = saveConflict_(body, coupleSummary_(getCell, txtCell, couple.date), plannerFields);
  saveStepLog_('adminSetStatus_ conflict ' + String(couple.token || ''), step);
  if (conflict) return json_({ ok: true, conflict: true, fields: conflict.fields, current: conflict.current });
  var clean = function (v, max) {
    v = String(v == null ? '' : v).trim().slice(0, max || 2000);
    return /^[=+\-@]/.test(v) ? "'" + v : v;
  };
  var allowed = {
    'Booked': true, 'Not booked': true, 'Not yet booked': true, 'Completed': true,
    'Inquiry': true, 'Follow up': true, 'Brochure sent': true, 'Brochure submitted': true, 'Contract sent': true, 'Archive': true
  };
  if (body.bookingStatus != null && body.bookingStatus !== '' && !allowed[body.bookingStatus]) {
    return json_({ ok: false, error: 'bad_status' });
  }
  var dateStr = body.date != null ? String(body.date).trim() : '';
  if (dateStr && !/^(\d{4})-(\d{2})-(\d{2})$/.test(dateStr)) return json_({ ok: false, error: 'bad_date' });
  var bookedOn = body.dateBooked != null ? String(body.dateBooked).trim() : '';
  if (body.dateBooked != null && bookedOn && !/^(\d{4})-(\d{2})-(\d{2})$/.test(bookedOn)) {
    return json_({ ok: false, error: 'bad_date' });
  }
  var extraHeaders = [];
  if (body.bookingStatus != null && body.bookingStatus !== '') extraHeaders.push('Stage date', 'Archive reason', 'Partner name');
  if (body.lockOverride != null) extraHeaders.push('Lock override');
  if (body.partnerName != null || body.partnerFullName != null) extraHeaders.push('Partner name');
  if (body.clientFullName != null || body.partnerFullName != null) extraHeaders.push('Client full name', 'Partner full name');
  if (body.archiveReason != null) extraHeaders.push('Archive reason');
  if (extraHeaders.length) {
    ensureHeaders_(sh, extraHeaders);
    headers = headerRow_(sh);
    beforeRow = sh.getRange(couple.row, 1, 1, headers.length).getValues()[0];
  }
  var row = beforeRow.slice();
  while (row.length < headers.length) row.push('');
  var textFormats = [];
  if (body.bookingStatus != null && body.bookingStatus !== '') {
    putRowValue_(row, headers, 'Booking status', leadStage_(body.bookingStatus));
    putRowValue_(row, headers, 'Stage date', todayIso_());
    var stageDateCol = headers.indexOf('Stage date');
    if (stageDateCol >= 0) textFormats.push(stageDateCol + 1);
  }
  if (body.team != null) {
    var team = String(body.team).slice(0, 5000);
    putRowValue_(row, headers, 'Team', team);
    putRowValue_(row, headers, 'Who did you book?', team);
  }
  if (body.services) {
    var yn = function (v) { return v ? 'Yes' : 'No'; };
    if (body.services.live != null) putRowValue_(row, headers, 'Live music', yn(!!body.services.live));
    if (body.services.dj != null) putRowValue_(row, headers, 'DJ', yn(!!body.services.dj));
    if (body.services.photobooth != null) putRowValue_(row, headers, 'Photo booth', yn(!!body.services.photobooth));
  }
  if (dateStr) {
    putRowValue_(row, headers, 'Event Date', dateStr);
    var dateCol = headers.indexOf('Event Date');
    if (dateCol >= 0) textFormats.push(dateCol + 1);
  }
  if (body.venue != null) putRowValue_(row, headers, 'Venue', clean(body.venue, 300));
  if (body.venueAddress != null) putRowValue_(row, headers, 'Venue Address', clean(body.venueAddress, 500));
  if (body.guestCount != null) {
    putRowValue_(row, headers, 'Guest Count', clean(body.guestCount, 50));
    var guestCol = headers.indexOf('Guest Count');
    if (guestCol >= 0) textFormats.push(guestCol + 1);
  }
  if (body.lockOverride != null) {
    putRowValue_(row, headers, 'Lock override', norm_(body.lockOverride) === 'unlocked' ? 'Unlocked' : '');
  }
  if (body.privateNotes != null) {
    var note = String(body.privateNotes).slice(0, 8000);
    if (/^[=+\-@]/.test(note)) note = "'" + note;
    putRowValue_(row, headers, PRIVATE_NOTES_HEADER, note);
  }
  if (body.names != null) putRowValue_(row, headers, 'Couple Names', clean(body.names, 200));
  if (body.moreInfo != null) putRowValue_(row, headers, 'More info', clean(body.moreInfo, 300));
  if (body.leadSource != null) putRowValue_(row, headers, 'Lead source', clean(body.leadSource, 200));
  if (body.startTime != null) putRowValue_(row, headers, 'Start Time', plannerTime_(clean(body.startTime, 100)));
  if (body.length != null) putRowValue_(row, headers, 'Length of Service', clean(body.length, 100));
  if (body.lockDays != null) {
    var rawDays = String(body.lockDays).trim();
    putRowValue_(row, headers, 'Planner lock days', rawDays === '' || rawDays === '0' ? '0' : String(lockDaysOf_(rawDays, couple.gigType)));
  }
  if (body.totalFee != null) putRowValue_(row, headers, 'Total fee', clean(body.totalFee, 40));
  if (body.totalPaid != null) putRowValue_(row, headers, 'Total fee paid', body.totalPaid ? 'Yes' : 'No');
  if (body.retainer != null) putRowValue_(row, headers, 'Retainer', clean(body.retainer, 40));
  if (body.retainerPaid != null) putRowValue_(row, headers, 'Retainer paid', body.retainerPaid ? 'Yes' : 'No');
  if (body.balance != null) putRowValue_(row, headers, 'Balance', clean(body.balance, 40));
  if (body.balancePaid != null) putRowValue_(row, headers, 'Balance paid', body.balancePaid ? 'Yes' : 'No');
  if (body.teamPay != null) putRowValue_(row, headers, 'Team pay', JSON.stringify(canonicalPayObject_(body.teamPay)));
  if (body.attendant != null) putRowValue_(row, headers, 'Photo booth attendant', JSON.stringify(body.attendant));
  if (body.bookingTasks != null) putRowValue_(row, headers, 'Booking tasks', JSON.stringify(body.bookingTasks));
  if (body.pskPaid != null) putRowValue_(row, headers, 'PSK referral paid', body.pskPaid ? 'Yes' : 'No');
  if (body.boothStart != null) putRowValue_(row, headers, 'Photo booth start', clean(body.boothStart, 80));
  if (body.boothEnd != null) putRowValue_(row, headers, 'Photo booth end', clean(body.boothEnd, 80));
  if (body.contractLink != null) putRowValue_(row, headers, 'Contract link', clean(body.contractLink, 2000));
  if (body.clientEmail != null) putRowValue_(row, headers, 'Client email', clean(body.clientEmail, 200));
  if (body.clientPhone != null) putRowValue_(row, headers, 'Client phone', clean(body.clientPhone, 80));
  if (body.partnerName != null) putRowValue_(row, headers, 'Partner name', clean(body.partnerName, 200));
  if (body.clientFullName != null) putRowValue_(row, headers, 'Client full name', clean(body.clientFullName, 200));
  if (body.partnerFullName != null) {
    putRowValue_(row, headers, 'Partner full name', clean(body.partnerFullName, 200));
    putRowValue_(row, headers, 'Partner name', clean(body.partnerFullName, 200));
  }
  if (body.archiveReason != null) putRowValue_(row, headers, 'Archive reason', clean(body.archiveReason, 500));
  if (body.dateBooked != null) {
    putRowValue_(row, headers, 'Date booked', bookedOn);
    var bookedCol = headers.indexOf('Date booked');
    if (bookedCol >= 0) textFormats.push(bookedCol + 1);
  }
  var touchedOther = (body.bookingStatus != null && body.bookingStatus !== '')
    || body.team != null
    || body.services
    || (body.date != null && String(body.date).trim() !== '')
    || body.venue != null
    || body.venueAddress != null
    || body.guestCount != null
    || body.lockOverride != null
    || body.names != null
    || body.moreInfo != null
    || body.leadSource != null
    || body.startTime != null
    || body.length != null
    || body.lockDays != null
    || body.totalFee != null
    || body.retainer != null
    || body.balance != null
    || body.teamPay != null
    || body.plannerFields != null
    || body.contractLink != null
    || body.dateBooked != null
    || body.clientEmail != null
    || body.clientPhone != null;
  var stamp = new Date();
  if (touchedOther) {
    putRowValue_(row, headers, 'Last Updated', stamp);
    putRowValue_(row, headers, 'Updated by', 'Anders');
  }
  step = new Date().getTime();
  for (var f = 0; f < textFormats.length; f++) {
    sh.getRange(couple.row, textFormats[f]).setNumberFormat('@');
  }
  if (touchedOther) {
    var updatedCol = headers.indexOf('Last Updated');
    if (updatedCol >= 0) sh.getRange(couple.row, updatedCol + 1).setNumberFormat('yyyy-mm-dd hh:mm');
  }
  sh.getRange(couple.row, 1, 1, headers.length).setValues([row]);
  saveStepLog_('adminSetStatus_ write ' + String(couple.token || ''), step);
  if (body.plannerFields && typeof body.plannerFields === 'object') {
    writePlannerFields_(couple.token, body.plannerFields);
    if (body.plannerFields['Who did you book?'] != null) writeCoupleTeam_(couple, String(body.plannerFields['Who did you book?']).slice(0, 5000));
  }
  if (touchedOther) {
    step = new Date().getTime();
    logChanges_(couple.token, couple.names, 'Anders', diffRows_(headers, beforeRow, row));
    saveStepLog_('adminSetStatus_ changelog ' + String(couple.token || ''), step);
  }
  var leadTouched = (body.bookingStatus != null && body.bookingStatus !== '')
    || body.names != null
    || (body.date != null && String(body.date).trim() !== '')
    || body.venue != null
    || body.clientEmail != null
    || body.partnerName != null
    || body.clientFullName != null
    || body.partnerFullName != null
    || body.archiveReason != null;
  if (leadTouched) {
    step = new Date().getTime();
    queueLeadSync_(couple.token);
    saveStepLog_('adminSetStatus_ queueLead ' + String(couple.token || ''), step);
  }
  // Cache-proxied card saves refresh Postgres after this response. Skip the blocking webhook.
  saveStepLog_('adminSetStatus_ ' + String(couple.token || ''), started);
  return json_({ ok: true });
}







function writeCoupleTeam_(couple, team) {
  var headers = headerRow_(couple.sheet);
  ['Team', 'Who did you book?'].forEach(function (name) {
    var col = headers.indexOf(name);
    if (col >= 0) couple.sheet.getRange(couple.row, col + 1).setValue(team);
  });
}

function writePlannerFields_(token, incoming) {
  var allowed = { 'Notes': true, 'Songs to learn': true, 'Timeline': true, 'Who did you book?': true };
  var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
  var headers = headerRow_(psh);
  var hit = findByToken_(psh, token);
  var row = hit ? hit.values.slice() : headers.map(function () { return ''; });
  while (row.length < headers.length) row.push('');
  var wrote = false;
  Object.keys(allowed).forEach(function (key) {
    if (!Object.prototype.hasOwnProperty.call(incoming, key)) return;
    var col = headers.indexOf(key);
    if (col < 0) return;
    var value = String(incoming[key] == null ? '' : incoming[key]).slice(0, 50000);
    if (/^[=+\-@]/.test(value)) value = "'" + value;
    row[col] = value;
    wrote = true;
  });
  if (!wrote) return;
  row[0] = token;
  var target = hit ? hit.row : psh.getLastRow() + 1;
  psh.getRange(target, 1, 1, headers.length).setValues([row]);
}

function adminDeleteCouple_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var deletedToken = '';
  var missing = false;
  try {
    var couple = findCouple_(body.token);
    if (!couple) {
      missing = true;
    } else {
      var token = couple.token;
      var psh = sheet_(PLANNER_SHEET, PLANNER_HEADERS);
      var hit = findByToken_(psh, token);
      if (hit) psh.deleteRow(hit.row);
      couple = findCouple_(token);
      if (couple) couple.sheet.deleteRow(couple.row);
      deletedToken = token;
    }
  } finally {
    lock.releaseLock();
  }
  if (missing) return json_({ ok: false, error: 'missing_couple' });
  // Cache-proxied deletes refresh Postgres after this response. Skip the blocking webhook.
  return json_({ ok: true });
}

function listThumb_(url) {
  try {
    var m = /\/d\/([\w-]{10,})/.exec(String(url || '')) || /[?&]id=([\w-]{10,})/.exec(String(url || ''));
    if (!m) return '';
    var file = DriveApp.getFileById(m[1]);
    var type = String(file.getMimeType() || '');
    // Original first when it can be inlined, so a 501px source is not replaced by a 160px Drive thumb.
    if (file.getSize() > 0 && file.getSize() <= PHOTO_INLINE_MAX && !/heic|heif/i.test(type)) return dataUrl_(file.getBlob());
    var wide = wideThumbDataUrl_(file);
    if (wide) return wide;
    return thumbDataUrl_(file) || '';
  } catch (e) {
    return '';
  }
}

/** One Planner sheet read for Pipeline list fields and photo URLs. */
function plannerListMaps_() {
  var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
  var headers = headerRow_(psh);
  var fieldsByToken = {};
  var photoUrlsByToken = {};
  var photoCol = headers.indexOf(PHOTO_FIELD);
  if (psh.getLastRow() < 2) return { fieldsByToken: fieldsByToken, photoUrlsByToken: photoUrlsByToken };
  var values = psh.getRange(2, 1, psh.getLastRow() - 1, headers.length).getValues();
  values.forEach(function (row) {
    var token = norm_(row[0]);
    if (!token) return;
    var fields = {};
    headers.forEach(function (h, i) {
      if (h === 'Token' || h === 'Last Updated' || h === PHOTO_FIELD) return;
      var text = fieldOut_(h, row[i]);
      if (!String(text).trim()) return;
      fields[h] = text;
    });
    fieldsByToken[token] = fields;
    if (photoCol >= 0) photoUrlsByToken[token] = row[photoCol];
  });
  return { fieldsByToken: fieldsByToken, photoUrlsByToken: photoUrlsByToken };
}

function plannerFieldsByToken_() {
  return plannerListMaps_().fieldsByToken;
}

/**
 * The day after the event date, in America/New_York, set Booking status to Completed.
 * Applies to Booked, Not booked, and any other non-Completed status. Closed rows are left alone.
 * Does not write the ChangeLog, so the daily digest stays quiet.
 */
function completePastBookings_() {
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var dateCol = headers.indexOf('Event Date');
  var statusCol = headers.indexOf('Booking status');
  var closedCol = headers.indexOf('Status');
  if (dateCol < 0 || statusCol < 0 || sh.getLastRow() < 2) return;
  var today = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd');
  var count = sh.getLastRow() - 1;
  var values = sh.getRange(2, 1, count, headers.length).getValues();
  var display = sh.getRange(2, 1, count, headers.length).getDisplayValues();
  var wrote = false;
  var touchedTokens = [];
  for (var i = 0; i < values.length; i++) {
    if (closedCol >= 0 && norm_(values[i][closedCol]) === 'closed') continue;
    if (leadStage_(values[i][statusCol]) !== 'Booked') continue;
    var date = dayOf_(values[i][dateCol], display[i][dateCol]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date >= today) continue;
    sh.getRange(i + 2, statusCol + 1).setValue('Completed');
    try { syncLeadFromCouple_(String(values[i][0] || '').trim()); } catch (leadErr) {}
    touchedTokens.push(String(values[i][0] || '').trim());
    wrote = true;
  }
  if (wrote) SpreadsheetApp.flush();
  pushCouplesToCache_(touchedTokens);
}

function plannerPhotoUrls_() {
  var psh = ensureHeaders_(sheet_(PLANNER_SHEET, PLANNER_HEADERS), PLANNER_HEADERS);
  var pHeaders = headerRow_(psh);
  var photoCol = pHeaders.indexOf(PHOTO_FIELD);
  var photos = {};
  if (photoCol >= 0 && psh.getLastRow() >= 2) {
    var last = psh.getLastRow() - 1;
    var tokens = psh.getRange(2, 1, last, 1).getValues();
    var urls = psh.getRange(2, photoCol + 1, last, 1).getValues();
    for (var i = 0; i < tokens.length; i++) photos[norm_(tokens[i][0])] = urls[i][0];
  }
  return photos;
}

/** Thumbnails for pipeline cards. Called after adminList so Drive reads stay off the list response. */
function adminPhotos_(body) {
  var photos = plannerPhotoUrls_();
  var tokens = body.tokens;
  var out = {};
  var keys = {};
  if (tokens && tokens.length) {
    for (var i = 0; i < tokens.length; i++) {
      var raw = String(tokens[i] || '').trim();
      var asked = norm_(raw);
      if (!asked) continue;
      keys[raw] = photoKey_(photos[asked] || '');
      var thumb = listThumb_(photos[asked] || '');
      if (thumb) out[raw] = thumb;
    }
    return json_({ ok: true, photos: out, photoKeys: keys });
  }
  Object.keys(photos).forEach(function (token) {
    keys[token] = photoKey_(photos[token] || '');
    var thumb = listThumb_(photos[token] || '');
    if (thumb) out[token] = thumb;
  });
  return json_({ ok: true, photos: out, photoKeys: keys });
}

function adminList_() {
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var last = sh.getLastRow();
  var couples = [];
  // One Planner read: plannerFieldsByToken_ skips Couple photo, so photo URLs come from the same map.
  var maps = plannerListMaps_();
  var fieldMap = maps.fieldsByToken;
  var photoUrls = maps.photoUrlsByToken;
  if (last >= 2) {
    var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
    var display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
    values.forEach(function (row, index) {
      if (norm_(row[0]) === '' || norm_(row[headers.indexOf('Status')]) === 'closed') return;
      var get = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : row[i]; };
      var txt = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : String(display[index][i] == null ? '' : display[index][i]).trim(); };
      var dateCol = headers.indexOf('Event Date');
      var date = dayOf_(get('Event Date'), dateCol === -1 ? '' : display[index][dateCol]);
      var summary = coupleSummary_(get, txt, date);
      summary.photo = '';
      summary.fields = fieldMap[norm_(summary.token)] || {};
      summary.photoKey = photoKey_(photoUrls[norm_(summary.token)] || '');
      couples.push(summary);
    });
  }
  overlayLeadStages_(couples);
  return json_({ ok: true, couples: couples, leadSources: leadSources_() });
}
/**
 * Google Docs for the pipeline. On the next deploy, approve:
 * https://www.googleapis.com/auth/documents
 * https://www.googleapis.com/auth/drive
 * Drive is already used for photos. Docs is the new one.
 */
var CLIENTS_FOLDER_NAME = 'CLIENTS';

function makeClientDoc_(body) {
  var couple = findCouple_(body.token);
  if (!couple) return json_({ ok: false, error: 'missing_couple' });
  var fields = plannerFieldsFor_(couple.token);
  var kind = body.kind === 'cheat sheet' ? 'cheat sheet' : 'info sheet';
  var names = String(couple.names || '').trim() || 'Couple';
  var date = couple.date instanceof Date ? Utilities.formatDate(couple.date, 'America/New_York', 'yyyy-MM-dd') : String(couple.date || '').trim();
  var folderName = String(body.folder || '').trim() || clientFolderName_(date, names);
  var title = names + ' ' + kind;
  var folder = childFolder_(clientsFolder_(), folderName);
  var found = folder.getFilesByName(title);
  var doc;
  var replaced = false;
  if (found.hasNext()) {
    doc = DocumentApp.openById(found.next().getId());
    replaced = true;
    while (found.hasNext()) found.next().setTrashed(true);
  } else {
    doc = DocumentApp.create(title);
    DriveApp.getFileById(doc.getId()).moveTo(folder);
  }
  doc.setName(title);
  var detail = sheetDetail_(couple, fields, date);
  var nodes = kind === 'cheat sheet' ? cheatNodes_(detail) : infoNodes_(detail);
  writeSheet_(doc, nodes, kind === 'cheat sheet');
  var url = doc.getUrl();
  doc.saveAndClose();
  return json_({ ok: true, url: url, title: title, folder: folderName, replaced: replaced });
}

function clientFolderName_(date, names) {
  var compact = /^\d{4}-\d{2}-\d{2}$/.test(String(date || '')) ? String(date).replace(/-/g, '') : 'Undated';
  var who = String(names || '').trim() || 'Couple';
  return (compact + ' ' + who).replace(/[\\/:*?"<>|]/g, '').slice(0, 120);
}

function clientsFolder_() {
  var props = PropertiesService.getScriptProperties();
  var saved = props.getProperty('CLIENTS_FOLDER_ID');
  if (saved) {
    try { var existing = DriveApp.getFolderById(saved); if (!existing.isTrashed()) return existing; } catch (e) {}
  }
  var matches = [];
  var it = DriveApp.getFoldersByName(CLIENTS_FOLDER_NAME);
  while (it.hasNext()) matches.push(it.next());
  var chosen = null;
  for (var i = 0; i < matches.length; i++) {
    var parents = matches[i].getParents();
    var parentName = parents.hasNext() ? parents.next().getName() : '';
    if (/docs|ah music|anders/i.test(parentName)) { chosen = matches[i]; break; }
  }
  if (!chosen) chosen = matches.length ? matches[0] : DriveApp.createFolder(CLIENTS_FOLDER_NAME);
  props.setProperty('CLIENTS_FOLDER_ID', chosen.getId());
  return chosen;
}

function childFolder_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function sheetDetail_(couple, fields, date) {
  var sh = couple.sheet;
  var headers = headerRow_(sh);
  var row = sh.getRange(couple.row, 1, 1, headers.length).getValues()[0];
  var display = sh.getRange(couple.row, 1, 1, headers.length).getDisplayValues()[0];
  var txt = function (h) {
    var i = headers.indexOf(h);
    return i === -1 ? '' : String(display[i] == null ? '' : display[i]).trim();
  };
  var noteCol = headers.indexOf(PRIVATE_NOTES_HEADER);
  return {
    names: String(couple.names || '').trim() || 'Couple',
    date: friendlyDate_(date),
    iso: date,
    venue: String(couple.venue || '').trim(),
    venueAddress: couple.basics.venueAddress || '',
    startTime: couple.basics.startTime || '',
    length: couple.basics.length || '',
    guestCount: couple.basics.guestCount || '',
    eventType: couple.basics.eventType || '',
    team: txt('Team') || couple.basics.booked || '',
    privateNotes: noteCol === -1 || row[noteCol] == null ? '' : String(row[noteCol]),
    services: couple.services || { live: false, dj: false },
    genderNeutral: !!couple.genderNeutral,
    fields: fields
  };
}

function friendlyDate_(iso) {
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!match) return String(iso || '');
  var date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var day = date.getDate();
  var suffix = 'th';
  if (day % 10 === 1 && day !== 11) suffix = 'st';
  else if (day % 10 === 2 && day !== 12) suffix = 'nd';
  else if (day % 10 === 3 && day !== 13) suffix = 'rd';
  return days[date.getDay()] + ', ' + months[date.getMonth()] + ' ' + day + suffix + ', ' + date.getFullYear();
}

function sf_(detail, key) {
  var text = String((detail.fields && detail.fields[key]) || '').trim();
  return isTimeField_(key) ? plannerTime_(text) : text;
}

function websiteProtected_(detail) {
  var have = sf_(detail, 'Have a wedding website').toLowerCase();
  if (have === 'no') return '';
  if (have !== 'yes' && !sf_(detail, 'Wedding website')) return '';
  var answer = sf_(detail, 'Wedding website password protected');
  if (!answer && sf_(detail, 'Wedding website password')) return 'Yes';
  return answer;
}

function websitePassword_(detail) {
  if (websiteProtected_(detail).toLowerCase() !== 'yes') return '';
  return sf_(detail, 'Wedding website password');
}

function songLines_(raw) {
  raw = String(raw || '').trim();
  if (!raw) return [];
  if (raw.charAt(0) === '[') {
    try {
      var data = JSON.parse(raw);
      if (Object.prototype.toString.call(data) === '[object Array]') {
        var lines = [];
        data.forEach(function (item) {
          if (!item || !String(item.title || '').trim()) return;
          var name = item.artist ? String(item.title).trim() + ' - ' + String(item.artist).trim() : String(item.title).trim();
          var extra = [];
          if (item.mustPlay) extra.push('must play');
          if (item.who) extra.push('for ' + String(item.who).trim());
          if (item.note) extra.push(String(item.note).trim());
          lines.push(extra.length ? name + ' (' + extra.join('; ') + ')' : name);
        });
        if (lines.length) return lines;
      }
    } catch (e) {}
  }
  return raw.split(/\n+/).map(function (line) { return String(line).trim(); }).filter(function (line) { return line; });
}

function removedMap_(detail) {
  var map = {};
  try {
    var data = JSON.parse(sf_(detail, 'Removed sections') || '[]');
    if (Object.prototype.toString.call(data) === '[object Array]') data.forEach(function (id) { map[String(id)] = true; });
  } catch (e) {}
  return map;
}

function renamed_(detail, anchor, fallback) {
  try {
    var data = JSON.parse(sf_(detail, 'Section renames') || '{}');
    var custom = data && data['ceremony:' + anchor];
    if (custom && String(custom).trim()) return String(custom).trim();
  } catch (e) {}
  return fallback;
}

function liveOnly_(detail) { return !!(detail.services.live && !detail.services.dj); }
function djOnly_(detail) { return !!(detail.services.dj && !detail.services.live); }

function pushText_(nodes, kind, text) {
  if (!String(text || '').trim()) return;
  nodes.push({ kind: kind, text: String(text).trim() });
}

function pushLines_(nodes, lines) {
  lines.forEach(function (line) { pushText_(nodes, 'bullet', line); });
}

function songNodes_(lines) {
  if (!lines.length) return [];
  if (lines.length < 8) return lines.map(function (line) { return { kind: 'bullet', text: line }; });
  var mid = Math.ceil(lines.length / 2);
  var rows = [];
  for (var i = 0; i < mid; i++) rows.push([lines[i] || '', lines[i + mid] || '']);
  return [{ kind: 'table', labelColumn: false, rows: rows }];
}

function labelTable_(rows) {
  var kept = rows.filter(function (row) { return String(row[1] || '').trim(); });
  if (!kept.length) return null;
  return { kind: 'table', labelColumn: true, rows: kept };
}

function addSection_(nodes, title, body) {
  if (!body.length) return;
  nodes.push({ kind: 'heading', text: title });
  body.forEach(function (node) { nodes.push(node); });
}

function timeOn_(line) {
  var match = String(line).match(/\b(\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?)\b/i);
  return match ? match[1].replace(/\s+/g, '').replace(/\./g, '').toLowerCase() : '';
}

function timelineTimes_(timeline) {
  var specs = [
    ['Ceremony', [/ceremon/i, /processional/i, /recessional/i]],
    ['Cocktail hour', [/cocktail/i]],
    ['Introductions', [/introduction/i]],
    ['Dinner', [/dinner/i]],
    ['Toasts', [/toast/i, /speech/i]],
    ['First dance', [/first dance/i]],
    ['Parent dances', [/parent dance/i, /father[- ]daughter/i, /mother[- ]son/i]],
    ['Open dancing', [/open danc/i]],
    ['Last songs', [/last song/i, /last dance/i, /private last/i]]
  ];
  var found = {};
  String(timeline || '').split(/\n+/).forEach(function (line) {
    var when = timeOn_(line);
    if (!when) return;
    specs.forEach(function (spec) {
      if (found[spec[0]]) return;
      if (spec[1].some(function (pattern) { return pattern.test(line); })) found[spec[0]] = when;
    });
  });
  return found;
}

function lateNote_(value) {
  var text = String(value || '').trim();
  if (!text) return '';
  return /^\d{1,2}:\d{2}/.test(text) ? 'until ' + text : text;
}

function infoNodes_(detail) {
  var nodes = [{ kind: 'title', text: detail.names + ' info sheet' }];
  var privateLines = String(detail.privateNotes || '').replace(/\r\n/g, '\n').split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
  if (privateLines.length) addSection_(nodes, 'Private notes', privateLines.map(function (line) { return { kind: 'text', text: line }; }));
  var services = [detail.services.live ? 'Live music' : '', detail.services.dj ? 'DJ' : '', detail.services.photobooth ? 'Photo booth' : ''].filter(Boolean).join(', ');
  var photo = [sf_(detail, 'Photographer'), lateNote_(sf_(detail, 'How late is the photographer scheduled?'))].filter(Boolean).join(' · ');
  var video = [sf_(detail, 'Videographer'), lateNote_(sf_(detail, 'How late is the videographer scheduled?'))].filter(Boolean).join(' · ');
  var basics = labelTable_([
    ['Couple', detail.names], ['Date', detail.date], ['Venue', detail.venue], ['Address', detail.venueAddress],
    ['Start', detail.startTime], ['Length', detail.length], ['Guests', detail.guestCount], ['Event', detail.eventType],
    ['Services', services], ['Team', detail.team], ['Planner', sf_(detail, 'Planner (name/contact)')],
    ['Venue manager', sf_(detail, 'Venue manager')], ['Photographer', photo], ['Videographer', video],
    ['Caterer', sf_(detail, 'Caterer info')], ['Website', sf_(detail, 'Wedding website')],
    ['Password protected', websiteProtected_(detail)],
    ['Website password', websitePassword_(detail)], ['Instagram', sf_(detail, 'IG handle')],
    ['Dress code', sf_(detail, 'Dress code')], ['Colors', sf_(detail, 'Wedding colors')],
    ['Day-of contact', sf_(detail, 'Day-of contact') || sf_(detail, 'Photo Booth: Day-of contact')]
  ]);
  if (basics) addSection_(nodes, 'Couple, venue, and vendors', [basics]);
  pushText_(nodes, 'text', sf_(detail, 'Basic notes'));
  var times = timelineTimes_(sf_(detail, 'Timeline'));
  if (!times.Ceremony && detail.startTime) times.Ceremony = detail.startTime;
  var glance = [];
  [
    ['Ceremony', true], ['Cocktail hour', true], ['Introductions', !(liveOnly_(detail) || sf_(detail, 'Introductions happening').toLowerCase() === 'no')],
    ['Dinner', true], ['Toasts', !!(sf_(detail, 'Toasts/speeches') || times.Toasts)],
    ['First dance', sf_(detail, 'Having a first dance').toLowerCase() !== 'no'],
    ['Parent dances', sf_(detail, 'Having parent dances') !== 'No'],
    ['Open dancing', !liveOnly_(detail)], ['Last songs', !liveOnly_(detail)]
  ].forEach(function (row) {
    if (!row[1]) return;
    var how = '';
    if (row[0] === 'Ceremony') how = sf_(detail, 'Pre-ceremony performance');
    if (row[0] === 'Cocktail hour') how = sf_(detail, 'Cocktail hour music type');
    if (row[0] === 'Dinner') how = sf_(detail, 'Dinner music type');
    if (row[0] === 'Introductions') how = sf_(detail, 'Introduction no music').toLowerCase() === 'yes' ? 'No intro music' : (songLines_(sf_(detail, 'Introduction songs')).length ? 'With songs' : '');
    if (row[0] === 'First dance') how = sf_(detail, 'First dance format (live/DJ, full/shortened)');
    if (row[0] === 'Parent dances') how = sf_(detail, 'Having parent dances');
    if (row[0] === 'Open dancing') how = sf_(detail, 'Clean music edits');
    if (row[0] === 'Last songs') how = songLines_(sf_(detail, 'Last song of the night with guests'))[0] || '';
    if (row[0] === 'Toasts') how = sf_(detail, 'Toasts/speeches') ? 'Speeches' : '';
    var when = times[row[0]] || '';
    if (!when && !how && row[0] !== 'Ceremony' && row[0] !== 'Cocktail hour' && row[0] !== 'Dinner') return;
    glance.push([row[0], when || '—', how || '—']);
  });
  if (glance.length) addSection_(nodes, 'Day at a glance', [{ kind: 'table', labelColumn: false, header: true, rows: [['Section', 'Time', 'How it is played']].concat(glance) }]);
  var timeline = String(sf_(detail, 'Timeline')).split(/\n+/).map(function (line) { return line.trim(); }).filter(Boolean);
  if (timeline.length) addSection_(nodes, 'Timeline', timeline.map(function (line) { return { kind: 'bullet', text: line }; }));
  addSection_(nodes, 'Ceremony', ceremonyNodes_(detail));
  var cocktail = [];
  [sf_(detail, 'Cocktail hour music type'), sf_(detail, 'Cocktail hour vibe'), sf_(detail, 'Cocktail hour timing notes')].forEach(function (line) { pushText_(cocktail, 'bullet', line); });
  songNodes_(songLines_(sf_(detail, 'Cocktail hour songs'))).forEach(function (node) { cocktail.push(node); });
  addSection_(nodes, 'Cocktail hour', cocktail);
  if (!liveOnly_(detail) && sf_(detail, 'Introductions happening').toLowerCase() !== 'no') {
    var intro = [];
    pushText_(intro, 'bullet', sf_(detail, 'Who is being introduced'));
    pushText_(intro, 'bullet', sf_(detail, 'Couple introduction name'));
    if (sf_(detail, 'Introduction no music').toLowerCase() === 'yes') pushText_(intro, 'bullet', 'No song for this introduction');
    else songNodes_(songLines_(sf_(detail, 'Introduction songs'))).forEach(function (node) { intro.push(node); });
    pushText_(intro, 'bullet', sf_(detail, 'Introductions'));
    addSection_(nodes, 'Introductions', intro);
  }
  var dinner = [];
  [sf_(detail, 'Dinner music type'), sf_(detail, 'Dinner music notes')].forEach(function (line) { pushText_(dinner, 'bullet', line); });
  songNodes_(songLines_(sf_(detail, 'Dinner songs'))).forEach(function (node) { dinner.push(node); });
  addSection_(nodes, 'Dinner', dinner);
  if (sf_(detail, 'Toasts/speeches')) addSection_(nodes, 'Toasts', sf_(detail, 'Toasts/speeches').split(/\n+/).map(function (line) { return line.trim(); }).filter(Boolean).map(function (line) { return { kind: 'bullet', text: line }; }));
  if (sf_(detail, 'Having a first dance').toLowerCase() !== 'no') {
    var first = [];
    pushText_(first, 'bullet', sf_(detail, 'First dance format (live/DJ, full/shortened)'));
    if (sf_(detail, 'First dance choreographed')) pushText_(first, 'bullet', 'Choreographed: ' + sf_(detail, 'First dance choreographed'));
    if (sf_(detail, 'First dance start cue')) pushText_(first, 'bullet', 'Start: ' + sf_(detail, 'First dance start cue'));
    if (sf_(detail, 'First dance stop cue')) pushText_(first, 'bullet', 'Stop: ' + sf_(detail, 'First dance stop cue'));
    pushText_(first, 'bullet', sf_(detail, 'First dance fade out'));
    songLines_(sf_(detail, "Couple's first dance song")).forEach(function (line) { pushText_(first, 'bullet', line); });
    addSection_(nodes, 'First dance', first);
  }
  addSection_(nodes, 'Parent dances', parentNodes_(detail));
  if (!liveOnly_(detail)) {
    var open = [];
    pushText_(open, 'bullet', sf_(detail, 'Clean music edits'));
    pushText_(open, 'bullet', sf_(detail, 'DJ music requests'));
    songNodes_(songLines_(sf_(detail, 'Open dancing songs'))).forEach(function (node) { open.push(node); });
    addSection_(nodes, 'Open dancing', open);
    var slow = [];
    pushText_(slow, 'bullet', sf_(detail, 'Slow songs preference'));
    songLines_(sf_(detail, 'Slow dance songs')).forEach(function (line) { pushText_(slow, 'bullet', line); });
    addSection_(nodes, 'Slow songs', slow);
    var last = [];
    songLines_(sf_(detail, 'Last song of the night with guests')).forEach(function (line) { pushText_(last, 'bullet', 'With guests: ' + line); });
    pushText_(last, 'bullet', sf_(detail, 'Last song of the night notes'));
    addSection_(nodes, 'Last song of the night', last);
    if (sf_(detail, 'Private last dance wanted').toLowerCase() === 'yes') {
      var priv = [];
      songLines_(sf_(detail, 'Private last dance')).forEach(function (line) { pushText_(priv, 'bullet', line); });
      pushText_(priv, 'bullet', sf_(detail, 'Private last dance notes'));
      addSection_(nodes, 'Private last dance', priv);
    }
    addSection_(nodes, 'Do not play', songNodes_(songLines_(sf_(detail, 'Do not play songs')).concat(songLines_(sf_(detail, 'Do-not-play list')))));
  }
  var other = [];
  pushText_(other, 'bullet', sf_(detail, 'Reception music notes'));
  pushText_(other, 'bullet', sf_(detail, 'Notes'));
  addSection_(nodes, 'Other notes', other);
  return nodes;
}

function ceremonyNodes_(detail) {
  var nodes = [];
  var table = labelTable_([
    ['Officiant microphone', sf_(detail, 'Officiant microphone')],
    ['Officiant note', sf_(detail, 'Officiant microphone notes')],
    ['Other speakers', sf_(detail, 'Other ceremony speakers')],
    ['Speaker note', sf_(detail, 'Other ceremony speakers notes')],
    ['Pre-ceremony', sf_(detail, 'Pre-ceremony performance')],
    ['Pre-ceremony style', sf_(detail, 'Pre-ceremony music type')]
  ]);
  if (table) nodes.push(table);
  var pre = songLines_(sf_(detail, 'Pre-ceremony music'));
  if (pre.length) { pushText_(nodes, 'text', 'Pre-ceremony notes'); pushLines_(nodes, pre); }
  var gone = removedMap_(detail);
  var list = [
    ['Wedding party processional song', 'Wedding Party Processional', '', 'Wedding party processional style (instrumental/vocals)', 'Wedding party processional notes'],
    ['Bridal processional song', 'Bridal Processional', "Couple's Processional", 'Bridal processional style', 'Bridal processional notes'],
    ['Additional processional song', 'Additional Processional', '', 'Additional processional style', 'Additional processional notes']
  ];
  list.forEach(function (item) {
    if (gone['ceremony:' + item[0]]) return;
    if (item[0] === 'Additional processional song' && !detail.genderNeutral && !sf_(detail, item[0])) return;
    var songs = songLines_(sf_(detail, item[0]));
    var style = djOnly_(detail) ? '' : sf_(detail, item[3]);
    var notes = sf_(detail, item[4]);
    if (!songs.length && !style && !notes) return;
    var fallback = detail.genderNeutral && item[2] ? item[2] : item[1];
    pushText_(nodes, 'text', renamed_(detail, item[0], fallback));
    pushText_(nodes, 'bullet', style);
    pushLines_(nodes, songs);
    pushText_(nodes, 'bullet', notes);
  });
  var recessional = songLines_(sf_(detail, 'Recessional song'));
  var recessionalStyle = djOnly_(detail) ? '' : sf_(detail, 'Recessional style');
  var cue = sf_(detail, 'Recessional cue');
  var recessionalNotes = sf_(detail, 'Recessional notes');
  if (recessional.length || recessionalStyle || cue || recessionalNotes) {
    pushText_(nodes, 'text', 'Recessional');
    pushText_(nodes, 'bullet', recessionalStyle);
    if (cue) pushText_(nodes, 'bullet', 'Cue: ' + cue);
    pushLines_(nodes, recessional);
    pushText_(nodes, 'bullet', recessionalNotes);
  }
  return nodes;
}

function parentNodes_(detail) {
  var mode = sf_(detail, 'Having parent dances');
  if (mode === 'No') return sf_(detail, 'Parent dances notes') ? [{ kind: 'bullet', text: sf_(detail, 'Parent dances notes') }] : [];
  var nodes = [];
  function side(title, songKey, nameKey, formatKey, choreoKey, startKey, stopKey, fadeKey) {
    var bits = [songLines_(sf_(detail, songKey)).join('; '), sf_(detail, nameKey), sf_(detail, formatKey)];
    if (sf_(detail, choreoKey)) bits.push('Choreographed: ' + sf_(detail, choreoKey));
    if (sf_(detail, startKey)) bits.push('Start: ' + sf_(detail, startKey));
    if (sf_(detail, stopKey)) bits.push('Stop: ' + sf_(detail, stopKey));
    if (sf_(detail, fadeKey)) bits.push(sf_(detail, fadeKey));
    bits = bits.filter(Boolean);
    if (!bits.length) return;
    pushText_(nodes, 'text', title);
    pushLines_(nodes, bits);
  }
  if (mode !== 'Yes, mother-son only') side(detail.genderNeutral ? 'Parent dance' : 'Father-daughter', 'Father/daughter dance song', 'Father of the bride name', 'Father/daughter format', 'Father of the bride dance choreographed', 'Father of the bride start cue', 'Father of the bride stop cue', 'Father of the bride fade out');
  if (mode !== 'Yes, father-daughter only') side(detail.genderNeutral ? 'Parent dance' : 'Mother-son', 'Mother/son dance song', 'Mother of the groom name', 'Mother/son format', 'Mother of the groom dance choreographed', 'Mother of the groom start cue', 'Mother of the groom stop cue', 'Mother of the groom fade out');
  if (mode === 'Yes') {
    try {
      var extra = JSON.parse(sf_(detail, 'Extra parent dances') || '[]');
      if (Object.prototype.toString.call(extra) === '[object Array]') extra.forEach(function (dance) {
        if (!dance) return;
        var bits = [songLines_(dance.song || '').join('; '), dance.format || ''];
        if (dance.choreographed) bits.push('Choreographed: ' + dance.choreographed);
        if (dance.startCue) bits.push('Start: ' + dance.startCue);
        if (dance.stopCue) bits.push('Stop: ' + dance.stopCue);
        if (dance.fade) bits.push(dance.fade);
        bits = bits.filter(Boolean);
        if (!bits.length && !dance.title) return;
        pushText_(nodes, 'text', dance.title || 'Parent dance');
        pushLines_(nodes, bits);
      });
    } catch (e) {}
  }
  pushText_(nodes, 'bullet', sf_(detail, 'Parent dances notes'));
  pushText_(nodes, 'bullet', sf_(detail, 'Other special dance'));
  return nodes;
}

function cheatNodes_(detail) {
  var guests = detail.guestCount ? detail.guestCount + ' guests' : '';
  var title = [detail.names, detail.date, detail.venue, guests].filter(Boolean).join(' – ');
  var nodes = [{ kind: 'title', text: detail.names + ' cheat sheet' }, { kind: 'text', text: title }];
  pushText_(nodes, 'bullet', sf_(detail, 'IG handle'));
  if (detail.team) detail.team.split('\n').forEach(function (line, index) {
    line = String(line || '').trim();
    if (!line) return;
    pushText_(nodes, index === 0 ? 'bullet' : 'text', index === 0 ? 'Your team: ' + line : line);
  });
  var photo = [sf_(detail, 'Photographer'), sf_(detail, 'Videographer')].filter(Boolean).join(' · ');
  if (photo) pushText_(nodes, 'bullet', 'Photo: ' + photo);
  var contact = sf_(detail, 'Day-of contact') || sf_(detail, 'Photo Booth: Day-of contact');
  if (contact) pushText_(nodes, 'bullet', 'Day-of contact: ' + contact);
  String(sf_(detail, 'Timeline')).split(/\n+/).map(function (line) { return line.trim(); }).filter(Boolean).slice(0, 16).forEach(function (line) { pushText_(nodes, 'text', line); });
  var gone = removedMap_(detail);
  [
    ['Officiant microphone', sf_(detail, 'Officiant microphone')],
    ['Other ceremony speakers', sf_(detail, 'Other ceremony speakers')]
  ].forEach(function (row) { if (row[1]) pushText_(nodes, 'text', row[0] + ' - ' + row[1]); });
  [
    ['Wedding party processional song', 'Wedding Party Processional', '', 'Wedding party processional style (instrumental/vocals)'],
    ['Bridal processional song', 'Bridal Processional', "Couple's Processional", 'Bridal processional style'],
    ['Additional processional song', 'Additional Processional', '', 'Additional processional style']
  ].forEach(function (item) {
    if (gone['ceremony:' + item[0]]) return;
    var song = songLines_(sf_(detail, item[0])).join('; ');
    if (!song) return;
    var style = djOnly_(detail) ? '' : sf_(detail, item[3]);
    var fallback = detail.genderNeutral && item[2] ? item[2] : item[1];
    pushText_(nodes, 'text', renamed_(detail, item[0], fallback) + ' - ' + [song, style].filter(Boolean).join(' — '));
  });
  var recessional = songLines_(sf_(detail, 'Recessional song')).join('; ');
  if (recessional) {
    var style = djOnly_(detail) ? '' : sf_(detail, 'Recessional style');
    var cue = sf_(detail, 'Recessional cue');
    pushText_(nodes, 'text', 'Recessional - ' + [recessional, style, cue].filter(Boolean).join(' — '));
  }
  var mode = sf_(detail, 'Having parent dances');
  var parents = [];
  if (mode !== 'Yes, mother-son only') songLines_(sf_(detail, 'Father/daughter dance song')).forEach(function (line) {
    var format = sf_(detail, 'Father/daughter format');
    parents.push(format ? 'Father-daughter - ' + line + ' [' + format + ']' : 'Father-daughter - ' + line);
  });
  if (mode !== 'Yes, father-daughter only') songLines_(sf_(detail, 'Mother/son dance song')).forEach(function (line) {
    var format = sf_(detail, 'Mother/son format');
    parents.push(format ? 'Mother-son - ' + line + ' [' + format + ']' : 'Mother-son - ' + line);
  });
  if (mode === 'Yes') {
    try {
      var extra = JSON.parse(sf_(detail, 'Extra parent dances') || '[]');
      if (Object.prototype.toString.call(extra) === '[object Array]') extra.forEach(function (dance) {
        var song = songLines_(dance && dance.song || '').join('; ');
        if (!song && !(dance && dance.title)) return;
        var label = (dance && dance.title) || 'Parent dance';
        parents.push(dance.format ? label + ' - ' + song + ' [' + dance.format + ']' : label + ' - ' + song);
      });
    } catch (e2) {}
  }
  var intro = sf_(detail, 'Introduction no music').toLowerCase() === 'yes' && !songLines_(sf_(detail, 'Introduction songs')).length
    ? ['No song for this introduction'] : songLines_(sf_(detail, 'Introduction songs'));
  var sections = [
    ['INTRODUCTIONS', intro],
    ["COUPLE'S FIRST DANCE", songLines_(sf_(detail, "Couple's first dance song")).map(function (line) {
      var format = sf_(detail, 'First dance format (live/DJ, full/shortened)');
      return format ? line + ' [' + format + ']' : line;
    })],
    ['TOASTS / SPEECHES', songLines_(sf_(detail, 'Toasts/speeches'))],
    ['PARENT DANCES', mode === 'No' ? [] : parents],
    ['RECEPTION MUSIC (POST DINNER)', [sf_(detail, 'Reception music notes')].concat(songLines_(sf_(detail, 'Reception music songs'))).filter(Boolean)],
    ['DJ NOTES', [sf_(detail, 'DJ music requests'), sf_(detail, 'Clean music edits')].filter(Boolean)],
    ['MUST PLAYS', (function () {
      try {
        var data = JSON.parse(sf_(detail, 'Open dancing songs') || '[]');
        if (Object.prototype.toString.call(data) !== '[object Array]') return [];
        return data.filter(function (song) { return song && song.mustPlay && song.title; }).map(function (song) {
          return song.artist ? song.title + ' - ' + song.artist + ' (must play)' : song.title + ' (must play)';
        });
      } catch (e3) { return []; }
    })()],
    ['OPEN DANCING', songLines_(sf_(detail, 'Open dancing songs')).slice(0, 24)],
    ['SLOW SONGS', [sf_(detail, 'Slow songs preference')].concat(songLines_(sf_(detail, 'Slow dance songs'))).filter(Boolean)],
    ['LAST SONG OF THE NIGHT', songLines_(sf_(detail, 'Last song of the night with guests'))],
    ['PRIVATE LAST DANCE', (function () {
      if (String(sf_(detail, 'Private last dance wanted')).toLowerCase() !== 'yes') return [];
      var lines = songLines_(sf_(detail, 'Private last dance'));
      var notes = sf_(detail, 'Private last dance notes');
      if (notes) lines.push(notes);
      return lines;
    })()],
    ['DO NOT PLAY', songLines_(sf_(detail, 'Do not play songs')).concat(songLines_(sf_(detail, 'Do-not-play list'))).slice(0, 20)]
  ];
  var skip = { INTRODUCTIONS: 1, 'DJ NOTES': 1, 'MUST PLAYS': 1, 'OPEN DANCING': 1, 'SLOW SONGS': 1, 'LAST SONG OF THE NIGHT': 1, 'PRIVATE LAST DANCE': 1, 'DO NOT PLAY': 1 };
  sections.forEach(function (section) {
    if (liveOnly_(detail) && skip[section[0]]) return;
    if (!section[1].length) return;
    nodes.push({ kind: 'heading', text: section[0] });
    section[1].forEach(function (line) { pushText_(nodes, 'bullet', line); });
  });
  return nodes;
}

function writeSheet_(doc, nodes, compact) {
  var body = doc.getBody();
  body.setMarginTop(compact ? 29 : 32);
  body.setMarginBottom(compact ? 29 : 32);
  body.setMarginLeft(compact ? 32 : 36);
  body.setMarginRight(compact ? 32 : 36);
  var count = body.getNumChildren();
  for (var i = count - 1; i >= 1; i--) body.removeChild(body.getChild(i));
  var first = body.getChild(0).asParagraph();
  first.clear();
  var usedFirst = false;
  nodes.forEach(function (node) {
    if (node.kind === 'table') { appendSheetTable_(body, node, compact); usedFirst = true; return; }
    if (node.kind === 'bullet') {
      var item = body.appendListItem(node.text || '');
      item.setGlyphType(DocumentApp.GlyphType.BULLET);
      styleRun_(item, compact ? 10.5 : 11, false, '#222222', 0, 2);
      usedFirst = true;
      return;
    }
    var paragraph = !usedFirst ? first : body.appendParagraph('');
    paragraph.setText(node.text || '');
    usedFirst = true;
    var size = node.kind === 'title' ? (compact ? 14 : 16) : node.kind === 'heading' ? (compact ? 11.5 : 13) : (compact ? 10.5 : 11);
    styleRun_(paragraph, size, node.kind === 'title' || node.kind === 'heading', node.kind === 'heading' ? '#4e5c41' : '#222222', node.kind === 'heading' ? (compact ? 8 : 12) : 0, node.kind === 'title' ? 6 : 2);
  });
  if (body.getNumChildren() > 1) {
    var opening = body.getChild(0);
    if (opening.getType() === DocumentApp.ElementType.PARAGRAPH && opening.asParagraph().getText() === '') body.removeChild(opening);
  }
}

function styleRun_(element, size, bold, color, before, after) {
  var text = element.editAsText();
  text.setFontFamily('Arial');
  text.setFontSize(size);
  text.setBold(!!bold);
  text.setForegroundColor(color);
  element.setSpacingBefore(before);
  element.setSpacingAfter(after);
}

function appendSheetTable_(body, node, compact) {
  if (!node.rows || !node.rows.length) return;
  var table = body.appendTable(node.rows);
  var size = compact ? 10 : 10.5;
  for (var r = 0; r < node.rows.length; r++) {
    for (var c = 0; c < node.rows[r].length; c++) {
      var cell = table.getCell(r, c);
      var header = !!node.header && r === 0;
      var label = !!node.labelColumn && c === 0;
      try {
        var text = cell.editAsText();
        if (text.getText()) {
          text.setFontFamily('Arial');
          text.setFontSize(size);
          text.setBold(header || label);
          text.setForegroundColor('#222222');
        }
      } catch (err) {}
      if (header) cell.setBackgroundColor('#f4f1ea');
    }
  }
}

/**
 * Live Song List "Send to Anders". No couple token.
 * eventDate arrives as YYYY-MM-DD or already as "Tuesday, June 1st, 2027".
 * Each song line is "1. Artist - Song title".
 */
function publicPlaylist_(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  var songs = Object.prototype.toString.call(body.songs) === '[object Array]' ? body.songs : [];
  var lines = [];
  var limit = Math.min(songs.length, 500);
  for (var i = 0; i < limit; i++) {
    var song = songs[i] || {};
    var artist = String(song.artist == null ? '' : song.artist).trim();
    var title = String(song.title == null ? '' : song.title).trim() || '(untitled)';
    lines.push((i + 1) + '. ' + (artist ? artist + ' - ' + title : title));
  }
  if (!lines.length) return { ok: false, error: 'no_songs' };

  function textOr_(value, fallback) {
    var text = value == null ? '' : String(value).trim();
    return text || fallback;
  }
  var name = textOr_(body.name, '(not provided)');
  var email = textOr_(body.email, '(not provided)');
  var rawDate = textOr_(body.eventDate, '');
  var eventDate = rawDate ? friendlyDate_(rawDate) : '(not provided)';
  if (!eventDate) eventDate = '(not provided)';
  var notes = textOr_(body.notes, '(none)');
  if (notes.length > 5000) notes = notes.substring(0, 5000);

  var message = [
    'Anders Hyatt Music — Client Playlist',
    '',
    'Name: ' + name,
    'Email: ' + email,
    'Event date: ' + eventDate,
    'Notes: ' + notes,
    '',
    'Songs (' + lines.length + '):'
  ].concat(lines).join('\n');

  var subject = name === '(not provided)' ? 'Playlist request' : 'Playlist request from ' + name;
  var mail = { to: NOTIFY_EMAIL, subject: subject, body: message };
  if (typeof body.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    mail.replyTo = body.email.trim();
  }
  MailApp.sendEmail(mail);
  return { ok: true };
}

function brochureOpenedStamp_() {
  return Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd HH:mm');
}

function brochurePreviewFlag_(value) {
  var text = String(value == null ? '' : value).trim().toLowerCase();
  return text === '1' || text === 'true' || text === 'yes' || value === true || value === 1;
}

/** Record the first couple open of a personal brochure. Later opens leave the stamp unchanged. */
function brochureOpened_(body) {
  body = body || {};
  if (brochurePreviewFlag_(body.preview) || brochurePreviewFlag_(body.admin)) {
    return { ok: true, skipped: true, reason: 'preview' };
  }
  var token = String(body.token || body.c || '').trim();
  if (!token) return { ok: false, error: 'invalid_token' };
  var couple = findCouple_(token);
  if (!couple) return { ok: false, error: 'invalid_token' };
  var sh = couplesSheet_();
  ensureHeaders_(sh, ['Brochure opened']);
  var headers = headerRow_(sh);
  var col = headers.indexOf('Brochure opened');
  if (col < 0) return { ok: false, error: 'missing_column' };
  var current = String(sh.getRange(couple.row, col + 1).getDisplayValue() || '').trim();
  if (current) return { ok: true, recorded: false, opened: current };
  var stamp = brochureOpenedStamp_();
  sh.getRange(couple.row, col + 1).setNumberFormat('@');
  sh.getRange(couple.row, col + 1).setValue(stamp);
  SpreadsheetApp.flush();
  try { pushCoupleToCache_(token); } catch (cacheErr) {}
  return { ok: true, recorded: true, opened: stamp };
}

/**
 * Public brochure prefill. Looks up Couples by token and returns only Basic details.
 * Never includes private notes, fees, or other internal Pipeline fields.
 */
function brochurePrefill_(token) {
  token = String(token == null ? '' : token).trim();
  if (!token) return { ok: false, error: 'invalid_token' };
  var couple = findCouple_(token);
  if (!couple) return { ok: false, error: 'invalid_token' };
  var snap = coupleLeadSnapshot_(token);
  if (!snap) return { ok: false, error: 'invalid_token' };

  var partner1 = String(snap.clientFullName || '').trim();
  var partner2 = String(snap.partnerFullName || snap.partnerName || '').trim();
  if (!partner1 || (!partner2 && snap.gigType === 'Wedding')) {
    var split = splitCoupleFullNames_(snap.names, partner2);
    if (!partner1) partner1 = split.client;
    if (!partner2) partner2 = split.partner;
  }

  var email = String(snap.clientEmail || '').trim();
  if (!email) {
    try {
      var lead = leadRowsByToken_()[norm_(token)];
      if (lead && lead.email) email = String(lead.email).trim();
    } catch (leadErr) {}
  }

  return {
    ok: true,
    prefill: {
      coupleNames: String(snap.names || '').trim(),
      partner1FullName: partner1,
      partner2FullName: partner2,
      email: email,
      eventDate: String(snap.date || '').trim(),
      venue: String(snap.venue || '').trim(),
      venueAddress: String(snap.venueAddress || '').trim(),
      guestCount: String(snap.guestCount || '').trim(),
      gigType: String(snap.gigType || 'Wedding').trim() || 'Wedding'
    }
  };
}

function brochureClean_(value, max) {
  var text = String(value == null ? '' : value).trim().slice(0, max || 200);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function brochurePut_(sh, headers, row, name, value) {
  var col = headers.indexOf(name);
  if (col < 0) return;
  sh.getRange(row, col + 1).setValue(value);
}

/** Current Pipeline stage, preferring the Lead tracking overlay when present. */
function brochureLeadStage_(token, coupleStage) {
  var stage = leadStage_(coupleStage);
  try {
    var lead = leadRowsByToken_()[norm_(token)];
    if (lead && lead.stage) stage = leadStage_(lead.stage);
  } catch (leadErr) {}
  return stage;
}

function brochureFeeBlank_(sh, row, col) {
  return !String(sh.getRange(row, col + 1).getDisplayValue() || '').trim();
}

function putBrochureFeeIfBlank_(sh, headers, row, name, amount) {
  if (amount === null || amount === undefined || !isFinite(amount)) return;
  var col = headers.indexOf(name);
  if (col < 0) return;
  if (!brochureFeeBlank_(sh, row, col)) return;
  sh.getRange(row, col + 1).setValue(Math.round(amount));
}

/**
 * Write Total fee / Retainer / Balance from the same amounts as the contract draft.
 * Blank cells only, so a later Pipeline edit stays put. Paid flags are left alone.
 * Balance due date is filled only when that column already exists and is blank;
 * /pay/ charges from Retainer and Balance, and the planner shows the due date when present.
 */
/** Photo booth line price from the same brochure/contract inputs: base + overtime, or booth-only total. */
function brochurePhotoBoothAmount_(input) {
  input = input || {};
  var boothOnly = String(input.packageId || '') === 'booth' || /photo booth only/i.test(String(input.packageName || ''));
  if (boothOnly) {
    var total = contractNum_(input.estimateTotal != null && input.estimateTotal !== '' ? input.estimateTotal : input.totalAmount);
    if (total !== null && total > 0) return total;
    var boothOnlyPrice = contractNum_(input.photoBoothPrice);
    return boothOnlyPrice !== null && boothOnlyPrice > 0 ? boothOnlyPrice : null;
  }
  if (!(input.photoBooth === true || input.photoBooth === 'true' || input.photoBooth === 'Yes' || input.photoBooth === 'yes')) return null;
  var base = contractNum_(input.photoBoothPrice);
  if (base === null && contractNum_(input.pbAmount) !== null) return contractNum_(input.pbAmount);
  if (base === null) return null;
  var extra = (input.photoBoothExtraHour === true || input.photoBoothExtraHour === 'true')
    ? (contractNum_(input.photoBoothExtraHourPrice) || 0)
    : 0;
  var amount = base + extra;
  if (contractNum_(input.pbAmount) !== null) amount = contractNum_(input.pbAmount);
  return amount > 0 ? amount : null;
}

function applyContractPaymentFields_(sh, row, input) {
  input = input || {};
  ensureHeaders_(sh, ['Total fee', 'Retainer', 'Balance', 'Photo booth price']);
  var headers = headerRow_(sh);
  var amounts = contractPaymentAmounts_(input);
  putBrochureFeeIfBlank_(sh, headers, row, 'Total fee', amounts.total);
  putBrochureFeeIfBlank_(sh, headers, row, 'Retainer', amounts.retainer);
  putBrochureFeeIfBlank_(sh, headers, row, 'Balance', amounts.balance);
  putBrochureFeeIfBlank_(sh, headers, row, 'Photo booth price', brochurePhotoBoothAmount_(input));

  var dueCol = headers.indexOf('Balance due date');
  if (dueCol < 0 || !brochureFeeBlank_(sh, row, dueCol)) return;
  var eventIso = contractIso_(input.eventDate);
  var eventType = contractText_(input.eventType);
  if (!eventType) {
    var typeCol = headers.indexOf('Event Type');
    if (typeCol >= 0) eventType = String(sh.getRange(row, typeCol + 1).getDisplayValue() || '').trim();
    if (!eventType) {
      var gigCol = headers.indexOf('Gig type');
      if (gigCol >= 0) eventType = String(sh.getRange(row, gigCol + 1).getDisplayValue() || '').trim();
    }
  }
  var due = contractText_(input.finalBalanceDueDate) || contractDefaultBalanceDue_(eventIso, eventType);
  if (!due) return;
  sh.getRange(row, dueCol + 1).setNumberFormat('@');
  sh.getRange(row, dueCol + 1).setValue(due);
}

/** Find the Couples row for a contract draft and copy its payment amounts onto blank fee cells. */
function applyContractPaymentFieldsForDraft_(input, plan) {
  input = input || {};
  if (input.lookup === false) return;
  var couple = null;
  var token = String(input.token || '').trim();
  if (token) couple = findCouple_(token);
  if (!couple && plan && plan.names && plan.eventIso) {
    couple = findCoupleByNameAndDate_(plan.names, plan.eventIso);
  }
  if (!couple) return;
  var payload = {};
  for (var k in input) if (Object.prototype.hasOwnProperty.call(input, k)) payload[k] = input[k];
  if (!payload.eventType && plan && plan.eventType) payload.eventType = plan.eventType;
  if (!payload.eventDate && plan && plan.eventIso) payload.eventDate = plan.eventIso;
  applyContractPaymentFields_(couple.sheet, couple.row, payload);
  pushCoupleToCache_(couple.token);
}

/** Save the couple's brochure comments. Prefer a Brochure note column; otherwise append to More info. */
function saveBrochureNote_(sh, headers, row, notes) {
  var text = brochureClean_(notes, 5000);
  if (!text) return;
  headers = headers || headerRow_(sh);
  var noteCol = headers.indexOf('Brochure note');
  if (noteCol < 0) {
    ensureHeaders_(sh, ['Brochure note']);
    headers = headerRow_(sh);
    noteCol = headers.indexOf('Brochure note');
  }
  if (noteCol >= 0) {
    var existing = String(sh.getRange(row, noteCol + 1).getDisplayValue() || '').trim();
    if (!existing) {
      sh.getRange(row, noteCol + 1).setValue(text);
      return;
    }
    if (existing.indexOf(text) === -1) sh.getRange(row, noteCol + 1).setValue(existing + '\n' + text);
    return;
  }
  var moreCol = headers.indexOf('More info');
  if (moreCol < 0) return;
  var more = String(sh.getRange(row, moreCol + 1).getDisplayValue() || '').trim();
  if (!more) sh.getRange(row, moreCol + 1).setValue(text);
  else if (more.indexOf(text) === -1) sh.getRange(row, moreCol + 1).setValue(more + '\n' + text);
}

/**
 * After a tokenized brochure submit, copy edited Basic details onto the Couples row
 * and advance Inquiry / Follow up / Brochure sent cards to Brochure submitted.
 */
function applyBrochurePipeline_(body) {
  var token = String(body && body.token || '').trim();
  if (!token) return;
  var couple = findCouple_(token);
  if (!couple) return;

  var sh = couplesSheet_();
  ensureHeaders_(sh, ['Client email', 'Client full name', 'Partner full name', 'Partner name', 'Stage date', 'Venue Address', 'Guest Count', 'Total fee', 'Retainer', 'Balance', 'Photo booth price']);
  var headers = headerRow_(sh);
  var row = couple.row;

  var email = brochureClean_(body.email, 200);
  if (email) {
    brochurePut_(sh, headers, row, 'Client email', email);
    brochurePut_(sh, headers, row, 'Email', email);
  }

  var dateStr = String(body.eventDate || '').trim();
  if (/^(\d{4})-(\d{2})-(\d{2})$/.test(dateStr)) {
    var dateCol = headers.indexOf('Event Date');
    if (dateCol >= 0) {
      sh.getRange(row, dateCol + 1).setNumberFormat('@');
      sh.getRange(row, dateCol + 1).setValue(dateStr);
    }
  }

  if (body.venue != null && String(body.venue).trim()) {
    brochurePut_(sh, headers, row, 'Venue', brochureClean_(body.venue, 300));
  }
  if (body.venueAddress != null && String(body.venueAddress).trim()) {
    brochurePut_(sh, headers, row, 'Venue Address', brochureClean_(body.venueAddress, 500));
  }

  var guests = body.estimatedGuestCount != null ? body.estimatedGuestCount : body.guestCount;
  if (guests != null && String(guests).trim() && headers.indexOf('Guest Count') >= 0) {
    var guestCol = headers.indexOf('Guest Count');
    sh.getRange(row, guestCol + 1).setNumberFormat('@');
    sh.getRange(row, guestCol + 1).setValue(brochureClean_(guests, 50));
  }

  var names = brochureClean_(body.coupleNames, 200);
  if (names) brochurePut_(sh, headers, row, 'Couple Names', names);

  var partner1 = brochureClean_(body.clientFullName || body.partner1FullName, 200);
  var partner2 = brochureClean_(body.client2FullName || body.partner2FullName || body.partnerFullName, 200);
  if (partner1) brochurePut_(sh, headers, row, 'Client full name', partner1);
  if (partner2) {
    brochurePut_(sh, headers, row, 'Partner full name', partner2);
    brochurePut_(sh, headers, row, 'Partner name', partner2);
  }

  applyContractPaymentFields_(sh, row, body);
  headers = headerRow_(sh);
  saveBrochureNote_(sh, headers, row, body && body.notes);
  headers = headerRow_(sh);

  // Use the Couples stage, not the Lead tracking overlay. Brochure submit writes
  // Lead tracking first so Pipeline does not wait on the queued work.
  var stage = leadStage_(couple.bookingStatus);
  if (stage === 'Inquiry' || stage === 'Follow up' || stage === 'Brochure sent' || !String(couple.bookingStatus || '').trim()) {
    brochurePut_(sh, headers, row, 'Booking status', 'Brochure submitted');
    var stageDateCol = headers.indexOf('Stage date');
    if (stageDateCol >= 0) {
      sh.getRange(row, stageDateCol + 1).setNumberFormat('@');
      sh.getRange(row, stageDateCol + 1).setValue(todayIso_());
    }
  }

  try { syncLeadFromCouple_(token); }
  catch (leadErr) {
    Logger.log('applyBrochurePipeline_: Lead tracking update failed: ' + (leadErr && leadErr.message ? leadErr.message : leadErr));
  }
  pushCoupleToCache_(token);
}

/**
 * Brochure submit: move the matching Lead tracking row to Brochure submitted
 * in the same HTTP request. Match the row the same way other stage syncs do
 * (Pipeline token, then contact name + event date). A Lead tracking write
 * error is logged and does not fail the submit.
 */
function markBrochureSubmittedOnLeadTracking_(body) {
  var token = String(body && body.token || '').trim();
  if (!token) return;
  var couple = null;
  try { couple = findCouple_(token); } catch (coupleErr) { couple = null; }
  var names = couple && couple.names ? couple.names : String(body && body.coupleNames || '').trim();
  var date = couple && couple.date ? couple.date : String(body && body.eventDate || '').trim();
  var coupleStage = couple ? leadStage_(couple.bookingStatus) : '';
  var overlay = '';
  try {
    var lead = leadRowsByToken_()[norm_(token)];
    if (lead && lead.stage) overlay = leadStage_(lead.stage);
  } catch (overlayErr) {}
  var stage = overlay || coupleStage;
  if (stage && stage !== 'Inquiry' && stage !== 'Follow up' && stage !== 'Brochure sent' && stage !== 'Brochure submitted') return;

  if (couple && (coupleStage === 'Inquiry' || coupleStage === 'Follow up' || coupleStage === 'Brochure sent' || !String(couple.bookingStatus || '').trim())) {
    var csh = couplesSheet_();
    var cheaders = headerRow_(csh);
    brochurePut_(csh, cheaders, couple.row, 'Booking status', 'Brochure submitted');
    var coupleStageDateCol = cheaders.indexOf('Stage date');
    if (coupleStageDateCol >= 0) {
      csh.getRange(couple.row, coupleStageDateCol + 1).setNumberFormat('@');
      csh.getRange(couple.row, coupleStageDateCol + 1).setValue(todayIso_());
    }
  }

  var sh = leadSheet_();
  var headers = ensureLeadHeaders_(sh);
  var row = findLeadRow_(sh, headers, token, names, date);
  if (!row && couple) {
    var snapshot = coupleLeadSnapshot_(token);
    if (snapshot) row = appendLeadRow_(sh, headers, snapshot, 'Brochure submitted');
  }
  if (!row) return;
  putLeadCell_(sh, headers, row, 'Stage', 'Brochure submitted');
  putLeadCell_(sh, headers, row, 'Stage date', todayIso_());
  putLeadCell_(sh, headers, row, 'Pipeline token', token);
  try { SpreadsheetApp.flush(); } catch (flushErr) {}
}

/**
 * Package builder (/brochure/) "Send my selections".
 * Emails the couple's package, add-ons, estimate, timeline answers and notes to NOTIFY_EMAIL,
 * with Reply-To set to the couple's email so Anders can reply directly.
 * Does not email the couple. Anders reviews the unsent Gmail reply draft and sends it himself.
 * If body.token matches a Couples row, Basic details and the Pipeline stage are updated.
 * eventDate arrives as YYYY-MM-DD. Prices arrive as numbers.
 *
 * The HTTP request validates, queues the payload, and returns immediately.
 * processBrochureQueue_ then runs the contract draft, Anders's notification email,
 * the unsent Gmail reply draft, and Pipeline sync.
 */

var BROCHURE_QUEUE_PREFIX = 'BROCHURE_QUEUE_';
var BROCHURE_QUEUE_MAX_BYTES = 9000;
var BROCHURE_DAY_MINUTES = 1440;
var BROCHURE_BOOTH_INCLUDED_HOURS = 4;
var BROCHURE_BOOTH_OVERTIME_RATE = 250;
var BROCHURE_OVERTIME_MAX_HOURS = 1;

function brochureClockMinutes_(value) {
  var text = String(value == null ? '' : value).trim();
  if (!text) return null;
  var label = clockText_(text);
  if (!label) {
    var normalized = plannerTime_(text);
    label = clockText_(String(normalized || '').trim());
  }
  if (!label) return null;
  var match = /^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/.exec(label);
  if (!match) return null;
  var hour = Number(match[1]);
  var minute = Number(match[2]);
  var suffix = match[3].toUpperCase();
  if (suffix === 'AM') hour = hour === 12 ? 0 : hour;
  else hour = hour === 12 ? 12 : hour + 12;
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function brochureSpanMinutes_(startMin, endMin) {
  if (startMin == null || endMin == null) return null;
  var mins = endMin - startMin;
  if (mins <= 0) mins += BROCHURE_DAY_MINUTES;
  return mins;
}

function brochureOffsetMinutes_(originMin, valueMin) {
  if (originMin == null || valueMin == null) return null;
  var mins = valueMin - originMin;
  if (mins < 0) mins += BROCHURE_DAY_MINUTES;
  return mins;
}

function brochureNearestWindowOffset_(musicStart, musicEnd, value) {
  var span = brochureSpanMinutes_(musicStart, musicEnd);
  var off = brochureOffsetMinutes_(musicStart, value);
  if (span == null || off == null) return null;
  if (off <= span) return off;
  var backToStart = (musicStart - value + BROCHURE_DAY_MINUTES) % BROCHURE_DAY_MINUTES;
  var endMin = (musicStart + span) % BROCHURE_DAY_MINUTES;
  var forwardFromEnd = (value - endMin + BROCHURE_DAY_MINUTES) % BROCHURE_DAY_MINUTES;
  return backToStart <= forwardFromEnd ? 0 : span;
}

function brochureMinutesLabel_(mins) {
  var t = ((mins % BROCHURE_DAY_MINUTES) + BROCHURE_DAY_MINUTES) % BROCHURE_DAY_MINUTES;
  return timeLabel_(Math.floor(t / 60), t % 60);
}

function brochureBoothOvertimeHours_(hours) {
  if (!hours || hours <= BROCHURE_BOOTH_INCLUDED_HOURS + 0.001) return 0;
  var overMin = Math.round((hours - BROCHURE_BOOTH_INCLUDED_HOURS) * 60);
  return Math.min(Math.ceil(overMin / 30) * 0.5, BROCHURE_OVERTIME_MAX_HOURS);
}

function brochureRetainerFor_(total) {
  if (!(total > 0)) return 0;
  if (total <= 2500) return 1000;
  if (total <= 3500) return 1500;
  if (total <= 4250) return 1500;
  if (total <= 5000) return 2000;
  return Math.round(total * 0.4 / 500) * 500;
}

/**
 * Keep photo booth times inside the music window. Missing or unreadable times
 * are left alone so older brochure submissions still process. Out-of-window
 * booth times are clamped, and booth overtime follows the resulting hours.
 */
function brochureApplyBoothWindow_(body) {
  if (!body || typeof body !== 'object') return body;
  if (!(body.photoBooth === true || body.photoBooth === 'true')) return body;
  var timeline = body.timeline;
  if (!timeline || typeof timeline !== 'object') return body;

  var musicStart = brochureClockMinutes_(timeline.musicStart);
  var musicEnd = brochureClockMinutes_(timeline.musicEnd);
  var boothStart = brochureClockMinutes_(timeline.photoBoothStart);
  var boothEnd = brochureClockMinutes_(timeline.photoBoothEnd);
  if (musicStart == null || musicEnd == null || boothStart == null || boothEnd == null) return body;

  var span = brochureSpanMinutes_(musicStart, musicEnd);
  var startOff = brochureNearestWindowOffset_(musicStart, musicEnd, boothStart);
  var endOff = brochureNearestWindowOffset_(musicStart, musicEnd, boothEnd);
  var nextStartOff = Math.max(0, Math.min(startOff, Math.max(0, span - 30)));
  var nextEndOff = Math.max(0, Math.min(endOff, span));
  if (nextEndOff <= nextStartOff) nextEndOff = Math.min(span, nextStartOff + 30);
  if (nextEndOff <= nextStartOff) return body;

  var nextStart = (musicStart + nextStartOff) % BROCHURE_DAY_MINUTES;
  var nextEnd = (musicStart + nextEndOff) % BROCHURE_DAY_MINUTES;
  var changed = nextStart !== boothStart || nextEnd !== boothEnd;
  timeline.photoBoothStart = brochureMinutesLabel_(nextStart);
  timeline.photoBoothEnd = brochureMinutesLabel_(nextEnd);
  if (!changed) return body;

  var hours = brochureSpanMinutes_(nextStart, nextEnd) / 60;
  var extraHours = brochureBoothOvertimeHours_(hours);
  var prevExtraPrice = Number(body.photoBoothExtraHourPrice);
  if (!isFinite(prevExtraPrice)) prevExtraPrice = 0;
  var nextExtraPrice = extraHours * BROCHURE_BOOTH_OVERTIME_RATE;
  body.photoBoothExtraHours = extraHours;
  body.photoBoothExtraHour = extraHours > 0;
  body.photoBoothExtraHourPrice = nextExtraPrice;
  var total = Number(body.estimateTotal);
  if (isFinite(total)) {
    body.estimateTotal = total - prevExtraPrice + nextExtraPrice;
    if (body.retainer != null && body.retainer !== '') body.retainer = brochureRetainerFor_(body.estimateTotal);
  }
  return body;
}

function brochureSelection_(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  var email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { ok: false, error: 'invalid_email' };
  brochureApplyBoothWindow_(body);

  try { markBrochureSubmittedOnLeadTracking_(body); }
  catch (leadErr) {
    try { Logger.log('brochureSelection_: Lead tracking update failed: ' + (leadErr && leadErr.message ? leadErr.message : leadErr)); } catch (ignoreLead) {}
  }

  var queuedKey = '';
  try {
    queuedKey = enqueueBrochureSelection_(body);
    if (queuedKey) {
      try {
        scheduleBrochureQueueTrigger_();
        return { ok: true, queued: true };
      } catch (trigErr) {
        try { PropertiesService.getScriptProperties().deleteProperty(queuedKey); } catch (delErr) {}
        throw trigErr;
      }
    }
  } catch (queueErr) {
    try { Logger.log('brochureSelection_: queue failed, running synchronously: ' + (queueErr && queueErr.message ? queueErr.message : queueErr)); } catch (ignore) {}
  }
  return runBrochureSelectionWork_(body);
}

function brochureQueueBytes_(text) {
  return Utilities.newBlob(String(text || '')).getBytes().length;
}

function brochureQueueJson_(body) {
  var copy = {};
  for (var k in body) if (Object.prototype.hasOwnProperty.call(body, k)) copy[k] = body[k];
  var json = JSON.stringify(copy);
  if (brochureQueueBytes_(json) <= BROCHURE_QUEUE_MAX_BYTES) return json;

  function trimField_(field) {
    var text = copy[field] == null ? '' : String(copy[field]);
    while (text.length && brochureQueueBytes_(JSON.stringify(copy)) > BROCHURE_QUEUE_MAX_BYTES) {
      var over = brochureQueueBytes_(JSON.stringify(copy)) - BROCHURE_QUEUE_MAX_BYTES;
      var cut = Math.max(1, Math.min(text.length, over + 24));
      text = text.substring(0, text.length - cut);
      copy[field] = text;
    }
  }
  trimField_('summaryText');
  if (brochureQueueBytes_(JSON.stringify(copy)) > BROCHURE_QUEUE_MAX_BYTES) trimField_('notes');
  json = JSON.stringify(copy);
  if (brochureQueueBytes_(json) > BROCHURE_QUEUE_MAX_BYTES) return '';
  return json;
}

function enqueueBrochureSelection_(body) {
  var json = brochureQueueJson_(body);
  if (!json) return '';
  var key = BROCHURE_QUEUE_PREFIX + new Date().getTime() + '_' + Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty(key, json);
  return key;
}

function brochureQueueTriggerExists_() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'processBrochureQueue_') return true;
  }
  return false;
}

function scheduleBrochureQueueTrigger_() {
  if (brochureQueueTriggerExists_()) return;
  ScriptApp.newTrigger('processBrochureQueue_').timeBased().after(1000).create();
}

function deleteBrochureQueueTriggers_() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'processBrochureQueue_') ScriptApp.deleteTrigger(triggers[i]);
  }
}

function brochureQueueKeys_(props) {
  var all = props.getProperties();
  var keys = [];
  for (var k in all) {
    if (Object.prototype.hasOwnProperty.call(all, k) && k.indexOf(BROCHURE_QUEUE_PREFIX) === 0) keys.push(k);
  }
  keys.sort();
  return keys;
}

function processBrochureQueue_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    try { scheduleBrochureQueueTrigger_(); } catch (busyErr) {
      Logger.log('processBrochureQueue_: could not reschedule after lock timeout: ' + (busyErr && busyErr.message ? busyErr.message : busyErr));
    }
    return;
  }
  try {
    deleteBrochureQueueTriggers_();
    var props = PropertiesService.getScriptProperties();
    var keys = brochureQueueKeys_(props);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var raw = props.getProperty(key);
      props.deleteProperty(key);
      if (!raw) continue;
      try {
        runBrochureSelectionWork_(JSON.parse(raw));
      } catch (workErr) {
        Logger.log('processBrochureQueue_: work failed for ' + key + ': ' + (workErr && workErr.message ? workErr.message : workErr));
      }
    }
    var leftover = brochureQueueKeys_(props);
    if (leftover.length) {
      try { scheduleBrochureQueueTrigger_(); }
      catch (againErr) {
        Logger.log('processBrochureQueue_: leftover queue could not be rescheduled: ' + (againErr && againErr.message ? againErr.message : againErr));
        for (var j = 0; j < leftover.length; j++) {
          var leftKey = leftover[j];
          var leftRaw = props.getProperty(leftKey);
          props.deleteProperty(leftKey);
          if (!leftRaw) continue;
          try { runBrochureSelectionWork_(JSON.parse(leftRaw)); }
          catch (leftErr) {
            Logger.log('processBrochureQueue_: leftover work failed for ' + leftKey + ': ' + (leftErr && leftErr.message ? leftErr.message : leftErr));
          }
        }
      }
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * Brochure submit work: Anders's notification email, an automatic draft contract,
 * and an unsent Gmail reply draft for the couple. The contract link, template,
 * "Still to fill" list, and Gmail draft link are appended ONLY to Anders's
 * notification email. No automatic email is sent to the couple.
 * Draft creation is wrapped in try/catch so Anders's email still sends if Drive/Docs
 * or Gmail fails. The Gmail reply is a draft only and is never sent automatically.
 */
function runBrochureSelectionWork_(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'bad_request' };
  var email = typeof body.email === 'string' ? body.email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { ok: false, error: 'invalid_email' };
  brochureApplyBoothWindow_(body);

  function textOr_(value, fallback, max) {
    var text = value == null ? '' : String(value).trim();
    if (max && text.length > max) text = text.substring(0, max);
    return text || fallback;
  }
  function money_(value) {
    var n = Number(value);
    if (value == null || value === '' || !isFinite(n)) return '';
    return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function yes_(value) { return value === true || value === 'true'; }
  // Overtime is automatic from the entered times, in 30-minute steps (0.5 or 1). Older submissions without hours get no label.
  function hoursLabel_(value) {
    var n = Number(value);
    if (!isFinite(n) || n <= 0) return '';
    if (n === 0.5) return ' (30 min)';
    return ' (' + n + (n === 1 ? ' hour' : ' hours') + ')';
  }
  function withPrice_(label, price) {
    var m = money_(price);
    return label + (m ? ' - ' + m : '');
  }
  var name = textOr_(body.coupleNames, '', 200);
  var rawDate = textOr_(body.eventDate, '', 40);
  var eventDate = rawDate ? friendlyDate_(rawDate) : '';
  var venue = textOr_(body.venue, '', 300);
  var packageName = textOr_(body.packageName, '(no package selected)', 200);

  var timeline = body.timeline;
  var musicStart = '', musicEnd = '', boothStart = '', boothEnd = '', timelineText = '';
  if (timeline && typeof timeline === 'object') {
    musicStart = textOr_(timeline.musicStart, '', 40);
    musicEnd = textOr_(timeline.musicEnd, '', 40);
    if (yes_(body.photoBooth)) {
      boothStart = textOr_(timeline.photoBoothStart, '', 40);
      boothEnd = textOr_(timeline.photoBoothEnd, '', 40);
    }
  } else {
    timelineText = textOr_(timeline, '', 1000);
  }
  var notes = textOr_(body.notes, '(none)', 5000);
  var summary = textOr_(body.summaryText, '', 10000);
  var pageUrl = textOr_(body.pageUrl, '', 2000);

  // ---------- 1) Notification to Anders ----------
  var lines = [
    'Anders Hyatt Music - Package Builder Selections',
    '',
    'Names: ' + (name || '(not provided)'),
    'Email: ' + email,
    'Wedding date: ' + (eventDate || '(not provided)')
  ];
  if (venue) lines.push('Venue: ' + venue);

  lines.push('', 'Selections:');
  lines.push('Package: ' + withPrice_(packageName, body.packagePrice));
  if (yes_(body.musicExtraHour)) lines.push('Add-on: ' + withPrice_('Music overtime' + hoursLabel_(body.musicExtraHours), body.musicExtraHourPrice));
  if (yes_(body.photoBooth)) lines.push('Add-on: ' + withPrice_('Photo Booth', body.photoBoothPrice));
  if (yes_(body.photoBooth) && yes_(body.photoBoothExtraHour)) lines.push('Add-on: ' + withPrice_('Photo Booth overtime' + hoursLabel_(body.photoBoothExtraHours), body.photoBoothExtraHourPrice));
  var total = money_(body.estimateTotal), retainer = money_(body.retainer);
  lines.push('', 'Estimated total: ' + (total || '(not provided)'));
  lines.push('Retainer to hold the date: ' + (retainer || '(not provided)'));

  lines.push('', 'Timeline:');
  if (timelineText) {
    lines.push(timelineText);
  } else {
    lines.push('Music start time: ' + (musicStart || '(not provided)'));
    lines.push('Music end time: ' + (musicEnd || '(not provided)'));
    if (boothStart) lines.push('Photo booth start time: ' + boothStart);
    if (boothEnd) lines.push('Photo booth end time: ' + boothEnd);
  }
  lines.push('', 'Notes:', notes);
  if (summary) lines.push('', '----------', "Couple's summary as shown on the page:", '', summary);
  if (pageUrl) lines.push('', 'Sent from: ' + pageUrl);

  // ---------- 1a) Auto-draft the contract (never blocks Anders's email) ----------
  var draftLines = [];
  try {
    var draftInput = {};
    for (var dk in body) if (Object.prototype.hasOwnProperty.call(body, dk)) draftInput[dk] = body[dk];
    draftInput.email = email;
    var contractDraft = generateContractDraft_(draftInput);
    draftLines = contractDraftEmailLines_(contractDraft, null);
  } catch (draftErr) {
    try { draftLines = contractDraftEmailLines_(null, draftErr); }
    catch (noteErr) { draftLines = ['', '----------', 'Draft contract: could not be created automatically.']; }
  }
  lines = lines.concat(draftLines);

  // ---------- 1b) Unsent Gmail reply draft for the couple (never blocks Anders's email) ----------
  try {
    var gmailSubject = brochureSelectionDraftSubject_(eventDate);
    var gmailBody = brochureSelectionDraftBody_(body, name);
    var gmailHtml = brochureSelectionDraftHtmlBody_(body, name);
    var gmailDraft = createBrochureSelectionReplyDraft_(email, gmailSubject, gmailBody, gmailHtml, {
      token: String(body.token || '').trim(),
      names: brochureDraftNames_(body, name)
    });
    lines = lines.concat(brochureGmailDraftEmailLines_(gmailDraft));
  } catch (gmailErr) {
    try { Logger.log('brochureSelection_: Gmail draft failed: ' + (gmailErr && gmailErr.message ? gmailErr.message : gmailErr)); } catch (ignoreGmail) {}
    lines = lines.concat(['', '----------', 'Gmail reply draft: could not be created automatically.']);
  }

  var subject = 'Package selections' + (name ? ' from ' + name : '') + (eventDate ? ' (' + eventDate + ')' : '');
  var mail = { to: NOTIFY_EMAIL, subject: subject, body: lines.join('\n'), replyTo: email };
  MailApp.sendEmail(mail);

  // No automatic email to the couple. Anders sends the Gmail reply draft himself.
  try { applyBrochurePipeline_(body); }
  catch (pipeErr) {
    Logger.log('brochureSelection_: Pipeline update failed: ' + (pipeErr && pipeErr.message ? pipeErr.message : pipeErr));
  }
  return { ok: true };
}

function brochureSelectionDraftSubject_(eventDate) {
  var date = String(eventDate || '').trim();
  return date ? 'Your contract for ' + date : 'Your Anders Hyatt Music contract';
}

var BROCHURE_CONSULTATION_CALL_URL = 'https://calendar.app.google/BjbJd19PsrgPRLuj7';
var BROCHURE_CONSULTATION_CALL_LINE = 'If you\'d like to chat through any details, either before or after booking, you can schedule a consultation call here: ' + BROCHURE_CONSULTATION_CALL_URL;

function brochureDraftNames_(body, coupleNames) {
  var names = String(coupleNames || '').trim();
  if (!names && body) {
    var partner1 = String(body.clientFullName || body.partner1FullName || '').trim();
    var partner2 = String(body.client2FullName || body.partner2FullName || body.partnerFullName || '').trim();
    names = partner1 && partner2 ? partner1 + ' & ' + partner2 : (partner1 || partner2);
  }
  return names;
}

function brochureDraftGreeting_(body, coupleNames) {
  var firsts = coupleFirstNames_(brochureDraftNames_(body, coupleNames));
  return firsts ? 'Hi ' + firsts + ',' : 'Hi there,';
}

function brochureSelectionDraftLines_(body, coupleNames) {
  var lines = [
    brochureDraftGreeting_(body, coupleNames),
    '',
    'Thank you for sending over your selections! I\'ve reviewed everything and I\'m sending your proposal over separately via Google Docs for e-signature.',
    '',
    'Once the contract is signed and the first payment is in, your date is officially locked in. If there\'s anything you\'d like to discuss, just let me know.',
    '',
    BROCHURE_CONSULTATION_CALL_LINE,
    '',
    'I look forward to hearing from you!',
    '',
    'Best,',
    'Anders'
  ];
  return lines;
}

function brochureSelectionDraftBody_(body, coupleNames) {
  return withClientEmailSignatureText_(brochureSelectionDraftLines_(body, coupleNames).join('\n'));
}

function brochureSelectionDraftHtmlBody_(body, coupleNames) {
  var consultHtml = 'If you\'d like to chat through any details, either before or after booking, you can <a href="' + BROCHURE_CONSULTATION_CALL_URL + '">schedule a consultation call here</a>.';
  var html = brochureSelectionDraftLines_(body, coupleNames).map(function (line) {
    if (line === BROCHURE_CONSULTATION_CALL_LINE) return consultHtml;
    return digestEscape_(line);
  }).join('<br>');
  return withClientEmailSignatureHtml_(html);
}

function brochureGmailDraftEmailLines_(draft) {
  var lines = ['', '----------', 'Gmail reply draft'];
  if (draft && draft.created && draft.url) {
    lines.push('Open draft: ' + draft.url);
    if (draft.threaded) lines.push('This draft is in the couple\'s existing Gmail conversation.');
    else lines.push('No existing conversation was found, so this is a new draft.');
    lines.push('Review the draft, then send it when you are ready. It is not sent automatically.');
    return lines;
  }
  lines.push('Could not create the Gmail reply draft automatically.');
  if (draft && draft.url) lines.push('Compose: ' + draft.url);
  lines.push('Automatic draft creation is off until authorizeGmailDrafts is run once in Apps Script.');
  return lines;
}

function brochureThreadInvolvesCouple_(thread, email) {
  var emails = [String(email || '').trim().toLowerCase()].filter(Boolean);
  if (!emails.length || !thread) return false;
  var messages = thread.getMessages();
  for (var m = 0; m < messages.length; m++) {
    var msg = messages[m];
    if (messageFromCouple_(msg, emails) || messageToCouple_(msg, emails)) return true;
  }
  return false;
}

function lastNonDraftGmailMessage_(thread) {
  if (!thread) return null;
  var messages = thread.getMessages();
  for (var i = messages.length - 1; i >= 0; i--) {
    try {
      if (!messages[i].isDraft()) return messages[i];
    } catch (err) {}
  }
  return null;
}

/**
 * Most recent Gmail conversation with this couple in the last 90 days.
 * Self-notifications sent only to NOTIFY_EMAIL are ignored because To/Cc/From
 * must include the couple.
 */
function brochureMessageIsDraft_(msg) {
  try { return msg.isDraft() === true; } catch (err) { return false; }
}

function brochureMessageText_(msg) {
  var parts = [];
  try { parts.push(String(msg.getSubject() || '')); } catch (subjectErr) {}
  try { parts.push(String(msg.getPlainBody() || '')); } catch (plainErr) {}
  return parts.join('\n');
}

/**
 * True when a thread is inquiry or brochure correspondence: an inquiry reply subject
 * ("Music for your wedding on ..."), a brochure/contract subject, or a body with the
 * brochure link or the inquiry/brochure reply wording. Drafts are ignored so an
 * earlier misplaced draft cannot make an unrelated thread look genuine.
 */
function brochureThreadIsInquiryOrBrochure_(thread) {
  if (!thread) return false;
  var messages = thread.getMessages();
  for (var i = 0; i < messages.length; i++) {
    var msg = messages[i];
    if (brochureMessageIsDraft_(msg)) continue;
    var subject = '';
    try { subject = String(msg.getSubject() || ''); } catch (subjectErr) {}
    if (/\bmusic for your\b/i.test(subject) || /\bbrochure\b/i.test(subject) || /\byour contract for\b/i.test(subject)) return true;
    var text = brochureMessageText_(msg);
    if (/andershyattmusic\.com\/brochure/i.test(text)) return true;
    if (/thank you for contacting me about music/i.test(text)) return true;
    if (/here'?s your brochure/i.test(text)) return true;
    if (/thank you for sending over your selections/i.test(text)) return true;
  }
  return false;
}

function brochureNameParts_(names) {
  return String(names || '').split(/\s*(?:&|\band\b|\+)\s*/i)
    .map(function (part) { return String(part || '').trim(); })
    .filter(function (part) { return part; });
}

function brochureTextHasWord_(text, word) {
  var w = String(word || '').trim().toLowerCase();
  if (w.length < 2) return false;
  var escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^a-z0-9])' + escaped + '([^a-z0-9]|$)', 'i').test(String(text || ''));
}

/**
 * True when the thread belongs to this couple, not just this email address.
 * Test couples share Anders's own Gmail address, so the address alone is not enough.
 * Matches the couple's Pipeline token (brochure/planner/pay link) or their names:
 * every partner's first name, or a partner's full name.
 */
function brochureThreadBelongsToCouple_(thread, hints) {
  hints = hints || {};
  if (!thread) return false;
  var token = String(hints.token || '').trim().toLowerCase();
  var parts = brochureNameParts_(hints.names);
  var text = '';
  var messages = thread.getMessages();
  for (var i = 0; i < messages.length; i++) {
    if (brochureMessageIsDraft_(messages[i])) continue;
    text += '\n' + brochureMessageText_(messages[i]);
  }
  var lower = text.toLowerCase();
  if (token && lower.indexOf(token) >= 0) return true;
  if (!parts.length) return false;
  if (parts.length >= 2) {
    var allFirst = parts.every(function (part) { return brochureTextHasWord_(lower, firstNameOf_(part)); });
    if (allFirst) return true;
  }
  var flat = lower.replace(/\s+/g, ' ');
  for (var p = 0; p < parts.length; p++) {
    var full = parts[p].toLowerCase().replace(/\s+/g, ' ');
    if (full.indexOf(' ') > 0 && flat.indexOf(full) >= 0) return true;
  }
  if (parts.length === 1) return brochureTextHasWord_(lower, firstNameOf_(parts[0]));
  return false;
}

/**
 * Most recent Gmail conversation that is this couple's inquiry or brochure thread
 * in the last 90 days. A thread must involve the couple's email, look like inquiry
 * or brochure correspondence, and mention this couple (token or names). Otherwise
 * null, so the caller starts a standalone draft instead of replying on an
 * unrelated thread (for example a non-client email sent to the same address).
 * Self-notifications sent only to NOTIFY_EMAIL are ignored because To/Cc/From
 * must include the couple.
 */
function findCoupleGmailThread_(email, hints) {
  var want = String(email || '').trim().replace(/"/g, '');
  if (!want) return null;
  var threads = GmailApp.search('(to:"' + want + '" OR from:"' + want + '") newer_than:90d', 0, 20);
  for (var i = 0; i < threads.length; i++) {
    if (!brochureThreadInvolvesCouple_(threads[i], want)) continue;
    if (!brochureThreadIsInquiryOrBrochure_(threads[i])) continue;
    if (!brochureThreadBelongsToCouple_(threads[i], hints)) continue;
    return threads[i];
  }
  return null;
}

function gmailDraftOpenUrl_(draft) {
  var draftMessageId = draft.getMessage().getId();
  return 'https://mail.google.com/mail/u/0/#drafts?compose=' + encodeURIComponent(draftMessageId);
}

function brochureCoupleDraftEmails_(email, hints) {
  hints = hints || {};
  var raw = [String(email || '').trim(), String(hints.partnerEmail || '').trim()];
  var token = String(hints.token || '').trim();
  if (token) {
    try {
      var couple = findCouple_(token);
      if (couple) {
        var fields = coupleRowFields_(couple.sheet, couple.row);
        raw.push(fields.txt('Client email'), fields.txt('Email'), fields.txt('Partner email'));
      }
    } catch (lookupErr) {}
  }
  return coupleClientEmails_({ clientEmail: raw.filter(Boolean).join(', ') });
}

function lastCoupleGmailMessage_(thread, emails) {
  if (!thread) return null;
  var messages = [];
  try { messages = thread.getMessages() || []; } catch (err) { return null; }
  for (var i = messages.length - 1; i >= 0; i--) {
    try { if (messages[i].isDraft && messages[i].isDraft()) continue; } catch (draftErr) {}
    if (messageFromCouple_(messages[i], emails)) return messages[i];
  }
  return null;
}

/**
 * Creates a Gmail draft reply for the couple. Never sends.
 * Threads onto the couple's conversation, replies to their latest message when
 * one exists, and always addresses To the couple. Anders is never in To or Cc.
 */
function createBrochureSelectionReplyDraft_(email, subject, draftBody, htmlBody, hints) {
  try {
    var recipients = brochureCoupleDraftEmails_(email, hints);
    var to = recipients.length ? recipients.join(', ') : String(email || '').trim();
    var thread = null;
    try { thread = findCoupleGmailThread_(email, hints); }
    catch (searchErr) {
      Logger.log('brochureSelection_: Gmail thread search failed: ' + (searchErr && searchErr.message ? searchErr.message : searchErr));
    }
    var draft;
    var threaded = false;
    var options = htmlBody ? { htmlBody: htmlBody } : null;
    if (thread) {
      var coupleMessage = lastCoupleGmailMessage_(thread, recipients.length ? recipients : [String(email || '').trim().toLowerCase()]);
      if (coupleMessage && typeof coupleMessage.createDraftReply === 'function') {
        draft = options ? coupleMessage.createDraftReply(draftBody, options) : coupleMessage.createDraftReply(draftBody);
      } else {
        var last = lastNonDraftGmailMessage_(thread);
        var emails = recipients.length ? recipients : [String(email || '').trim().toLowerCase()];
        if (last && messageFromCouple_(last, emails)) draft = options ? thread.createDraftReply(draftBody, options) : thread.createDraftReply(draftBody);
        else draft = options ? thread.createDraftReplyAll(draftBody, options) : thread.createDraftReplyAll(draftBody);
      }
      threaded = true;
      draft = addressCoupleDraft_(draft, to, subject, draftBody, htmlBody);
    } else {
      draft = options ? GmailApp.createDraft(to, subject, draftBody, options) : GmailApp.createDraft(to, subject, draftBody);
    }
    return {
      created: true,
      threaded: threaded,
      url: gmailDraftOpenUrl_(draft)
    };
  } catch (err) {
    Logger.log('brochureSelection_: Gmail draft failed: ' + (err && err.message ? err.message : err));
    return {
      created: false,
      threaded: false,
      url: inquiryComposeUrl_(email, subject, draftBody)
    };
  }
}

/* ==========================================================================
 * AHM contract autofill (draft contracts for Google Docs eSignature)
 *
 * Append this block to Code.gs. It relies on existing globals:
 *   NOTIFY_EMAIL, SPREADSHEET_ID, COUPLES_SHEET
 * and on DriveApp / DocumentApp (already used by makeClientDoc_).
 *
 * Entry points
 *   generateContractDraft_(input)  - on demand. Accepts a brochure-shaped object
 *                                    (coupleNames, email, eventDate, packageName, ...)
 *                                    plus optional overrides (see contractValues_).
 *   testContractDraftSample()      - run from the Apps Script editor; creates the
 *                                    SAMPLE Smith & Jones draft in Bookings.
 *   runBrochureSelectionWork_(body) - auto-drafts on /brochure/ submit (queued from brochureSelection_).
 *
 * This block does not email or share anything with clients. The draft contract
 * link goes into Anders's notification email. The unsent Gmail reply draft
 * created by runBrochureSelectionWork_ tells the couple the proposal will
 * arrive separately via Google Docs for e-signature.
 * ========================================================================== */

var CONTRACT_BOOKINGS_FOLDER_ID = '1pkTa09tUzbtjgZKnnFmGMsLapeDsng-p';
var CONTRACT_BOOKING_SUBFOLDERS = ['Contract', 'Correspondence', 'Invoices & Payments', 'Timeline & Song Requests'];
var CONTRACT_TEMPLATES = {
  liveDj: { id: '1dTQsQq9dmkuB8z2gsdGf0Jic3EgrtHSOst3-Rs5MIRc', name: 'Live & DJ - AHM contract (clean)' },
  liveOnly: { id: '1iXTUzdYGQECsZzLe0uTQT5Z9TTrR80oj9SVMRzIHbZc', name: 'Live Music Only - AHM contract (clean)' },
  djOnly: { id: '1_M-MrnV5HqZvazx1i7XbzMOmX-kj31i16RB7cgGFdLo', name: 'DJ Only - AHM contract (clean)' },
  boothOnly: { id: '1Aoylq205BVG5JcmfrLSVwDS3t4bW3PtSY4P_Qdo17b0', name: 'Photo booth only - AHM contract (clean)' }
};
// Brochure package IDs and the exact packageName the /brochure/ page posts.
var CONTRACT_PACKAGES = {
  ben: { template: 'liveDj', name: 'Full Wedding Package: Guitar & Violin Duo',
    description: 'Live music and DJ services for up to 6 hours with Anders and Ben. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Duo Music', liveDescription: 'Anders sings lead and plays guitar, and Ben adds violin and backup vocals.' },
  angella: { template: 'liveDj', name: 'Full Wedding Package: Guitar & Percussion Duo',
    description: 'Live music and DJ services for up to 6 hours with Anders and Angella. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Duo Music', liveDescription: 'Anders sings lead and plays guitar, and Angella adds light percussion and vocals, mostly harmonies with a few leads.' },
  trio: { template: 'liveDj', name: 'Full Wedding Package: Trio (Guitar, Violin & Percussion)',
    description: 'Live music and DJ services for up to 6 hours with Anders, Ben and Angella. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Trio Music', liveDescription: 'Anders sings lead and plays guitar, Ben adds violin and backup vocals, and Angella adds light percussion and vocals, mostly harmonies with a few leads.' },
  solo: { template: 'liveDj', name: 'Full Wedding Package: Solo Guitar & Vocals',
    description: 'Live music and DJ services for up to 6 hours with Anders. You decide how the day is split between live sets and DJ sets.',
    liveTitle: 'Live Solo Music', liveDescription: 'Anders on vocals and guitar.' },
  live: { template: 'liveOnly', name: 'Live Music Only: Ceremony & Cocktail Hour' },
  dj: { template: 'djOnly', name: 'DJ Only: DJ & Emcee' },
  booth: { template: 'boothOnly', name: 'Photo Booth Only' }
};
var CONTRACT_PB_HEADING = 'OPTIONAL ADD-ON: PHOTO BOOTH';
var CONTRACT_PB_LAST_PREFIX = 'Photo Booth Failure.';
var CONTRACT_JOINT_CLIENTS_HEADING = 'Joint Clients and Authorized Signatures';
var CONTRACT_JOINT_CLIENTS_BODY_PREFIX = 'When two individuals are identified as Clients';
var CONTRACT_FILLED_COLOR = '#000000';

/* ---------- proposal cover page ---------- */

var PROPOSAL_NAVY = '#243746';
var PROPOSAL_BODY = '#3a3a3a';
var PROPOSAL_INDENT = 18;

function contractWeekdayLongDate_(iso) {
  if (!contractValidIso_(iso)) return '';
  var p = iso.split('-');
  var dt = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12));
  return Utilities.formatDate(dt, 'America/New_York', 'EEEE, MMMM d, yyyy');
}

// "Stella of New Hope" + "South Main Street, New Hope, PA, USA" -> "Stella of New Hope, New Hope, PA".
function contractVenueShort_(name, address) {
  name = contractText_(name);
  var parts = contractText_(address).split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s; });
  if (parts.length && /^(usa|united states|us)$/i.test(parts[parts.length - 1])) parts.pop();
  var city = '', state = '';
  if (parts.length >= 2 && /^[A-Za-z]{2}$/.test(parts[parts.length - 1])) {
    state = parts.pop().toUpperCase();
    city = parts.pop();
  }
  if (!name) return [city, state].filter(function (s) { return s; }).join(', ') || contractText_(address);
  if (!city) return name;
  var tail = city + (state ? ', ' + state : '');
  if (name.toLowerCase().indexOf(city.toLowerCase()) !== -1) return state && name.toLowerCase().indexOf(state.toLowerCase()) === -1 ? name + ', ' + state : name;
  return name + ', ' + tail;
}

function contractProposalTitle_(templateKey, eventType, isWedding) {
  if (templateKey === 'boothOnly') return 'Photo Booth Proposal';
  if (isWedding) return 'Wedding Music Proposal';
  var type = contractText_(eventType);
  if (/^corporate/i.test(type)) return 'Corporate Event Music Proposal';
  if (/party/i.test(type)) return 'Party Music Proposal';
  return type ? type + ' Music Proposal' : 'Event Music Proposal';
}

function contractProposalTiming_(plan, values) {
  var booth = plan.photoBooth && values.PB_START_TIME && values.PB_END_TIME
    ? 'Photo Booth ' + values.PB_START_TIME + ' \u2013 ' + values.PB_END_TIME : '';
  if (plan.templateKey === 'boothOnly') return booth || (values.PB_START_TIME || values.PB_END_TIME ? 'Photo Booth ' + [values.PB_START_TIME, values.PB_END_TIME].filter(String).join(' \u2013 ') : '');
  var music = values.START_TIME && values.END_TIME ? 'Music ' + values.START_TIME + ' \u2013 ' + values.END_TIME : '';
  return [music, booth].filter(String).join('  \u00b7  ');
}

function contractOvertimeLabel_(hours) {
  var n = contractNum_(hours);
  if (n === null || n <= 0) n = 1;
  if (n === 0.5) return '30 Minutes';
  if (n === 1) return '1 Hour';
  return n + ' Hours';
}

// Package header + included services for the cover. Each entry: { kind, text }.
function contractProposalServices_(plan, input, values) {
  var key = plan.templateKey;
  var wedding = plan.isWedding;
  var items = [];
  var dash = function (name) { return contractText_(name).replace(/:\s*/, ' \u2014 '); };
  var overtime = contractYes_(input.musicExtraHour);
  var overtimeTitle = contractOvertimeLabel_(input.musicExtraHours) + ' of Music Overtime';
  var endTime = key === 'boothOnly' ? values.PB_END_TIME : values.END_TIME;
  var overtimeDesc = 'A little extra time to keep the music going' + (endTime ? ', with your ' + (key === 'boothOnly' ? 'Photo Booth' : 'music') + ' running until ' + endTime : '') + '.';
  var pbHours = values.PB_HOURS || '4';
  var boothItem = {
    title: pbHours + '-Hour Photo Booth',
    desc: 'Photo booth fun for your guests' + (values.PB_START_TIME && values.PB_END_TIME ? ' from ' + values.PB_START_TIME + ' to ' + values.PB_END_TIME : '') + ', with an onsite attendant included.'
  };
  var dj = { title: 'DJ & Emcee Services', desc: wedding
    ? 'Your DJ and emcee keep the celebration moving and the day flowing, from the ceremony to the last dance.'
    : 'Your DJ and emcee keep the party moving and the night flowing, from the first song to the last dance.' };
  var sound = { title: 'Sound System', desc: 'A professional sound system sized to your space and guest count, so everyone hears clearly all day.' };
  var lights = { title: 'Dance Floor Lighting', desc: '5\u20139 uplights around the dance floor to set the mood. Included, so use them or skip them as you like.' };
  var liveSolo = { title: 'Live Solo Music', desc: 'Anders on vocals and guitar.' };
  var subs = [];

  if (key === 'liveDj') {
    var pkg = CONTRACT_PACKAGES[plan.packageId] || {};
    items.push({ kind: 'header', text: dash(pkg.name || 'Full Wedding Package') });
    items.push({ kind: 'desc', text: contractText_(pkg.description) || (wedding
      ? 'Live music and DJ services for up to 6 hours. You decide how the day is split between live sets and DJ sets.'
      : 'Live music and DJ services for your event. You decide how the night is split between live sets and DJ sets.') });
    if (pkg.liveTitle && pkg.liveDescription) {
      subs.push({ title: pkg.liveTitle, desc: pkg.liveDescription });
    }
    subs.push(dj, sound, lights);
  } else if (key === 'liveOnly') {
    items.push({ kind: 'header', text: wedding ? 'Live Music Only \u2014 Ceremony & Cocktail Hour' : 'Live Music Only' });
    items.push({ kind: 'desc', text: wedding
      ? 'Up to 2 hours of live guitar and vocals with Anders, usually covering pre-ceremony, ceremony, and cocktail hour.'
      : 'Up to 2 hours of live guitar and vocals with Anders to set the tone for your event.' });
    subs.push(liveSolo, sound);
  } else if (key === 'djOnly') {
    items.push({ kind: 'header', text: 'DJ Only \u2014 DJ & Emcee' });
    items.push({ kind: 'desc', text: 'DJ and emcee services for up to 6 hours, with the Sound System, wireless mics, and dance floor lighting included.' });
    subs.push(dj, sound, lights);
  } else {
    items.push({ kind: 'header', text: 'Photo Booth' + (pbHours ? ' \u2014 Up to ' + pbHours + ' Hours' : '') });
    items.push({ kind: 'desc', text: 'A handcrafted, open-air photo booth that gives your guests a fun, easy way to capture the night, with prints plus instant digital sharing.' });
    subs.push({ title: 'Photo Booth Attendant', desc: 'A friendly attendant runs the booth' + (values.PB_START_TIME && values.PB_END_TIME ? ' from ' + values.PB_START_TIME + ' to ' + values.PB_END_TIME : '') + ', so your guests can jump right in.' });
    subs.push({ title: 'Prints & Digital Sharing', desc: 'Prints for your guests every session, plus instant digital sharing.' });
    subs.push({ title: 'Setup & Breakdown', desc: 'Delivery, setup, and breakdown are included, along with your choice of backdrop.' });
  }
  if (overtime) subs.push({ title: overtimeTitle, desc: overtimeDesc });
  if (key !== 'boothOnly' && plan.photoBooth) subs.push(boothItem);
  subs.forEach(function (s) {
    items.push({ kind: 'sub', text: s.title });
    items.push({ kind: 'subdesc', text: s.desc });
  });
  return items;
}

// Replaces the {{PROPOSAL_SERVICES}} marker paragraph with the formatted services block.
function contractFillProposalServices_(body, items) {
  for (var i = 0; i < body.getNumChildren(); i++) {
    var child = body.getChild(i);
    if (child.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    if (child.asParagraph().getText().trim() !== '{{PROPOSAL_SERVICES}}') continue;
    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var p = body.insertParagraph(i + j, item.text);
      var t = p.editAsText();
      var last = item.text.length - 1;
      t.setFontFamily('Arial');
      p.setSpacingBefore(0).setSpacingAfter(1).setLineSpacing(1);
      p.setIndentStart(0).setIndentFirstLine(0);
      if (item.kind === 'header') {
        t.setBold(0, last, true).setFontSize(0, last, 12).setForegroundColor(0, last, PROPOSAL_NAVY);
        p.setSpacingBefore(2).setSpacingAfter(0).setLineSpacing(1);
      } else if (item.kind === 'desc') {
        t.setBold(0, last, false).setFontSize(0, last, 9.5).setForegroundColor(0, last, PROPOSAL_BODY);
      } else if (item.kind === 'sub') {
        t.setBold(0, last, true).setFontSize(0, last, 9.5).setForegroundColor(0, last, PROPOSAL_NAVY);
        p.setIndentStart(PROPOSAL_INDENT).setIndentFirstLine(PROPOSAL_INDENT).setSpacingBefore(1).setSpacingAfter(0).setLineSpacing(1);
      } else {
        t.setBold(0, last, false).setFontSize(0, last, 9.5).setForegroundColor(0, last, PROPOSAL_BODY);
        p.setIndentStart(PROPOSAL_INDENT).setIndentFirstLine(PROPOSAL_INDENT);
      }
    }
    body.removeChild(child);
    return items.length;
  }
  return 0;
}

function contractParagraphPlain_(p) {
  try { return String(p.getText() || ''); } catch (e) { return ''; }
}

function contractSetCoverFontSize_(p, size) {
  try {
    var t = p.editAsText();
    if (!t || !t.setFontSize) return;
    var text = contractParagraphPlain_(p);
    if (!text) {
      t.setFontSize(size);
      return;
    }
    t.setFontSize(0, text.length - 1, size);
  } catch (e) {}
}

function contractCoverTableText_(table) {
  try { return String(table.getText() || ''); } catch (e) {}
  var parts = [];
  for (var r = 0; r < table.getNumRows(); r++) {
    var row = table.getRow(r);
    for (var c = 0; c < row.getNumCells(); c++) parts.push(row.getCell(c).getText());
  }
  return parts.join('\n');
}

// Page 1 ends at the contract letterhead. Keep that table and everything after it untouched.
function contractIsContractStartTable_(child) {
  if (!child || child.getType() !== DocumentApp.ElementType.TABLE) return false;
  var text = contractCoverTableText_(child.asTable());
  return text.indexOf('CLIENT SERVICE AGREEMENT') !== -1 || text.indexOf('PHOTO BOOTH AGREEMENT') !== -1;
}

function contractSetCoverSpacing_(p, before, after, line) {
  try {
    if (before != null && p.setSpacingBefore) p.setSpacingBefore(before);
    if (after != null && p.setSpacingAfter) p.setSpacingAfter(after);
    if (line != null && p.setLineSpacing) p.setLineSpacing(line);
  } catch (e) {}
}

function contractTightenCoverParagraph_(p, kind) {
  var text = contractParagraphPlain_(p).trim();
  if (/Proposal$/.test(text)) {
    contractSetCoverSpacing_(p, 12, 2, 1);
    return;
  }
  contractSetCoverSpacing_(p, 0, 0, 1);
  if (!text) {
    contractSetCoverFontSize_(p, 4);
    return;
  }
  if (kind === 'lock') {
    contractSetCoverSpacing_(p, 2, 0, 1);
    contractSetCoverFontSize_(p, 9.5);
    return;
  }
  if (text === 'Your Music & Services' || text === 'Investment & Payment Schedule') {
    contractSetCoverSpacing_(p, 3, 1, 1);
    return;
  }
  if (text.indexOf('Prepared for ') === 0) {
    contractSetCoverSpacing_(p, 0, 2, 1);
    return;
  }
}

function contractTightenCoverCell_(cell, padY) {
  try {
    var top = cell.getPaddingTop();
    var bottom = cell.getPaddingBottom();
    if (top == null || top > padY) cell.setPaddingTop(padY);
    if (bottom == null || bottom > padY) cell.setPaddingBottom(padY);
  } catch (e) {}
  for (var i = 0; i < cell.getNumChildren(); i++) {
    var child = cell.getChild(i);
    if (child.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    var p = child.asParagraph();
    contractSetCoverSpacing_(p, 0, 0, 1);
  }
}

function contractTightenCoverTable_(table) {
  var text = contractCoverTableText_(table);
  var banner = table.getNumRows() === 1 && table.getRow(0).getNumCells() === 1 && text.indexOf('ANDERS HYATT MUSIC') !== -1;
  if (banner) return;
  var padY = banner ? 8 : 2.5;
  for (var r = 0; r < table.getNumRows(); r++) {
    var row = table.getRow(r);
    for (var c = 0; c < row.getNumCells(); c++) contractTightenCoverCell_(row.getCell(c), padY);
  }
}

/**
 * Tightens Page 1 of a generated proposal so the longest Live & DJ + photo booth
 * cover, including a wrapping remaining-balance row, stays above the page break.
 * Only the copied draft is changed; master templates keep their original spacing.
 */
function contractTightenProposalCover_(body) {
  var n = body.getNumChildren();
  for (var i = 0; i < n; i++) {
    var child = body.getChild(i);
    if (contractIsContractStartTable_(child)) break;
    if (child.getType() === DocumentApp.ElementType.PARAGRAPH) {
      var p = child.asParagraph();
      var lock = contractParagraphPlain_(p).indexOf('To lock in your date') === 0;
      contractTightenCoverParagraph_(p, lock ? 'lock' : '');
      if (lock) break;
    } else if (child.getType() === DocumentApp.ElementType.TABLE) {
      contractTightenCoverTable_(child.asTable());
    }
  }
}

var CONTRACT_BODY_COLOR = '#262626';

/* ---------- small helpers ---------- */

function contractText_(value, max) {
  var text = value == null ? '' : String(value).trim();
  if (max && text.length > max) text = text.substring(0, max);
  return text;
}

function contractYes_(value) { return value === true || value === 'true' || value === 'yes' || value === 'Yes'; }

function contractNum_(value) {
  if (value == null || value === '') return null;
  var n = Number(String(value).replace(/[$,\s]/g, ''));
  return isFinite(n) ? n : null;
}

/** Same total / retainer / remaining balance that contractValues_ puts on the draft. */
function contractPaymentAmounts_(input) {
  input = input || {};
  var total = contractNum_(input.estimateTotal != null && input.estimateTotal !== '' ? input.estimateTotal : input.totalAmount);
  var retainer = contractNum_(input.retainer != null && input.retainer !== '' ? input.retainer : input.retainerAmount);
  var balance = contractNum_(input.balanceAmount);
  if (balance === null && total !== null && retainer !== null) balance = total - retainer;
  return { total: total, retainer: retainer, balance: balance };
}

// 4000 -> "4,000"; 5750.5 -> "5,750.50". Never includes "$" (templates already print it).
function contractAmount_(value) {
  var n = contractNum_(value);
  if (n === null) return '';
  var neg = n < 0;
  n = Math.abs(n);
  var whole = Math.floor(n + 1e-9);
  var cents = Math.round((n - whole) * 100);
  if (cents === 100) { whole += 1; cents = 0; }
  var s = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (cents) s += '.' + (cents < 10 ? '0' : '') + cents;
  return (neg ? '-' : '') + s;
}

function contractPad2_(n) { return (n < 10 ? '0' : '') + n; }

function contractTodayIso_() {
  return Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd');
}

// Accepts YYYY-MM-DD (or a Date). Returns YYYY-MM-DD or ''.
function contractIso_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, 'America/New_York', 'yyyy-MM-dd');
  var s = contractText_(value);
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return m[1] + '-' + contractPad2_(Number(m[2])) + '-' + contractPad2_(Number(m[3]));
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return m[3] + '-' + contractPad2_(Number(m[1])) + '-' + contractPad2_(Number(m[2]));
  return '';
}

function contractDaysInMonth_(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

// True for a real calendar day in YYYY-MM-DD form.
function contractValidIso_(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  var p = iso.split('-');
  var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
  return m >= 1 && m <= 12 && d >= 1 && d <= contractDaysInMonth_(y, m);
}

// Adds months, clamping the day (May 31 - 1 month -> Apr 30; Mar 31 -> Feb 28/29).
function contractAddMonths_(iso, months) {
  var p = iso.split('-');
  var y = Number(p[0]), m = Number(p[1]) - 1 + months, d = Number(p[2]);
  y += Math.floor(m / 12);
  m = ((m % 12) + 12) % 12;
  d = Math.min(d, contractDaysInMonth_(y, m + 1));
  return y + '-' + contractPad2_(m + 1) + '-' + contractPad2_(d);
}

// Adds calendar days in UTC so the result stays on YYYY-MM-DD.
function contractAddDays_(iso, days) {
  var p = iso.split('-');
  var dt = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + days));
  return dt.getUTCFullYear() + '-' + contractPad2_(dt.getUTCMonth() + 1) + '-' + contractPad2_(dt.getUTCDate());
}

// Default final balance due: weddings (and unspecified type) -> 1 month prior;
// parties, corporate events, and other non-wedding types -> 14 days prior.
// If that normal date is today or already past, use 2 weeks before the event.
// If 2 weeks before is also today or past, the balance is due upon signing.
// Returns '' when the event date is missing or not a real calendar day.
function contractDefaultBalanceDue_(eventIso, eventType, todayIso) {
  if (!contractValidIso_(eventIso)) return '';
  var type = contractText_(eventType) || 'Wedding';
  var today = contractValidIso_(todayIso) ? todayIso : contractTodayIso_();
  var wedding = /^wedding/i.test(type);
  var normal = wedding ? contractAddMonths_(eventIso, -1) : contractAddDays_(eventIso, -14);
  if (normal > today) return normal;
  var twoWeeks = contractAddDays_(eventIso, -14);
  if (twoWeeks > today) return twoWeeks;
  return 'Upon signing';
}

function contractBalanceDuePhrase_(balanceDue, eventIso, eventType, isWedding) {
  var due = contractText_(balanceDue);
  if (!due) return '';
  if (/^upon signing$/i.test(due)) return 'Upon signing';
  var iso = contractIso_(due);
  var long = contractLongDate_(due);
  if (!iso || !contractValidIso_(eventIso)) return long;
  var weddingNormal = contractAddMonths_(eventIso, -1);
  var twoWeeks = contractAddDays_(eventIso, -14);
  if (isWedding && iso === weddingNormal) return long + ', 1 month before your wedding';
  if (iso === twoWeeks) return long + (isWedding ? ', 2 weeks before your wedding' : ', 2 weeks before your event');
  return long;
}

// "2027-06-12" -> "June 12, 2027". Other text (e.g. "Upon signing") passes through.
function contractLongDate_(value) {
  var iso = contractIso_(value);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(contractText_(value)) && !(value instanceof Date)) return contractText_(value);
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var p = iso.split('-');
  return months[Number(p[1]) - 1] + ' ' + Number(p[2]) + ', ' + p[0];
}

function contractNormName_(s) {
  return contractText_(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
}

function contractSafeFileName_(s) {
  return contractText_(s).replace(/[\\\/:*?"<>|]/g, '').replace(/\s+/g, ' ');
}

function contractPackageId_(input) {
  var id = contractText_(input.packageId).toLowerCase();
  if (id && CONTRACT_PACKAGES[id]) return id;
  var name = contractNormName_(input.packageName);
  if (!name) return '';
  for (var key in CONTRACT_PACKAGES) {
    if (contractNormName_(CONTRACT_PACKAGES[key].name) === name) return key;
  }
  if (/photo ?booth only/.test(name)) return 'booth';
  if (/live music only/.test(name)) return 'live';
  if (/^dj only/.test(name)) return 'dj';
  if (/violin duo/.test(name)) return 'ben';
  if (/percussion duo/.test(name)) return 'angella';
  if (/trio/.test(name)) return 'trio';
  if (/solo/.test(name)) return 'solo';
  return '';
}

/* ---------- client names ---------- */

// Splits a couple value such as "Jane Smith & Alex Jones", "Jane and Alex" or
// "Sara + Neal" into two people. Returns [name1, name2] only when it clearly
// names exactly two people, otherwise null.
function contractSplitCoupleNames_(value) {
  var s = contractText_(value, 200).replace(/\s+/g, ' ');
  if (!s) return null;
  var parts = s.split(/\s*(?:&|\+|\band\b)\s*/i).map(function (p) { return p.trim(); }).filter(function (p) { return p; });
  if (parts.length !== 2) return null;
  if (!/[A-Za-z]/.test(parts[0]) || !/[A-Za-z]/.test(parts[1])) return null;
  return parts;
}

// Works out Client 1 and Client 2.
// The brochure's two name fields (clientFullName / client2FullName) win. If only
// one of them is given, or neither, coupleNames ("Client1 & Client2") is split
// when it clearly names two people.
// Returns { client1, client2, source: 'explicit' | 'split' | 'single' }.
function contractClientNames_(input, names) {
  var c1 = contractText_(input.clientFullName, 200);
  var c2 = contractText_(input.client2FullName, 200);
  var couple = contractSplitCoupleNames_(names);
  if (c1 && c2) return { client1: c1, client2: c2, source: 'explicit' };
  if (c1 && !c2) {
    var sp1 = contractSplitCoupleNames_(c1);
    if (sp1) return { client1: sp1[0], client2: sp1[1], source: 'split' };
    if (couple && couple[0].toLowerCase() === c1.toLowerCase()) return { client1: c1, client2: couple[1], source: 'split' };
    return { client1: c1, client2: '', source: 'single' };
  }
  if (!c1 && c2) {
    if (couple && couple[1].toLowerCase() === c2.toLowerCase()) return { client1: couple[0], client2: c2, source: 'split' };
    return { client1: names, client2: c2, source: 'explicit' };
  }
  if (couple) return { client1: couple[0], client2: couple[1], source: 'split' };
  return { client1: names, client2: '', source: 'single' };
}

/* ---------- read-only lookup of known venue / phone details ---------- */

// Looks in the planner Couples sheet (by client email, else by couple names) for
// Venue, Venue Address, Guest Count, Event Type and Client phone. Never writes.
// Any error returns {} so a draft is still created.
function contractLookupKnownDetails_(email, names, eventIso) {
  var out = {};
  try {
    var sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(COUPLES_SHEET);
    if (!sheet || sheet.getLastRow() < 2) return out;
    var values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getDisplayValues();
    var headers = values[0].map(function (h) { return contractText_(h); });
    var col = function (h) { return headers.indexOf(h); };
    var iNames = col('Couple Names'), iDate = col('Event Date'), iVenue = col('Venue'), iAddr = col('Venue Address'),
      iGuests = col('Guest Count'), iType = col('Event Type'), iEmail = col('Client email'), iPhone = col('Client phone'),
      iClientFull = col('Client full name'), iPartnerFull = col('Partner full name');
    var wantEmail = contractText_(email).toLowerCase();
    var wantNames = contractNormName_(names);
    var matches = [];
    for (var r = 1; r < values.length; r++) {
      var row = values[r];
      var rowEmail = iEmail >= 0 ? contractText_(row[iEmail]).toLowerCase() : '';
      var rowNames = iNames >= 0 ? contractNormName_(row[iNames]) : '';
      var byEmail = wantEmail && rowEmail && rowEmail === wantEmail;
      var byNames = wantNames && rowNames && rowNames === wantNames;
      if (byEmail || byNames) matches.push(row);
    }
    if (matches.length > 1 && eventIso && iDate >= 0) {
      var sameDate = matches.filter(function (row) { return contractIso_(row[iDate]) === eventIso; });
      if (sameDate.length) matches = sameDate;
    }
    if (matches.length !== 1) return out;
    var hit = matches[0];
    var pick = function (i) { return i >= 0 ? contractText_(hit[i]) : ''; };
    out.venueName = pick(iVenue);
    out.venueAddress = pick(iAddr);
    out.guestCount = pick(iGuests);
    out.eventType = pick(iType);
    out.clientPhone = pick(iPhone);
    out.clientFullName = pick(iClientFull);
    out.partnerFullName = pick(iPartnerFull);
  } catch (err) {
    Logger.log('contractLookupKnownDetails_: ' + (err && err.message ? err.message : err));
  }
  return out;
}

/* ---------- build every token value ---------- */

function contractValues_(input, options) {
  input = input || {};
  options = options || {};
  var pkgId = contractPackageId_(input);
  if (!pkgId) throw new Error('Unknown package: ' + contractText_(input.packageName || input.packageId));
  var pkg = CONTRACT_PACKAGES[pkgId];
  var templateKey = pkg.template;
  var boothOnly = templateKey === 'boothOnly';

  var names = contractText_(input.coupleNames || input.clientFullName, 200);
  var email = contractText_(input.email || input.clientEmail, 254);
  var eventIso = contractIso_(input.eventDate);
  var bookedIso = contractIso_(input.bookingDate) || contractTodayIso_();

  var known = options.lookup === false ? {} : contractLookupKnownDetails_(email, names, eventIso);
  // Couple Names may be first names only. Contract drafts use the stored full names.
  if (!contractText_(input.clientFullName, 200) && known.clientFullName) input.clientFullName = known.clientFullName;
  if (!contractText_(input.client2FullName, 200) && known.partnerFullName) input.client2FullName = known.partnerFullName;
  if (known.clientFullName && known.partnerFullName) names = known.clientFullName + ' & ' + known.partnerFullName;
  else if (known.clientFullName && !contractText_(input.coupleNames, 200)) names = known.clientFullName;

  var eventType = contractText_(input.eventType) || contractText_(known.eventType) || 'Wedding';
  var isWedding = /^wedding/i.test(eventType);

  var timeline = input.timeline && typeof input.timeline === 'object' ? input.timeline : {};
  var photoBooth = boothOnly || contractYes_(input.photoBooth);

  // Photo booth hours: 4 base + overtime (0.5 or 1). Booth-only may pass pbHours.
  var pbExtra = contractYes_(input.photoBoothExtraHour) ? (contractNum_(input.photoBoothExtraHours) || 1) : 0;
  var pbHoursNum = contractNum_(input.pbHours);
  if (pbHoursNum === null) pbHoursNum = 4 + pbExtra;
  var pbHours = String(pbHoursNum);

  var pbAmount = '';
  if (!boothOnly && photoBooth) {
    var base = contractNum_(input.photoBoothPrice);
    if (base !== null) pbAmount = contractAmount_(base + (contractYes_(input.photoBoothExtraHour) ? (contractNum_(input.photoBoothExtraHourPrice) || 0) : 0));
    if (contractNum_(input.pbAmount) !== null) pbAmount = contractAmount_(input.pbAmount);
  }

  var amounts = contractPaymentAmounts_(input);
  var total = amounts.total;
  var retainer = amounts.retainer;
  var balance = amounts.balance;

  // Final balance due: an explicit input wins. Otherwise weddings (and an
  // unspecified event type, which defaults to Wedding) are due one month before
  // the event; parties, corporate events, and other non-wedding types are due
  // 14 days before. Short-notice drafts use 2 weeks before, then Upon signing.
  // Missing or unparseable event dates leave the placeholder.
  var balanceDue = contractText_(input.finalBalanceDueDate);
  if (!balanceDue) balanceDue = contractDefaultBalanceDue_(eventIso, eventType);

  var setup = contractNum_(input.setupMinutes);
  var strike = contractNum_(input.strikeMinutes);
  if (setup === null) setup = isWedding ? 120 : 60;
  if (strike === null) strike = 30;

  var explicitClient2 = contractText_(input.client2FullName, 200);
  var clients = contractClientNames_(input, names);
  // Non-weddings keep the earlier behavior: Client 2 only when given explicitly.
  var client2 = isWedding ? clients.client2 : explicitClient2;
  var pbStart = contractText_(timeline.photoBoothStart || input.photoBoothStart || (boothOnly ? input.startTime : ''), 40);
  var pbEnd = contractText_(timeline.photoBoothEnd || input.photoBoothEnd || (boothOnly ? input.endTime : ''), 40);

  var values = {
    AGREEMENT_DATE: contractLongDate_(contractIso_(input.agreementDate) || bookedIso),
    PROJECT_NAME: contractText_(input.projectName) || (names ? names + ' ' + eventType : ''),
    EVENT_TYPE: eventType,
    EVENT_DATE: eventIso ? contractLongDate_(eventIso) : '',
    START_TIME: contractText_(timeline.musicStart || input.musicStart || input.startTime, 40),
    END_TIME: contractText_(timeline.musicEnd || input.musicEnd || input.endTime, 40),
    TOTAL_AMOUNT: total === null ? '' : contractAmount_(total),
    VENUE_NAME: contractText_(input.venueName || input.venue, 300) || contractText_(known.venueName),
    VENUE_ADDRESS: contractText_(input.venueAddress, 300) || contractText_(known.venueAddress),
    CLIENT_FULL_NAME: isWedding ? clients.client1 : (contractText_(input.clientFullName, 200) || names),
    CLIENT_2_FULL_NAME: client2,
    CLIENT_EMAIL: email,
    CLIENT_STREET_ADDRESS: contractText_(input.clientStreetAddress, 300),
    CLIENT_CITY_STATE_ZIP: contractText_(input.clientCityStateZip, 300),
    CLIENT_PHONE: contractText_(input.clientPhone, 60) || contractText_(known.clientPhone),
    ESTIMATED_GUEST_COUNT: contractText_(input.estimatedGuestCount || input.guestCount, 40) || contractText_(known.guestCount),
    OVERTIME_RATE: contractAmount_(contractNum_(input.overtimeRate) !== null ? input.overtimeRate : (boothOnly ? 250 : 500)),
    SETUP_MINUTES: String(setup),
    STRIKE_MINUTES: String(strike),
    RETAINER_DUE_DATE: contractLongDate_(contractText_(input.retainerDueDate) || 'Upon signing'),
    RETAINER_AMOUNT: retainer === null ? '' : contractAmount_(retainer),
    FINAL_BALANCE_DUE_DATE: balanceDue ? contractLongDate_(balanceDue) : '',
    BALANCE_AMOUNT: balance === null ? '' : contractAmount_(balance)
  };
  if (templateKey === 'liveDj') {
    values.PACKAGE_NAME = pkg.name;
    values.PACKAGE_DESCRIPTION = pkg.description;
    values.LIVE_MUSIC_TITLE = pkg.liveTitle;
    values.LIVE_MUSIC_DESCRIPTION = pkg.liveDescription;
  }
  if (photoBooth) {
    values.PB_HOURS = pbHours;
    values.PB_START_TIME = pbStart;
    values.PB_END_TIME = pbEnd;
    if (!boothOnly) {
      values.PB_PACKAGE_NAME = contractText_(input.pbPackageName) || (pbHours + ' hours');
      values.PB_AMOUNT = pbAmount;
    }
  }
  // Proposal cover page (Page 1) values.
  var balanceDuePhrase = contractBalanceDuePhrase_(balanceDue, eventIso, eventType, isWedding);
  if (contractText_(input.finalBalanceDueDate) && contractIso_(balanceDue)) {
    var defaultDueIso = contractIso_(contractDefaultBalanceDue_(eventIso, eventType));
    if (contractIso_(balanceDue) !== defaultDueIso) balanceDuePhrase = contractLongDate_(balanceDue);
  }
  var retainerDueText = contractText_(input.retainerDueDate) || 'Upon signing';
  var proposalRetainerDue = /^upon signing$/i.test(retainerDueText)
    ? 'Due upon signing, to hold your date'
    : 'Due ' + contractLongDate_(retainerDueText);
  values.PROPOSAL_TITLE = contractProposalTitle_(templateKey, eventType, isWedding);
  values.CLIENT_NAMES = names;
  values.PROPOSAL_EVENT_TYPE = eventType;
  values.PROPOSAL_EVENT_DATE = contractWeekdayLongDate_(eventIso);
  values.VENUE_SHORT = contractVenueShort_(values.VENUE_NAME, values.VENUE_ADDRESS);
  values.PROPOSAL_TIMING = contractProposalTiming_({ templateKey: templateKey, photoBooth: photoBooth }, values);
  values.PROPOSAL_RETAINER_DUE = proposalRetainerDue;
  values.PROPOSAL_BALANCE_DUE = balanceDuePhrase;
  var proposalServices = contractProposalServices_({ templateKey: templateKey, packageId: pkgId, photoBooth: photoBooth, isWedding: isWedding }, input, values);

  // Never let a "$", "{" or "}" slip into a value (templates already print "$").
  for (var vk in values) {
    if (values[vk]) values[vk] = String(values[vk]).replace(/[$\{\}]/g, '').trim();
  }

  return {
    packageId: pkgId,
    templateKey: templateKey,
    template: CONTRACT_TEMPLATES[templateKey],
    names: names,
    eventIso: eventIso,
    eventType: eventType,
    photoBooth: photoBooth,
    singleSigner: !client2,
    isWedding: isWedding,
    clients: clients,
    // Weddings: both clients are listed and ONE client signature (either client may sign).
    weddingCouple: isWedding,
    proposalServices: proposalServices,
    values: values
  };
}

/* ---------- Drive folders ---------- */

function contractChildFolder_(parent, name, create) {
  var it = parent.getFoldersByName(name);
  while (it.hasNext()) {
    var f = it.next();
    if (!f.isTrashed()) return f;
  }
  return create ? parent.createFolder(name) : null;
}

// Finds Bookings/YYYY-MM-DD – <Names> <Event Type>/Contract (creating the booking
// folder and its 4 standard subfolders when missing). input.bookingFolderName
// can point at an existing folder with a different name.
function contractFolderFor_(plan, input) {
  var bookings = DriveApp.getFolderById(CONTRACT_BOOKINGS_FOLDER_ID);
  var folderName = contractText_(input.bookingFolderName) ||
    (plan.eventIso + ' \u2013 ' + contractSafeFileName_(plan.names) + ' ' + contractSafeFileName_(plan.eventType));
  var booking = contractChildFolder_(bookings, folderName, false);
  var created = false;
  if (!booking) {
    // Loose match: same date and names, any event-type suffix.
    var prefix = plan.eventIso + ' \u2013 ' + contractSafeFileName_(plan.names);
    var all = bookings.getFolders();
    while (all.hasNext()) {
      var cand = all.next();
      if (!cand.isTrashed() && cand.getName().indexOf(prefix) === 0) { booking = cand; break; }
    }
  }
  if (!booking) {
    booking = bookings.createFolder(folderName);
    created = true;
    for (var i = 0; i < CONTRACT_BOOKING_SUBFOLDERS.length; i++) booking.createFolder(CONTRACT_BOOKING_SUBFOLDERS[i]);
  }
  var contract = contractChildFolder_(booking, 'Contract', true);
  return { booking: booking, contract: contract, created: created };
}

/* ---------- document edits ---------- */

function contractRegexEscape_(s) { return s.replace(/[.*+?^$\{\}()|\[\]\\]/g, '\\$&'); }

function contractNormColor_(c) { return c ? String(c).toLowerCase() : ''; }

// Replacement: always search from the beginning. always search from the beginning. Safe because the
// replacement value never contains "{{".
function contractReplaceTokenSafe_(body, token, value) {
  var pattern = contractRegexEscape_('{{' + token + '}}');
  var count = 0, guard = 0;
  while (guard++ < 500) {
    var hit = body.findText(pattern);
    if (!hit) break;
    var el = hit.getElement().asText();
    var start = hit.getStartOffset(), end = hit.getEndOffsetInclusive();
    var bold = el.isBold(start);
    var color = contractNormColor_(el.getForegroundColor(start));
    var amber = !!bold && color === '#9a5b13';
    el.deleteText(start, end);
    el.insertText(start, value);
    var last = start + value.length - 1;
    if (amber) {
      el.setBold(start, last, false);
      el.setForegroundColor(start, last, CONTRACT_FILLED_COLOR);
    }
    count++;
  }
  return count;
}

function contractParagraphText_(child) {
  var t = child.getType();
  if (t === DocumentApp.ElementType.PARAGRAPH) return child.asParagraph().getText().trim();
  return null;
}

// Removes the optional Photo Booth section: from the "OPTIONAL ADD-ON: PHOTO BOOTH"
// heading through the "Photo Booth Failure. ..." paragraph (table included).
function contractRemovePhotoBoothSection_(body) {
  var n = body.getNumChildren();
  var startIdx = -1, endIdx = -1;
  for (var i = 0; i < n; i++) {
    var text = contractParagraphText_(body.getChild(i));
    if (startIdx === -1) {
      if (text === CONTRACT_PB_HEADING) startIdx = i;
    } else if (text !== null && text.indexOf(CONTRACT_PB_LAST_PREFIX) === 0) {
      endIdx = i;
      break;
    }
  }
  if (startIdx === -1 || endIdx === -1) return false;
  for (var j = endIdx; j >= startIdx; j--) body.removeChild(body.getChild(j));
  return true;
}

// Single signer: drop the Client 2 column of a legacy 3-column signature table
// when it is still present, and drop the {{CLIENT_2_FULL_NAME}} line from the
// client info block. A master template that already has only ARTIST SIGNATURE |
// CLIENT SIGNATURE keeps both columns; the Client 2 name line is still removed.
function contractRemoveClient2_(body) {
  var removedColumns = 0;
  for (var i = 0; i < body.getNumChildren(); i++) {
    var child = body.getChild(i);
    if (child.getType() !== DocumentApp.ElementType.TABLE) continue;
    var table = child.asTable();
    if (table.getNumRows() < 1) continue;
    var headerRow = table.getRow(0);
    var cols = headerRow.getNumCells();
    if (cols < 3) continue;
    if (headerRow.getCell(cols - 1).getText().trim() !== 'CLIENT 2 SIGNATURE') continue;
    for (var r = 0; r < table.getNumRows(); r++) {
      var row = table.getRow(r);
      if (row.getNumCells() === cols) row.removeCell(cols - 1);
    }
    removedColumns++;
  }
  // Client block line: "{{CLIENT_FULL_NAME}}\n{{CLIENT_2_FULL_NAME}}\n{{CLIENT_EMAIL}}"
  var guard = 0;
  while (guard++ < 10) {
    var hit = body.findText('\\{\\{CLIENT_2_FULL_NAME\\}\\}');
    if (!hit) break;
    var el = hit.getElement().asText();
    var s = hit.getStartOffset(), e = hit.getEndOffsetInclusive();
    var txt = el.getText();
    if (s > 0 && (txt.charAt(s - 1) === '\n' || txt.charAt(s - 1) === '\u000b')) s -= 1;
    else if (e + 1 < txt.length && (txt.charAt(e + 1) === '\n' || txt.charAt(e + 1) === '\u000b')) e += 1;
    el.deleteText(s, e);
  }
  return removedColumns;
}

// Wedding: one client signature for the couple. Works with master templates that
// already have a single CLIENT SIGNATURE column, and with legacy 3-column tables
// (CLIENT 1 SIGNATURE | CLIENT 2 SIGNATURE). Removes a leftover Client 2 column,
// relabels the remaining client column so either client can sign, and lists both
// client names as the printed name.
function contractWeddingSignature_(body, printedNames) {
  var changed = 0;
  for (var i = 0; i < body.getNumChildren(); i++) {
    var child = body.getChild(i);
    if (child.getType() !== DocumentApp.ElementType.TABLE) continue;
    var table = child.asTable();
    if (table.getNumRows() < 2) continue;
    var headerRow = table.getRow(0);
    var cols = headerRow.getNumCells();
    if (cols < 2) continue;
    var clientHeader = headerRow.getCell(1).getText().trim();
    if (clientHeader !== 'CLIENT SIGNATURE' && clientHeader !== 'CLIENT 1 SIGNATURE') continue;
    if (cols >= 3 && headerRow.getCell(cols - 1).getText().trim() === 'CLIENT 2 SIGNATURE') {
      for (var r = 0; r < table.getNumRows(); r++) {
        var row = table.getRow(r);
        if (row.getNumCells() === cols) row.removeCell(cols - 1);
      }
    }
    if (clientHeader === 'CLIENT 1 SIGNATURE') {
      contractReplaceInCell_(headerRow.getCell(1), 'CLIENT 1 SIGNATURE', 'CLIENT SIGNATURE');
    }
    var clientCell = table.getRow(1).getCell(1);
    if (!contractReplaceInCell_(clientCell, 'Client 1', 'Either client may sign', true)) {
      contractReplaceInCell_(clientCell, 'Client', 'Either client may sign', true);
    }
    if (printedNames) contractReplaceInCell_(clientCell, '{{CLIENT_FULL_NAME}}', printedNames);
    changed++;
  }
  return changed;
}

// Replaces the first occurrence of literal text inside a table cell.
// exactParagraph: only replace when a paragraph's trimmed text equals find, so a
// short label such as "Client" cannot rewrite "Client 1" or "Either client may sign".
function contractReplaceInCell_(cell, find, replacement, exactParagraph) {
  for (var i = 0; i < cell.getNumChildren(); i++) {
    var c = cell.getChild(i);
    if (c.getType() !== DocumentApp.ElementType.PARAGRAPH) continue;
    var t = c.asParagraph().editAsText();
    var raw = t.getText();
    var idx;
    if (exactParagraph) {
      if (raw.trim() !== find) continue;
      idx = raw.indexOf(find);
      if (idx === -1) continue;
    } else {
      idx = raw.indexOf(find);
      if (idx === -1) continue;
    }
    var bold = t.isBold(idx);
    var color = contractNormColor_(t.getForegroundColor(idx));
    var amber = !!bold && color === '#9a5b13';
    t.deleteText(idx, idx + find.length - 1);
    t.insertText(idx, replacement);
    if (amber && replacement.length) {
      t.setBold(idx, idx + replacement.length - 1, false);
      t.setForegroundColor(idx, idx + replacement.length - 1, CONTRACT_FILLED_COLOR);
    }
    return true;
  }
  return false;
}

// Non-wedding drafts: drop the wedding-only "either client may sign" note.
function contractRemoveEitherClientNote_(body) {
  var removed = 0;
  for (var i = body.getNumChildren() - 1; i >= 0; i--) {
    var text = contractParagraphText_(body.getChild(i));
    if (text !== null && (text === CONTRACT_JOINT_CLIENTS_HEADING || text.indexOf(CONTRACT_JOINT_CLIENTS_BODY_PREFIX) === 0)) {
      body.removeChild(body.getChild(i));
      removed++;
    }
  }
  return removed;
}

var CONTRACT_FORCE_MAJEURE_TEXT = 'A Force Majeure event is any event beyond either party\'s reasonable control that makes the event impossible, unsafe, or unlawful to hold, such as acts of God, severe weather, natural disaster, fire, flood, epidemic or pandemic, government order, closure of the venue, war, terrorism, or civil unrest. Payments are non-refundable. However, if the event cannot take place because of a Force Majeure event, all payments made will be credited toward a rescheduled date within 12 months of the original date, subject to availability. If Anders Hyatt Music cannot perform due to serious illness, injury, or emergency, we will provide a qualified replacement musician of comparable skill. If no replacement can be found, all payments will be refunded in full.';

/** Rewrite a copied draft's Force Majeure clause. Master Google Doc templates are unchanged. */
function contractReplaceForceMajeure_(body) {
  if (!body) return 0;
  var replaced = 0;
  for (var i = 0; i < body.getNumChildren(); i++) {
    var child = body.getChild(i);
    var text = contractParagraphText_(child);
    if (text === null) continue;
    if (!/force majeure/i.test(text)) continue;
    if (/^force majeure\b[:\s]*$/i.test(text.trim())) continue;
    if (text.indexOf(CONTRACT_FORCE_MAJEURE_TEXT) !== -1 && !/refund/i.test(text.replace(CONTRACT_FORCE_MAJEURE_TEXT, ''))) continue;
    child.asParagraph().setText(CONTRACT_FORCE_MAJEURE_TEXT);
    replaced++;
  }
  return replaced;
}

// Every distinct {{TOKEN}} still in the document (body, header, footer).
function contractScanLeftovers_(doc) {
  var parts = [doc.getBody().getText()];
  try { var h = doc.getHeader(); if (h) parts.push(h.getText()); } catch (e1) {}
  try { var f = doc.getFooter(); if (f) parts.push(f.getText()); } catch (e2) {}
  var text = parts.join('\n');
  var re = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, m, seen = {}, out = [];
  while ((m = re.exec(text)) !== null) {
    if (!seen[m[1]]) { seen[m[1]] = true; out.push('{{' + m[1] + '}}'); }
  }
  if (text.indexOf('{{') !== -1 && !out.length) out.push('{{...}}');
  return out;
}

/* ---------- main ---------- */

/**
 * Creates a DRAFT contract Google Doc from the matching clean template.
 * input: brochure-shaped fields plus optional overrides:
 *   packageId | packageName, coupleNames, email, eventDate (YYYY-MM-DD), photoBooth,
 *   photoBoothPrice, photoBoothExtraHour, photoBoothExtraHours, photoBoothExtraHourPrice,
 *   estimateTotal, retainer, timeline {musicStart, musicEnd, photoBoothStart, photoBoothEnd},
 *   eventType, projectName, clientFullName, client2FullName, venueName/venue, venueAddress,
 *   clientStreetAddress, clientCityStateZip, clientPhone, estimatedGuestCount,
 *   setupMinutes, strikeMinutes, retainerDueDate, finalBalanceDueDate, bookingDate,
 *   agreementDate, overtimeRate, pbHours, pbAmount, pbPackageName,
 *   bookingFolderName, fileName, lookup (false skips the Couples sheet lookup).
 * After the draft is created, blank Couples Retainer / Balance cells are filled
 * from the same amounts written into the contract.
 * Returns { ok, url, docId, fileName, folderName, folderUrl, template, packageId,
 *           photoBoothSection, client2Removed, stillToFill, readyForSignature }.
 */
function generateContractDraft_(input) {
  input = input || {};
  var plan = contractValues_(input, { lookup: input.lookup !== false });
  if (!plan.names) throw new Error('Missing couple names');
  if (!plan.eventIso) throw new Error('Missing or invalid event date');

  var folders = contractFolderFor_(plan, input);
  var fileName = contractText_(input.fileName) ||
    ('DRAFT Contract \u2013 ' + contractSafeFileName_(plan.names) + ' (' + plan.eventIso + ')');
  var copy = DriveApp.getFileById(plan.template.id).makeCopy(fileName, folders.contract);
  var doc = DocumentApp.openById(copy.getId());
  var body = doc.getBody();

  var boothRemoved = false;
  if (plan.templateKey !== 'boothOnly' && !plan.photoBooth) boothRemoved = contractRemovePhotoBoothSection_(body);
  var client2Removed = 0;
  var weddingSignature = 0;
  var noteRemoved = 0;
  if (plan.weddingCouple) {
    var printed = plan.clients.client2 ? plan.clients.client1 + ' or ' + plan.clients.client2 : '';
    weddingSignature = contractWeddingSignature_(body, printed);
    // Wedding with only one name given: keep {{CLIENT_2_FULL_NAME}} visible (amber).
  } else {
    noteRemoved = contractRemoveEitherClientNote_(body);
    if (plan.singleSigner) client2Removed = contractRemoveClient2_(body);
  }

  var filled = {};
  for (var token in plan.values) {
    var v = plan.values[token];
    if (v === '' || v == null) continue;
    filled[token] = contractReplaceTokenSafe_(body, token, String(v));
  }
  try { contractReplaceForceMajeure_(body); }
  catch (fmErr) {
    try { Logger.log('generateContractDraft_: force majeure replace failed: ' + (fmErr && fmErr.message ? fmErr.message : fmErr)); } catch (ignoreFm) {}
  }
  var proposalServicesFilled = contractFillProposalServices_(body, plan.proposalServices || []);
  try { contractTightenProposalCover_(body); }
  catch (coverErr) {
    try { Logger.log('generateContractDraft_: cover tighten failed: ' + (coverErr && coverErr.message ? coverErr.message : coverErr)); } catch (ignoreCover) {}
  }
  doc.saveAndClose();

  try { applyContractPaymentFieldsForDraft_(input, plan); }
  catch (payErr) {
    try { Logger.log('generateContractDraft_: Couples payment fields were not updated: ' + (payErr && payErr.message ? payErr.message : payErr)); } catch (ignorePay) {}
  }

  var stillToFill = contractScanLeftovers_(doc);
  return {
    ok: true,
    url: doc.getUrl(),
    docId: copy.getId(),
    fileName: fileName,
    folderName: folders.booking.getName(),
    folderUrl: folders.contract.getUrl(),
    bookingFolderCreated: folders.created,
    template: plan.template.name,
    packageId: plan.packageId,
    photoBoothSection: plan.templateKey === 'boothOnly' ? 'n/a (booth only)' : (plan.photoBooth ? 'kept' : (boothRemoved ? 'removed' : 'not found')),
    client2Removed: !!client2Removed,
    weddingBothClients: !!plan.weddingCouple,
    clients: plan.weddingCouple ? [plan.clients.client1, plan.clients.client2 || null] : undefined,
    client2Missing: !!(plan.weddingCouple && !plan.clients.client2),
    weddingSignature: !!weddingSignature,
    eitherClientNoteRemoved: !!noteRemoved,
    filled: filled,
    stillToFill: stillToFill,
    readyForSignature: stillToFill.length === 0
  };
}

// Lines appended to Anders's brochure notification email.
function contractDraftEmailLines_(draft, error) {
  var lines = ['', '----------', 'Draft contract'];
  if (error || !draft || !draft.ok) {
    lines.push('Could not create the draft contract automatically: ' + (error ? String(error && error.message ? error.message : error) : 'unknown error'));
    lines.push('You can still make one by hand from the Templates folder.');
    return lines;
  }
  lines.push('Template: ' + draft.template);
  lines.push('Draft: ' + draft.url);
  lines.push('Folder: ' + draft.folderName + ' / Contract');
  lines.push('Photo Booth section: ' + draft.photoBoothSection);
  if (draft.weddingBothClients) {
    lines.push('Clients: ' + (draft.clients && draft.clients[0] ? draft.clients[0] : '(missing)') + ' and ' + (draft.clients && draft.clients[1] ? draft.clients[1] : '(second client missing)'));
    if (draft.client2Missing) lines.push('Only one client name was found. Add the second client in place of {{CLIENT_2_FULL_NAME}} before sending.');
    lines.push('Signature: one client signature; either client may sign for both.');
  }
  if (draft.stillToFill && draft.stillToFill.length) {
    lines.push('Still to fill (highlighted amber in the draft):');
    for (var i = 0; i < draft.stillToFill.length; i++) lines.push('  - ' + draft.stillToFill[i]);
  } else {
    lines.push('Still to fill: nothing, every field is filled.');
  }
  lines.push('Review the draft, fill anything still amber, then use Tools > eSignature in Google Docs to send it.');
  return lines;
}

// Manual test: creates the SAMPLE Smith & Jones draft (Guitar & Violin Duo + Photo Booth).
function testContractDraftSample() {
  var result = generateContractDraft_({
    packageId: 'ben',
    coupleNames: 'SAMPLE Smith & Jones',
    email: 'sample@example.com',
    eventDate: '2027-06-12',
    eventType: 'Wedding',
    photoBooth: true,
    photoBoothPrice: 1000,
    estimateTotal: 5750,
    retainer: 2500,
    timeline: { musicStart: '4:30 PM', musicEnd: '11:30 PM', photoBoothStart: '6:00 PM', photoBoothEnd: '11:00 PM' },
    bookingFolderName: '2027-06-12 \u2013 SAMPLE Smith & Jones Wedding',
    fileName: 'DRAFT Contract \u2013 Sample Smith & Jones (2027-06-12)',
    lookup: false
  });
  Logger.log(JSON.stringify(result, null, 2));
  return result;
}

/* ---------- Lead tracking sheet + contact-form intake ---------- */

function leadSheet_() {
  if (!LEAD_SS_HANDLE_) LEAD_SS_HANDLE_ = SpreadsheetApp.openById(LEAD_TRACKING_ID);
  var sh = LEAD_SS_HANDLE_.getSheetByName(LEAD_TRACKING_TAB);
  if (!sh) throw new Error('Lead tracking Data tab is missing.');
  ensureLeadHeaders_(sh);
  return sh;
}

/** Adds the new columns after the existing headers. Existing rows are left as they are. */
function ensureLeadHeaders_(sh) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(function (h) {
    return String(h == null ? '' : h).trim();
  });
  var missing = LEAD_NEW_HEADERS.filter(function (name) { return headers.indexOf(name) === -1; });
  if (!missing.length) return headers.concat([]);
  sh.getRange(1, headers.length + 1, 1, missing.length).setValues([missing]);
  return headers.concat(missing);
}

function leadHeaderIndex_(headers, name) {
  return headers.indexOf(name);
}

function lastFilledLeadRow_(sh) {
  var last = sh.getLastRow();
  if (last < 2) return 1;
  var dates = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
  var names = sh.getRange(2, 8, last - 1, 1).getDisplayValues();
  var filled = 1;
  for (var i = 0; i < dates.length; i++) {
    if (String(dates[i][0] || '').trim() || String(names[i][0] || '').trim()) filled = i + 2;
  }
  return filled;
}

function leadFormulas_(row) {
  return {
    inq: '=COUNTIFS(B:B,B' + row + ')',
    prox: '=DAYS(B' + row + ',A' + row + ')',
    day: '=CHOOSE(WEEKDAY(B' + row + '), "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")'
  };
}

function writeLeadFormulasIfBlank_(sh, row) {
  var formulas = leadFormulas_(row);
  var inq = sh.getRange(row, 3);
  var prox = sh.getRange(row, 4);
  var day = sh.getRange(row, 6);
  if (!String(inq.getFormula() || inq.getDisplayValue() || '').trim()) inq.setFormula(formulas.inq);
  if (!String(prox.getFormula() || prox.getDisplayValue() || '').trim()) prox.setFormula(formulas.prox);
  if (!String(day.getFormula() || day.getDisplayValue() || '').trim()) day.setFormula(formulas.day);
}

function leadDateValue_(iso) {
  var text = String(iso || '').trim();
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return text;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function isoFromLeadDate_(value, display) {
  if (value instanceof Date) return Utilities.formatDate(value, 'America/New_York', 'yyyy-MM-dd');
  var shown = String(display || value || '').trim();
  var iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(shown);
  if (iso) return iso[1] + '-' + iso[2] + '-' + iso[3];
  var us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(shown);
  if (!us) return '';
  return us[3] + '-' + ('0' + us[1]).slice(-2) + '-' + ('0' + us[2]).slice(-2);
}

function leadRowsByToken_() {
  var map = {};
  try {
    var sh = leadSheet_();
    var headers = ensureLeadHeaders_(sh);
    var last = lastFilledLeadRow_(sh);
    if (last < 2) return map;
    var tokenCol = leadHeaderIndex_(headers, 'Pipeline token');
    if (tokenCol < 0) return map;
    var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
    var display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
    for (var i = 0; i < values.length; i++) {
      var token = String(display[i][tokenCol] || values[i][tokenCol] || '').trim();
      if (!token) continue;
      map[norm_(token)] = leadRowSummary_(headers, values[i], display[i], i + 2);
    }
  } catch (err) {}
  return map;
}

function leadRowSummary_(headers, values, display, row) {
  function txt(name) {
    var i = headers.indexOf(name);
    return i < 0 ? '' : String(display[i] == null ? '' : display[i]).trim();
  }
  function raw(name) {
    var i = headers.indexOf(name);
    return i < 0 ? '' : values[i];
  }
  return {
    row: row,
    stage: txt('Stage'),
    stageDate: isoFromLeadDate_(raw('Stage date'), txt('Stage date')),
    partnerName: txt('Partner name'),
    email: txt('Email'),
    venue: txt('Venue'),
    archiveReason: txt('Archive reason'),
    contactName: txt('Contact name'),
    eventDate: isoFromLeadDate_(raw('Event date'), txt('Event date'))
  };
}

function overlayLeadStages_(couples) {
  var map = leadRowsByToken_();
  couples.forEach(function (couple) {
    var lead = map[norm_(couple.token)];
    if (!lead) return;
    if (lead.stage) couple.bookingStatus = leadStage_(lead.stage);
    if (lead.stageDate) couple.stageDate = lead.stageDate;
    if (lead.archiveReason) couple.archiveReason = lead.archiveReason;
    if (lead.partnerName && !couple.partnerName) couple.partnerName = lead.partnerName;
    if (lead.email && !couple.clientEmail) couple.clientEmail = lead.email;
    if (lead.venue && !couple.venue) couple.venue = lead.venue;
  });
}

function findLeadRow_(sh, headers, token, names, date) {
  var last = lastFilledLeadRow_(sh);
  if (last < 2) return 0;
  var tokenCol = headers.indexOf('Pipeline token');
  var wantToken = norm_(token);
  if (tokenCol >= 0 && wantToken) {
    var tokenDisplay = sh.getRange(2, tokenCol + 1, last - 1, 1).getDisplayValues();
    var tokenValues = sh.getRange(2, tokenCol + 1, last - 1, 1).getValues();
    for (var t = 0; t < tokenDisplay.length; t++) {
      if (norm_(tokenDisplay[t][0] || tokenValues[t][0]) === wantToken) return t + 2;
    }
  }
  var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
  var display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
  var nameCol = headers.indexOf('Contact name');
  var dateCol = headers.indexOf('Event date');
  var wantName = norm_(names);
  var wantDate = String(date || '').trim();
  var nameHit = 0;
  for (var i = 0; i < values.length; i++) {
    var rowName = nameCol < 0 ? '' : norm_(display[i][nameCol] || values[i][nameCol]);
    var rowDate = dateCol < 0 ? '' : isoFromLeadDate_(values[i][dateCol], display[i][dateCol]);
    if (wantName && rowName === wantName && (!wantDate || rowDate === wantDate)) nameHit = i + 2;
  }
  return nameHit;
}

function putLeadCell_(sh, headers, row, name, value) {
  var col = headers.indexOf(name);
  if (col < 0) return;
  sh.getRange(row, col + 1).setValue(value);
}

function coupleLeadSnapshot_(token) {
  var couple = findCouple_(token);
  if (!couple) return null;
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var values = sh.getRange(couple.row, 1, 1, headers.length).getValues()[0];
  var display = sh.getRange(couple.row, 1, 1, headers.length).getDisplayValues()[0];
  var get = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : values[i]; };
  var txt = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : String(display[i] == null ? '' : display[i]).trim(); };
  return coupleSummary_(get, txt, couple.date);
}

/** Keep the Lead tracking row in sync with the Pipeline card. Does not rewrite older lead columns. */
function syncLeadFromCouple_(token) {
  var couple = coupleLeadSnapshot_(token);
  if (!couple) return;
  var sh = leadSheet_();
  var headers = ensureLeadHeaders_(sh);
  var stage = leadStage_(couple.bookingStatus);
  var row = findLeadRow_(sh, headers, couple.token, couple.names, couple.date);
  if (!row) row = appendLeadRow_(sh, headers, couple, stage);
  putLeadCell_(sh, headers, row, 'Stage', stage);
  putLeadCell_(sh, headers, row, 'Stage date', couple.stageDate || todayIso_());
  putLeadCell_(sh, headers, row, 'Partner name', couple.partnerName || '');
  putLeadCell_(sh, headers, row, 'Email', couple.clientEmail || '');
  putLeadCell_(sh, headers, row, 'Venue', couple.venue || '');
  putLeadCell_(sh, headers, row, 'Archive reason', stage === 'Archive' ? (couple.archiveReason || '') : '');
  putLeadCell_(sh, headers, row, 'Pipeline token', couple.token);
  if (stage === 'Booked' || stage === 'Completed') {
    var bookedCol = headers.indexOf('Booked');
    if (bookedCol >= 0) {
      var bookedNow = String(sh.getRange(row, bookedCol + 1).getDisplayValue() || '').trim();
      if (!bookedNow || /^no$/i.test(bookedNow)) {
        sh.getRange(row, bookedCol + 1).setValue('Yes');
      }
    }
  }
}

function appendLeadRow_(sh, headers, couple, stage) {
  var row = lastFilledLeadRow_(sh) + 1;
  writeLeadFormulasIfBlank_(sh, row);
  var contactDate = todayIso_();
  sh.getRange(row, 1).setValue(leadDateValue_(contactDate));
  if (couple.date) sh.getRange(row, 2).setValue(leadDateValue_(couple.date));
  var leadType = couple.gigType === 'Corporate' ? 'Corporate event' : couple.gigType === 'Party' ? 'Party' : 'Wedding';
  putLeadCell_(sh, headers, row, 'Lead type', leadType);
  putLeadCell_(sh, headers, row, 'Contact name', couple.names || '');
  putLeadCell_(sh, headers, row, 'Contacted via', 'Website');
  putLeadCell_(sh, headers, row, 'Lead source', couple.leadSource || '');
  putLeadCell_(sh, headers, row, 'Referred by', couple.referredBy || '');
  putLeadCell_(sh, headers, row, 'Booked', stage === 'Booked' || stage === 'Completed' ? 'Yes' : 'No');
  if (couple.services) {
    putLeadCell_(sh, headers, row, 'Live Music', couple.services.live ? 'Yes' : '');
    putLeadCell_(sh, headers, row, 'DJ Services', couple.services.dj ? 'Yes' : '');
    putLeadCell_(sh, headers, row, 'Photo Booth', couple.services.photobooth ? 'Yes' : '');
  }
  return row;
}

function isReferralLeadSource_(value) {
  var text = String(value == null ? '' : value).toLowerCase();
  if (text.indexOf('referral') < 0) return false;
  return text.indexOf('client') >= 0 || text.indexOf('venue') >= 0 || text.indexOf('vendor') >= 0;
}

function cleanInquiry_(value, max) {
  var text = String(value == null ? '' : value).trim().slice(0, max || 200);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

/**
 * Public quick-message intake from the contact form. Emails Anders only.
 * Does not create Pipeline/Couples rows, Lead tracking rows, or Gmail drafts,
 * and never emails the visitor. Honeypot submissions are ignored and send nothing.
 */
function contactQuickMessage_(body) {
  body = body || {};
  if (cleanInquiry_(body.company || body.website, 200)) return { ok: true, ignored: true };
  var name = cleanInquiry_(body.name, 200);
  var email = cleanInquiry_(body.email, 200);
  var message = cleanInquiry_(body.message, 5000);
  if (!name) return { ok: false, error: 'Name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'A valid email is required.' };
  if (!message) return { ok: false, error: 'Message is required.' };

  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: 'Quick message from ' + name,
      body: ['Name: ' + name, 'Email: ' + email, '', 'Message:', message].join('\n'),
      replyTo: email
    });
  } catch (err) {
    Logger.log('contactQuickMessage_: notification email failed: ' + (err && err.message ? err.message : err));
    return { ok: false, error: 'send_failed', message: String(err && err.message ? err.message : err) };
  }

  return { ok: true };
}

function writePrivateNotes_(token, notes) {
  var couple = findCouple_(token);
  if (!couple) return;
  var sh = couplesSheet_();
  ensureHeaders_(sh, [PRIVATE_NOTES_HEADER]);
  var headers = headerRow_(sh);
  var col = headers.indexOf(PRIVATE_NOTES_HEADER);
  if (col < 0) return;
  sh.getRange(couple.row, col + 1).setValue(String(notes == null ? '' : notes).slice(0, 8000));
}

var CONTACT_QUEUE_PREFIX = 'CONTACT_QUEUE_';

function contactInquiryQueueJson_(body) {
  var copy = {};
  for (var k in body) if (Object.prototype.hasOwnProperty.call(body, k)) copy[k] = body[k];
  return JSON.stringify(copy);
}

function enqueueContactInquiry_(body) {
  var json = contactInquiryQueueJson_(body);
  if (!json) return '';
  var key = CONTACT_QUEUE_PREFIX + new Date().getTime() + '_' + Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty(key, json);
  return key;
}

function contactQueueTriggerExists_() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'processContactInquiryQueue_') return true;
  }
  return false;
}

function scheduleContactQueueTrigger_() {
  if (contactQueueTriggerExists_()) return;
  ScriptApp.newTrigger('processContactInquiryQueue_').timeBased().after(1000).create();
}

function deleteContactQueueTriggers_() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'processContactInquiryQueue_') ScriptApp.deleteTrigger(triggers[i]);
  }
}

function contactQueueKeys_(props) {
  var all = props.getProperties();
  var keys = [];
  for (var k in all) {
    if (Object.prototype.hasOwnProperty.call(all, k) && k.indexOf(CONTACT_QUEUE_PREFIX) === 0) keys.push(k);
  }
  keys.sort();
  return keys;
}

function notifyContactInquiryFailure_(body, err) {
  var message = err && err.message ? err.message : String(err || 'unknown error');
  try { Logger.log('contactInquiry_: slow work failed: ' + message); } catch (logErr) {}
  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: 'Contact form inquiry failed to finish saving',
      body: [
        'A contact form inquiry was accepted, but the follow-up save did not finish.',
        'Error: ' + message,
        '',
        'Submitted fields:',
        JSON.stringify(body || {}, null, 2)
      ].join('\n')
    });
  } catch (mailErr) {
    try { Logger.log('contactInquiry_: failure notice failed: ' + (mailErr && mailErr.message ? mailErr.message : mailErr)); } catch (ignore) {}
  }
}

function processContactInquiryQueue_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    try { scheduleContactQueueTrigger_(); } catch (busyErr) {
      Logger.log('processContactInquiryQueue_: could not reschedule after lock timeout: ' + (busyErr && busyErr.message ? busyErr.message : busyErr));
    }
    return;
  }
  try {
    deleteContactQueueTriggers_();
    var props = PropertiesService.getScriptProperties();
    var keys = contactQueueKeys_(props);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var raw = props.getProperty(key);
      if (!raw) {
        props.deleteProperty(key);
        continue;
      }
      try {
        var result = contactInquiryWork_(JSON.parse(raw));
        if (!result || result.ok !== true) throw new Error((result && (result.error || result.message)) || 'save_failed');
        props.deleteProperty(key);
      } catch (workErr) {
        notifyContactInquiryFailure_(JSON.parse(raw), workErr);
        props.deleteProperty(key);
      }
    }
    if (contactQueueKeys_(props).length) {
      try { scheduleContactQueueTrigger_(); } catch (againErr) {
        Logger.log('processContactInquiryQueue_: leftover queue could not be rescheduled: ' + (againErr && againErr.message ? againErr.message : againErr));
      }
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * Public contact-form intake. Validates immediately, queues the slow Pipeline /
 * Lead / draft / notification work, and returns so the thank-you can show at once.
 * Honeypot submissions are ignored and send nothing.
 */
function contactInquiry_(body) {
  body = body || {};
  if (cleanInquiry_(body.company || body.website, 200)) return { ok: true, ignored: true };
  var email = cleanInquiry_(body.email, 200);
  var leadType = cleanInquiry_(body.eventType || body.leadType || 'Wedding', 80) || 'Wedding';
  var gig = leadType.toLowerCase().indexOf('corporate') >= 0 ? 'Corporate' : leadType.toLowerCase().indexOf('party') >= 0 ? 'Party' : 'Wedding';
  var wedding = gig === 'Wedding';
  var partner1 = cleanInquiry_(body.partner1FullName || body.clientFullName || body.fullName || body.names || body.contactName, 200);
  var partner2 = wedding ? cleanInquiry_(body.partner2FullName || body.partnerFullName || body.partnerName, 200) : '';
  var dateStr = String(body.date || body.eventDate || '').trim();
  if (wedding && partner1 && !partner2) {
    var split = splitCoupleFullNames_(partner1, '');
    if (split.partner) partner2 = split.partner;
  }
  if (!partner1) return { ok: false, error: 'Name is required.' };
  if (wedding && (body.partner1FullName || body.partner2FullName) && !partner2) {
    return { ok: false, error: 'Partner 2 full name is required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'A valid email is required.' };
  if (!/^(\d{4})-(\d{2})-(\d{2})$/.test(dateStr)) return { ok: false, error: 'Event date is required (YYYY-MM-DD).' };

  var queuedKey = '';
  try {
    queuedKey = enqueueContactInquiry_(body);
    if (queuedKey) {
      try {
        scheduleContactQueueTrigger_();
        return { ok: true, queued: true };
      } catch (trigErr) {
        try { PropertiesService.getScriptProperties().deleteProperty(queuedKey); } catch (delErr) {}
        throw trigErr;
      }
    }
  } catch (queueErr) {
    try { Logger.log('contactInquiry_: queue failed, running synchronously: ' + (queueErr && queueErr.message ? queueErr.message : queueErr)); } catch (ignore) {}
  }
  return contactInquiryWork_(body);
}

/**
 * Slow contact-form work: Pipeline card, Lead tracking row, Gmail reply draft,
 * and Anders's notification. Called from the queue trigger, or inline if the queue fails.
 */
function contactInquiryWork_(body) {
  body = body || {};
  if (cleanInquiry_(body.company || body.website, 200)) return { ok: true, ignored: true };
  var email = cleanInquiry_(body.email, 200);
  var phone = cleanInquiry_(body.phone, 80);
  var dateStr = String(body.date || body.eventDate || '').trim();
  var venue = cleanInquiry_(body.venue || body.eventLocation, 300);
  var venueAddress = cleanInquiry_(body.venueAddress, 300);
  var leadSource = mappedLeadSource_(cleanInquiry_(body.leadSource || body.source, 200));
  var referredBy = isReferralLeadSource_(leadSource) ? cleanInquiry_(body.referredBy || body.referred_by, 200) : '';
  var leadType = cleanInquiry_(body.eventType || body.leadType || 'Wedding', 80) || 'Wedding';
  var guestCount = cleanInquiry_(body.guestCount, 50);
  var moreInfo = cleanInquiry_(body.moreInfo, 300);
  var privateNotes = cleanInquiry_(body.privateNotes || body.eventDetails, 2000);
  var legacyNotes = cleanInquiry_(body.notes || body.message, 2000);
  var gig = leadType.toLowerCase().indexOf('corporate') >= 0 ? 'Corporate' : leadType.toLowerCase().indexOf('party') >= 0 ? 'Party' : 'Wedding';
  var wedding = gig === 'Wedding';
  var partner1 = cleanInquiry_(body.partner1FullName || body.clientFullName || body.fullName || body.names || body.contactName, 200);
  var partner2 = wedding ? cleanInquiry_(body.partner2FullName || body.partnerFullName || body.partnerName, 200) : '';
  if (wedding && partner1 && !partner2) {
    var split = splitCoupleFullNames_(partner1, '');
    if (split.partner) {
      partner1 = split.client;
      partner2 = split.partner;
    }
  }
  if (!partner1) return { ok: false, error: 'Name is required.' };
  if (wedding && (body.partner1FullName || body.partner2FullName) && !partner2) {
    return { ok: false, error: 'Partner 2 full name is required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'A valid email is required.' };
  if (!/^(\d{4})-(\d{2})-(\d{2})$/.test(dateStr)) return { ok: false, error: 'Event date is required (YYYY-MM-DD).' };

  var displayNames = wedding
    ? (partner2 ? firstNameOf_(partner1) + ' & ' + firstNameOf_(partner2) : firstNameOf_(partner1) || partner1)
    : (firstNameOf_(partner1) || partner1);
  var contactName = wedding && partner2 ? partner1 + ' & ' + partner2 : partner1;
  var added = adminAddCouple_({
    names: displayNames,
    partnerName: partner2,
    clientFullName: partner1,
    partnerFullName: partner2,
    date: dateStr,
    venue: venue,
    venueAddress: venueAddress,
    eventType: gig === 'Corporate' ? 'Corporate Event' : gig,
    gigType: gig,
    leadSource: leadSource || 'Website',
    referredBy: referredBy,
    guestCount: guestCount,
    clientEmail: email,
    bookingStatus: 'Inquiry',
    live: body.live === true,
    dj: body.dj === true,
    photobooth: body.photobooth === true,
    knownVenue: Boolean(venue) && venue.toLowerCase() !== 'private residence',
    genderNeutral: false,
    moreInfo: wedding ? '' : moreInfo
  });
  var parsed = {};
  try { parsed = JSON.parse(added.getContent()); } catch (err) { parsed = { ok: false, error: 'send_failed' }; }
  if (!parsed.ok) return parsed;

  if (privateNotes) {
    try { writePrivateNotes_(parsed.token, privateNotes); } catch (noteErr) {}
  } else if (legacyNotes) {
    // Older /inquiry/ submissions still land in planner Additional notes.
    try { writePlannerFields_(parsed.token, { Notes: legacyNotes }); } catch (legacyErr) {}
  }

  try {
    var sh = leadSheet_();
    var headers = ensureLeadHeaders_(sh);
    var row = findLeadRow_(sh, headers, parsed.token, displayNames, dateStr);
    if (row) {
      putLeadCell_(sh, headers, row, 'Contact name', contactName);
      putLeadCell_(sh, headers, row, 'Contacted via', 'Website');
      putLeadCell_(sh, headers, row, 'Email', email);
      putLeadCell_(sh, headers, row, 'Partner name', partner2);
      putLeadCell_(sh, headers, row, 'Venue', venue);
      if (venueAddress) putLeadCell_(sh, headers, row, 'Venue Address', venueAddress);
      putLeadCell_(sh, headers, row, 'Lead source', leadSource || 'Website');
      putLeadCell_(sh, headers, row, 'Referred by', referredBy);
      putLeadCell_(sh, headers, row, 'Lead type', gig === 'Corporate' ? 'Corporate event' : gig);
      putLeadCell_(sh, headers, row, 'Live Music', body.live === true ? 'Yes' : '');
      putLeadCell_(sh, headers, row, 'DJ Services', body.dj === true ? 'Yes' : '');
      putLeadCell_(sh, headers, row, 'Photo Booth', body.photobooth === true ? 'Yes' : '');
      putLeadCell_(sh, headers, row, 'Stage', 'Inquiry');
      putLeadCell_(sh, headers, row, 'Stage date', todayIso_());
      if (phone) {
        var couple = findCouple_(parsed.token);
        if (couple) {
          var csh = couplesSheet_();
          var cheaders = headerRow_(csh);
          var phoneCol = cheaders.indexOf('Client phone');
          if (phoneCol >= 0) csh.getRange(couple.row, phoneCol + 1).setValue(phone);
        }
      }
    }
  } catch (leadErr) {}

  var conflict = findBookedConflict_(dateStr, parsed.token);
  var draftCreated = false;
  var notified = false;
  try {
    var shortDate = shortInquiryDate_(dateStr);
    var eventTypeLabel = inquiryEventTypeLabel_(gig);
    var eventTypeDisplay = inquiryEventTypeDisplay_(gig);
    var draftSubject = 'Music for your ' + eventTypeLabel + ' on ' + shortDate;
    var draftBody = conflict.booked
      ? inquiryDeclineDraftBody_(wedding, gig, partner1, partner2)
      : inquiryDraftBody_(wedding, gig, partner1, partner2);
    var draftHtml = conflict.booked
      ? inquiryDeclineDraftHtmlBody_(wedding, gig, partner1, partner2)
      : inquiryDraftHtmlBody_(wedding, gig, partner1, partner2);
    var draft = createInquiryReplyDraft_(email, draftSubject, draftBody, draftHtml);
    draftCreated = draft.created === true;
    notified = notifyInquiry_({
      displayNames: displayNames,
      wedding: wedding,
      partner1: partner1,
      partner2: partner2,
      moreInfo: wedding ? '' : moreInfo,
      email: email,
      shortDate: shortDate,
      eventTypeDisplay: eventTypeDisplay,
      venue: venue,
      venueAddress: venueAddress,
      guestCount: guestCount,
      services: inquiryServicesLabel_(body.live === true, body.dj === true, body.photobooth === true),
      leadSource: leadSource,
      referredBy: referredBy,
      notes: inquiryNotesForEmail_(body, privateNotes, legacyNotes),
      alreadyBooked: conflict.booked === true,
      existingName: conflict.existingName || ''
    }, draft);
  } catch (mailErr) {
    Logger.log('contactInquiry_: draft or notification failed: ' + (mailErr && mailErr.message ? mailErr.message : mailErr));
  }

  pushCoupleToCache_(parsed.token);
  return {
    ok: true,
    token: parsed.token,
    stage: 'Inquiry',
    draftCreated: draftCreated,
    notified: notified,
    alreadyBooked: conflict.booked === true,
    saved: {
      coupleNames: displayNames,
      partner1FullName: partner1,
      partner2FullName: partner2,
      fullName: wedding ? '' : partner1,
      eventType: gig === 'Corporate' ? 'Corporate Event' : gig,
      venue: venue,
      venueAddress: venueAddress,
      privateNotes: privateNotes,
      moreInfo: wedding ? '' : moreInfo,
      live: body.live === true,
      dj: body.dj === true,
      photobooth: body.photobooth === true
    }
  };
}

/** Run once from the Apps Script editor to authorize Gmail draft creation. */
function authorizeGmailDrafts() {
  GmailApp.getDrafts();
}

function bookedConflictEmpty_() {
  return { booked: false, existingName: '' };
}

function bookedStageHit_(value) {
  var stage = bookingStage_(value);
  return stage === 'Booked' || stage === 'Completed';
}

/**
 * Looks up whether Anders already has a Booked or Completed gig on dateStr.
 * excludeToken is the inquiry just saved, so it is never treated as the conflict.
 * Any lookup error falls back to not booked so form submission still succeeds.
 */
function findBookedConflict_(dateStr, excludeToken) {
  var empty = bookedConflictEmpty_();
  try {
    var wantDate = String(dateStr || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(wantDate)) return empty;
    var skipToken = norm_(excludeToken);
    var leadMap = {};
    try { leadMap = leadRowsByToken_(); } catch (leadMapErr) { leadMap = {}; }

    try {
      var sh = couplesSheet_();
      var headers = headerRow_(sh);
      var last = sh.getLastRow();
      if (last >= 2) {
        var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
        var display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
        var dateCol = headers.indexOf('Event Date');
        var statusCol = headers.indexOf('Booking status');
        var namesCol = headers.indexOf('Couple Names');
        var tokenCol = headers.indexOf('Token');
        var closedCol = headers.indexOf('Status');
        for (var i = 0; i < values.length; i++) {
          if (closedCol >= 0 && norm_(values[i][closedCol]) === 'closed') continue;
          var token = tokenCol >= 0 ? String(values[i][tokenCol] || '').trim() : String(values[i][0] || '').trim();
          if (skipToken && norm_(token) === skipToken) continue;
          var rawDate = dateCol >= 0 ? values[i][dateCol] : '';
          var shownDate = dateCol >= 0 ? display[i][dateCol] : '';
          if (dayOf_(rawDate, shownDate) !== wantDate) continue;
          var status = statusCol >= 0 ? values[i][statusCol] : '';
          var lead = leadMap[norm_(token)];
          var overlayBooked = lead && lead.stage && bookedStageHit_(lead.stage);
          if (!bookedStageHit_(status) && !overlayBooked) continue;
          var name = namesCol >= 0 ? String(display[i][namesCol] || values[i][namesCol] || '').trim() : '';
          return { booked: true, existingName: name };
        }
      }
    } catch (coupleErr) {
      Logger.log('findBookedConflict_: Couples lookup failed: ' + (coupleErr && coupleErr.message ? coupleErr.message : coupleErr));
    }

    try {
      var leadSh = leadSheet_();
      var leadHeaders = ensureLeadHeaders_(leadSh);
      var leadLast = lastFilledLeadRow_(leadSh);
      if (leadLast >= 2) {
        var leadValues = leadSh.getRange(2, 1, leadLast - 1, leadHeaders.length).getValues();
        var leadDisplay = leadSh.getRange(2, 1, leadLast - 1, leadHeaders.length).getDisplayValues();
        var stageCol = leadHeaders.indexOf('Stage');
        var eventCol = leadHeaders.indexOf('Event date');
        if (eventCol < 0) eventCol = 1;
        var tokenLeadCol = leadHeaders.indexOf('Pipeline token');
        var contactCol = leadHeaders.indexOf('Contact name');
        for (var j = 0; j < leadValues.length; j++) {
          var leadToken = tokenLeadCol >= 0 ? String(leadDisplay[j][tokenLeadCol] || leadValues[j][tokenLeadCol] || '').trim() : '';
          if (skipToken && leadToken && norm_(leadToken) === skipToken) continue;
          var leadDate = isoFromLeadDate_(leadValues[j][eventCol], leadDisplay[j][eventCol]);
          if (!leadDate) leadDate = dayOf_(leadValues[j][eventCol], leadDisplay[j][eventCol]);
          if (leadDate !== wantDate) continue;
          var leadStage = stageCol >= 0 ? (leadDisplay[j][stageCol] || leadValues[j][stageCol]) : '';
          if (!bookedStageHit_(leadStage)) continue;
          var leadName = contactCol >= 0 ? String(leadDisplay[j][contactCol] || leadValues[j][contactCol] || '').trim() : '';
          return { booked: true, existingName: leadName };
        }
      }
    } catch (leadErr) {
      Logger.log('findBookedConflict_: Lead tracking lookup failed: ' + (leadErr && leadErr.message ? leadErr.message : leadErr));
    }

    return empty;
  } catch (err) {
    Logger.log('findBookedConflict_: ' + (err && err.message ? err.message : err));
    return empty;
  }
}

function shortInquiryDate_(iso) {
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!match) return String(iso || '').trim();
  return String(Number(match[2])) + '/' + String(Number(match[3])) + '/' + match[1].slice(-2);
}

function inquiryEventTypeLabel_(gig) {
  if (gig === 'Party') return 'party';
  if (gig === 'Corporate') return 'corporate event';
  return 'wedding';
}

function inquiryEventTypeDisplay_(gig) {
  if (gig === 'Party') return 'Party';
  if (gig === 'Corporate') return 'Corporate Event';
  return 'Wedding';
}

function inquiryDraftGreeting_(wedding, partner1, partner2) {
  var first1 = firstNameOf_(partner1) || String(partner1 || '').trim();
  if (wedding) {
    var first2 = firstNameOf_(partner2);
    return first2 ? 'Hi ' + first1 + ' & ' + first2 + ',' : 'Hi ' + first1 + ',';
  }
  return 'Hi ' + first1 + ',';
}

function inquiryDraftText_(wedding, gig, partner1, partner2) {
  var greeting = inquiryDraftGreeting_(wedding, partner1, partner2);
  if (wedding) {
    return [
      greeting,
      '',
      'Thank you for contacting me about music for your wedding and congratulations on your engagement! I am available on your day and I\'d be happy to help you out.',
      '',
      'My standard package for up to 6 hours starts at $4,000. That includes a combination of live music and DJ services, which you can mix up however you\'d like. The live portion includes an acoustic duo of myself and one of my musical partners. In addition to my standard package, I also offer solo and trio packages, as well as an open air photo booth.',
      '',
      'Would you like me to send you a digital brochure with more details?',
      '',
      'Best,',
      'Anders'
    ].join('\n');
  }
  var kind = inquiryEventTypeLabel_(gig);
  return [
    greeting,
    '',
    'Thank you for contacting me about music for your ' + kind + '. I am available on your date and I\'d be happy to help you out!',
    '',
    'For up to 4 hours, my price is $2,000. If you\'re interested, I also offer acoustic duo and trio options that can incorporate added elements like backup vocals, violin, and light percussion. Additional performers are $500 each.',
    '',
    'If you haven\'t already, check out the song list on my website (https://andershyattmusic.com/song-list/). As you can see, I play a wide range of music and I\'m skilled at adapting to the tastes of the room.',
    '',
    'Would you like to see a proposal or schedule a call to discuss further?',
    '',
    'Best,',
    'Anders'
  ].join('\n');
}

function inquiryDraftBody_(wedding, gig, partner1, partner2) {
  return withClientEmailSignatureText_(inquiryDraftText_(wedding, gig, partner1, partner2));
}

function inquiryDraftHtmlBody_(wedding, gig, partner1, partner2) {
  return withClientEmailSignatureHtml_(clientEmailHtmlFromText_(inquiryDraftText_(wedding, gig, partner1, partner2)));
}

function inquiryDeclineDraftText_(wedding, gig, partner1, partner2) {
  var greeting = inquiryDraftGreeting_(wedding, partner1, partner2);
  if (wedding) {
    return [
      greeting,
      '',
      'Thank you for getting in touch. Unfortunately I am already booked on that date. Otherwise I would have been happy to help you with music for your wedding.',
      '',
      'I wish you all the best and congratulations on your engagement!',
      '',
      'Best,',
      'Anders'
    ].join('\n');
  }
  var kind = inquiryEventTypeLabel_(gig);
  return [
    greeting,
    '',
    'Thank you for getting in touch. Unfortunately I am already booked on that date. Otherwise I would have been happy to help you with music for your ' + kind + '.',
    '',
    'I wish you all the best with your ' + kind + '!',
    '',
    'Best,',
    'Anders'
  ].join('\n');
}

function inquiryDeclineDraftBody_(wedding, gig, partner1, partner2) {
  return withClientEmailSignatureText_(inquiryDeclineDraftText_(wedding, gig, partner1, partner2));
}

function inquiryDeclineDraftHtmlBody_(wedding, gig, partner1, partner2) {
  return withClientEmailSignatureHtml_(clientEmailHtmlFromText_(inquiryDeclineDraftText_(wedding, gig, partner1, partner2)));
}

function inquiryAlreadyBookedNotice_(info, draft) {
  if (!info || info.alreadyBooked !== true) return '';
  var notice = 'Already booked on ' + String(info.shortDate || '').trim();
  if (info.existingName) notice += ' (' + String(info.existingName).trim() + ')';
  notice += '.';
  if (draft && draft.created) notice += ' An unavailable/decline reply draft was created.';
  else notice += ' An unavailable/decline reply draft link was prepared.';
  return notice;
}

function inquiryDraftButtonLabel_(info, draft) {
  var decline = info && info.alreadyBooked === true;
  if (draft && draft.created) return decline ? 'Open decline draft in Gmail' : 'Open reply draft in Gmail';
  return decline ? 'Create decline draft in Gmail' : 'Create reply draft in Gmail';
}

function inquiryComposeUrl_(email, subject, body) {
  return 'https://mail.google.com/mail/u/0/?view=cm&fs=1'
    + '&to=' + encodeURIComponent(email)
    + '&su=' + encodeURIComponent(subject)
    + '&body=' + encodeURIComponent(body);
}

function createInquiryReplyDraft_(email, subject, body, htmlBody) {
  try {
    var options = htmlBody ? { htmlBody: htmlBody } : null;
    var draft = options ? GmailApp.createDraft(email, subject, body, options) : GmailApp.createDraft(email, subject, body);
    return {
      created: true,
      url: gmailDraftOpenUrl_(draft)
    };
  } catch (err) {
    Logger.log('contactInquiry_: Gmail draft failed: ' + (err && err.message ? err.message : err));
    return {
      created: false,
      url: inquiryComposeUrl_(email, subject, body)
    };
  }
}

function inquiryServicesLabel_(live, dj, photobooth) {
  var selected = [];
  if (live) selected.push('Live music');
  if (dj) selected.push('DJ');
  if (photobooth) selected.push('Photo booth');
  return selected.length ? selected.join(', ') : 'None selected';
}

function inquiryNotesForEmail_(body, privateNotes, legacyNotes) {
  var raw = String((body && (body.privateNotes || body.eventDetails || body.notes || body.message)) || '').trim();
  if (raw) return raw.slice(0, 2000);
  return privateNotes || legacyNotes || '';
}

function inquiryFieldRows_(info) {
  var rows = [];
  rows.push(['Event type', info.eventTypeDisplay]);
  if (info.wedding) {
    rows.push(['Partner 1 full name', info.partner1 || '(not provided)']);
    rows.push(['Partner 2 full name', info.partner2 || '(not provided)']);
  } else {
    rows.push(['Full name', info.partner1 || '(not provided)']);
    if (info.moreInfo) rows.push(['More info', info.moreInfo]);
  }
  rows.push(['Email', info.email]);
  rows.push(['Event Date', info.shortDate]);
  rows.push(['Event Location (Venue)', info.venue || '(not provided)']);
  if (info.venueAddress) rows.push(['Venue Address', info.venueAddress]);
  if (info.guestCount) rows.push(['Estimated guest count', info.guestCount]);
  rows.push(['Services interested in', info.services]);
  rows.push(['How did you hear about Anders Hyatt Music?', info.leadSource || '(not provided)']);
  rows.push(['Referred by', info.referredBy || '']);
  if (info.notes) rows.push(['Tell us about your event', info.notes]);
  return rows;
}

function inquiryNotificationText_(info, draft) {
  var lines = ['New contact form inquiry'];
  var bookedNotice = inquiryAlreadyBookedNotice_(info, draft);
  if (bookedNotice) lines.push(bookedNotice);
  lines.push('');
  inquiryFieldRows_(info).forEach(function (row) {
    if (row[0] === 'Tell us about your event') {
      lines.push(row[0] + ':');
      lines.push(row[1]);
    } else {
      lines.push(row[0] + ': ' + row[1]);
    }
  });
  lines.push('');
  lines.push(inquiryDraftButtonLabel_(info, draft) + ': ' + draft.url);
  if (!draft.created) {
    lines.push('Automatic draft creation is off until authorizeGmailDrafts is run once in Apps Script.');
  }
  lines.push('Open Pipeline: https://andershyattmusic.com/pipeline/');
  return lines.join('\n');
}

function inquiryNotificationHtml_(info, draft) {
  var esc = digestEscape_;
  var rowsHtml = inquiryFieldRows_(info).map(function (row) {
    var value = esc(row[1]).replace(/\n/g, '<br>');
    return '<tr>'
      + '<td style="padding:8px 12px 8px 0;vertical-align:top;color:#607234;font-size:13px;font-weight:700;white-space:nowrap;">' + esc(row[0]) + '</td>'
      + '<td style="padding:8px 0;vertical-align:top;color:#243746;font-size:15px;line-height:1.45;">' + value + '</td>'
      + '</tr>';
  }).join('');
  var buttonLabel = inquiryDraftButtonLabel_(info, draft);
  var bookedNotice = inquiryAlreadyBookedNotice_(info, draft);
  var banner = bookedNotice
    ? '<div style="margin:0 0 18px;padding:12px 14px;background:#f8e6d8;border:1px solid #c47b4a;color:#7a2e12;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.45;font-weight:700;">' + esc(bookedNotice) + '</div>'
    : '';
  var note = draft.created
    ? ''
    : '<p style="margin:12px 0 0;color:#5c6750;font-size:13px;line-height:1.45;font-family:Helvetica,Arial,sans-serif;">Automatic draft creation is off until <code>authorizeGmailDrafts</code> is run once in Apps Script.</p>';
  return ''
    + '<div style="margin:0;padding:24px;background:#f8f7f4;font-family:Georgia,\'Times New Roman\',serif;color:#243746;">'
    + '<div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e4e0d6;padding:28px 28px 24px;">'
    + '<p style="margin:0 0 6px;color:#607234;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;font-family:Helvetica,Arial,sans-serif;">Anders Hyatt Music</p>'
    + '<h1 style="margin:0 0 18px;font-size:26px;line-height:1.25;font-weight:normal;color:#243746;">New inquiry from ' + esc(info.displayNames) + '</h1>'
    + banner
    + '<p style="margin:0 0 18px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#243746;">'
    + esc(info.eventTypeDisplay) + ' · ' + esc(info.shortDate)
    + '</p>'
    + '<table style="width:100%;border-collapse:collapse;font-family:Helvetica,Arial,sans-serif;">' + rowsHtml + '</table>'
    + '<p style="margin:24px 0 0;">'
    + '<a href="' + esc(draft.url) + '" style="display:inline-block;background:#607234;color:#ffffff;text-decoration:none;padding:12px 18px;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;">' + buttonLabel + '</a>'
    + '</p>'
    + note
    + '<p style="margin:16px 0 0;">'
    + '<a href="https://andershyattmusic.com/pipeline/" style="display:inline-block;background:#243746;color:#ffffff;text-decoration:none;padding:10px 16px;font-family:Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;">Open Pipeline</a>'
    + '</p>'
    + '</div></div>';
}

function notifyInquiry_(info, draft) {
  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: (info.alreadyBooked ? 'New inquiry (Already booked): ' : 'New inquiry: ') + info.displayNames + ' (' + info.eventTypeDisplay + ' · ' + info.shortDate + ')',
      body: inquiryNotificationText_(info, draft),
      htmlBody: inquiryNotificationHtml_(info, draft),
      replyTo: info.email
    });
    return true;
  } catch (err) {
    Logger.log('contactInquiry_: notification email failed: ' + (err && err.message ? err.message : err));
    return false;
  }
}

/* ---------- Inquiry reply sync (Gmail → Follow up / Brochure sent) ---------- */

var BROCHURE_URL_NEEDLE = 'andershyattmusic.com/brochure';

/** Calendar day `days` before todayIso_(), as yyyy-MM-dd. */
function isoDaysAgo_(days) {
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(todayIso_() || '').trim());
  if (!match) return todayIso_();
  var utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  utc -= (Number(days) || 0) * 24 * 60 * 60 * 1000;
  return Utilities.formatDate(new Date(utc), 'UTC', 'yyyy-MM-dd');
}

/** Inquiry start date from Stage date, or 30 days ago when that cell is blank. */
function inquiryStageDate_(value, shown) {
  var iso = dayOf_(value, shown);
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  return isoDaysAgo_(30);
}

/** True when a To/Cc header contains this address, ignoring case. */
function recipientsHaveEmail_(field, email) {
  var want = String(email || '').trim().toLowerCase();
  var text = String(field || '').toLowerCase();
  if (!want || !text) return false;
  var escaped = want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^a-z0-9._%+\\-])' + escaped + '([^a-z0-9._%+\\-]|$)').test(text);
}

/** Client email cell, split when more than one address is stored. */
function coupleClientEmails_(couple) {
  var raw = String(couple && couple.clientEmail || '').trim();
  if (!raw) return [];
  var seen = {};
  var emails = [];
  raw.split(/[,;]+/).forEach(function (part) {
    var text = String(part || '').trim();
    var angle = /<([^>]+)>/.exec(text);
    var email = String(angle ? angle[1] : text).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || seen[email]) return;
    seen[email] = true;
    emails.push(email);
  });
  if (!emails.length && raw) emails.push(raw.toLowerCase());
  return emails;
}

/** True when To or Cc includes any of these couple addresses. */
function messageToCouple_(msg, emails) {
  var to = msg.getTo();
  var cc = msg.getCc();
  for (var i = 0; i < emails.length; i++) {
    if (recipientsHaveEmail_(to, emails[i]) || recipientsHaveEmail_(cc, emails[i])) return true;
  }
  return false;
}

/** True when From is one of the couple addresses (their reply, not Anders sending). */
function messageFromCouple_(msg, emails) {
  var from = msg.getFrom();
  for (var i = 0; i < emails.length; i++) {
    if (recipientsHaveEmail_(from, emails[i])) return true;
  }
  return false;
}

/** Decode HTML entities and URL-encoding so brochure URLs can be scanned in email bodies. */
function brochureLinkSearchText_(text) {
  var raw = String(text || '');
  if (!raw) return '';
  raw = raw
    .replace(/&amp;/gi, '&')
    .replace(/&#0*38;/g, '&')
    .replace(/&#x0*26;/gi, '&');
  var lower = raw.toLowerCase();
  try {
    var decoded = decodeURIComponent(lower.replace(/\+/g, '%20'));
    if (decoded.indexOf(BROCHURE_URL_NEEDLE) !== -1) return decoded;
  } catch (err) {}
  return lower;
}

/** Query value for `c` on a brochure URL occurrence, or null when `c=` is absent. */
function brochureOccurrenceCoupleToken_(occurrence) {
  var text = String(occurrence || '');
  var q = text.indexOf('?');
  if (q === -1) return null;
  var query = text.slice(q + 1);
  var hash = query.indexOf('#');
  if (hash !== -1) query = query.slice(0, hash);
  var parts = query.split('&');
  for (var i = 0; i < parts.length; i++) {
    var part = String(parts[i] || '');
    var eq = part.indexOf('=');
    var key = String(eq === -1 ? part : part.slice(0, eq)).trim().toLowerCase();
    if (key !== 'c') continue;
    var value = eq === -1 ? '' : part.slice(eq + 1);
    try { value = decodeURIComponent(String(value).replace(/\+/g, '%20')); } catch (decodeErr) {}
    return String(value || '').replace(/[),.;:!?\]]+$/g, '').trim();
  }
  return null;
}

/** Every brochure URL occurrence in already-normalized email text. */
function brochureUrlOccurrences_(text) {
  var haystack = String(text || '');
  var found = [];
  var from = 0;
  while (from < haystack.length) {
    var idx = haystack.indexOf(BROCHURE_URL_NEEDLE, from);
    if (idx === -1) break;
    var end = idx + BROCHURE_URL_NEEDLE.length;
    while (end < haystack.length) {
      var ch = haystack.charAt(end);
      if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t' || ch === '"' || ch === "'" || ch === '<' || ch === '>') break;
      end++;
    }
    found.push(haystack.slice(idx, end));
    from = idx + BROCHURE_URL_NEEDLE.length;
  }
  return found;
}

/**
 * True when plain text or HTML contains the brochure URL, ignoring case.
 * When `token` is set, a `?c=` value for a different couple is ignored.
 * Bare brochure URLs with no `c=` still match. An omitted or empty token keeps the original any-link check.
 */
function textHasBrochureLink_(text, token) {
  var raw = String(text || '').toLowerCase();
  if (!raw) return false;
  var want = String(token || '').trim().toLowerCase();
  if (!want) {
    if (raw.indexOf(BROCHURE_URL_NEEDLE) !== -1) return true;
    try {
      return decodeURIComponent(raw.replace(/\+/g, '%20')).indexOf(BROCHURE_URL_NEEDLE) !== -1;
    } catch (err) {
      return false;
    }
  }
  var haystack = brochureLinkSearchText_(text);
  if (haystack.indexOf(BROCHURE_URL_NEEDLE) === -1) return false;
  var occurrences = brochureUrlOccurrences_(haystack);
  for (var i = 0; i < occurrences.length; i++) {
    var found = brochureOccurrenceCoupleToken_(occurrences[i]);
    if (found == null || found === '') return true;
    if (found.toLowerCase() === want) return true;
  }
  return false;
}

/** True when a sent message's plain or HTML body contains the brochure URL. */
function messageHasBrochureLink_(msg, token) {
  var plain = '';
  var html = '';
  try { plain = msg.getPlainBody(); } catch (plainErr) {}
  try { html = msg.getBody(); } catch (htmlErr) {}
  return textHasBrochureLink_(plain, token) || textHasBrochureLink_(html, token);
}

/**
 * Scan Gmail for sent mail to these couple addresses in the last 30 days.
 * replied: a non-draft message to the couple on or after replyStageDate.
 * brochure: a non-draft message to the couple whose body contains the brochure URL.
 * brochureStageDate, when set, ignores brochure mail sent before that day.
 * token, when set, ignores brochure URLs whose `c=` value belongs to a different couple.
 * Self-notifications to NOTIFY_EMAIL are ignored because To/Cc must include the couple.
 */
function inquirySentMailFlags_(emails, replyStageDate, brochureStageDate, token) {
  var flags = { replied: false, brochure: false };
  if (!emails || !emails.length) return flags;
  var seenThreads = {};
  for (var e = 0; e < emails.length; e++) {
    var email = emails[e];
    var threads = GmailApp.search('in:sent to:' + email + ' newer_than:30d', 0, 10);
    for (var t = 0; t < threads.length; t++) {
      var threadId = threads[t].getId();
      if (seenThreads[threadId]) continue;
      seenThreads[threadId] = true;
      var messages = threads[t].getMessages();
      for (var m = 0; m < messages.length; m++) {
        var msg = messages[m];
        if (msg.isDraft()) continue;
        if (messageFromCouple_(msg, emails)) continue;
        if (!messageToCouple_(msg, emails)) continue;
        var sent = Utilities.formatDate(msg.getDate(), sheetTz_(), 'yyyy-MM-dd');
        if (replyStageDate && sent >= replyStageDate) flags.replied = true;
        if ((!brochureStageDate || sent >= brochureStageDate) && messageHasBrochureLink_(msg, token)) flags.brochure = true;
        if (flags.replied && flags.brochure) return flags;
      }
    }
  }
  return flags;
}

/**
 * True when Gmail has a non-draft sent message to `email` on or after `stageDate`.
 * Search is limited to the last 30 days; the Stage date check drops older threads.
 */
function inquiryHasSentReply_(email, stageDate) {
  return inquirySentMailFlags_([String(email || '').trim().toLowerCase()].filter(Boolean), stageDate).replied;
}

/** Write a Pipeline stage on the Couples row and keep Lead tracking in sync. */
function advanceSyncedLeadStage_(sh, couple, statusCol, stageDateCol, stage) {
  if (statusCol >= 0) sh.getRange(couple.row, statusCol + 1).setValue(stage);
  if (stageDateCol >= 0) {
    sh.getRange(couple.row, stageDateCol + 1).setNumberFormat('@');
    sh.getRange(couple.row, stageDateCol + 1).setValue(todayIso_());
  }
  SpreadsheetApp.flush();
  if (couple.token) syncLeadFromCouple_(couple.token);
}

/**
 * Time-driven sync:
 * - Inquiry lead Anders emailed since Stage date, without a brochure link → Follow up
 * - Inquiry or Follow up lead Anders emailed a brochure link → Brochure sent
 * Later stages are left alone. Run installInquiryReplyTrigger once from the editor
 * to schedule this every 5 minutes.
 */
function syncRepliedInquiries() {
  var checked = 0;
  var moved = 0;
  var errors = 0;
  var touchedTokens = [];
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sh = ss.getSheetByName(COUPLES_SHEET);
  if (!sh) {
    Logger.log('syncRepliedInquiries: Couples sheet is missing.');
    return finishScheduledSync_({ ok: true, checked: 0, moved: 0 });
  }
  ensureHeaders_(sh, ['Stage date', 'Client email']);
  var headers = headerRow_(sh);
  var last = sh.getLastRow();
  if (last < 2) {
    Logger.log('syncRepliedInquiries: checked 0, moved 0');
    return finishScheduledSync_({ ok: true, checked: 0, moved: 0 });
  }

  var statusCol = headers.indexOf('Booking status');
  var stageDateCol = headers.indexOf('Stage date');
  var closedCol = headers.indexOf('Status');
  var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
  var display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
  var couples = [];
  values.forEach(function (row, index) {
    if (closedCol >= 0 && norm_(row[closedCol]) === 'closed') return;
    var get = function (h) { var idx = headers.indexOf(h); return idx === -1 ? '' : row[idx]; };
    var txt = function (h) { var idx = headers.indexOf(h); return idx === -1 ? '' : String(display[index][idx] == null ? '' : display[index][idx]).trim(); };
    var dateCol = headers.indexOf('Event Date');
    var summary = coupleSummary_(get, txt, dayOf_(get('Event Date'), dateCol === -1 ? '' : display[index][dateCol]));
    summary.row = index + 2;
    couples.push(summary);
  });
  overlayLeadStages_(couples);

  for (var c = 0; c < couples.length; c++) {
    var couple = couples[c];
    var stage = leadStage_(couple.bookingStatus);
    if (stage !== 'Inquiry' && stage !== 'Follow up') continue;
    var emails = coupleClientEmails_(couple);
    if (!emails.length) continue;
    checked++;
    try {
      var inquiryDate = stage === 'Inquiry' ? inquiryStageDate_('', couple.stageDate) : '';
      var flags = inquirySentMailFlags_(emails, inquiryDate, inquiryDate, couple.token);
      var next = '';
      if (flags.brochure) next = 'Brochure sent';
      else if (stage === 'Inquiry' && flags.replied) next = 'Follow up';
      if (!next) continue;
      advanceSyncedLeadStage_(sh, couple, statusCol, stageDateCol, next);
      moved++;
      if (couple.token) touchedTokens.push(couple.token);
    } catch (err) {
      errors++;
      Logger.log('syncRepliedInquiries: row ' + couple.row + ' failed: ' + (err && err.message ? err.message : err));
    }
  }

  Logger.log('syncRepliedInquiries: checked ' + checked + ', moved ' + moved + (errors ? ', errors ' + errors : ''));
  var result = finishScheduledSync_({ ok: true, checked: checked, moved: moved });
  pushCouplesToCache_(touchedTokens);
  return result;
}

function finishScheduledSync_(result) {
  try { result.sentContracts = syncSentContracts_(); }
  catch (err) {
    Logger.log('syncSentContracts_ failed: ' + (err && err.message ? err.message : err));
    result.sentContracts = { ok: false };
  }
  try { result.signedContracts = syncSignedContracts_(); }
  catch (err) {
    Logger.log('syncSignedContracts_ failed: ' + (err && err.message ? err.message : err));
    result.signedContracts = { ok: false };
  }
  try {
    if (stripeSecretKey_()) result.stripePayments = syncStripePayments_();
  } catch (err) {
    Logger.log('syncStripePayments_ failed: ' + (err && err.message ? err.message : err));
    result.stripePayments = { ok: false };
  }
  return result;
}

/** Idempotent installer for the 5-minute Inquiry reply trigger. Run once from the editor. */
function installInquiryReplyTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'syncRepliedInquiries') ScriptApp.deleteTrigger(triggers[i]);
  }
  ScriptApp.newTrigger('syncRepliedInquiries').timeBased().everyMinutes(5).create();
  Logger.log('Installed syncRepliedInquiries to run every 5 minutes.');
}

/**
 * Idempotent installer for the 1-minute contract trigger.
 * syncSignedContracts picks up both eSignature request (Contract sent) and
 * eSigned Document Ready emails. Keep this handler name so an existing
 * 1-minute trigger does not need to be reinstalled after deploying Code.gs.
 */
function installSignedContractTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'syncSignedContracts') ScriptApp.deleteTrigger(triggers[i]);
  }
  ScriptApp.newTrigger('syncSignedContracts').timeBased().everyMinutes(1).create();
  Logger.log('Installed syncSignedContracts to run every 1 minute.');
}

/* ---------- Signed contracts + Stripe Checkout ---------- */

var COUPLE_PLANNER_ORIGIN = 'https://andershyattmusic.com/planner/';
var PROCESSED_ESIGN_MSG_IDS = 'PROCESSED_ESIGN_MSG_IDS';
var PROCESSED_ESIGN_SENT_MSG_IDS = 'PROCESSED_ESIGN_SENT_MSG_IDS';
var PROCESSED_STRIPE_SESSION_IDS = 'PROCESSED_STRIPE_SESSION_IDS';
var STRIPE_PENDING_PAYMENTS = 'STRIPE_PENDING_PAYMENTS';
var PROCESSED_ID_CAP = 250;

function couplePlannerLink_(token) {
  return COUPLE_PLANNER_ORIGIN + '?c=' + encodeURIComponent(String(token || '').trim());
}

function couplePayLink_(token) {
  return 'https://andershyattmusic.com/pay/?c=' + encodeURIComponent(String(token || '').trim());
}

function stripeCheckoutReturnBase_(token, surface) {
  return String(surface || '').trim() === 'pay' ? couplePayLink_(token) : couplePlannerLink_(token);
}

var CLIENT_EMAIL_SIGNATURE_HTML = '<div dir="ltr"><div>--</div><div><b>ANDERS HYATT MUSIC</b></div><div><font size="1">(c) 215-407-8454</font></div><div><font size="1"><a href="https://andershyattmusic.com" target="_blank">Website</a> • <a href="https://www.instagram.com/andershyattmusic/" target="_blank">Instagram</a> • <a href="https://www.youtube.com/@andershyattmusic" target="_blank">YouTube</a></font></div></div>';
var CLIENT_EMAIL_SIGNATURE_TEXT = '--\nANDERS HYATT MUSIC\n(c) 215-407-8454\nandershyattmusic.com';

function withClientEmailSignatureText_(text) {
  var body = String(text == null ? '' : text).replace(/\s+$/, '');
  if (body.indexOf(CLIENT_EMAIL_SIGNATURE_TEXT) >= 0) return body;
  return body + '\n\n' + CLIENT_EMAIL_SIGNATURE_TEXT;
}

function withClientEmailSignatureHtml_(html) {
  var body = String(html == null ? '' : html);
  if (body.indexOf('ANDERS HYATT MUSIC') >= 0 && body.indexOf('andershyattmusic.com') >= 0) return body;
  return body + '<br><br>' + CLIENT_EMAIL_SIGNATURE_HTML;
}

function clientEmailHtmlFromText_(text) {
  return String(text == null ? '' : text).split('\n').map(function (line) {
    return htmlEscape_(line);
  }).join('<br>');
}

function htmlEscape_(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function paymentAmountDollars_(value) {
  var text = String(value == null ? '' : value).replace(/[$,\s]/g, '');
  if (!text) return 0;
  var n = Number(text);
  return isFinite(n) && n > 0 ? n : 0;
}

function stripeCheckoutCents_(amountDollars, method) {
  var amount = Number(amountDollars);
  if (!isFinite(amount) || amount <= 0) return 0;
  if (method === 'ach') return Math.round(amount * 0.99 * 100);
  return Math.round(amount * 100);
}

function stripeSessionToken_(session) {
  if (!session || typeof session !== 'object') return '';
  var meta = session.metadata && session.metadata.token ? String(session.metadata.token).trim() : '';
  if (meta) return meta;
  return String(session.client_reference_id || '').trim();
}

function stripePaymentIntentStatus_(session) {
  var intent = session && session.payment_intent;
  if (!intent || typeof intent === 'string') return '';
  return String(intent.status || '').trim();
}

/**
 * paid: card settled or ACH cleared.
 * pending: Checkout completed, ACH still processing.
 * failed: expired Checkout or a returned/failed bank debit.
 * open: couple has not finished Checkout.
 */
function stripeSessionPaymentState_(session) {
  if (!session || typeof session !== 'object') return '';
  if (!stripeSessionToken_(session)) return '';
  var paymentStatus = String(session.payment_status || '').trim();
  var status = String(session.status || '').trim();
  var intentStatus = stripePaymentIntentStatus_(session);
  if (paymentStatus === 'paid' || intentStatus === 'succeeded') return 'paid';
  if (status === 'expired' || intentStatus === 'canceled') return 'failed';
  if (status === 'complete' && intentStatus === 'requires_payment_method') return 'failed';
  if (status === 'complete' && (paymentStatus === 'unpaid' || intentStatus === 'processing' || intentStatus === 'requires_action')) {
    return 'pending';
  }
  if (status === 'open') return 'open';
  return '';
}

function stripeSessionShouldFulfill_(session) {
  return stripeSessionPaymentState_(session) === 'paid';
}

function parseEsignedContractSubject_(subject) {
  var text = String(subject || '').trim();
  if (!text) return null;
  var quoted = /"([^"]+)"/.exec(text);
  var title = quoted ? quoted[1] : text.replace(/^(?:eSigned Document Ready:|eSignature request for)\s*/i, '');
  var match = /Contract\s*[\u2013\u2014-]\s*(.+?)\s*\((\d{4}-\d{2}-\d{2})\)/i.exec(title);
  if (!match) return null;
  var names = String(match[1] || '').replace(/\s+/g, ' ').trim();
  var eventDate = match[2];
  if (!names || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return null;
  return { names: names, eventDate: eventDate };
}

/** Pre-contract Pipeline stages that may move forward to Contract sent. */
function canAdvanceToContractSent_(status) {
  var raw = String(status == null ? '' : status).trim();
  if (!raw) return true;
  if (raw === 'Not booked' || raw === 'Not yet booked') return true;
  return raw === 'Inquiry' || raw === 'Follow up' || raw === 'Brochure sent' || raw === 'Brochure submitted';
}

/**
 * Move a Couples row to Contract sent when the card is still empty or in a
 * pre-contract stage. Booked, Completed, Archive, and Contract sent stay put.
 */
function advanceCoupleToContractSent_(couple) {
  if (!couple || !couple.sheet || !couple.row) return false;
  ensureHeaders_(couple.sheet, ['Stage date']);
  var fields = coupleRowFields_(couple.sheet, couple.row);
  var status = fields.txt('Booking status');
  if (!status) status = String(fields.get('Booking status') == null ? '' : fields.get('Booking status')).trim();
  if (!canAdvanceToContractSent_(status)) return false;
  advanceSyncedLeadStage_(
    couple.sheet,
    { row: couple.row, token: fields.txt('Token') },
    fields.headers.indexOf('Booking status'),
    fields.headers.indexOf('Stage date'),
    'Contract sent'
  );
  return true;
}

function coupleNamesMatch_(left, right) {
  var a = contractNormName_(left);
  var b = contractNormName_(right);
  return Boolean(a) && a === b;
}

function stripeSecretKey_() {
  try {
    return String(PropertiesService.getScriptProperties().getProperty('STRIPE_SECRET_KEY') || '').trim();
  } catch (err) {
    return '';
  }
}

function readProcessedIds_(key) {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(key);
    var parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.map(function (id) { return String(id); }) : [];
  } catch (err) {
    return [];
  }
}

function processedIdSet_(key) {
  var set = {};
  readProcessedIds_(key).forEach(function (id) { if (id) set[id] = true; });
  return set;
}

function rememberProcessedId_(key, id) {
  var want = String(id || '').trim();
  if (!want) return;
  var ids = readProcessedIds_(key).filter(function (item) { return item && item !== want; });
  ids.push(want);
  if (ids.length > PROCESSED_ID_CAP) ids = ids.slice(ids.length - PROCESSED_ID_CAP);
  PropertiesService.getScriptProperties().setProperty(key, JSON.stringify(ids));
}

function coupleRowFields_(sh, row) {
  var headers = headerRow_(sh);
  var width = Math.max(headers.length, 1);
  var values = sh.getRange(row, 1, 1, width).getValues()[0];
  var display = sh.getRange(row, 1, 1, width).getDisplayValues()[0];
  return {
    headers: headers,
    get: function (name) {
      var i = headers.indexOf(name);
      return i === -1 ? '' : values[i];
    },
    txt: function (name) {
      var i = headers.indexOf(name);
      return i === -1 ? '' : String(display[i] == null ? '' : display[i]).trim();
    }
  };
}

function putCoupleField_(sh, row, header, value) {
  var headers = headerRow_(sh);
  var i = headers.indexOf(header);
  if (i === -1) return false;
  sh.getRange(row, i + 1).setValue(value);
  return true;
}

function tickCoupleBookingTask_(sh, row, taskName) {
  var fields = coupleRowFields_(sh, row);
  if (fields.headers.indexOf('Booking tasks') === -1) return false;
  var tasks = jsonObject_(fields.get('Booking tasks'));
  tasks[taskName] = true;
  putCoupleField_(sh, row, 'Booking tasks', JSON.stringify(tasks));
  return true;
}

function findCoupleByNameAndDate_(names, eventDate) {
  var sh = couplesSheet_();
  var last = sh.getLastRow();
  if (last < 2) return null;
  var headers = headerRow_(sh);
  var nameCol = headers.indexOf('Couple Names');
  var dateCol = headers.indexOf('Event Date');
  var closedCol = headers.indexOf('Status');
  if (nameCol === -1 || dateCol === -1) return null;
  var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
  var display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
  var hits = [];
  for (var i = 0; i < values.length; i++) {
    if (closedCol >= 0 && norm_(values[i][closedCol]) === 'closed') continue;
    var rowNames = String(values[i][nameCol] == null ? '' : values[i][nameCol]).trim();
    var rowDate = dayOf_(values[i][dateCol], display[i][dateCol]);
    if (coupleNamesMatch_(rowNames, names) && rowDate === eventDate) {
      hits.push({ sheet: sh, row: i + 2, names: rowNames, date: rowDate });
    }
  }
  if (hits.length !== 1) return null;
  return hits[0];
}

function signedContractPdf_(message) {
  var attachments = [];
  try { attachments = message.getAttachments() || []; } catch (err) { attachments = []; }
  for (var i = 0; i < attachments.length; i++) {
    var blob = attachments[i];
    var name = '';
    var type = '';
    try { name = String(blob.getName() || ''); } catch (nameErr) {}
    try { type = String(blob.getContentType() || ''); } catch (typeErr) {}
    if (/pdf/i.test(type) || /\.pdf$/i.test(name)) return blob;
  }
  return null;
}

function saveSignedContractPdf_(couple, blob, parsed) {
  var fields = coupleRowFields_(couple.sheet, couple.row);
  var eventType = fields.txt('Event Type') || fields.txt('Gig type') || 'Wedding';
  var plan = {
    eventIso: parsed.eventDate,
    names: couple.names || parsed.names,
    eventType: eventType
  };
  var folders = contractFolderFor_(plan, {});
  var fileName = 'Signed Contract \u2013 ' + contractSafeFileName_(plan.names) + ' (' + plan.eventIso + ').pdf';
  try { blob.setName(fileName); } catch (nameErr) {}
  var file = folders.contract.createFile(blob);
  try { file.setName(fileName); } catch (renameErr) {}
  return file.getUrl();
}

var SIGNED_CONTRACT_TEAM_ANDERS_FULL = 'Anders Hyatt (guitar, vocals, DJ, emcee)';
var SIGNED_CONTRACT_TEAM_ANDERS_LIVE = 'Anders Hyatt (guitar, vocals)';
var SIGNED_CONTRACT_TEAM_ANDERS_DJ = 'Anders Hyatt (DJ, emcee)';
var SIGNED_CONTRACT_TEAM_BEN_FULL = 'Ben Rogers (violin, vocals, DJ)';
var SIGNED_CONTRACT_TEAM_BEN_LIVE = 'Ben Rogers (violin, vocals)';
var SIGNED_CONTRACT_TEAM_ANGELLA = 'Angella Irwin (percussion, vocals)';
var SIGNED_CONTRACT_TEAM_BOOTH = 'Photo booth attendant';
var SIGNED_CONTRACT_COUPLE_FIELDS = [
  ['Team', 'team'],
  ['Start Time', 'startTime'],
  ['Length of Service', 'lengthOfService'],
  ['Client phone', 'clientPhone'],
  ['Photo booth start', 'photoBoothStart'],
  ['Photo booth end', 'photoBoothEnd']
];

function signedContractNormalizeText_(text) {
  return String(text || '').replace(/\u00a0/g, ' ').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function signedContractVendorLabelRe_() {
  return /VENDOR\s*\(\s*["\u201c\u201d']?Vendor["\u201c\u201d']?\s*\)/i;
}

function signedContractClientLabelRe_() {
  return /CLIENT\s*\(\s*["\u201c\u201d']?Client["\u201c\u201d']?\s*\)/i;
}

function signedContractTimeToken_() {
  return '(\\d{1,2}:\\d{2}\\s*[AaPp]\\.?[Mm]\\.?)';
}

function signedContractRangeSep_() {
  return '\\s*(?:[\\u2013\\u2014\\-]|to)\\s*';
}

function signedContractClock_(value) {
  var text = String(value || '').replace(/\./g, '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return clockText_(text) || '';
}

function signedContractMinutes_(label) {
  var match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/.exec(String(label || '').trim());
  if (!match) return null;
  var hour = Number(match[1]);
  var minute = Number(match[2]);
  var suffix = match[3];
  if (suffix === 'AM') hour = hour === 12 ? 0 : hour;
  else hour = hour === 12 ? 12 : hour + 12;
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function signedContractLengthOfService_(startLabel, endLabel) {
  var start = signedContractMinutes_(startLabel);
  var end = signedContractMinutes_(endLabel);
  if (start == null || end == null) return '';
  var diff = end - start;
  if (diff <= 0) diff += 24 * 60;
  var hours = diff / 60;
  if (Math.abs(hours - 1) < 1e-9) return '1 hour';
  if (Math.abs(hours - Math.round(hours)) < 1e-9) return Math.round(hours) + ' hours';
  var tenths = Math.round(hours * 10) / 10;
  return tenths + ' hours';
}

function signedContractMatchRange_(text, pattern) {
  var match = pattern.exec(String(text || ''));
  if (!match) return null;
  var start = signedContractClock_(match[1]);
  var end = signedContractClock_(match[2]);
  if (!start || !end) return null;
  return { start: start, end: end };
}

function signedContractMusicRange_(text) {
  var time = signedContractTimeToken_();
  var sep = signedContractRangeSep_();
  var src = String(text || '');
  return signedContractMatchRange_(src, new RegExp('Performance Time:\\s*' + time + sep + time, 'i')) ||
    signedContractMatchRange_(src, new RegExp('Service Time:\\s*' + time + sep + time, 'i')) ||
    signedContractMatchRange_(src, new RegExp('(?:Timing[:\\s]+)?Music\\s+' + time + sep + time, 'i')) ||
    signedContractMatchRange_(src, new RegExp('starting at\\s+' + time + '\\s+and ending at\\s+' + time, 'i'));
}

function signedContractPhotoBoothRange_(text, boothOnly) {
  var time = signedContractTimeToken_();
  var sep = signedContractRangeSep_();
  var src = String(text || '');
  var range = signedContractMatchRange_(src, new RegExp('Photo Booth\\s+' + time + sep + time, 'i')) ||
    signedContractMatchRange_(src, new RegExp('Photo Booth[\\s\\S]{0,120}?from\\s+' + time + '\\s+to\\s+' + time, 'i')) ||
    signedContractMatchRange_(src, new RegExp('(?:booth|attendant)[\\s\\S]{0,80}?from\\s+' + time + '\\s+to\\s+' + time, 'i'));
  if (range) return range;
  if (boothOnly) {
    return signedContractMatchRange_(src, new RegExp('Service Time:\\s*' + time + sep + time, 'i')) ||
      signedContractMatchRange_(src, new RegExp('from\\s+' + time + '\\s+to\\s+' + time, 'i'));
  }
  return null;
}

function signedContractPackageKind_(text) {
  var src = String(text || '');
  if (/photo\s*booth\s*only/i.test(src)) return 'booth';
  if (/\bdj only\b/i.test(src)) return 'dj';
  if (/live music only/i.test(src)) return 'live';
  if (/full wedding package|live\s*&\s*dj|live and dj/i.test(src)) return 'full';
  if (/photo booth\s*[\u2014\u2013\-]\s*up to/i.test(src) && !/live (?:solo|duo|trio) music|dj\s*&\s*emcee|guitar/i.test(src)) return 'booth';
  if (/dj\s*&\s*emcee/i.test(src) && !/live (?:solo|duo|trio) music|guitar,\s*vocals/i.test(src)) return 'dj';
  if (/live (?:solo|duo|trio) music/i.test(src) && !/dj\s*&\s*emcee/i.test(src)) return 'live';
  return 'full';
}

function signedContractHasPhotoBooth_(text, kind) {
  if (kind === 'booth') return true;
  var src = String(text || '');
  if (/optional add-on:\s*photo booth/i.test(src)) return true;
  if (/\d+\s*-?\s*hour photo booth/i.test(src)) return true;
  if (/photo booth\s+\d{1,2}:\d{2}/i.test(src)) return true;
  if (/photo booth attendant/i.test(src)) return true;
  if (/photo booth failure/i.test(src)) return true;
  return false;
}

function signedContractHasBen_(text) {
  var src = String(text || '');
  if (/solo guitar/i.test(src) && !/\btrio\b/i.test(src) && !/violin duo/i.test(src)) return false;
  return /\bben rogers\b/i.test(src) || /guitar\s*&\s*violin/i.test(src) || /\bben adds violin\b/i.test(src) ||
    /\banders and ben\b/i.test(src) || /\btrio\b/i.test(src) || /live trio music/i.test(src);
}

function signedContractHasAngella_(text) {
  var src = String(text || '');
  if (/solo guitar/i.test(src) && !/\btrio\b/i.test(src) && !/percussion duo/i.test(src)) return false;
  if (/guitar\s*&\s*violin duo/i.test(src) && !/\btrio\b/i.test(src) && !/percussion/i.test(src) && !/\bangella\b/i.test(src)) return false;
  return /\bangella(?:\s+irwin)?\b/i.test(src) || /guitar\s*&\s*percussion/i.test(src) || /\btrio\b/i.test(src) ||
    /live trio music/i.test(src) || /angella adds/i.test(src);
}

function signedContractTeam_(text) {
  var src = String(text || '');
  var kind = signedContractPackageKind_(src);
  var booth = signedContractHasPhotoBooth_(src, kind);
  var lines = [];
  if (kind === 'booth') {
    lines.push(SIGNED_CONTRACT_TEAM_BOOTH);
    return lines.join('\n');
  }
  if (kind === 'dj') {
    lines.push(SIGNED_CONTRACT_TEAM_ANDERS_DJ);
    if (booth) lines.push(SIGNED_CONTRACT_TEAM_BOOTH);
    return lines.join('\n');
  }
  var liveOnly = kind === 'live';
  lines.push(liveOnly ? SIGNED_CONTRACT_TEAM_ANDERS_LIVE : SIGNED_CONTRACT_TEAM_ANDERS_FULL);
  if (signedContractHasBen_(src)) lines.push(liveOnly ? SIGNED_CONTRACT_TEAM_BEN_LIVE : SIGNED_CONTRACT_TEAM_BEN_FULL);
  if (signedContractHasAngella_(src)) lines.push(SIGNED_CONTRACT_TEAM_ANGELLA);
  if (booth) lines.push(SIGNED_CONTRACT_TEAM_BOOTH);
  return lines.join('\n');
}

function signedContractPhoneDigits_(value) {
  var digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.charAt(0) === '1') digits = digits.slice(1);
  return digits;
}

function signedContractPhoneMatches_(text) {
  var re = /(?:\+?1[\s.\-]*)?(?:\(?\d{3}\)?[\s.\-]*)\d{3}[\s.\-]*\d{4}/g;
  var src = String(text || '');
  var out = [];
  var match;
  while ((match = re.exec(src))) {
    var digits = signedContractPhoneDigits_(match[0]);
    if (digits.length !== 10) continue;
    out.push({ text: match[0].replace(/\s+/g, ' ').trim(), digits: digits, index: match.index });
  }
  return out;
}

function signedContractSectionStop_(text) {
  var stop = String(text || '').search(/\n\s*(?:ARTIST SIGNATURE|CLIENT(?:\s+\d+)? SIGNATURE|IN WITNESS WHEREOF)\b/i);
  return stop === -1 ? String(text || '') : String(text || '').slice(0, stop);
}

function signedContractSingleColumnClientText_(src, clientAt) {
  var rest = src.slice(clientAt);
  var vendorAfter = rest.slice(1).search(signedContractVendorLabelRe_());
  if (vendorAfter !== -1) rest = rest.slice(0, vendorAfter + 1);
  return signedContractSectionStop_(rest);
}

function signedContractTwoColumnClientText_(src, vendorMatch, clientMatch) {
  var start = Math.min(vendorMatch ? vendorMatch.index : clientMatch.index, clientMatch.index);
  var rest = signedContractSectionStop_(src.slice(start));
  var lines = rest.split('\n');
  var header = lines[0] || '';
  var clientCol = header.search(signedContractClientLabelRe_());
  var vendorCol = header.search(signedContractVendorLabelRe_());
  var clientOnRight = clientCol === -1 || vendorCol === -1 ? true : clientCol > vendorCol;
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    if (line.indexOf('\t') !== -1) {
      var parts = line.split('\t');
      out.push(clientOnRight ? parts[parts.length - 1] : parts[0]);
      continue;
    }
    var phones = signedContractPhoneMatches_(line);
    if (phones.length >= 2) {
      out.push(clientOnRight ? phones[phones.length - 1].text : phones[0].text);
      continue;
    }
    if (clientOnRight && clientCol > 0) {
      if (line.length > clientCol) out.push(line.slice(clientCol));
      continue;
    }
    if (!clientOnRight && vendorCol > 0) {
      out.push(line.slice(0, vendorCol));
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

function signedContractClientPhone_(text) {
  var src = signedContractNormalizeText_(text);
  var vendorMatch = signedContractVendorLabelRe_().exec(src);
  var clientMatch = signedContractClientLabelRe_().exec(src);
  if (!clientMatch) return '';
  var twoColumn = false;
  if (vendorMatch) {
    var lineStart = src.lastIndexOf('\n', vendorMatch.index) + 1;
    var lineEnd = src.indexOf('\n', vendorMatch.index);
    if (lineEnd === -1) lineEnd = src.length;
    var vendorLine = src.slice(lineStart, lineEnd);
    if (signedContractClientLabelRe_().test(vendorLine) && signedContractVendorLabelRe_().test(vendorLine)) twoColumn = true;
    else if (clientMatch.index < vendorMatch.index) twoColumn = true;
  }
  var section = twoColumn
    ? signedContractTwoColumnClientText_(src, vendorMatch, clientMatch)
    : signedContractSingleColumnClientText_(src, clientMatch.index);
  var phones = signedContractPhoneMatches_(section);
  if (!phones.length) return '';
  return phones[0].text;
}

function parseSignedContractFields_(text) {
  var src = signedContractNormalizeText_(text);
  var kind = signedContractPackageKind_(src);
  var booth = signedContractHasPhotoBooth_(src, kind);
  var music = signedContractMusicRange_(src);
  var boothRange = booth ? signedContractPhotoBoothRange_(src, kind === 'booth') : null;
  if (kind === 'booth' && !music && boothRange) music = boothRange;
  return {
    team: signedContractTeam_(src),
    startTime: music ? music.start : '',
    lengthOfService: music ? signedContractLengthOfService_(music.start, music.end) : '',
    clientPhone: signedContractClientPhone_(src),
    photoBoothStart: boothRange ? boothRange.start : '',
    photoBoothEnd: boothRange ? boothRange.end : ''
  };
}

function applySignedContractBlankFields_(sh, row, extracted) {
  extracted = extracted || {};
  var fields = coupleRowFields_(sh, row);
  var written = [];
  for (var i = 0; i < SIGNED_CONTRACT_COUPLE_FIELDS.length; i++) {
    var header = SIGNED_CONTRACT_COUPLE_FIELDS[i][0];
    var key = SIGNED_CONTRACT_COUPLE_FIELDS[i][1];
    var value = extracted[key] == null ? '' : String(extracted[key]).trim();
    if (!value) continue;
    if (fields.txt(header)) continue;
    if (putCoupleField_(sh, row, header, value)) written.push(header);
  }
  return written;
}

function signedContractUploadPdfAsDoc_(blob) {
  var boundary = 'signedcontract' + String(new Date().getTime());
  var metadata = JSON.stringify({
    name: 'Signed contract text extract',
    mimeType: 'application/vnd.google-apps.document'
  });
  var preamble =
    '--' + boundary + '\r\n' +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    metadata + '\r\n' +
    '--' + boundary + '\r\n' +
    'Content-Type: application/pdf\r\n\r\n';
  var closeDelim = '\r\n--' + boundary + '--';
  var payload = Utilities.newBlob(preamble).getBytes()
    .concat(blob.getBytes())
    .concat(Utilities.newBlob(closeDelim).getBytes());
  var response = UrlFetchApp.fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
    {
      method: 'post',
      contentType: 'multipart/related; boundary=' + boundary,
      payload: payload,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      muteHttpExceptions: true
    }
  );
  var code = response.getResponseCode();
  var body = response.getContentText();
  if (code < 200 || code >= 300) throw new Error('Drive PDF conversion upload failed: ' + code + ' ' + body);
  var parsed = JSON.parse(body);
  if (!parsed || !parsed.id) throw new Error('Drive PDF conversion upload missing file id');
  return String(parsed.id);
}

function signedContractPdfText_(blob) {
  var tempId = '';
  try {
    tempId = signedContractUploadPdfAsDoc_(blob);
    return DocumentApp.openById(tempId).getBody().getText();
  } finally {
    if (tempId) DriveApp.getFileById(tempId).setTrashed(true);
  }
}

function fillCoupleFieldsFromSignedContract_(couple, blob) {
  var text = signedContractPdfText_(blob);
  var extracted = parseSignedContractFields_(text);
  applySignedContractBlankFields_(couple.sheet, couple.row, extracted);
  return extracted;
}

var SIGNED_CONTRACT_PAYMENT_SUBJECT = "You're almost booked! One last step";
var SIGNED_CONTRACT_PAYMENT_SUBJECT_LEGACY = 'Next step to finalize your booking: First payment';

function isSignedContractPaymentSubject_(subject) {
  var text = String(subject == null ? '' : subject).trim();
  return text === SIGNED_CONTRACT_PAYMENT_SUBJECT || text === SIGNED_CONTRACT_PAYMENT_SUBJECT_LEGACY;
}

function paymentMoneyLabel_(value) {
  var text = String(value == null ? '' : value).replace(/[$,\s]/g, '').trim();
  if (!text) return '';
  var n = Number(text);
  if (!isFinite(n)) return '';
  return '$' + contractAmount_(n);
}

function signedContractPaymentDetails_(token, fields) {
  fields = fields || null;
  if (!fields && token) {
    try {
      var couple = findCouple_(token);
      if (couple) fields = coupleRowFields_(couple.sheet, couple.row);
    } catch (lookupErr) { fields = null; }
  }
  if (!fields) return {};
  var eventIso = dayOf_(fields.get('Event Date'), fields.txt('Event Date'));
  var eventType = String(fields.txt('Event Type') || fields.txt('Gig type') || 'Wedding').trim();
  var due = String(fields.txt('Balance due date') || '').trim() || contractDefaultBalanceDue_(eventIso, eventType);
  return {
    retainer: fields.txt('Retainer') || fields.get('Retainer'),
    balance: fields.txt('Balance') || fields.get('Balance'),
    balanceDue: due,
    eventIso: eventIso,
    eventType: eventType
  };
}

function signedContractPaymentBalanceDueLabel_(payment) {
  payment = payment || {};
  var dueRaw = String(payment.balanceDue || '').trim();
  if (!dueRaw && payment.eventIso) dueRaw = contractDefaultBalanceDue_(payment.eventIso, payment.eventType);
  if (!dueRaw) return '';
  return /^upon signing$/i.test(dueRaw) ? 'upon signing' : contractLongDate_(dueRaw);
}

function signedContractPaymentBalanceAmount_(payment) {
  payment = payment || {};
  var raw = String(payment.balance == null ? '' : payment.balance).replace(/[$,\s]/g, '').trim();
  if (!raw || Number(raw) === 0) return '';
  return paymentMoneyLabel_(payment.balance);
}

function signedContractPaymentEmailBodies_(names, token, payment) {
  var greeting = brochureDraftGreeting_(null, names);
  var link = couplePayLink_(token);
  var details = payment || signedContractPaymentDetails_(token);
  var retainer = paymentMoneyLabel_(details.retainer);
  var retainerPhrase = retainer ? retainer + ' retainer' : 'retainer';
  var thanks = 'Thank you for signing! Your date is almost locked in. The last step is your ' + retainerPhrase + '.';
  var payText = 'Pay your retainer: ' + link;
  var payHtml = '<a href="' + htmlEscape_(link) + '" style="display:inline-block;background:#304D33;color:#ffffff;padding:10px 18px;border-radius:4px;text-decoration:none;font-weight:700;">Pay your retainer</a>';
  var achLine = 'You can save 1% by paying with bank transfer (ACH), or pay by card or Apple Pay.';
  var balance = signedContractPaymentBalanceAmount_(details);
  var dueLabel = signedContractPaymentBalanceDueLabel_(details);
  var balanceLine = balance && dueLabel ? 'Your remaining balance of ' + balance + ' is due ' + dueLabel + '.' : '';
  var follow = 'Once your payment comes through, I\'ll follow up with next steps and a link to your planner.';
  var textParts = [greeting, '', thanks, '', payText, '', achLine];
  var htmlParts = [htmlEscape_(greeting), '', htmlEscape_(thanks), '', payHtml, '', htmlEscape_(achLine)];
  if (balanceLine) {
    textParts[textParts.length - 1] += ' ' + balanceLine;
    htmlParts[htmlParts.length - 1] += ' ' + htmlEscape_(balanceLine);
  }
  textParts.push('', follow, '', 'Best,', 'Anders');
  htmlParts.push('', htmlEscape_(follow), '', 'Best,', 'Anders');
  return {
    text: withClientEmailSignatureText_(textParts.join('\n')),
    html: withClientEmailSignatureHtml_(htmlParts.join('<br>')),
    subject: SIGNED_CONTRACT_PAYMENT_SUBJECT
  };
}

/** Sends a new standalone payment email. Does not thread onto the inquiry conversation. */
function sendSignedContractPaymentEmail_(email, names, token, payment) {
  var want = String(email || '').trim();
  var coupleToken = String(token || '').trim();
  if (!want || !coupleToken) return { sent: false };
  var bodies = signedContractPaymentEmailBodies_(names, coupleToken, payment || signedContractPaymentDetails_(coupleToken));
  GmailApp.sendEmail(want, bodies.subject, bodies.text, { htmlBody: bodies.html });
  return { sent: true, subject: bodies.subject };
}

var RETAINER_PLANNING_CALL_URL = 'https://calendar.app.google/eDaNw6DmHQ8dWAWdA';
var RETAINER_TEAM_ROLE_WORDS = {
  dj: true, emcee: true, mc: true, vocals: true, vocalist: true, guitar: true, guitarist: true,
  band: true, live: true, acoustic: true, sax: true, saxophone: true, keys: true, piano: true,
  bass: true, drums: true, drummer: true, violin: true, fiddle: true, singer: true, singing: true,
  and: true, with: true, the: true, a: true, an: true, plus: true, or: true, '&': true,
  attendant: true, booth: true, photo: true, photobooth: true
};

function retainerReceivedGreeting_(names) {
  var firsts = coupleFirstNames_(names);
  return firsts ? 'Hi ' + firsts + ',' : 'Hi,';
}

function retainerReceivedField_(booking, name) {
  if (!booking || typeof booking !== 'object') return '';
  var fields = booking.fields;
  if (fields && typeof fields.txt === 'function') return fields.txt(name);
  if (fields && typeof fields.get === 'function') {
    var value = fields.get(name);
    return value == null ? '' : String(value).trim();
  }
  return '';
}

function retainerReceivedContext_(booking) {
  var ctx = {
    wedding: true,
    team: '',
    attendantName: '',
    live: true,
    dj: false,
    photobooth: false
  };
  if (!booking || typeof booking !== 'object') return ctx;

  var eventRaw = String(booking.gigType || booking.eventType || retainerReceivedField_(booking, 'Gig type') || retainerReceivedField_(booking, 'Event Type') || '').trim();
  ctx.wedding = !eventRaw || gigTypeOf_(eventRaw) === 'Wedding';

  ctx.team = String(booking.team || '').trim();
  if (!ctx.team) {
    var teamGet = booking.fields && typeof booking.fields.get === 'function'
      ? function (name) { return booking.fields.get(name); }
      : function (name) { return retainerReceivedField_(booking, name); };
    ctx.team = teamText_(teamGet);
  }

  if (booking.attendant && typeof booking.attendant === 'object') {
    ctx.attendantName = String(booking.attendant.name || '').trim();
  }
  if (!ctx.attendantName) {
    var attendant = jsonObject_(
      (booking.fields && typeof booking.fields.get === 'function' ? booking.fields.get('Photo booth attendant') : '') ||
      retainerReceivedField_(booking, 'Photo booth attendant')
    );
    ctx.attendantName = String(attendant.name || '').trim();
  }

  if (booking.services && typeof booking.services === 'object') {
    ctx.live = booking.services.live !== false;
    ctx.dj = booking.services.dj === true;
    ctx.photobooth = booking.services.photobooth === true;
  } else if (booking.fields && typeof booking.fields.get === 'function') {
    ctx.live = booked_(booking.fields.get('Live music'));
    ctx.dj = booked_(booking.fields.get('DJ'));
    ctx.photobooth = yesFlag_(booking.fields.get('Photo booth'));
  }
  return ctx;
}

function retainerTeamRolePhrase_(value) {
  var words = String(value || '').toLowerCase().replace(/[^a-z&]+/g, ' ').split(/\s+/).filter(Boolean);
  if (!words.length) return false;
  for (var i = 0; i < words.length; i++) {
    if (!RETAINER_TEAM_ROLE_WORDS[words[i]]) return false;
  }
  return true;
}

function retainerTeamPersonName_(raw) {
  var text = String(raw || '').trim();
  if (!text) return '';
  text = text.replace(/\s*\(([^)]*)\)/g, function (match, inner) {
    return retainerTeamRolePhrase_(inner) ? '' : ' ';
  });
  text = text.replace(/\s+/g, ' ').trim();
  var bare = text.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!bare || retainerTeamRolePhrase_(bare)) return '';
  return text;
}

function retainerTeamSplitPeople_(line) {
  var parts = [];
  var current = '';
  var depth = 0;
  var text = String(line || '');
  for (var i = 0; i < text.length; i++) {
    var ch = text.charAt(i);
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;
    if (ch === ',' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function retainerIsBoothAttendant_(chunk, name, attendantName) {
  var line = String(chunk || '').toLowerCase();
  if (/photo\s*booth/.test(line) || /\battendant\b/.test(line)) return true;
  var person = String(name || '').trim().toLowerCase();
  var booth = String(attendantName || '').trim().toLowerCase();
  if (!person || !booth) return false;
  return person === booth || person.split(/\s+/)[0] === booth || person.split(/\s+/)[0] === booth.split(/\s+/)[0];
}

function retainerIsAndersName_(name) {
  var text = String(name || '').trim().toLowerCase();
  return text === 'anders' || text.indexOf('anders ') === 0;
}

function retainerPerformerFirstNames_(team, attendantName) {
  var lines = String(team || '').split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
  var chunks = lines.length === 1 ? retainerTeamSplitPeople_(lines[0]) : lines;
  var names = [];
  var seen = {};
  for (var i = 0; i < chunks.length; i++) {
    var chunk = chunks[i];
    var name = retainerTeamPersonName_(chunk);
    if (!name || retainerIsBoothAttendant_(chunk, name, attendantName)) continue;
    var first = firstNameOf_(name);
    var key = first.toLowerCase();
    if (!first || seen[key]) continue;
    seen[key] = true;
    names.push(first);
  }
  return names;
}

function retainerJoinNames_(names) {
  if (!names.length) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return names[0] + ' and ' + names[1];
  return names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];
}

function retainerBoothOnly_(ctx) {
  return ctx.photobooth === true && ctx.live === false && ctx.dj === false;
}

function retainerPerformerClosing_(ctx) {
  var day = ctx.wedding ? 'the big day' : 'the event';
  if (retainerBoothOnly_(ctx)) return 'We\u2019re looking forward to ' + day + '!';

  var performers = retainerPerformerFirstNames_(ctx.team, ctx.attendantName);
  var others = [];
  var hasAnders = false;
  for (var i = 0; i < performers.length; i++) {
    if (retainerIsAndersName_(performers[i])) hasAnders = true;
    else others.push(performers[i]);
  }
  if (!performers.length) hasAnders = true;

  if (hasAnders && !others.length) return 'I\u2019m looking forward to ' + day + '!';
  if (hasAnders && others.length === 1) return others[0] + ' and I are looking forward to ' + day + '!';
  if (hasAnders) return others.join(', ') + ', and I are looking forward to ' + day + '!';
  if (others.length === 1) return others[0] + ' is looking forward to ' + day + '!';
  return retainerJoinNames_(others) + ' are looking forward to ' + day + '!';
}

function retainerThankYouLine_(ctx) {
  var occasion = ctx.wedding ? 'wedding' : 'event';
  var closing = retainerPerformerClosing_(ctx);
  if (retainerBoothOnly_(ctx)) {
    return 'Thank you so much for booking our photo booth for your ' + occasion + '. ' + closing;
  }
  return 'Thank you so much for the opportunity to perform at your ' + occasion + '. ' + closing;
}

function retainerPlannerParagraph_(link, wedding, html) {
  var page = wedding ? 'wedding music planning page' : 'event music planning page';
  var flow = wedding ? 'wedding' : 'event';
  var rest = ' This is where you can add all the details I\u2019ll need for the day, and it\u2019s also a helpful way to visualize the flow of your ' + flow + '. You can open it on a mobile device or your computer.';
  if (html) {
    return 'Here is the link to <a href="' + htmlEscape_(link) + '">your planner</a>, your ' + page + '.' + rest;
  }
  return 'Here is the link to your planner, your ' + page + ': ' + link + '.' + rest;
}

function retainerCallParagraph_(html) {
  var rest = ' to go over ideas or answer any questions. If I don\u2019t hear from you first, I\u2019ll check in around the three-month mark and then periodically after that until everything is finalized.';
  if (html) {
    return 'I\u2019m always happy to <a href="' + RETAINER_PLANNING_CALL_URL + '">schedule a call</a>' + rest;
  }
  return 'I\u2019m always happy to schedule a call (' + RETAINER_PLANNING_CALL_URL + ')' + rest;
}

function retainerReceivedDraftBodies_(names, token, booking) {
  var greeting = retainerReceivedGreeting_(names);
  var link = couplePlannerLink_(token);
  var ctx = retainerReceivedContext_(booking);
  var intro = 'Just wanted to let you know I received the first payment, and now that the contract is signed, we\u2019re officially booked! Your date is now reserved on my calendar.';
  var thanks = retainerThankYouLine_(ctx);
  var text = [
    greeting,
    '',
    intro,
    '',
    retainerPlannerParagraph_(link, ctx.wedding, false),
    '',
    retainerCallParagraph_(false),
    '',
    thanks,
    '',
    'Best,',
    'Anders'
  ].join('\n');
  var html = [
    htmlEscape_(greeting),
    '',
    intro,
    '',
    retainerPlannerParagraph_(link, ctx.wedding, true),
    '',
    retainerCallParagraph_(true),
    '',
    thanks,
    '',
    'Best,',
    'Anders'
  ].join('<br>');
  return {
    text: withClientEmailSignatureText_(text),
    html: withClientEmailSignatureHtml_(html),
    subject: 'Your date is locked in'
  };
}

function coupleReplyCc_(toField, ccField, coupleEmail) {
  var skip = {};
  skip[String(NOTIFY_EMAIL || '').trim().toLowerCase()] = true;
  coupleClientEmails_({ clientEmail: coupleEmail }).forEach(function (address) { skip[address] = true; });
  var kept = [];
  String(toField || '').concat(',', String(ccField || '')).split(/[,;]+/).forEach(function (part) {
    var text = String(part || '').trim();
    if (!text) return;
    var angle = /<([^>]+)>/.exec(text);
    var address = String(angle ? angle[1] : text).trim().toLowerCase();
    if (!address || skip[address] || recipientsHaveEmail_(text, NOTIFY_EMAIL)) return;
    var coupleHit = coupleClientEmails_({ clientEmail: coupleEmail }).some(function (email) { return recipientsHaveEmail_(text, email); });
    if (coupleHit) return;
    skip[address] = true;
    kept.push(text);
  });
  return kept.join(', ');
}

function coupleThreadHasCoupleSender_(thread, email) {
  var emails = [String(email || '').trim().toLowerCase()].filter(Boolean);
  if (!emails.length || !thread) return false;
  var messages = [];
  try { messages = thread.getMessages() || []; } catch (err) { return false; }
  for (var i = 0; i < messages.length; i++) {
    try { if (messages[i].isDraft && messages[i].isDraft()) continue; } catch (draftErr) {}
    if (messageFromCouple_(messages[i], emails)) return true;
  }
  return false;
}

function coupleThreadHasBrochure_(thread) {
  if (!thread) return false;
  var messages = [];
  try { messages = thread.getMessages() || []; } catch (err) { return false; }
  for (var i = 0; i < messages.length; i++) {
    try { if (messages[i].isDraft && messages[i].isDraft()) continue; } catch (draftErr) {}
    if (messageHasBrochureLink_(messages[i])) return true;
  }
  return false;
}

/**
 * Prefer the couple's inquiry/brochure conversation over a newer internal or
 * confirmation thread that only happens to include their address.
 */
function findCoupleConversationThread_(email) {
  var want = String(email || '').trim().replace(/"/g, '');
  if (!want) return null;
  var threads = GmailApp.search('(to:"' + want + '" OR from:"' + want + '") newer_than:90d', 0, 20);
  var conversation = null;
  var fallback = null;
  for (var i = 0; i < threads.length; i++) {
    var thread = threads[i];
    if (!brochureThreadInvolvesCouple_(thread, want)) continue;
    if (coupleThreadHasCoupleSender_(thread, want) || coupleThreadHasBrochure_(thread)) {
      if (!conversation) conversation = thread;
    } else if (!fallback) {
      fallback = thread;
    }
  }
  return conversation || fallback;
}

function addressCoupleDraft_(draft, email, fallbackSubject, draftBody, htmlBody) {
  if (!draft) return draft;
  var recipient = coupleClientEmails_({ clientEmail: email }).join(', ') || String(email || '').trim();
  if (!recipient) return draft;
  try {
    var message = draft.getMessage();
    var subject = fallbackSubject;
    var toField = '';
    var ccField = '';
    try { subject = String(message.getSubject() || fallbackSubject || ''); } catch (subErr) {}
    try { toField = message.getTo(); } catch (toErr) {}
    try { ccField = message.getCc(); } catch (ccErr) {}
    var options = { cc: coupleReplyCc_(toField, ccField, recipient) };
    if (htmlBody) options.htmlBody = htmlBody;
    var updated = draft.update(recipient, subject || fallbackSubject, draftBody, options);
    return updated || draft;
  } catch (err) {
    Logger.log('draftCoupleReply_: could not set To recipient: ' + (err && err.message ? err.message : err));
    return draft;
  }
}

/**
 * Creates a Gmail draft reply for post-booking mail. Never sends.
 * Always addresses To: the couple, threads onto their inquiry/brochure conversation
 * when one exists, and keeps Anders off Cc.
 */
function createCoupleConversationReplyDraft_(email, subject, draftBody, htmlBody) {
  try {
    var thread = null;
    try { thread = findCoupleConversationThread_(email); }
    catch (searchErr) {
      Logger.log('draftCoupleReply_: Gmail thread search failed: ' + (searchErr && searchErr.message ? searchErr.message : searchErr));
    }
    var draft;
    var threaded = false;
    var options = htmlBody ? { htmlBody: htmlBody } : null;
    if (thread) {
      var last = lastNonDraftGmailMessage_(thread);
      var emails = [String(email || '').trim().toLowerCase()];
      if (last && messageFromCouple_(last, emails)) draft = options ? thread.createDraftReply(draftBody, options) : thread.createDraftReply(draftBody);
      else draft = options ? thread.createDraftReplyAll(draftBody, options) : thread.createDraftReplyAll(draftBody);
      threaded = true;
      draft = addressCoupleDraft_(draft, email, subject, draftBody, htmlBody);
    } else {
      draft = options ? GmailApp.createDraft(email, subject, draftBody, options) : GmailApp.createDraft(email, subject, draftBody);
    }
    return {
      created: true,
      threaded: threaded,
      url: gmailDraftOpenUrl_(draft)
    };
  } catch (err) {
    Logger.log('draftCoupleReply_: Gmail draft failed: ' + (err && err.message ? err.message : err));
    return {
      created: false,
      threaded: false,
      url: inquiryComposeUrl_(email, subject, draftBody)
    };
  }
}

function draftCoupleReply_(email, bodies) {
  var want = String(email || '').trim();
  if (!want) return { created: false };
  return createCoupleConversationReplyDraft_(want, bodies.subject, bodies.text, bodies.html);
}

function firstCoupleEmail_(fields) {
  var emails = coupleClientEmails_({ clientEmail: fields.txt('Client email') });
  return emails.length ? emails[0] : '';
}

function signedContractSearchQuery_() {
  return 'from:esignature-noreply@google.com subject:"eSigned Document Ready" newer_than:2d';
}

function collectUnprocessedSignedContractMessages_(processed) {
  var threads = GmailApp.search(signedContractSearchQuery_(), 0, 20) || [];
  var pending = [];
  for (var t = 0; t < threads.length; t++) {
    var messages = [];
    try { messages = threads[t].getMessages() || []; } catch (msgErr) { messages = []; }
    for (var m = 0; m < messages.length; m++) {
      var message = messages[m];
      var id = '';
      try { if (message.isDraft && message.isDraft()) continue; } catch (draftErr) {}
      try { id = String(message.getId() || ''); } catch (idErr) { id = ''; }
      if (!id || processed[id]) continue;
      var from = '';
      var subject = '';
      try { from = String(message.getFrom() || ''); } catch (fromErr) {}
      try { subject = String(message.getSubject() || ''); } catch (subErr) {}
      if (from.toLowerCase().indexOf('esignature-noreply@google.com') === -1) continue;
      if (subject.toLowerCase().indexOf('esigned document ready') === -1) continue;
      pending.push({ message: message, id: id, subject: subject });
    }
  }
  return pending;
}

/**
 * Detect Google Docs eSignature completion emails, file the signed PDF,
 * update the Couples row, and send a standalone first-payment email.
 * Guarded by the script lock so the 1-minute trigger and the 5-minute
 * inquiry sync cannot send the same payment email twice.
 */
function syncSignedContracts_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    Logger.log('syncSignedContracts_: skipped because another run holds the lock.');
    return { ok: true, checked: 0, saved: 0, skipped: 0, errors: 0, locked: true };
  }
  try {
    return syncSignedContractsUnlocked_();
  } finally {
    lock.releaseLock();
  }
}

function syncSignedContractsUnlocked_() {
  var processed = processedIdSet_(PROCESSED_ESIGN_MSG_IDS);
  var checked = 0;
  var saved = 0;
  var skipped = 0;
  var errors = 0;
  var pending = [];
  var touchedTokens = [];
  try {
    pending = collectUnprocessedSignedContractMessages_(processed);
  } catch (err) {
    Logger.log('syncSignedContracts_: Gmail search failed: ' + (err && err.message ? err.message : err));
    return { ok: false, checked: 0, saved: 0, skipped: 0, errors: 1 };
  }
  if (!pending.length) {
    return { ok: true, checked: 0, saved: 0, skipped: 0, errors: 0 };
  }

  for (var i = 0; i < pending.length; i++) {
    var message = pending[i].message;
    var id = pending[i].id;
    var subject = pending[i].subject;
    checked++;
    try {
      var parsed = parseEsignedContractSubject_(subject);
      if (!parsed) {
        Logger.log('syncSignedContracts_: could not parse subject for message ' + id);
        rememberProcessedId_(PROCESSED_ESIGN_MSG_IDS, id);
        processed[id] = true;
        skipped++;
        continue;
      }
      var couple = findCoupleByNameAndDate_(parsed.names, parsed.eventDate);
      if (!couple) {
        Logger.log('syncSignedContracts_: no unique Couples row for ' + parsed.names + ' ' + parsed.eventDate);
        skipped++;
        continue;
      }
      var fields = coupleRowFields_(couple.sheet, couple.row);
      var token = fields.txt('Token');
      var existingLink = plannerContractUrl_(fields.txt('Contract link'));
      var tasks = normalizedTasks_(jsonObject_(fields.get('Booking tasks')));
      var alreadySigned = tasks['Contract signed & linked to card'] === true && existingLink;
      if (alreadySigned) {
        rememberProcessedId_(PROCESSED_ESIGN_MSG_IDS, id);
        processed[id] = true;
        skipped++;
        continue;
      }
      var pdf = signedContractPdf_(message);
      if (!pdf) {
        Logger.log('syncSignedContracts_: signed PDF missing on message ' + id);
        skipped++;
        continue;
      }
      var pdfUrl = saveSignedContractPdf_(couple, pdf, parsed);
      try {
        fillCoupleFieldsFromSignedContract_(couple, pdf);
      } catch (extractErr) {
        Logger.log('syncSignedContracts_: could not extract Couples fields from signed PDF for ' + parsed.names + ': ' + (extractErr && extractErr.message ? extractErr.message : extractErr));
      }
      putCoupleField_(couple.sheet, couple.row, 'Contract link', pdfUrl);
      tickCoupleBookingTask_(couple.sheet, couple.row, 'Contract signed & linked to card');
      if (!fields.txt('Retainer')) {
        Logger.log('syncSignedContracts_: Retainer is blank for ' + parsed.names + '; leaving the sheet unchanged.');
      }
      SpreadsheetApp.flush();
      advanceCoupleToContractSent_(couple);
      var email = firstCoupleEmail_(coupleRowFields_(couple.sheet, couple.row));
      if (email && token) sendSignedContractPaymentEmail_(email, couple.names || parsed.names, token, signedContractPaymentDetails_(token, coupleRowFields_(couple.sheet, couple.row)));
      rememberProcessedId_(PROCESSED_ESIGN_MSG_IDS, id);
      processed[id] = true;
      saved++;
      if (token) touchedTokens.push(token);
    } catch (err) {
      errors++;
      Logger.log('syncSignedContracts_: message ' + id + ' failed: ' + (err && err.message ? err.message : err));
    }
  }

  Logger.log('syncSignedContracts_: checked ' + checked + ', saved ' + saved + ', skipped ' + skipped + (errors ? ', errors ' + errors : ''));
  pushCouplesToCache_(touchedTokens);
  return { ok: errors === 0, checked: checked, saved: saved, skipped: skipped, errors: errors };
}

/**
 * Time-driven and on-demand helper for the 1-minute contract trigger.
 * Picks up eSignature request emails (Contract sent) and eSigned Document
 * Ready emails (signed contracts). Each step is isolated so a failure in
 * one never blocks the other. The 5-minute inquiry sync still runs both
 * as a backup.
 */
function syncSignedContracts() {
  try { ensureBalanceReminderTrigger_(); } catch (err) { rememberBalanceReminderTriggerError_(err); }
  var result = { ok: true, sentContracts: null, signedContracts: null };
  try {
    result.sentContracts = syncSentContracts_();
  } catch (err) {
    Logger.log('syncSentContracts_ failed: ' + (err && err.message ? err.message : err));
    result.sentContracts = { ok: false };
  }
  try {
    result.signedContracts = syncSignedContracts_();
  } catch (err) {
    Logger.log('syncSignedContracts_ failed: ' + (err && err.message ? err.message : err));
    result.signedContracts = { ok: false };
  }
  if ((result.sentContracts && result.sentContracts.ok === false) ||
      (result.signedContracts && result.signedContracts.ok === false)) {
    result.ok = false;
  }
  return result;
}

function sentContractSearchQuery_() {
  return 'from:esignature-noreply@google.com subject:"eSignature request for" newer_than:2d';
}

function collectUnprocessedSentContractMessages_(processed) {
  var threads = GmailApp.search(sentContractSearchQuery_(), 0, 20) || [];
  var pending = [];
  for (var t = 0; t < threads.length; t++) {
    var messages = [];
    try { messages = threads[t].getMessages() || []; } catch (msgErr) { messages = []; }
    for (var m = 0; m < messages.length; m++) {
      var message = messages[m];
      var id = '';
      try { if (message.isDraft && message.isDraft()) continue; } catch (draftErr) {}
      try { id = String(message.getId() || ''); } catch (idErr) { id = ''; }
      if (!id || processed[id]) continue;
      var from = '';
      var subject = '';
      try { from = String(message.getFrom() || ''); } catch (fromErr) {}
      try { subject = String(message.getSubject() || ''); } catch (subErr) {}
      if (from.toLowerCase().indexOf('esignature-noreply@google.com') === -1) continue;
      if (subject.toLowerCase().indexOf('esignature request for') === -1) continue;
      pending.push({ message: message, id: id, subject: subject });
    }
  }
  return pending;
}

/**
 * Detect Google Docs eSignature request emails and advance matching Pipeline
 * cards from a pre-contract stage to Contract sent.
 * Guarded by the script lock so the 1-minute trigger and the 5-minute
 * inquiry sync cannot advance the same card twice.
 */
function syncSentContracts_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    Logger.log('syncSentContracts_: skipped because another run holds the lock.');
    return { ok: true, checked: 0, moved: 0, skipped: 0, errors: 0, locked: true };
  }
  try {
    return syncSentContractsUnlocked_();
  } finally {
    lock.releaseLock();
  }
}

function syncSentContractsUnlocked_() {
  var processed = processedIdSet_(PROCESSED_ESIGN_SENT_MSG_IDS);
  var checked = 0;
  var moved = 0;
  var skipped = 0;
  var errors = 0;
  var pending = [];
  var touchedTokens = [];
  try {
    pending = collectUnprocessedSentContractMessages_(processed);
  } catch (err) {
    Logger.log('syncSentContracts_: Gmail search failed: ' + (err && err.message ? err.message : err));
    return { ok: false, checked: 0, moved: 0, skipped: 0, errors: 1 };
  }
  if (!pending.length) {
    return { ok: true, checked: 0, moved: 0, skipped: 0, errors: 0 };
  }

  for (var i = 0; i < pending.length; i++) {
    var message = pending[i].message;
    var id = pending[i].id;
    var subject = pending[i].subject;
    checked++;
    try {
      var parsed = parseEsignedContractSubject_(subject);
      if (!parsed) {
        Logger.log('syncSentContracts_: could not parse subject for message ' + id);
        rememberProcessedId_(PROCESSED_ESIGN_SENT_MSG_IDS, id);
        processed[id] = true;
        skipped++;
        continue;
      }
      var couple = findCoupleByNameAndDate_(parsed.names, parsed.eventDate);
      if (!couple) {
        Logger.log('syncSentContracts_: no unique Couples row for ' + parsed.names + ' ' + parsed.eventDate);
        skipped++;
        continue;
      }
      if (advanceCoupleToContractSent_(couple)) {
        moved++;
        var sentToken = coupleRowFields_(couple.sheet, couple.row).txt('Token');
        if (sentToken) touchedTokens.push(sentToken);
      } else skipped++;
      rememberProcessedId_(PROCESSED_ESIGN_SENT_MSG_IDS, id);
      processed[id] = true;
    } catch (err) {
      errors++;
      Logger.log('syncSentContracts_: message ' + id + ' failed: ' + (err && err.message ? err.message : err));
    }
  }

  Logger.log('syncSentContracts_: checked ' + checked + ', moved ' + moved + ', skipped ' + skipped + (errors ? ', errors ' + errors : ''));
  pushCouplesToCache_(touchedTokens);
  return { ok: errors === 0, checked: checked, moved: moved, skipped: skipped, errors: errors };
}

function stripeProductName_(kind, names, method) {
  var label = kind === 'balance' ? 'Wedding Music Balance' : 'Wedding Music Retainer';
  var who = String(names || '').trim() || 'Couple';
  var title = label + ' \u2014 ' + who;
  if (method === 'ach') title += ' (1% ACH discount)';
  return title;
}

function coupleCheckoutRecord_(token) {
  var couple = findCouple_(token);
  if (!couple) return null;
  var fields = coupleRowFields_(couple.sheet, couple.row);
  return {
    couple: couple,
    fields: fields,
    token: couple.token,
    names: couple.names,
    email: firstCoupleEmail_(fields),
    retainer: paymentAmountDollars_(fields.txt('Retainer') || fields.get('Retainer')),
    balance: paymentAmountDollars_(fields.txt('Balance') || fields.get('Balance')),
    retainerPaid: yesFlag_(fields.get('Retainer paid')),
    balancePaid: yesFlag_(fields.get('Balance paid')),
    retainerPending: !yesFlag_(fields.get('Retainer paid')) && couplePaymentPending_(couple, 'retainer', fields.headers, function (name) { return fields.get(name); }),
    balancePending: !yesFlag_(fields.get('Balance paid')) && couplePaymentPending_(couple, 'balance', fields.headers, function (name) { return fields.get(name); }),
    team: teamText_(function (name) { return fields.get(name); }),
    eventType: fields.txt('Event Type'),
    gigType: gigTypeOf_(fields.get('Gig type') || fields.txt('Event Type')),
    services: {
      live: booked_(fields.get('Live music')),
      dj: booked_(fields.get('DJ')),
      photobooth: yesFlag_(fields.get('Photo booth'))
    },
    attendant: (function () {
      var attendant = jsonObject_(fields.get('Photo booth attendant'));
      return { name: String(attendant.name || ''), pay: String(attendant.pay || ''), paid: yesFlag_(attendant.paid) };
    })()
  };
}

function stripeFormBody_(fields) {
  return Object.keys(fields).map(function (key) {
    return encodeURIComponent(key) + '=' + encodeURIComponent(fields[key]);
  }).join('&');
}

function stripeApi_(method, path, secret, fields) {
  var options = {
    method: method,
    headers: { Authorization: 'Bearer ' + secret },
    muteHttpExceptions: true
  };
  if (fields) {
    options.payload = stripeFormBody_(fields);
    options.contentType = 'application/x-www-form-urlencoded';
  }
  var response = UrlFetchApp.fetch('https://api.stripe.com' + path, options);
  var code = response.getResponseCode();
  var text = response.getContentText() || '';
  var parsed = null;
  try { parsed = JSON.parse(text); } catch (err) { parsed = null; }
  return { code: code, body: parsed, text: text };
}

/**
 * Create a Stripe Checkout Session for a couple retainer or balance.
 * Never charges a card itself; the couple finishes payment on Stripe.
 */
function stripeCheckout_(body) {
  var secret = stripeSecretKey_();
  if (!secret) return { ok: false, error: 'Stripe is not configured yet.' };
  var token = String((body && (body.token || body.c)) || '').trim();
  var kind = String((body && body.kind) || '').trim();
  var method = String((body && body.method) || '').trim();
  var returnTo = String((body && (body.return || body.returnTo)) || '').trim();
  if (!token) return { ok: false, error: 'invalid_token' };
  if (kind !== 'retainer' && kind !== 'balance') return { ok: false, error: 'invalid_kind' };
  if (method !== 'ach' && method !== 'card') return { ok: false, error: 'invalid_method' };

  var record = coupleCheckoutRecord_(token);
  if (!record) return { ok: false, error: 'invalid_token' };

  var amount = kind === 'balance' ? record.balance : record.retainer;
  var alreadyPaid = kind === 'balance' ? record.balancePaid : record.retainerPaid;
  var alreadyPending = kind === 'balance' ? record.balancePending : record.retainerPending;
  if (!(amount > 0)) return { ok: false, error: 'Payment amount is missing.' };
  if (alreadyPaid) return { ok: false, error: 'This payment is already marked paid.' };
  if (alreadyPending) return { ok: false, error: 'This payment is already underway.' };
  if (kind === 'balance' && !record.retainerPaid) return { ok: false, error: 'The retainer needs to be paid first.' };

  var cents = stripeCheckoutCents_(amount, method);
  if (!(cents > 0)) return { ok: false, error: 'Payment amount is missing.' };

  var fields = {
    mode: 'payment',
    'allowed_payment_method_types[0]': method === 'ach' ? 'us_bank_account' : 'card',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(cents),
    'line_items[0][price_data][product_data][name]': stripeProductName_(kind, record.names, method),
    'line_items[0][quantity]': '1',
    client_reference_id: token,
    'metadata[token]': token,
    'metadata[kind]': kind,
    'metadata[method]': method,
    'metadata[base_amount]': String(amount),
    success_url: stripeCheckoutReturnBase_(token, returnTo) + '&payment=success&kind=' + encodeURIComponent(kind) + '&method=' + encodeURIComponent(method) + '&session_id={CHECKOUT_SESSION_ID}',
    cancel_url: stripeCheckoutReturnBase_(token, returnTo) + '&payment=cancelled'
  };
  if (method === 'ach') {
    fields['payment_method_options[us_bank_account][financial_connections][permissions][0]'] = 'payment_method';
  }
  if (record.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) fields.customer_email = record.email;

  var result = stripeApi_('post', '/v1/checkout/sessions', secret, fields);
  if (result.code < 200 || result.code >= 300 || !result.body || !result.body.url) {
    var stripeError = result.body && result.body.error && result.body.error.message ? result.body.error.message : 'checkout_failed';
    Logger.log('stripeCheckout_: Stripe returned ' + result.code);
    return { ok: false, error: stripeError };
  }
  return { ok: true, url: result.body.url, sessionId: result.body.id };
}

function applyPaidRetainer_(record, method) {
  var sh = record.couple.sheet;
  var row = record.couple.row;
  putCoupleField_(sh, row, 'Retainer paid', 'Yes');
  if (!yesFlag_(coupleRowFields_(sh, row).get('Balance paid'))) putCoupleField_(sh, row, 'Total fee paid', 'No');
  setCouplePendingFlag_(record, 'retainer', false);
  clearPendingPayment_(record.token, 'retainer');
  var status = leadStage_(record.fields.get('Booking status'));
  if (status !== 'Booked' && status !== 'Completed') putCoupleField_(sh, row, 'Booking status', 'Booked');
  if (!record.fields.txt('Date booked')) putCoupleField_(sh, row, 'Date booked', todayIso_());
  tickCoupleBookingTask_(sh, row, 'Retainer received');
  SpreadsheetApp.flush();
  if (record.token) {
    try { syncLeadFromCouple_(record.token); } catch (err) {
      Logger.log('syncStripePayments_: lead sync failed: ' + (err && err.message ? err.message : err));
    }
  }
  if (record.email) draftCoupleReply_(record.email, retainerReceivedDraftBodies_(record.names, record.token, record));
  if (record.token) pushCoupleToCache_(record.token);
  if (record.token) {
    try { runPostBookingAdmin_(record.token, null, method); } catch (adminErr) {
      Logger.log('applyPaidRetainer_: post-booking admin failed: ' + (adminErr && adminErr.message ? adminErr.message : adminErr));
    }
  }
}

function applyPaidBalance_(record) {
  var sh = record.couple.sheet;
  var row = record.couple.row;
  putCoupleField_(sh, row, 'Balance paid', 'Yes');
  setCouplePendingFlag_(record, 'balance', false);
  clearPendingPayment_(record.token, 'balance');
  var retainerPaid = record.retainerPaid || yesFlag_(coupleRowFields_(sh, row).get('Retainer paid'));
  if (retainerPaid) putCoupleField_(sh, row, 'Total fee paid', 'Yes');
  SpreadsheetApp.flush();
  if (record.token) pushCoupleToCache_(record.token);
}

function readPendingPayments_() {
  try {
    var raw = PropertiesService.getScriptProperties().getProperty(STRIPE_PENDING_PAYMENTS);
    var parsed = JSON.parse(raw || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (err) {
    return {};
  }
}

function writePendingPayments_(map) {
  PropertiesService.getScriptProperties().setProperty(STRIPE_PENDING_PAYMENTS, JSON.stringify(map || {}));
}

function pendingPaymentFor_(token, kind) {
  var key = String(token || '').trim();
  if (!key || (kind !== 'retainer' && kind !== 'balance')) return null;
  var row = readPendingPayments_()[key];
  if (!row || typeof row !== 'object') return null;
  var item = row[kind];
  return item && item.sessionId ? item : null;
}

function rememberPendingPayment_(token, kind, sessionId, method) {
  var key = String(token || '').trim();
  var id = String(sessionId || '').trim();
  if (!key || !id || (kind !== 'retainer' && kind !== 'balance')) return;
  var all = readPendingPayments_();
  if (!all[key] || typeof all[key] !== 'object') all[key] = {};
  all[key][kind] = { sessionId: id, method: method === 'card' ? 'card' : 'ach' };
  writePendingPayments_(all);
}

function clearPendingPayment_(token, kind) {
  var key = String(token || '').trim();
  if (!key) return;
  var all = readPendingPayments_();
  if (!all[key] || typeof all[key] !== 'object') return;
  if (kind === 'retainer' || kind === 'balance') delete all[key][kind];
  else delete all[key];
  if (all[key] && !all[key].retainer && !all[key].balance) delete all[key];
  writePendingPayments_(all);
}

function setCouplePendingFlag_(record, kind, pending) {
  if (!record || !record.couple || !record.couple.sheet) return false;
  ensureHeaders_(record.couple.sheet, ['Retainer pending', 'Balance pending']);
  var header = kind === 'balance' ? 'Balance pending' : 'Retainer pending';
  return putCoupleField_(record.couple.sheet, record.couple.row, header, pending ? 'Yes' : 'No');
}

function retrieveStripeCheckoutSession_(sessionId, secret) {
  var id = String(sessionId || '').trim();
  if (!id || !secret) return null;
  var result = stripeApi_('get', '/v1/checkout/sessions/' + encodeURIComponent(id) + '?expand[]=payment_intent', secret);
  if (result.code < 200 || result.code >= 300 || !result.body) return null;
  return result.body;
}

/**
 * Apply one Checkout Session to the Couples row.
 * Card payments mark paid immediately. ACH stays pending until Stripe reports paid.
 */
function applyStripeCheckoutSession_(session) {
  var state = stripeSessionPaymentState_(session);
  var token = stripeSessionToken_(session);
  var kind = String((session && session.metadata && session.metadata.kind) || '').trim();
  var method = String((session && session.metadata && session.metadata.method) || '').trim();
  var id = String((session && session.id) || '').trim();
  if (!token || (kind !== 'retainer' && kind !== 'balance')) return state;
  var record = coupleCheckoutRecord_(token);
  if (!record) {
    Logger.log('applyStripeCheckoutSession_: no couple for session ' + id);
    return state;
  }
  if (state === 'paid') {
    if (kind === 'retainer' && !record.retainerPaid) applyPaidRetainer_(record, method);
    else if (kind === 'retainer') {
      setCouplePendingFlag_(record, 'retainer', false);
      clearPendingPayment_(token, 'retainer');
    }
    if (kind === 'balance' && !record.balancePaid) applyPaidBalance_(record);
    else if (kind === 'balance') {
      setCouplePendingFlag_(record, 'balance', false);
      clearPendingPayment_(token, 'balance');
    }
    if (id) rememberProcessedId_(PROCESSED_STRIPE_SESSION_IDS, id);
  } else if (state === 'pending') {
    var alreadyPaid = kind === 'balance' ? record.balancePaid : record.retainerPaid;
    if (!alreadyPaid) {
      rememberPendingPayment_(token, kind, id, method);
      setCouplePendingFlag_(record, kind, true);
      SpreadsheetApp.flush();
    }
  } else if (state === 'failed') {
    setCouplePendingFlag_(record, kind, false);
    clearPendingPayment_(token, kind);
    if (id) rememberProcessedId_(PROCESSED_STRIPE_SESSION_IDS, id);
    SpreadsheetApp.flush();
  }
  if (state === 'paid' || state === 'pending' || state === 'failed') pushCoupleToCache_(token);
  return state;
}

function coupleHasPendingStripePayment_(couple) {
  var token = String((couple && couple.token) || '').trim();
  if (!token) return false;
  var pending = readPendingPayments_()[token];
  if (pending && typeof pending === 'object') {
    if ((pending.retainer && pending.retainer.sessionId) || (pending.balance && pending.balance.sessionId)) return true;
  }
  try {
    if (!couple.sheet || !couple.row) return false;
    var headers = headerRow_(couple.sheet);
    var width = Math.max(headers.length, 1);
    var values = couple.sheet.getRange(couple.row, 1, 1, width).getValues()[0];
    var retainerCol = headers.indexOf('Retainer pending');
    var balanceCol = headers.indexOf('Balance pending');
    if (retainerCol >= 0 && yesFlag_(values[retainerCol])) return true;
    if (balanceCol >= 0 && yesFlag_(values[balanceCol])) return true;
  } catch (err) {}
  return false;
}

function refreshCoupleStripePayments_(couple) {
  var secret = stripeSecretKey_();
  if (!secret || !couple || !couple.token) return false;
  if (!coupleHasPendingStripePayment_(couple)) return false;
  var token = String(couple.token).trim();
  var pending = readPendingPayments_()[token] || {};
  var kinds = ['retainer', 'balance'];
  var updated = false;
  for (var i = 0; i < kinds.length; i++) {
    var item = pending[kinds[i]];
    if (!item || !item.sessionId) continue;
    var stored = retrieveStripeCheckoutSession_(item.sessionId, secret);
    if (stored) {
      applyStripeCheckoutSession_(stored);
      updated = true;
    }
  }
  var record = coupleCheckoutRecord_(token);
  if (!record) {
    if (updated) pushCoupleToCache_(token);
    return updated;
  }
  if (record.retainerPaid && (record.balancePaid || !(record.balance > 0))) {
    if (updated) pushCoupleToCache_(token);
    return updated;
  }
  var list = stripeApi_('get', '/v1/checkout/sessions?limit=50&expand[]=data.payment_intent', secret);
  if (list.code < 200 || list.code >= 300 || !list.body) {
    if (updated) pushCoupleToCache_(token);
    return updated;
  }
  var sessions = Array.isArray(list.body.data) ? list.body.data : [];
  for (var s = 0; s < sessions.length; s++) {
    var session = sessions[s] || {};
    if (stripeSessionToken_(session) !== token) continue;
    var state = stripeSessionPaymentState_(session);
    if (state === 'paid' || state === 'pending' || state === 'failed') {
      applyStripeCheckoutSession_(session);
      updated = true;
    }
  }
  if (updated) pushCoupleToCache_(token);
  return updated;
}

/**
 * Confirm the Checkout Session Stripe returned to /pay/ or /planner/.
 * Records ACH as underway and card as paid before the couple opens the planner.
 */
function confirmStripeCheckout_(body) {
  var secret = stripeSecretKey_();
  if (!secret) return { ok: false, error: 'Stripe is not configured yet.' };
  var token = String((body && (body.token || body.c)) || '').trim();
  var sessionId = String((body && (body.session_id || body.sessionId)) || '').trim();
  if (!token) return { ok: false, error: 'invalid_token' };
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return { ok: false, error: 'invalid_session' };
  var session = retrieveStripeCheckoutSession_(sessionId, secret);
  if (!session) return { ok: false, error: 'confirm_failed' };
  if (stripeSessionToken_(session) !== token) return { ok: false, error: 'invalid_session' };
  var state = applyStripeCheckoutSession_(session);
  if (state === 'paid' || state === 'pending' || state === 'failed') pushCoupleToCache_(token);
  var couple = findCouple_(token);
  return {
    ok: true,
    state: state,
    kind: String((session.metadata && session.metadata.kind) || '').trim(),
    method: String((session.metadata && session.metadata.method) || '').trim(),
    payment: couple ? paymentFor_(couple) : null
  };
}

/**
 * Poll recent Checkout Sessions. Mark paid only after Stripe reports paid.
 * Completed ACH stays pending so the couple is not asked to pay again.
 */
function syncStripePayments_() {
  var secret = stripeSecretKey_();
  if (!secret) return { ok: true, skipped: true, checked: 0, paid: 0 };
  var processed = processedIdSet_(PROCESSED_STRIPE_SESSION_IDS);
  var result = stripeApi_('get', '/v1/checkout/sessions?limit=50&expand[]=data.payment_intent', secret);
  if (result.code < 200 || result.code >= 300 || !result.body) {
    Logger.log('syncStripePayments_: Stripe list failed with ' + result.code);
    return { ok: false, checked: 0, paid: 0 };
  }
  var sessions = Array.isArray(result.body.data) ? result.body.data : [];
  var checked = 0;
  var paid = 0;
  var pending = 0;
  var errors = 0;
  var touchedTokens = [];
  for (var i = 0; i < sessions.length; i++) {
    var session = sessions[i] || {};
    var id = String(session.id || '').trim();
    if (!id || processed[id]) continue;
    var state = stripeSessionPaymentState_(session);
    if (state !== 'paid' && state !== 'pending' && state !== 'failed') continue;
    checked++;
    try {
      applyStripeCheckoutSession_(session);
      var sessionToken = stripeSessionToken_(session);
      if (sessionToken) touchedTokens.push(sessionToken);
      if (state === 'paid') paid++;
      if (state === 'pending') pending++;
    } catch (err) {
      errors++;
      Logger.log('syncStripePayments_: session ' + id + ' failed: ' + (err && err.message ? err.message : err));
    }
  }
  Logger.log('syncStripePayments_: checked ' + checked + ', paid ' + paid + ', pending ' + pending + (errors ? ', errors ' + errors : ''));
  pushCouplesToCache_(touchedTokens);
  return { ok: errors === 0, checked: checked, paid: paid, pending: pending, errors: errors };
}

/** On-demand helper for the Apps Script editor. Does not send email. */
function syncStripePayments() {
  return syncStripePayments_();
}

/* ---------- Postgres cache sync ---------- */

var CACHE_SYNC_ORIGIN = 'https://pipeline-cache.apps.grok.bot';

function cacheWebhookSecret_() {
  try {
    return String(PropertiesService.getScriptProperties().getProperty('SYNC_WEBHOOK_SECRET') || '').trim();
  } catch (err) {
    return '';
  }
}

function cacheLog_(message) {
  try { Logger.log(message); } catch (ignore) {}
}

/** POST JSON to the Postgres cache. Never throws. */
function postCacheWebhook_(path, payload) {
  var secret = cacheWebhookSecret_();
  if (!secret) return;
  try {
    var response = UrlFetchApp.fetch(CACHE_SYNC_ORIGIN + path, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + secret },
      payload: JSON.stringify(payload || {}),
      muteHttpExceptions: true
    });
    var code = 0;
    try { code = response && response.getResponseCode ? response.getResponseCode() : 0; } catch (codeErr) { code = 0; }
    if (code < 200 || code >= 300) {
      cacheLog_('cache sync ' + path + ' returned HTTP ' + code);
    }
  } catch (err) {
    cacheLog_('cache sync ' + path + ' failed: ' + (err && err.message ? err.message : err));
  }
}

/**
 * One couple in the same shape adminList_() returns inside couples[],
 * including overlaid Lead tracking stage fields.
 */
function cacheCoupleRecord_(token) {
  var couple = findCouple_(token);
  if (!couple) return null;
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var row = sh.getRange(couple.row, 1, 1, headers.length).getValues()[0];
  var display = sh.getRange(couple.row, 1, 1, headers.length).getDisplayValues()[0];
  var get = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : row[i]; };
  var txt = function (h) { var i = headers.indexOf(h); return i === -1 ? '' : String(display[i] == null ? '' : display[i]).trim(); };
  var dateCol = headers.indexOf('Event Date');
  var date = dayOf_(get('Event Date'), dateCol === -1 ? '' : display[dateCol]);
  var summary = coupleSummary_(get, txt, date);
  summary.photo = '';
  var plannerFields = plannerFieldsFor_(token);
  var fields = {};
  Object.keys(plannerFields).forEach(function (name) {
    if (name === PHOTO_FIELD) return;
    var text = plannerFields[name];
    if (!String(text || '').trim()) return;
    fields[name] = text;
  });
  summary.fields = fields;
  summary.photoKey = photoKey_(plannerFields[PHOTO_FIELD] || '');
  overlayLeadStages_([summary]);
  return summary;
}

/**
 * Push one couple to Postgres. Reads SYNC_WEBHOOK_SECRET from Script Properties
 * and silently no-ops when it is unset. Never throws, so callers stay intact.
 */
function pushCoupleToCache_(token, options) {
  try {
    var secret = cacheWebhookSecret_();
    token = String(token || '').trim();
    if (!secret || !token) return;
    if (options && options.deleted === true) {
      postCacheWebhook_('/api/sync/couple', { token: token, deleted: true });
      return;
    }
    var couple = cacheCoupleRecord_(token);
    if (!couple) {
      postCacheWebhook_('/api/sync/couple', { token: token, deleted: true });
      return;
    }
    var live = findCouple_(token);
    postCacheWebhook_('/api/sync/couple', {
      token: token,
      couple: couple,
      fields: couple.fields || plannerFieldsFor_(token),
      payment: live ? paymentFor_(live) : null
    });
  } catch (err) {
    cacheLog_('pushCoupleToCache_ failed: ' + (err && err.message ? err.message : err));
  }
}

/** Deduplicate tokens from a list, Set, or object and push each one. */
function pushCouplesToCache_(tokens) {
  try {
    if (!cacheWebhookSecret_()) return;
    var items = [];
    if (!tokens) return;
    if (typeof tokens.forEach === 'function' && typeof tokens.add === 'function') {
      tokens.forEach(function (value) { items.push(value); });
    } else if (Object.prototype.toString.call(tokens) === '[object Array]') {
      items = tokens;
    } else if (typeof tokens === 'object') {
      Object.keys(tokens).forEach(function (key) {
        items.push(tokens[key] === true ? key : tokens[key]);
      });
    }
    var seen = {};
    var unique = [];
    for (var i = 0; i < items.length; i++) {
      var token = String(items[i] || '').trim();
      var key = norm_(token);
      if (!key || seen[key]) continue;
      seen[key] = true;
      unique.push(token);
    }
    for (var n = 0; n < unique.length; n++) pushCoupleToCache_(unique[n]);
  } catch (err) {
    cacheLog_('pushCouplesToCache_ failed: ' + (err && err.message ? err.message : err));
  }
}

/** Ask the cache to pull the live Sheet. Used after Lead sources / Lead tracking edits. */
function triggerFullCachePull_() {
  try {
    if (!cacheWebhookSecret_()) return;
    postCacheWebhook_('/api/sync/pull', {});
  } catch (err) {
    cacheLog_('triggerFullCachePull_ failed: ' + (err && err.message ? err.message : err));
  }
}

var CACHE_PULL_HANDLER = 'syncCachePull';
var CACHE_PULL_TRIGGER_CHECK_KEY = 'cachePullTriggerCheck';
var CACHE_PULL_TRIGGER_CHECK_TTL = 3600;

/**
 * Time-driven safety net. Sheets API writes do not fire onEdit, so this
 * pulls the live Sheet into Postgres every 5 minutes. Cheap no-op when
 * SYNC_WEBHOOK_SECRET is unset. Never throws.
 */
function syncCachePull() {
  try {
    try { flushLeadSyncQueue_(); } catch (leadFlushErr) {
      cacheLog_('lead sync flush failed: ' + (leadFlushErr && leadFlushErr.message ? leadFlushErr.message : leadFlushErr));
    }
    if (cardSaveBusy_()) {
      cacheLog_('syncCachePull skipped: a Pipeline card save just ran');
      return;
    }
    try { linkPlanningCallNotes_(); } catch (notesErr) {
      cacheLog_('planning call notes failed: ' + (notesErr && notesErr.message ? notesErr.message : notesErr));
    }
    triggerFullCachePull_();
  } catch (err) {
    cacheLog_('syncCachePull failed: ' + (err && err.message ? err.message : err));
  }
}

function cachePullTriggers_() {
  var found = [];
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === CACHE_PULL_HANDLER) found.push(triggers[i]);
  }
  return found;
}

/** Keep a single 5-minute syncCachePull trigger. Safe to call repeatedly. */
function ensureCachePullTrigger_() {
  var found = cachePullTriggers_();
  if (found.length > 1) {
    for (var i = 1; i < found.length; i++) ScriptApp.deleteTrigger(found[i]);
    return;
  }
  if (found.length === 1) return;
  ScriptApp.newTrigger(CACHE_PULL_HANDLER).timeBased().everyMinutes(5).create();
}

function cachePullTriggerCheckFresh_() {
  try {
    if (CacheService.getScriptCache().get(CACHE_PULL_TRIGGER_CHECK_KEY)) return true;
  } catch (cacheErr) {}
  try {
    var stamped = Number(PropertiesService.getScriptProperties().getProperty(CACHE_PULL_TRIGGER_CHECK_KEY) || 0);
    if (stamped && (new Date().getTime() - stamped) < CACHE_PULL_TRIGGER_CHECK_TTL * 1000) return true;
  } catch (propErr) {}
  return false;
}

function rememberCachePullTriggerCheck_() {
  try { CacheService.getScriptCache().put(CACHE_PULL_TRIGGER_CHECK_KEY, '1', CACHE_PULL_TRIGGER_CHECK_TTL); } catch (cacheErr) {}
  try { PropertiesService.getScriptProperties().setProperty(CACHE_PULL_TRIGGER_CHECK_KEY, String(new Date().getTime())); } catch (propErr) {}
}

/**
 * Cheap hourly self-install for the 5-minute cache pull trigger.
 * The web app runs as the deployer, so doGet/doPost can create it.
 */
function maybeEnsureCachePullTrigger_() {
  try {
    if (cachePullTriggerCheckFresh_()) return;
    var lock = LockService.getScriptLock();
    var locked = false;
    try { locked = lock.tryLock(1500); } catch (lockErr) { locked = false; }
    if (!locked) return;
    try {
      if (cachePullTriggerCheckFresh_()) return;
      ensureCachePullTrigger_();
      rememberCachePullTriggerCheck_();
    } finally {
      try { lock.releaseLock(); } catch (releaseErr) {}
    }
  } catch (err) {
    cacheLog_('maybeEnsureCachePullTrigger_ failed: ' + (err && err.message ? err.message : err));
  }
}

function cacheSheetTokens_(sheet, startRow, numRows) {
  var tokens = [];
  var first = Math.max(startRow, 2);
  var last = startRow + numRows - 1;
  if (!sheet || last < first) return tokens;
  for (var row = first; row <= last; row++) {
    var token = '';
    try { token = String(sheet.getRange(row, 1).getDisplayValue() || '').trim(); } catch (err) { token = ''; }
    if (!token) {
      try { token = String(sheet.getRange(row, 1).getValue() || '').trim(); } catch (valueErr) { token = ''; }
    }
    if (token) tokens.push(token);
  }
  return tokens;
}

/**
 * Installable onEdit handler. Simple onEdit cannot call UrlFetchApp.
 * Couples / Planner row edits push that token. Lead sources, Lead tracking,
 * or a multi-row edit without a token triggers a full pull.
 */
function onSheetEditSyncCache(e) {
  try {
    if (!e || !e.range) return;
    var sheet = e.range.getSheet();
    if (!sheet) return;
    var name = String(sheet.getName() || '');
    if (name === LEAD_SOURCES_TAB || name === 'Lead sources') {
      try { CacheService.getScriptCache().remove(LEAD_SOURCES_CACHE_KEY); } catch (cacheErr) {}
      triggerFullCachePull_();
      return;
    }
    if (name === LEAD_TRACKING_TAB || name === 'Lead tracking') {
      triggerFullCachePull_();
      return;
    }
    if (name !== COUPLES_SHEET && name !== PLANNER_SHEET) return;
    var startRow = e.range.getRow();
    var numRows = e.range.getNumRows();
    var tokens = cacheSheetTokens_(sheet, startRow, numRows);
    if (numRows === 1 && tokens.length === 1) {
      pushCoupleToCache_(tokens[0]);
      return;
    }
    if (tokens.length) {
      pushCouplesToCache_(tokens);
      return;
    }
    if (numRows > 1 || startRow > 1) triggerFullCachePull_();
  } catch (err) {
    cacheLog_('onSheetEditSyncCache failed: ' + (err && err.message ? err.message : err));
  }
}

function cacheSyncTriggerInstalled_(sourceId) {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    var trigger = triggers[i];
    if (trigger.getHandlerFunction() !== 'onSheetEditSyncCache') continue;
    var triggerSource = '';
    try { triggerSource = String(trigger.getTriggerSourceId() || ''); } catch (err) { triggerSource = ''; }
    if (!sourceId || !triggerSource || triggerSource === String(sourceId)) return true;
  }
  return false;
}

function installCacheSyncTriggerFor_(spreadsheetId) {
  if (!spreadsheetId || cacheSyncTriggerInstalled_(spreadsheetId)) return;
  ScriptApp.newTrigger('onSheetEditSyncCache').forSpreadsheet(spreadsheetId).onEdit().create();
}

/**
 * Idempotent installer for the cache onEdit trigger. Safe to run once from
 * the Apps Script editor. Installs on the Planner spreadsheet, and also on
 * the Lead sources and Lead tracking spreadsheets so those manual edits sync.
 */
function installCacheSyncTriggers() {
  installCacheSyncTriggerFor_(SPREADSHEET_ID);
  try { installCacheSyncTriggerFor_(LEAD_SOURCES_ID); } catch (leadSourcesErr) {
    cacheLog_('installCacheSyncTriggers: Lead sources trigger failed: ' + (leadSourcesErr && leadSourcesErr.message ? leadSourcesErr.message : leadSourcesErr));
  }
  try { installCacheSyncTriggerFor_(LEAD_TRACKING_ID); } catch (leadTrackingErr) {
    cacheLog_('installCacheSyncTriggers: Lead tracking trigger failed: ' + (leadTrackingErr && leadTrackingErr.message ? leadTrackingErr.message : leadTrackingErr));
  }
  try { ensureCachePullTrigger_(); } catch (pullErr) {
    cacheLog_('installCacheSyncTriggers: cache pull trigger failed: ' + (pullErr && pullErr.message ? pullErr.message : pullErr));
  }
  cacheLog_('Installed onSheetEditSyncCache for Planner, Lead sources, and Lead tracking.');
  cacheLog_('Installed syncCachePull to run every 5 minutes.');
}

/* ---------- Planning call Gemini notes ---------- */

var PLANNING_CALL_NOTES_SEED_ID = '1tCecg5vaC14mgqsg5nxFF09EpWR-5quULG9RhECNZzY';
var PLANNING_CALL_NOTES_SEED_KEY = 'planningCallNotesSeed';
var PLANNING_CALL_NOTES_STATE_PREFIX = 'planningCallNotes:';
var PLANNING_CALL_NOTES_DOC_MIME = 'application/vnd.google-apps.document';
var PLANNING_CALL_NOTES_MAX = 8000;
var PLANNING_CALL_NOTES_OWNER_EMAIL = 'anders@andershyattmusic.com';
var PLANNING_CALL_NOTES_CHECK_MINUTES = [15, 60, 180];
var PLANNING_CALL_NOTES_GIVE_UP_MS = 24 * 60 * 60 * 1000;
var PLANNING_CALL_NOTES_LOOKBACK_MS = 26 * 60 * 60 * 1000;

function planningCallNotesLog_(message) {
  try { Logger.log(message); } catch (ignore) {}
}

/** Case, curly/straight apostrophes, and accents do not affect couple matching. */
function normalizePersonName_(value) {
  var text = String(value == null ? '' : value);
  try {
    if (typeof text.normalize === 'function') text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch (normErr) {}
  return text
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u02BC\u0060\u00B4]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function planningCallFirstNameOf_(value) {
  var normalized = normalizePersonName_(value);
  if (!normalized) return '';
  return normalized.split(' ')[0] || '';
}

function planningCallTitleMatch_(title) {
  var text = String(title || '').trim();
  if (text.indexOf('Planning call') !== 0) return null;
  if (!/Notes by Gemini$/.test(text)) return null;
  var m = /^Planning call \((.+)\) - (\d{4})\/(\d{2})\/(\d{2})\b/.exec(text);
  if (!m) return null;
  return { name: String(m[1] || '').trim(), year: m[2], month: m[3], day: m[4] };
}

function planningCallNoteDateLabel_(year, month, day) {
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var idx = Number(month) - 1;
  var mon = months[idx] || month;
  return mon + ' ' + String(Number(day)) + ', ' + year;
}

function planningCallDocUrl_(file) {
  try {
    var url = String(file.getUrl() || '').trim();
    if (url) return url;
  } catch (e) {}
  try {
    return 'https://docs.google.com/document/d/' + file.getId() + '/edit';
  } catch (idErr) {
    return '';
  }
}

function notesAlreadyHaveDoc_(notes, docId) {
  var id = String(docId || '').trim();
  return Boolean(id) && String(notes || '').indexOf(id) !== -1;
}

function appendPlanningCallNoteLine_(existing, line) {
  var current = String(existing == null ? '' : existing);
  if (!current) return line;
  if (/\n$/.test(current)) return current + line;
  return current + '\n' + line;
}

function coupleNameHasFirst_(couple, first) {
  if (!first) return false;
  if (planningCallFirstNameOf_(couple.clientFullName) === first || planningCallFirstNameOf_(couple.partnerFullName) === first) return true;
  var parts = normalizePersonName_(couple.names).split(/[^a-z0-9']+/);
  for (var i = 0; i < parts.length; i++) {
    if (parts[i] === first) return true;
  }
  return false;
}

function coupleRowsForPlanningNotes_() {
  var sh = couplesSheet_();
  var headers = headerRow_(sh);
  var last = sh.getLastRow();
  var rows = [];
  if (last < 2) return rows;
  var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
  var display = sh.getRange(2, 1, last - 1, headers.length).getDisplayValues();
  var tokenCol = headers.indexOf('Token');
  var statusCol = headers.indexOf('Status');
  var namesCol = headers.indexOf('Couple Names');
  var dateCol = headers.indexOf('Event Date');
  var clientCol = headers.indexOf('Client full name');
  var partnerFullCol = headers.indexOf('Partner full name');
  var partnerCol = headers.indexOf('Partner name');
  var emailCol = headers.indexOf('Client email');
  var notesCol = headers.indexOf(PRIVATE_NOTES_HEADER);
  for (var i = 0; i < values.length; i++) {
    var token = String(values[i][tokenCol] || '').trim();
    if (!token) continue;
    if (statusCol >= 0 && norm_(values[i][statusCol]) === 'closed') continue;
    var date = dayOf_(dateCol >= 0 ? values[i][dateCol] : '', dateCol >= 0 ? display[i][dateCol] : '');
    var partnerFull = partnerFullCol >= 0 ? String(display[i][partnerFullCol] || '').trim() : '';
    if (!partnerFull && partnerCol >= 0) partnerFull = String(display[i][partnerCol] || '').trim();
    rows.push({
      token: token,
      row: i + 2,
      names: namesCol >= 0 ? String(display[i][namesCol] || values[i][namesCol] || '').trim() : '',
      date: date,
      clientFullName: clientCol >= 0 ? String(display[i][clientCol] || '').trim() : '',
      partnerFullName: partnerFull,
      clientEmail: emailCol >= 0 ? String(display[i][emailCol] || values[i][emailCol] || '').trim() : '',
      notes: notesCol >= 0 ? String(values[i][notesCol] == null ? '' : values[i][notesCol]) : ''
    });
  }
  return rows;
}

function matchPlanningCallCouple_(personName, couples, todayIso) {
  var wanted = normalizePersonName_(personName);
  if (!wanted) return { couple: null, reason: 'empty_name' };
  var fullHits = [];
  for (var i = 0; i < couples.length; i++) {
    var couple = couples[i];
    if (normalizePersonName_(couple.clientFullName) === wanted || normalizePersonName_(couple.partnerFullName) === wanted) {
      fullHits.push(couple);
    }
  }
  if (fullHits.length === 1) return { couple: fullHits[0], reason: 'full_name' };
  var first = planningCallFirstNameOf_(personName);
  var firstHits = [];
  for (var j = 0; j < couples.length; j++) {
    if (!coupleNameHasFirst_(couples[j], first)) continue;
    var eventDate = String(couples[j].date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || eventDate < todayIso) continue;
    firstHits.push(couples[j]);
  }
  if (firstHits.length === 1) return { couple: firstHits[0], reason: 'first_name_upcoming' };
  if (fullHits.length > 1) return { couple: null, reason: 'ambiguous_full_name' };
  if (firstHits.length > 1) return { couple: null, reason: 'ambiguous_first_name' };
  return { couple: null, reason: 'no_match' };
}

function planningCallNotesProps_() {
  return PropertiesService.getScriptProperties();
}

function readPlanningCallState_(eventId) {
  try {
    var raw = planningCallNotesProps_().getProperty(PLANNING_CALL_NOTES_STATE_PREFIX + eventId);
    if (!raw) return { status: 'pending', attempts: 0, lastAttempt: 0 };
    var parsed = JSON.parse(raw);
    return {
      status: String(parsed.status || 'pending'),
      attempts: Number(parsed.attempts || 0),
      lastAttempt: Number(parsed.lastAttempt || 0),
      docId: String(parsed.docId || '')
    };
  } catch (err) {
    return { status: 'pending', attempts: 0, lastAttempt: 0 };
  }
}

function writePlanningCallState_(eventId, state) {
  try {
    planningCallNotesProps_().setProperty(PLANNING_CALL_NOTES_STATE_PREFIX + eventId, JSON.stringify(state || {}));
  } catch (err) {
    planningCallNotesLog_('planning call notes: could not save state for ' + eventId);
  }
}

function planningCallCheckDue_(state, endedAt, nowMs) {
  if (!state || state.status === 'linked' || state.status === 'gaveup') return false;
  var elapsed = nowMs - endedAt;
  if (elapsed < PLANNING_CALL_NOTES_CHECK_MINUTES[0] * 60 * 1000) return false;
  if (elapsed >= PLANNING_CALL_NOTES_GIVE_UP_MS) return true;
  var attempts = Number(state.attempts || 0);
  if (attempts <= 0) return elapsed >= PLANNING_CALL_NOTES_CHECK_MINUTES[0] * 60 * 1000;
  if (attempts === 1) return elapsed >= PLANNING_CALL_NOTES_CHECK_MINUTES[1] * 60 * 1000;
  if (attempts === 2) return elapsed >= PLANNING_CALL_NOTES_CHECK_MINUTES[2] * 60 * 1000;
  return nowMs - Number(state.lastAttempt || 0) >= 60 * 60 * 1000;
}

function isPlanningCallEvent_(event) {
  var title = '';
  try { title = String(event.getTitle() || ''); } catch (err) { title = ''; }
  return /planning call/i.test(title);
}

function planningCallEventName_(event) {
  var title = '';
  try { title = String(event.getTitle() || '').trim(); } catch (err) { title = ''; }
  var paren = /\((.+)\)/.exec(title);
  if (paren && paren[1]) return String(paren[1]).trim();
  var desc = '';
  try { desc = String(event.getDescription() || ''); } catch (descErr) { desc = ''; }
  var booked = /Booked by\s*<\/b>\s*([^\n<]+)/i.exec(desc) || /Booked by\s*([^\n<]+)/i.exec(desc);
  if (booked && booked[1]) return String(booked[1]).replace(/<[^>]+>/g, '').trim();
  return title.replace(/planning call/ig, '').replace(/[-:]+/g, ' ').trim();
}

function planningCallGuestEmails_(event) {
  var emails = [];
  var seen = {};
  function add(value) {
    var email = String(value || '').trim().toLowerCase();
    if (!email || seen[email] || email === PLANNING_CALL_NOTES_OWNER_EMAIL) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    seen[email] = true;
    emails.push(email);
  }
  try {
    var guests = event.getGuestList() || [];
    for (var i = 0; i < guests.length; i++) add(guests[i].getEmail());
  } catch (guestErr) {}
  var desc = '';
  try { desc = String(event.getDescription() || ''); } catch (descErr) { desc = ''; }
  var found = desc.match(/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/gi) || [];
  for (var j = 0; j < found.length; j++) add(found[j]);
  return emails;
}

function matchPlanningCallEvent_(event, couples, todayIso) {
  var emails = planningCallGuestEmails_(event);
  var emailHits = [];
  for (var i = 0; i < couples.length; i++) {
    var stored = coupleClientEmails_({ clientEmail: couples[i].clientEmail });
    var hit = false;
    for (var e = 0; e < emails.length; e++) {
      if (stored.indexOf(emails[e]) !== -1) { hit = true; break; }
    }
    if (hit) emailHits.push(couples[i]);
  }
  if (emailHits.length === 1) return { couple: emailHits[0], reason: 'guest_email' };
  if (emailHits.length > 1) return { couple: null, reason: 'ambiguous_guest_email' };
  return matchPlanningCallCouple_(planningCallEventName_(event), couples, todayIso);
}

function planningCallDocFromDescription_(event) {
  var desc = '';
  try { desc = String(event.getDescription() || ''); } catch (err) { return null; }
  var m = /https:\/\/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]{10,})/i.exec(desc);
  if (!m) return null;
  try {
    var file = DriveApp.getFileById(m[1]);
    return { file: file, id: m[1] };
  } catch (fileErr) {
    return { file: null, id: m[1], url: m[0] };
  }
}

function searchPlanningCallDoc_(event, personName) {
  var fromDesc = planningCallDocFromDescription_(event);
  if (fromDesc) return fromDesc;
  if (!DriveApp.searchFiles) return null;
  var start = null;
  try { start = event.getStartTime(); } catch (startErr) { start = null; }
  var since = start ? Utilities.formatDate(start, 'America/New_York', 'yyyy-MM-dd') : '';
  var query = "mimeType = '" + PLANNING_CALL_NOTES_DOC_MIME +
    "' and title contains 'Planning call' and title contains 'Notes by Gemini' and trashed = false";
  if (since) query += " and modifiedDate > '" + since + "'";
  var it = DriveApp.searchFiles(query);
  var hits = [];
  var wanted = normalizePersonName_(personName);
  while (it && it.hasNext()) {
    var file = it.next();
    var title = '';
    try { title = String(file.getName() || ''); } catch (nameErr) { title = ''; }
    if (!/Notes by Gemini$/i.test(title)) continue;
    if (title.toLowerCase().indexOf('planning call') !== 0) continue;
    if (wanted && normalizePersonName_(title).indexOf(wanted) === -1) continue;
    hits.push(file);
  }
  if (hits.length === 1) return { file: hits[0], id: hits[0].getId() };
  if (hits.length > 1) {
    planningCallNotesLog_('planning call notes: ambiguous Drive hits for ' + personName);
  }
  return null;
}

function planningCallEventDateLabel_(event) {
  var start = null;
  try { start = event.getStartTime(); } catch (err) { start = new Date(); }
  var iso = Utilities.formatDate(start, 'America/New_York', 'yyyy-MM-dd');
  var parts = String(iso || '').split('-');
  if (parts.length !== 3) return iso;
  return planningCallNoteDateLabel_(parts[0], parts[1], parts[2]);
}

function backfillPlanningCallSeed_(couples, wrote) {
  try {
    if (planningCallNotesProps_().getProperty(PLANNING_CALL_NOTES_SEED_KEY) === 'done') return;
  } catch (propErr) {}
  var file;
  try {
    file = DriveApp.getFileById(PLANNING_CALL_NOTES_SEED_ID);
  } catch (seedErr) {
    planningCallNotesLog_('planning call notes: seed doc unavailable: ' + seedErr);
    return;
  }
  var title = '';
  try { title = String(file.getName() || ''); } catch (nameErr) { title = ''; }
  var parsed = planningCallTitleMatch_(title);
  var today = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd');
  var match = matchPlanningCallCouple_(parsed ? parsed.name : 'Alana O’Grady', couples, today);
  if (!match.couple) {
    planningCallNotesLog_('planning call notes: seed doc unmatched: ' + match.reason);
    return;
  }
  if (notesAlreadyHaveDoc_(match.couple.notes, PLANNING_CALL_NOTES_SEED_ID)) {
    try { planningCallNotesProps_().setProperty(PLANNING_CALL_NOTES_SEED_KEY, 'done'); } catch (doneErr) {}
    return;
  }
  var label = parsed ? planningCallNoteDateLabel_(parsed.year, parsed.month, parsed.day) : 'Dec 31, 2026';
  var line = 'Planning call notes (' + label + '): ' + planningCallDocUrl_(file);
  if (!writePlanningCallNote_(match.couple, line, PLANNING_CALL_NOTES_SEED_ID)) return;
  wrote.push(match.couple.token);
  try { planningCallNotesProps_().setProperty(PLANNING_CALL_NOTES_SEED_KEY, 'done'); } catch (saveErr) {}
  planningCallNotesLog_('planning call notes: linked seed doc to ' + match.couple.token);
}

function writePlanningCallNote_(couple, line, docId) {
  var sh = couplesSheet_();
  ensureHeaders_(sh, [PRIVATE_NOTES_HEADER]);
  var headers = headerRow_(sh);
  var col = headers.indexOf(PRIVATE_NOTES_HEADER);
  if (col < 0) return false;
  var cell = sh.getRange(couple.row, col + 1);
  var current = String(cell.getValue() == null ? '' : cell.getValue());
  if (notesAlreadyHaveDoc_(current, docId)) return false;
  var next = appendPlanningCallNoteLine_(current, line);
  if (next.length > PLANNING_CALL_NOTES_MAX) {
    planningCallNotesLog_('planning call notes: skip ' + couple.token + ' because Private notes would exceed ' + PLANNING_CALL_NOTES_MAX + ' characters');
    return false;
  }
  if (/^[=+\-@]/.test(next)) next = "'" + next;
  cell.setValue(next);
  couple.notes = next;
  return true;
}

/**
 * After a Planning Call ends, look for its Gemini notes and append a Private notes link.
 * CalendarApp and DriveApp are already authorized. Attachments are not on CalendarApp,
 * and Advanced Calendar would be a new service, so Drive is searched only when a check is due.
 */
function linkPlanningCallNotes_() {
  var couples = coupleRowsForPlanningNotes_();
  var today = Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd');
  var wrote = [];
  backfillPlanningCallSeed_(couples, wrote);
  if (typeof CalendarApp === 'undefined' || !CalendarApp.getDefaultCalendar) {
    if (wrote.length) {
      try { SpreadsheetApp.flush(); } catch (flushErr) {}
      pushCouplesToCache_(wrote);
    }
    return { ok: true, linked: wrote.length, scanned: 0 };
  }
  var now = new Date();
  var nowMs = now.getTime();
  var cal = CalendarApp.getDefaultCalendar();
  var events = [];
  try {
    events = cal.getEvents(new Date(nowMs - PLANNING_CALL_NOTES_LOOKBACK_MS), now) || [];
  } catch (calErr) {
    planningCallNotesLog_('planning call notes: calendar read failed: ' + calErr);
    events = [];
  }
  var scanned = 0;
  for (var i = 0; i < events.length; i++) {
    var event = events[i];
    if (!isPlanningCallEvent_(event)) continue;
    var ended = null;
    try { ended = event.getEndTime(); } catch (endErr) { ended = null; }
    if (!ended || ended.getTime() > nowMs) continue;
    var eventId = '';
    try { eventId = String(event.getId() || ''); } catch (idErr) { eventId = ''; }
    if (!eventId) continue;
    var state = readPlanningCallState_(eventId);
    if (state.status === 'linked' || state.status === 'gaveup') continue;
    if (!planningCallCheckDue_(state, ended.getTime(), nowMs)) continue;
    scanned++;
    if (nowMs - ended.getTime() >= PLANNING_CALL_NOTES_GIVE_UP_MS) {
      writePlanningCallState_(eventId, { status: 'gaveup', attempts: state.attempts, lastAttempt: nowMs });
      planningCallNotesLog_('planning call notes: gave up on ' + eventId);
      continue;
    }
    var match = matchPlanningCallEvent_(event, couples, today);
    if (!match.couple) {
      writePlanningCallState_(eventId, { status: 'pending', attempts: state.attempts + 1, lastAttempt: nowMs });
      planningCallNotesLog_('planning call notes: skip ' + eventId + ': ' + match.reason);
      continue;
    }
    var found = searchPlanningCallDoc_(event, planningCallEventName_(event) || match.couple.clientFullName);
    if (!found || !found.id) {
      writePlanningCallState_(eventId, { status: 'pending', attempts: state.attempts + 1, lastAttempt: nowMs });
      planningCallNotesLog_('planning call notes: notes doc not ready for ' + eventId);
      continue;
    }
    var url = found.file ? planningCallDocUrl_(found.file) : (found.url || ('https://docs.google.com/document/d/' + found.id + '/edit'));
    var line = 'Planning call notes (' + planningCallEventDateLabel_(event) + '): ' + url;
    if (!notesAlreadyHaveDoc_(match.couple.notes, found.id)) {
      if (!writePlanningCallNote_(match.couple, line, found.id)) {
        writePlanningCallState_(eventId, { status: 'pending', attempts: state.attempts + 1, lastAttempt: nowMs });
        continue;
      }
      wrote.push(match.couple.token);
    }
    writePlanningCallState_(eventId, { status: 'linked', attempts: state.attempts + 1, lastAttempt: nowMs, docId: found.id });
    planningCallNotesLog_('planning call notes: linked ' + found.id + ' to ' + match.couple.token);
  }
  if (wrote.length) {
    try { SpreadsheetApp.flush(); } catch (flush2) {}
    pushCouplesToCache_(wrote);
  }
  return { ok: true, linked: wrote.length, scanned: scanned };
}

function linkPlanningCallNotes() {
  return linkPlanningCallNotes_();
}

/* ---------- Post-booking admin (CRM eSignature + Stripe) ---------- */

var POST_BOOKING_ADMIN_MODE_PROP = 'POST_BOOKING_ADMIN_MODE';
var POST_BOOKING_CONTRACTS_FOLDER_ID = '1r3UelD0xth9Y_NxtQBBjg2x68SCeO7Aa';
var POST_BOOKING_GIG_LOG_ID = '1xVGy4blSkHOTzR5WSrlSDK3cIGsowviX1F8xmmqGHN8';
var POST_BOOKING_GIG_LOG_TAB = 'Master';
var POST_BOOKING_BEN_GIGS_ID = '1WRoAtcoS2a7svt9khRrJrjlYSD3PZxBFYQG8T1Kckgk';
var POST_BOOKING_BEN_GIGS_TAB = 'Gigs';
var POST_BOOKING_ANGELLA_GIGS_ID = '1L3cgJ5dzKxYLkaiosyUOyfZoE_MdIKHfsmmfDdq0d98';
var POST_BOOKING_ANGELLA_GIGS_TAB = 'Sheet1';
var POST_BOOKING_BOOTH_BOOKINGS_ID = '1e66QBhDa5dUUqEUHOrPKY7hwiOwPNKpN7NwsN_mPa9w';
var POST_BOOKING_BOOTH_GIGS_ID = '1MeYJ4Pj7rzlZL3cBFEQvJ1D_Nhy1b734sSKvU3IKgwU';
var POST_BOOKING_LEADS_CAL_ID = 'c_f7d901f40c8213cc28198d18084193a8ea23d804813e087477a9efa823d277ad@group.calendar.google.com';
var POST_BOOKING_BEN_CAL_ID = 'c_a7a4f768ed00fae03559167a1027006b5f5e597b3dd5c50ef38e435f7bae9c59@group.calendar.google.com';
var POST_BOOKING_REMINDERS_CAL_ID = 'c_d37a6c84710d394ca54e8378c42e0f6b2e4fa4463e14e6e6cc225a442862015a@group.calendar.google.com';
var POST_BOOKING_ADMIN_DONE_HEADER = 'Admin done';
function postBookingAdminMode_(override) {
  var raw = override != null && String(override).trim() !== ''
    ? String(override).trim()
    : '';
  if (!raw) {
    try {
      raw = String(PropertiesService.getScriptProperties().getProperty(POST_BOOKING_ADMIN_MODE_PROP) || '').trim();
    } catch (err) {
      raw = '';
    }
  }
  var mode = raw.toLowerCase();
  if (mode === 'off' || mode === 'live' || mode === 'dryrun') return mode;
  return 'dryrun';
}

function postBookingAdminStamp_() {
  try {
    return Utilities.formatDate(new Date(), 'America/New_York', 'yyyy-MM-dd HH:mm');
  } catch (err) {
    return todayIso_();
  }
}

function postBookingAdminDoneState_(value) {
  var text = String(value == null ? '' : value).trim();
  if (!text) return { kind: 'none', raw: '' };
  if (/^dryrun\b/i.test(text)) return { kind: 'dryrun', raw: text };
  return { kind: 'live', raw: text };
}

function isoParts_(iso) {
  var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

function isoFromUtc_(date) {
  return date.getUTCFullYear() + '-' + ('0' + (date.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + date.getUTCDate()).slice(-2);
}

function isoAddDays_(iso, days) {
  var parts = isoParts_(iso);
  if (!parts) return '';
  return isoFromUtc_(new Date(Date.UTC(parts.y, parts.m - 1, parts.d + Number(days || 0))));
}

function isoAddMonths_(iso, months) {
  var parts = isoParts_(iso);
  if (!parts) return '';
  var first = new Date(Date.UTC(parts.y, parts.m - 1 + Number(months || 0), 1));
  var last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  var day = Math.min(parts.d, last);
  return isoFromUtc_(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), day)));
}

function isoWeekdayName_(iso) {
  var parts = isoParts_(iso);
  if (!parts) return '';
  var names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return names[new Date(Date.UTC(parts.y, parts.m - 1, parts.d)).getUTCDay()];
}

function isoLongDate_(iso) {
  var parts = isoParts_(iso);
  if (!parts) return '';
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return isoWeekdayName_(iso) + ' ' + months[parts.m - 1] + ' ' + parts.d + ', ' + parts.y;
}

function isoMdY_(iso) {
  var parts = isoParts_(iso);
  if (!parts) return '';
  return ('0' + parts.m).slice(-2) + '/' + ('0' + parts.d).slice(-2);
}

function reminderIsPast_(iso, todayIso) {
  return !iso || !todayIso || iso < todayIso;
}

function postBookingReminderPlan_(gig, todayIso) {
  var eventIso = String((gig && gig.date) || '').trim();
  var wedding = !gig || gig.gigType === 'Wedding';
  var items = [];
  function addCheckin(iso, label) {
    items.push({
      kind: 'checkin',
      date: iso,
      title: gig.checkinTitle,
      label: label,
      past: reminderIsPast_(iso, todayIso)
    });
  }
  if (wedding) {
    addCheckin(isoAddMonths_(eventIso, -3), '3 months out');
    addCheckin(isoAddMonths_(eventIso, -1), '1 month out');
    addCheckin(isoAddDays_(eventIso, -14), '2 weeks out');
  } else {
    addCheckin(isoAddDays_(eventIso, -21), '3-week check-in');
    addCheckin(isoAddDays_(eventIso, -7), '1-week check-in');
  }
  if (gig && gig.photobooth && !gig.attendantName) {
    var monthIso = isoAddMonths_(eventIso, -3);
    var oneMonthIso = isoAddMonths_(eventIso, -1);
    items.push({
      kind: 'attendant',
      date: monthIso,
      title: gig.attendantTitle,
      label: '3 months out',
      past: reminderIsPast_(monthIso, todayIso)
    });
    items.push({
      kind: 'attendant',
      date: oneMonthIso,
      title: gig.attendantTitle,
      label: '1 month out',
      past: reminderIsPast_(oneMonthIso, todayIso)
    });
    var weeklyStart = isoAddDays_(oneMonthIso, 7);
    var weeklyEnd = isoAddDays_(eventIso, -1);
    var firstFuture = weeklyStart;
    while (firstFuture && todayIso && firstFuture < todayIso && firstFuture <= weeklyEnd) {
      firstFuture = isoAddDays_(firstFuture, 7);
    }
    items.push({
      kind: 'attendant-weekly',
      date: firstFuture,
      until: weeklyEnd,
      title: gig.attendantTitle,
      label: 'weekly until the day before the gig',
      past: !firstFuture || !weeklyEnd || firstFuture > weeklyEnd || reminderIsPast_(weeklyEnd, todayIso)
    });
  }
  return items;
}

function gigLogInsertIndex_(dates, eventIso) {
  var want = String(eventIso || '').trim();
  var list = dates || [];
  for (var i = 0; i < list.length; i++) {
    var iso = String(list[i] || '').trim();
    if (iso && want && iso < want) return i;
  }
  return list.length;
}

function oldestFirstInsertIndex_(dates, eventIso) {
  var want = String(eventIso || '').trim();
  var list = dates || [];
  for (var i = 0; i < list.length; i++) {
    var iso = String(list[i] || '').trim();
    if (iso && want && iso > want) return i;
  }
  return list.length;
}

function driveFileIdFromUrl_(url) {
  var text = String(url || '').trim();
  var match = /\/d\/([a-zA-Z0-9_-]+)/.exec(text) || /[?&]id=([a-zA-Z0-9_-]+)/.exec(text);
  return match ? match[1] : '';
}

function cityStateFromAddress_(address) {
  var text = String(address || '').replace(/,?\s*USA\s*$/i, '').replace(/,?\s*United States\s*$/i, '').trim();
  if (!text) return '';
  var parts = text.split(',').map(function (part) { return String(part || '').trim(); }).filter(Boolean);
  if (parts.length >= 2) {
    var stateZip = parts[parts.length - 1];
    var city = parts[parts.length - 2];
    var state = (/\b([A-Z]{2})\b/.exec(stateZip) || [])[1] || stateZip.replace(/\s+\d{5}(-\d{4})?$/, '').trim();
    if (city && state) return city + ', ' + state;
  }
  return text;
}

function lengthHours_(value) {
  var text = String(value == null ? '' : value).trim();
  var match = /(\d+(?:\.\d+)?)/.exec(text);
  if (!match) return 0;
  var n = Number(match[1]);
  return isFinite(n) && n > 0 ? n : 0;
}

function clockMinutes_(label) {
  return signedContractMinutes_(plannerTime_(label) || label);
}

function addMinutesToClock_(label, minutes) {
  var start = clockMinutes_(label);
  if (start == null) return '';
  var next = start + Number(minutes || 0);
  while (next < 0) next += 24 * 60;
  next = next % (24 * 60);
  return timeLabel_(Math.floor(next / 60), next % 60);
}

function combineIsoClock_(iso, clock) {
  var parts = isoParts_(iso);
  var mins = clockMinutes_(clock);
  if (!parts || mins == null) return null;
  return new Date(parts.y, parts.m - 1, parts.d, Math.floor(mins / 60), mins % 60, 0);
}

function teamHasName_(team, needle) {
  return String(team || '').toLowerCase().indexOf(String(needle || '').toLowerCase()) !== -1;
}

function payAmountFor_(teamPay, names) {
  var map = canonicalPayObject_(teamPay);
  var keys = Object.keys(map);
  for (var n = 0; n < names.length; n++) {
    var want = payKey_(names[n]);
    for (var i = 0; i < keys.length; i++) {
      if (payKey_(keys[i]) === want && String(map[keys[i]].pay || '').trim()) {
        return String(map[keys[i]].pay).replace(/[$,\s]/g, '');
      }
    }
  }
  return '';
}

function otherTeamPayTotal_(teamPay) {
  var map = canonicalPayObject_(teamPay);
  var total = 0;
  var notes = [];
  Object.keys(map).forEach(function (name) {
    var key = payKey_(name);
    if (!key || key.indexOf('anders') === 0 || key.indexOf('ben') === 0 || key.indexOf('angella') === 0) return;
    if (key.indexOf('ryan cook') === 0 || key === 'teryn' || key.indexOf('teryn ') === 0) return;
    var pay = Number(String(map[name].pay || '').replace(/[$,\s]/g, ''));
    if (isFinite(pay) && pay) {
      total += pay;
      notes.push(barePayName_(name));
    }
  });
  return { total: total, notes: notes };
}

function postBookingClientFullNames_(fields) {
  var client = String(fields.txt('Client full name') || '').trim();
  var partner = String(fields.txt('Partner full name') || fields.txt('Partner name') || '').trim();
  if (client && partner) return client + ' & ' + partner;
  if (client) return client;
  return String(fields.txt('Couple Names') || '').trim();
}

function postBookingClient1FullName_(fields) {
  var client = String(fields.txt('Client full name') || '').trim();
  if (client) return client;
  var names = String(fields.txt('Couple Names') || '').trim();
  var parts = names.split(/\s*(?:&|\band\b|\+)\s*/i);
  return String(parts[0] || names).trim();
}

function postBookingPlannerUrl_(fields, token) {
  return couplePlannerLink_(token);
}

function postBookingEnsureShortLink_(couple, fields, live) {
  var slug = String(fields.txt(SHORT_LINK_HEADER) || fields.get(SHORT_LINK_HEADER) || '').trim();
  if (slug) return slug;
  var generated = uniqueShortLink_(couple.sheet, fields.txt('Couple Names'), fields.get('Event Date') || fields.txt('Event Date'), couple.row);
  if (generated && live) putCoupleField_(couple.sheet, couple.row, SHORT_LINK_HEADER, generated);
  return generated;
}

function crmFlowBooked_(fields) {
  if (leadStage_(fields.get('Booking status')) !== 'Booked') return false;
  if (!yesFlag_(fields.get('Retainer paid'))) return false;
  var tasks = normalizedTasks_(jsonObject_(fields.get('Booking tasks')));
  if (tasks['Contract signed & linked to card'] !== true) return false;
  if (!plannerContractUrl_(fields.txt('Contract link') || fields.get('Contract link'))) return false;
  if (tasks['Booking processed'] === true) return false;
  var notes = String(fields.get(PRIVATE_NOTES_HEADER) == null ? '' : fields.get(PRIVATE_NOTES_HEADER));
  if (/honeybook/i.test(notes)) return false;
  return true;
}

function stripePaidViaLabel_(method) {
  if (method === 'card') return 'Stripe card';
  if (method === 'ach') return 'Stripe ACH';
  return '';
}

function lookupRetainerStripeMethod_(token) {
  var secret = '';
  try { secret = stripeSecretKey_(); } catch (err) { secret = ''; }
  if (!secret || !token) return '';
  try {
    var list = stripeApi_('get', '/v1/checkout/sessions?limit=50', secret);
    var sessions = list && list.body && Array.isArray(list.body.data) ? list.body.data : [];
    for (var i = 0; i < sessions.length; i++) {
      var session = sessions[i] || {};
      if (stripeSessionToken_(session) !== token) continue;
      if (String((session.metadata && session.metadata.kind) || '') !== 'retainer') continue;
      if (stripeSessionPaymentState_(session) !== 'paid') continue;
      var method = String((session.metadata && session.metadata.method) || '').trim();
      if (method === 'card' || method === 'ach') return method;
    }
  } catch (err) {
    Logger.log('lookupRetainerStripeMethod_: ' + (err && err.message ? err.message : err));
  }
  return '';
}

function photoBoothMoney_(value) {
  var n = contractNum_(value);
  return n !== null && n > 0 ? n : null;
}

function photoBoothPriceFromText_(text) {
  var src = String(text || '');
  if (!src) return null;
  var money = '\\$\\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\\.[0-9]{2})?|[0-9]+(?:\\.[0-9]{2})?)';
  var overtime = 0;
  var overMatch = new RegExp('photo booth overtime[^\\n$]{0,40}' + money, 'i').exec(src);
  if (overMatch) overtime = photoBoothMoney_(overMatch[1]) || 0;
  var patterns = [
    new RegExp('photo booth\\s*-\\s*\\d+\\s*hours?[^\\n$]{0,20}' + money, 'i'),
    new RegExp('add-on:\\s*photo booth[^\\n$]{0,40}' + money, 'i'),
    new RegExp('photo booth(?:\\s+fee|\\s+package)?[:\\s]+' + money, 'i'),
    new RegExp('optional add-on:\\s*photo booth[\\s\\S]{0,400}?' + money, 'i')
  ];
  for (var i = 0; i < patterns.length; i++) {
    var match = patterns[i].exec(src);
    var base = match ? photoBoothMoney_(match[1]) : null;
    if (!base) continue;
    // Brochure base lines do not include overtime; contract PB_AMOUNT already does.
    if (i < 2) return base + overtime;
    return base;
  }
  return null;
}

function postBookingContractText_(url) {
  var fileId = driveFileIdFromUrl_(url);
  if (!fileId) return '';
  try {
    return String(DocumentApp.openById(fileId).getBody().getText() || '');
  } catch (docErr) {}
  try {
    var file = DriveApp.getFileById(fileId);
    var mime = '';
    var name = '';
    try { mime = String(file.getMimeType() || ''); } catch (mimeErr) {}
    try { name = String(file.getName() || ''); } catch (nameErr) {}
    if (/pdf/i.test(mime) || /\.pdf$/i.test(name)) return String(signedContractPdfText_(file.getBlob()) || '');
  } catch (fileErr) {}
  return '';
}

function postBookingPhotoBoothPrice_(fields, gig) {
  gig = gig || {};
  fields = fields || { txt: function () { return ''; }, get: function () { return ''; }, headers: [] };
  var storedNames = ['Photo booth price', 'Photo Booth price', 'PhotoBooth price', 'Booth price'];
  for (var i = 0; i < storedNames.length; i++) {
    var stored = photoBoothMoney_(fields.txt(storedNames[i]) || fields.get(storedNames[i]));
    if (stored) return stored;
  }
  var rowBits = [];
  var headers = fields.headers || [];
  for (var h = 0; h < headers.length; h++) {
    var cell = String(fields.txt(headers[h]) || fields.get(headers[h]) || '');
    if (cell) rowBits.push(cell);
  }
  var fromRow = photoBoothPriceFromText_(rowBits.join('\n'));
  if (fromRow) return fromRow;
  var fromContract = photoBoothPriceFromText_(postBookingContractText_(gig.contractLink));
  if (fromContract) return fromContract;
  if (gig.photobooth && !gig.live && !gig.dj) {
    var total = photoBoothMoney_(gig.totalFee);
    if (total) return total;
  }
  return null;
}

function postBookingGigFromFields_(couple, fields, method) {
  var names = String(fields.txt('Couple Names') || couple.names || '').trim();
  var gigType = gigTypeOf_(fields.get('Gig type') || fields.txt('Event Type'));
  var date = dayOf_(fields.get('Event Date'), fields.txt('Event Date'));
  var start = plannerTime_(fields.txt('Start Time') || fields.get('Start Time'));
  var hours = lengthHours_(fields.txt('Length of Service') || fields.get('Length of Service'));
  var end = hours ? addMinutesToClock_(start, Math.round(hours * 60)) : '';
  var team = teamText_(function (name) { return fields.get(name); });
  var live = booked_(fields.get('Live music'));
  var dj = booked_(fields.get('DJ'));
  var photobooth = yesFlag_(fields.get('Photo booth'));
  var attendant = jsonObject_(fields.get('Photo booth attendant'));
  var firsts = coupleFirstNames_(names);
  var client1 = postBookingClient1FullName_(fields);
  var clientFull = postBookingClientFullNames_(fields);
  var venue = String(fields.txt('Venue') || '').trim();
  var address = String(fields.txt('Venue Address') || '').trim();
  var setup = gigType === 'Wedding' ? 120 : 60;
  var slug = String(fields.txt(SHORT_LINK_HEADER) || '').trim();
  var services = [];
  if (live) services.push('live');
  if (dj) services.push('DJ');
  if (photobooth) services.push('photo booth');
  return {
    token: couple.token,
    names: names,
    firsts: firsts,
    client1: client1,
    clientFull: clientFull,
    gigLogClient: String(fields.txt('Client full name') || '').trim() || client1,
    date: date,
    dateBooked: dayOf_(fields.get('Date booked'), fields.txt('Date booked')) || todayIso_(),
    venue: venue,
    address: address,
    cityState: cityStateFromAddress_(address),
    start: start,
    end: end,
    hours: hours,
    setupMinutes: setup,
    calendarStart: addMinutesToClock_(start, -setup),
    gigType: gigType,
    eventType: String(fields.txt('Event Type') || gigType).trim(),
    team: team,
    live: live,
    dj: dj,
    photobooth: photobooth,
    boothStart: plannerTime_(fields.txt('Photo booth start') || fields.get('Photo booth start')),
    boothEnd: plannerTime_(fields.txt('Photo booth end') || fields.get('Photo booth end')),
    attendantName: String(attendant.name || '').trim(),
    hasBen: teamHasName_(team, 'ben'),
    hasAngella: teamHasName_(team, 'angella'),
    teamPay: fields.get('Team pay'),
    totalFee: paymentAmountDollars_(fields.txt('Total fee') || fields.get('Total fee')),
    retainer: paymentAmountDollars_(fields.txt('Retainer') || fields.get('Retainer')),
    leadSource: String(fields.txt('Lead source') || '').trim(),
    slug: slug,
    plannerUrl: couplePlannerLink_(couple.token),
    paidVia: stripePaidViaLabel_(method),
    boothPrice: postBookingPhotoBoothPrice_(fields, {
      photobooth: photobooth,
      live: live,
      dj: dj,
      totalFee: paymentAmountDollars_(fields.txt('Total fee') || fields.get('Total fee')),
      contractLink: plannerContractUrl_(fields.txt('Contract link') || fields.get('Contract link'))
    }),
    contractLink: plannerContractUrl_(fields.txt('Contract link') || fields.get('Contract link')),
    checkinTitle: 'Check in with ' + (firsts || names) + ': planner',
    attendantTitle: 'Find photo booth attendant: ' + (firsts || names) + ' ' + isoMdY_(date),
    servicesText: services.join(', ')
  };
}

function postBookingMainTitle_(gig) {
  if (gig.gigType === 'Wedding') return gig.client1 + ' Wedding';
  if (gig.gigType === 'Party') return (gig.client1 || gig.names) + ' Party';
  return (gig.client1 || gig.names) + ' Event';
}

function postBookingBenTitle_(gig) {
  if (gig.gigType === 'Wedding') return (gig.firsts || gig.names) + "'s Wedding";
  if (gig.gigType === 'Party') return (gig.firsts || gig.names) + ' Party';
  return (gig.client1 || gig.names) + ' Event';
}

function postBookingServiceSummary_(gig) {
  var people = retainerPerformerFirstNames_(gig.team, gig.attendantName);
  var liveBit = '';
  if (gig.live && people.length === 1) liveBit = 'live solo (' + people[0] + ')';
  else if (gig.live && people.length === 2) liveBit = 'live duo (' + people[0] + ' + ' + people[1] + ')';
  else if (gig.live && people.length > 2) liveBit = 'live ' + people.join(' + ');
  else if (gig.live) liveBit = 'live music';
  var bits = [];
  if (liveBit) bits.push(liveBit);
  if (gig.dj) bits.push('DJ');
  if (gig.photobooth) bits.push('photo booth');
  return bits.join(' + ') || gig.servicesText || 'Booked services';
}

function postBookingMainDescription_(gig) {
  return postBookingServiceSummary_(gig) + '\nTeam: ' + (gig.team || 'Anders') + '\nPlanner: ' + gig.plannerUrl;
}

function postBookingReminderDescription_(gig, label) {
  var occasion = gig.gigType === 'Wedding' ? ((gig.firsts || gig.names) + "'s wedding") : ((gig.client1 || gig.names) + ' event');
  var when = isoLongDate_(gig.date);
  var place = gig.venue + (gig.address ? ' (' + gig.address.replace(/,?\s*USA\s*$/i, '').replace(/,?\s*United States\s*$/i, '') + ')' : '');
  var hours = gig.start && gig.end ? (gig.start.replace(':00', '') + '-' + gig.end.replace(':00', '')) : '';
  hours = hours.replace(/:00 /g, ' ');
  var line = label + '. ' + occasion + ', ' + when + ', ' + place;
  if (hours) line += ', ' + gig.start + '-' + gig.end;
  line += ', ' + postBookingServiceSummary_(gig) + '.';
  return line + '\nPlanner: ' + gig.plannerUrl;
}

function boothBookingType_(gig) {
  if (gig.photobooth && !gig.live && !gig.dj) return 'Booth-only';
  if (gig.dj && !gig.live) return 'DJ-only';
  if (gig.hasBen && gig.hasAngella) return 'Trio';
  if (gig.hasBen) return 'Ben';
  if (gig.hasAngella) return 'Angella';
  if (gig.live && !gig.dj) return 'Live solo';
  return 'Solo';
}

function sheetHeaderIndex_(headers, name) {
  var want = String(name || '').trim().toLowerCase();
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i] || '').trim().toLowerCase() === want) return i;
  }
  return -1;
}

function sheetHeaderLastIndex_(headers, name) {
  var want = String(name || '').trim().toLowerCase();
  var found = -1;
  for (var i = 0; i < headers.length; i++) {
    if (String(headers[i] || '').trim().toLowerCase() === want) found = i;
  }
  return found;
}

function openSheetById_(spreadsheetId, tab) {
  var book = SpreadsheetApp.openById(spreadsheetId);
  var sh = book.getSheetByName(tab);
  if (!sh) throw new Error('Missing tab ' + tab);
  return sh;
}

function sheetDatesIso_(sh, col, startRow) {
  var last = sh.getLastRow();
  if (last < startRow) return [];
  var values = sh.getRange(startRow, col, last - startRow + 1, 1).getValues();
  var display = sh.getRange(startRow, col, last - startRow + 1, 1).getDisplayValues();
  var out = [];
  for (var i = 0; i < values.length; i++) out.push(dayOf_(values[i][0], display[i][0]));
  return out;
}

function copyNeighborFormats_(sh, fromRow, toRow, width) {
  if (fromRow < 1 || toRow < 1 || fromRow === toRow) return;
  try {
    sh.getRange(fromRow, 1, 1, width).copyTo(sh.getRange(toRow, 1, 1, width), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  } catch (err) {
    Logger.log('copyNeighborFormats_: ' + (err && err.message ? err.message : err));
  }
}

function neighborSample_(sh, row, col) {
  if (row < 2) return '';
  try { return sh.getRange(row, col).getValue(); } catch (err) { return ''; }
}

function valueLikeNeighbor_(neighbor, kind, raw) {
  if (kind === 'date') {
    var iso = String(raw || '').trim();
    var parts = isoParts_(iso);
    if (!parts) return raw || '';
    if (neighbor instanceof Date || typeof neighbor === 'number') return new Date(parts.y, parts.m - 1, parts.d);
    return iso;
  }
  if (kind === 'flag') {
    if (!raw) {
      if (neighbor === true || neighbor === false) return false;
      return '';
    }
    if (neighbor === true || neighbor === false) return true;
    var text = String(neighbor == null ? '' : neighbor).trim();
    if (/^(true|false)$/i.test(text)) return true;
    return 'Yes';
  }
  return raw;
}

function findRowByDateAndClient_(sh, dateCol, clientCol, startRow, dateIso, client) {
  var last = sh.getLastRow();
  if (last < startRow) return 0;
  var width = Math.max(dateCol, clientCol);
  var values = sh.getRange(startRow, 1, last - startRow + 1, width).getValues();
  var display = sh.getRange(startRow, 1, last - startRow + 1, width).getDisplayValues();
  var wantClient = norm_(client);
  for (var i = 0; i < values.length; i++) {
    var iso = dayOf_(values[i][dateCol - 1], display[i][dateCol - 1]);
    var name = norm_(display[i][clientCol - 1] || values[i][clientCol - 1]);
    if (iso === dateIso && name && wantClient && (name === wantClient || name.indexOf(wantClient) !== -1 || wantClient.indexOf(name) !== -1)) {
      return startRow + i;
    }
  }
  return 0;
}

function calendarEventsOnDate_(cal, iso) {
  var parts = isoParts_(iso);
  if (!parts || !cal) return [];
  var start = new Date(parts.y, parts.m - 1, parts.d, 0, 0, 0);
  var end = new Date(parts.y, parts.m - 1, parts.d + 1, 0, 0, 0);
  try { return cal.getEvents(start, end) || []; } catch (err) { return []; }
}

function findCalendarEventByTitle_(cal, iso, title) {
  var events = calendarEventsOnDate_(cal, iso);
  var want = String(title || '').trim().toLowerCase();
  for (var i = 0; i < events.length; i++) {
    if (String(events[i].getTitle() || '').trim().toLowerCase() === want) return events[i];
  }
  return null;
}

function leadNameTokens_(gig) {
  var tokens = [];
  function add(value) {
    String(value || '').split(/\s*(?:&|\band\b|\+)\s*/i).forEach(function (part) {
      var first = firstNameOf_(part).toLowerCase();
      if (first && tokens.indexOf(first) === -1) tokens.push(first);
      var full = String(part || '').trim().toLowerCase();
      if (full && tokens.indexOf(full) === -1) tokens.push(full);
    });
  }
  add(gig.names);
  add(gig.clientFull);
  add(gig.client1);
  return tokens;
}

function findLeadEvents_(gig) {
  var cal = CalendarApp.getCalendarById(POST_BOOKING_LEADS_CAL_ID);
  if (!cal) return [];
  var hits = [];
  var tokens = leadNameTokens_(gig);
  for (var delta = -2; delta <= 2; delta++) {
    var iso = isoAddDays_(gig.date, delta);
    var events = calendarEventsOnDate_(cal, iso);
    for (var i = 0; i < events.length; i++) {
      var title = String(events[i].getTitle() || '');
      var hay = title.toLowerCase();
      var matched = tokens.some(function (token) { return token && hay.indexOf(token) !== -1; });
      if (matched) hits.push({ event: events[i], title: title, date: iso });
    }
  }
  return hits;
}

function postBookingNote_(report, line) {
  report.lines.push(line);
}

function postBookingSkip_(report, line) {
  report.skipped.push(line);
}

function postBookingFail_(report, step, err) {
  var message = step + ': ' + (err && err.message ? err.message : err);
  report.failed.push(message);
  Logger.log('runPostBookingAdmin_: ' + message);
}

function postBookingHoursLabel_(hours) {
  var n = Number(hours);
  if (!isFinite(n) || n <= 0) return 'hours unknown';
  return n + (n === 1 ? ' hour' : ' hours');
}

function postBookingPayQuestion_(who, couple, hours) {
  return 'What should I pay ' + who + ' for ' + couple + ' (' + postBookingHoursLabel_(hours) + ')? Set it on the card.';
}

function postBookingTeamPeople_(team) {
  var lines = String(team || '').split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
  var people = [];
  lines.forEach(function (line) {
    var name = barePayName_(line.replace(/\s*\([^)]*\)\s*$/, '').trim()) || barePayName_(line);
    if (name) people.push(name);
  });
  return people;
}

function postBookingDefaultPayAmount_(gig, who) {
  var names = who === 'Ben' ? ['Ben', 'Ben Rogers'] : ['Angella', 'Angella Irwin'];
  var existing = payAmountFor_(gig.teamPay, names);
  if (existing) return existing;
  if (Number(gig.hours) === 6 && (who === 'Ben' || who === 'Angella')) return '550';
  return '';
}

function applyPostBookingDefaultPay_(couple, gig, live, report) {
  var map = canonicalPayObject_(gig.teamPay);
  var changed = false;
  function ensurePay_(label, aliases) {
    var existing = payAmountFor_(map, aliases);
    if (existing) return existing;
    if (Number(gig.hours) !== 6) return '';
    var keyName = label;
    Object.keys(map).forEach(function (name) {
      if (payKey_(name) === payKey_(label) || aliases.some(function (alias) { return payKey_(name) === payKey_(alias); })) keyName = name;
    });
    map[keyName] = { pay: '550', added: map[keyName] ? map[keyName].added : false, paid: map[keyName] ? map[keyName].paid : false };
    changed = true;
    return '550';
  }
  if (gig.hasBen) ensurePay_('Ben Rogers', ['Ben', 'Ben Rogers']);
  if (gig.hasAngella) ensurePay_('Angella Irwin', ['Angella', 'Angella Irwin']);
  gig.teamPay = map;
  if (changed) {
    postBookingNote_(report, (live ? 'Set' : 'Would set') + ' default 6-hour pay of $550 for booked duo musicians');
    if (live) putCoupleField_(couple.sheet, couple.row, 'Team pay', JSON.stringify(map));
  }

  var asked = {};
  function ask_(who) {
    var key = String(who || '').toLowerCase();
    if (!key || asked[key]) return;
    asked[key] = true;
    report.flags.push(postBookingPayQuestion_(who, gig.names, gig.hours));
  }
  if (gig.hasBen && !postBookingDefaultPayAmount_(gig, 'Ben')) ask_('Ben');
  if (gig.hasAngella && !postBookingDefaultPayAmount_(gig, 'Angella')) ask_('Angella');
  postBookingTeamPeople_(gig.team).forEach(function (name) {
    var key = payKey_(name);
    if (!key || key.indexOf('anders') === 0 || key.indexOf('ben') === 0 || key.indexOf('angella') === 0) return;
    if (/photo\s*booth|attendant/.test(key)) return;
    if (!payAmountFor_(gig.teamPay, [name])) ask_(firstNameOf_(name) || name);
  });
}

function runPostBookingContractStep_(gig, live, report) {
  var folder = DriveApp.getFolderById(POST_BOOKING_CONTRACTS_FOLDER_ID);
  var fileName = gig.date.replace(/-/g, '') + ' ' + gig.clientFull + '.pdf';
  var existing = [];
  try { existing = folder.getFilesByName(fileName); } catch (err) { existing = []; }
  if (existing && existing.hasNext && existing.hasNext()) {
    postBookingSkip_(report, 'Contract PDF already in Contracts folder as ' + fileName);
    return;
  }
  var fileId = driveFileIdFromUrl_(gig.contractLink);
  if (!fileId) throw new Error('Contract link is missing a Drive file id');
  postBookingNote_(report, (live ? 'Copied' : 'Would copy') + ' contract PDF to Contracts/' + fileName);
  if (!live) return;
  var file = DriveApp.getFileById(fileId);
  file.makeCopy(fileName, folder);
}

function runPostBookingMainCalendarStep_(gig, live, report) {
  var cal = CalendarApp.getDefaultCalendar();
  var title = postBookingMainTitle_(gig);
  if (findCalendarEventByTitle_(cal, gig.date, title)) {
    postBookingSkip_(report, 'Main calendar already has "' + title + '" on ' + gig.date);
    return;
  }
  var start = combineIsoClock_(gig.date, gig.calendarStart);
  var end = combineIsoClock_(gig.date, gig.end);
  if (!start || !end) throw new Error('Main calendar is missing start or end time');
  var location = gig.venue + (gig.address ? '\n' + gig.address : '');
  postBookingNote_(report, (live ? 'Created' : 'Would create') + ' main calendar event "' + title + '" ' + gig.calendarStart + '-' + gig.end + ' at ' + gig.venue);
  if (!live) return;
  cal.createEvent(title, start, end, {
    location: location,
    description: postBookingMainDescription_(gig)
  });
}

function runPostBookingLeadCalendarStep_(gig, live, report) {
  var hits = findLeadEvents_(gig);
  if (!hits.length) {
    postBookingSkip_(report, 'No matching Leads calendar event found on/near ' + gig.date);
    return;
  }
  hits.forEach(function (hit) {
    postBookingNote_(report, (live ? 'Deleted' : 'Would delete') + ' Leads event "' + hit.title + '" on ' + hit.date);
    if (live) hit.event.deleteEvent();
  });
}

function runPostBookingBenCalendarStep_(gig, live, report) {
  if (!gig.hasBen) {
    postBookingSkip_(report, 'Ben is not on the team; Ben Gigs calendar skipped');
    return false;
  }
  var cal = CalendarApp.getCalendarById(POST_BOOKING_BEN_CAL_ID);
  if (!cal) throw new Error('Ben Gigs calendar is missing');
  var title = postBookingBenTitle_(gig);
  if (findCalendarEventByTitle_(cal, gig.date, title)) {
    postBookingSkip_(report, 'Ben Gigs calendar already has "' + title + '" on ' + gig.date);
    return true;
  }
  var start = combineIsoClock_(gig.date, gig.start);
  var end = combineIsoClock_(gig.date, gig.end);
  if (!start || !end) throw new Error('Ben calendar is missing start or end time');
  var location = [gig.venue, gig.address.replace(/,?\s*USA\s*$/i, '')].filter(Boolean).join(', ');
  postBookingNote_(report, (live ? 'Created' : 'Would create') + ' Ben Gigs event "' + title + '" ' + gig.start + '-' + gig.end);
  if (live) cal.createEvent(title, start, end, { location: location });
  return true;
}

function gigLogRowValues_(gig, headers, rowNumber, neighborRow, sh) {
  var values = headers.map(function () { return ''; });
  function put(name, value) {
    var i = sheetHeaderIndex_(headers, name);
    if (i >= 0) values[i] = value;
  }
  function neighbor(name) {
    var i = sheetHeaderIndex_(headers, name);
    return i >= 0 && neighborRow ? neighborSample_(sh, neighborRow, i + 1) : '';
  }
  put('Event Date', valueLikeNeighbor_(neighbor('Event Date'), 'date', gig.date));
  put('Date booked', valueLikeNeighbor_(neighbor('Date booked'), 'date', gig.dateBooked));
  put('Client', gig.gigLogClient);
  put('Type', gig.gigType === 'Corporate' ? 'Corporate Event' : gig.gigType);
  put('Venue', gig.venue);
  put('Location', gig.cityState);
  put('Time', gig.hours || '');
  put('Total Fee', gig.totalFee || '');
  put('Retainer', gig.retainer || '');
  put('Paid via', gig.paidVia || '');
  put('Contacted Via', 'Website');
  put('Source', gig.leadSource || '');
  put('Contract', 'Google Docs');
  put('DJ', gig.dj ? valueLikeNeighbor_(neighbor('DJ'), 'flag', true) : '');
  put('PhotoBooth', gig.photobooth ? valueLikeNeighbor_(neighbor('PhotoBooth'), 'flag', true) : '');
  var benPay = gig.hasBen ? postBookingDefaultPayAmount_(gig, 'Ben') : '';
  var angellaPay = gig.hasAngella ? postBookingDefaultPayAmount_(gig, 'Angella') : '';
  var ryanPay = payAmountFor_(gig.teamPay, ['Ryan Cook']);
  var terynnPay = payAmountFor_(gig.teamPay, ['Teryn']);
  var others = otherTeamPayTotal_(gig.teamPay);
  if (gig.hasBen) put('Ben', benPay);
  if (gig.hasAngella) put('Angella', angellaPay);
  if (ryanPay) put('Ryan Cook', ryanPay);
  if (terynnPay) put('Teryn', terynnPay);
  var extraOthersCol = sheetHeaderLastIndex_(headers, 'Others');
  var payOthersCol = sheetHeaderIndex_(headers, 'Others');
  if (others.total && extraOthersCol >= 0 && extraOthersCol !== payOthersCol) values[extraOthersCol] = others.total;
  else if (others.notes.length) put('Note', others.notes.join(', '));
  var takeCol = sheetHeaderIndex_(headers, 'Total Take');
  var dueCol = sheetHeaderIndex_(headers, 'Bal Due');
  if (takeCol >= 0) values[takeCol] = '=H' + rowNumber + '-O' + rowNumber + '+J' + rowNumber;
  if (dueCol >= 0) values[dueCol] = '=H' + rowNumber + '-K' + rowNumber;
  if (payOthersCol >= 0) values[payOthersCol] = '=SUM(W' + rowNumber + ':AA' + rowNumber + ')';
  return { values: values, benPay: benPay, angellaPay: angellaPay, others: others };
}

function runPostBookingGigLogStep_(gig, live, report) {
  var sh = openSheetById_(POST_BOOKING_GIG_LOG_ID, POST_BOOKING_GIG_LOG_TAB);
  var headers = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
  var dateCol = sheetHeaderIndex_(headers, 'Event Date') + 1;
  var clientCol = sheetHeaderIndex_(headers, 'Client') + 1;
  if (dateCol < 1 || clientCol < 1) throw new Error('Gig log is missing Event Date or Client');
  var existing = findRowByDateAndClient_(sh, dateCol, clientCol, 2, gig.date, gig.gigLogClient);
  if (existing) {
    postBookingSkip_(report, 'Gig log already has ' + gig.gigLogClient + ' on ' + gig.date);
    return;
  }
  var dates = sheetDatesIso_(sh, dateCol, 2);
  var index = gigLogInsertIndex_(dates, gig.date);
  var rowNumber = index + 2;
  var neighborRow = rowNumber <= sh.getLastRow() ? rowNumber : Math.max(sh.getLastRow(), 2);
  var built = gigLogRowValues_(gig, headers, rowNumber, neighborRow, sh);
  if (!gig.paidVia) report.flags.push('Stripe payment method is unknown; Gig log Paid via left blank');
  postBookingNote_(report, (live ? 'Inserted' : 'Would insert') + ' Gig log row ' + rowNumber + ' for ' + gig.gigLogClient + ' on ' + gig.date);
  if (!live) return;
  if (rowNumber <= sh.getLastRow()) sh.insertRowsBefore(rowNumber, 1);
  else rowNumber = sh.getLastRow() + 1;
  copyNeighborFormats_(sh, neighborRow >= rowNumber ? neighborRow + 1 : neighborRow, rowNumber, headers.length);
  built = gigLogRowValues_(gig, headers, rowNumber, neighborRow >= rowNumber ? neighborRow + 1 : neighborRow, sh);
  sh.getRange(rowNumber, 1, 1, headers.length).setValues([built.values]);
}

function musicianSheetRow_(gig, headers, who) {
  var values = headers.map(function () { return ''; });
  function put(name, value) {
    var i = sheetHeaderIndex_(headers, name);
    if (i >= 0) values[i] = value;
  }
  put('Date', gig.date);
  put('Date booked', gig.dateBooked);
  put('Event', gig.gigType === 'Corporate' ? 'Corporate Event' : gig.gigType);
  put('Names', gig.gigType === 'Wedding' ? (gig.firsts || gig.names) : (gig.client1 || gig.names));
  put('Venue', gig.venue);
  put('Location', gig.cityState);
  put('Start', gig.start);
  put('End', gig.end);
  if (gig.hasBen && gig.hasAngella) put('Trio?', 'Yes');
  var pay = postBookingDefaultPayAmount_(gig, who);
  put('Pay', pay);
  return { values: values, pay: pay };
}

function runPostBookingMusicianSheetStep_(gig, live, report, who) {
  var booked = who === 'Ben' ? gig.hasBen : gig.hasAngella;
  if (!booked) {
    postBookingSkip_(report, who + ' is not on the team; ' + who + ' gigs sheet skipped');
    return;
  }
  var id = who === 'Ben' ? POST_BOOKING_BEN_GIGS_ID : POST_BOOKING_ANGELLA_GIGS_ID;
  var tab = who === 'Ben' ? POST_BOOKING_BEN_GIGS_TAB : POST_BOOKING_ANGELLA_GIGS_TAB;
  var sh = openSheetById_(id, tab);
  var headers = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
  var dateCol = sheetHeaderIndex_(headers, 'Date') + 1;
  var namesCol = sheetHeaderIndex_(headers, 'Names') + 1;
  var existing = findRowByDateAndClient_(sh, dateCol, namesCol, 2, gig.date, gig.firsts || gig.names);
  if (existing) {
    postBookingSkip_(report, who + ' gigs already has ' + (gig.firsts || gig.names) + ' on ' + gig.date);
    if (who === 'Ben' && live) {
      var calCol = sheetHeaderIndex_(headers, 'Cal?');
      if (calCol >= 0) sh.getRange(existing, calCol + 1).setValue(true);
    }
    return;
  }
  var dates = sheetDatesIso_(sh, dateCol, 2);
  var index = oldestFirstInsertIndex_(dates, gig.date);
  var rowNumber = index + 2;
  var neighborRow = sh.getLastRow() >= 2 ? Math.min(Math.max(rowNumber - 1, 2), sh.getLastRow()) : 2;
  var built = musicianSheetRow_(gig, headers, who);
  postBookingNote_(report, (live ? 'Inserted' : 'Would insert') + ' ' + who + ' gigs row ' + rowNumber + ' for ' + gig.date);
  if (!live) return;
  if (rowNumber <= sh.getLastRow()) sh.insertRowsBefore(rowNumber, 1);
  else rowNumber = sh.getLastRow() + 1;
  copyNeighborFormats_(sh, neighborRow, rowNumber, headers.length);
  var dateIdx = sheetHeaderIndex_(headers, 'Date');
  var bookedIdx = sheetHeaderIndex_(headers, 'Date booked');
  if (dateIdx >= 0) built.values[dateIdx] = valueLikeNeighbor_(neighborSample_(sh, neighborRow, dateIdx + 1), 'date', gig.date);
  if (bookedIdx >= 0) built.values[bookedIdx] = valueLikeNeighbor_(neighborSample_(sh, neighborRow, bookedIdx + 1), 'date', gig.dateBooked);
  if (who === 'Ben') {
    var calIdx = sheetHeaderIndex_(headers, 'Cal?');
    if (calIdx >= 0) built.values[calIdx] = true;
  }
  sh.getRange(rowNumber, 1, 1, headers.length).setValues([built.values]);
}

function markTeamPayAdded_(couple, gig, live, report) {
  var map = canonicalPayObject_(gig.teamPay);
  var changed = false;
  Object.keys(map).forEach(function (name) {
    var key = payKey_(name);
    if ((gig.hasBen && key.indexOf('ben') === 0) || (gig.hasAngella && key.indexOf('angella') === 0)) {
      if (!map[name].added) {
        map[name].added = true;
        changed = true;
      }
    }
  });
  if (!changed) return;
  postBookingNote_(report, (live ? 'Updated' : 'Would update') + ' Team pay added flags for booked musicians');
  if (live) putCoupleField_(couple.sheet, couple.row, 'Team pay', JSON.stringify(map));
}

function runPostBookingBoothSteps_(gig, live, report) {
  if (!gig.photobooth) {
    postBookingSkip_(report, 'Photo booth is not booked');
    return;
  }
  var bookings = openSheetById_(POST_BOOKING_BOOTH_BOOKINGS_ID, 'log');
  var bHeaders = bookings.getRange(1, 1, 1, Math.max(bookings.getLastColumn(), 1)).getValues()[0];
  var existingBooking = findRowByDateAndClient_(bookings, sheetHeaderIndex_(bHeaders, 'Event date') + 1, sheetHeaderIndex_(bHeaders, 'Client name') + 1, 2, gig.date, gig.gigLogClient);
  if (existingBooking) {
    postBookingSkip_(report, 'Photo Booth bookings already has ' + gig.gigLogClient + ' on ' + gig.date);
  } else {
    postBookingNote_(report, (live ? 'Inserted' : 'Would insert') + ' Photo Booth bookings row 2 for ' + gig.date);
    if (gig.boothPrice) {
      postBookingNote_(report, 'Photo booth price $' + contractAmount_(gig.boothPrice));
    } else {
      report.flags.push('Photo booth price is unknown; Price left blank');
    }
    if (live) {
      bookings.insertRowsBefore(2, 1);
      copyNeighborFormats_(bookings, 3, 2, bHeaders.length);
      var row = bHeaders.map(function () { return ''; });
      function putB(name, value) {
        var i = sheetHeaderIndex_(bHeaders, name);
        if (i >= 0) row[i] = value;
      }
      putB('Event date', valueLikeNeighbor_(neighborSample_(bookings, 3, sheetHeaderIndex_(bHeaders, 'Event date') + 1), 'date', gig.date));
      putB('Client name', gig.gigLogClient);
      putB('Venue', gig.venue);
      putB('Start', gig.boothStart || gig.start);
      putB('End', gig.boothEnd || gig.end);
      putB('Booking', boothBookingType_(gig));
      if (gig.boothPrice) putB('Price', gig.boothPrice);
      bookings.getRange(2, 1, 1, bHeaders.length).setValues([row]);
    }
  }

  var gigs = openSheetById_(POST_BOOKING_BOOTH_GIGS_ID, 'log');
  var gHeaders = gigs.getRange(2, 1, 1, Math.max(gigs.getLastColumn(), 1)).getValues()[0];
  var existingGig = findRowByDateAndClient_(gigs, sheetHeaderIndex_(gHeaders, 'Date') + 1, sheetHeaderIndex_(gHeaders, 'Venue') + 1, 3, gig.date, gig.venue);
  if (existingGig) {
    postBookingSkip_(report, 'Photo Booth gigs already has ' + gig.venue + ' on ' + gig.date);
  } else {
    postBookingNote_(report, (live ? 'Inserted' : 'Would insert') + ' Photo Booth gigs row 3 for ' + gig.date);
    if (live) {
      gigs.insertRowsBefore(3, 1);
      copyNeighborFormats_(gigs, 4, 3, gHeaders.length);
      var grow = gHeaders.map(function () { return ''; });
      function putG(name, value) {
        var i = sheetHeaderIndex_(gHeaders, name);
        if (i >= 0) grow[i] = value;
      }
      putG('Date', valueLikeNeighbor_(neighborSample_(gigs, 4, sheetHeaderIndex_(gHeaders, 'Date') + 1), 'date', gig.date));
      putG('Venue', gig.venue);
      putG('Start', gig.boothStart || gig.start);
      putG('End', gig.boothEnd || gig.end);
      var attIdx = sheetHeaderIndex_(gHeaders, 'Attendant?');
      if (attIdx >= 0) grow[attIdx] = false;
      gigs.getRange(3, 1, 1, gHeaders.length).setValues([grow]);
    }
  }
}

function reminderExists_(cal, iso, title) {
  return !!findCalendarEventByTitle_(cal, iso, title);
}

function runPostBookingRemindersStep_(gig, live, report) {
  var cal = CalendarApp.getCalendarById(POST_BOOKING_REMINDERS_CAL_ID);
  if (!cal) throw new Error('AHM Reminders calendar is missing');
  var today = todayIso_();
  var plan = postBookingReminderPlan_(gig, today);
  plan.forEach(function (item) {
    if (item.past) {
      postBookingSkip_(report, 'Reminder "' + item.title + '" on ' + item.date + ' is in the past');
      return;
    }
    if (item.kind !== 'attendant-weekly' && reminderExists_(cal, item.date, item.title)) {
      postBookingSkip_(report, 'Reminder already exists: ' + item.title + ' on ' + item.date);
      return;
    }
    var description = postBookingReminderDescription_(gig, item.label);
    if (item.kind === 'attendant-weekly') {
      postBookingNote_(report, (live ? 'Created' : 'Would create') + ' weekly reminder "' + item.title + '" from ' + item.date + ' through ' + item.until);
      if (!live) return;
      var startParts = isoParts_(item.date);
      var untilParts = isoParts_(item.until);
      var startDate = new Date(startParts.y, startParts.m - 1, startParts.d);
      var untilDate = new Date(untilParts.y, untilParts.m - 1, untilParts.d);
      var recurrence = CalendarApp.newRecurrence().addWeeklyRule().until(untilDate);
      cal.createAllDayEventSeries(item.title, startDate, recurrence, { description: description });
      return;
    }
    postBookingNote_(report, (live ? 'Created' : 'Would create') + ' reminder "' + item.title + '" on ' + item.date);
    if (!live) return;
    var parts = isoParts_(item.date);
    cal.createAllDayEvent(item.title, new Date(parts.y, parts.m - 1, parts.d), { description: description });
  });
}

function sendPostBookingAdminEmail_(gig, mode, report) {
  var subject = mode === 'live'
    ? 'Post-booking admin: ' + gig.names
    : 'Post-booking admin preview: ' + gig.names;
  var body = [
    mode === 'live' ? 'Post-booking admin ran in live mode.' : 'Post-booking admin preview (dryrun). Nothing was written.',
    'Couple: ' + gig.names,
    'Event: ' + gig.date + ' · ' + gig.venue,
    '',
    report.lines.join('\n')
  ];
  if (report.skipped.length) body.push('', 'Skipped:', report.skipped.join('\n'));
  if (report.failed.length) body.push('', 'Failed:', report.failed.join('\n'));
  if (report.flags.length) body.push('', 'Notes:', report.flags.join('\n'));
  GmailApp.sendEmail(NOTIFY_EMAIL, subject, body.join('\n'));
}

function runPostBookingAdmin_(token, modeOverride, methodHint) {
  var mode = postBookingAdminMode_(modeOverride);
  var result = { ok: true, mode: mode, skipped: false, reason: '' };
  if (mode === 'off') {
    result.skipped = true;
    result.reason = 'off';
    return result;
  }
  var couple = findCouple_(token);
  if (!couple) {
    result.ok = false;
    result.reason = 'invalid_token';
    return result;
  }
  if (postBookingAdminMode_(modeOverride) === 'live') ensureHeaders_(couple.sheet, [POST_BOOKING_ADMIN_DONE_HEADER]);
  var fields = coupleRowFields_(couple.sheet, couple.row);
  if (!crmFlowBooked_(fields)) {
    result.skipped = true;
    result.reason = 'not_crm_booking';
    return result;
  }
  var done = postBookingAdminDoneState_(fields.get(POST_BOOKING_ADMIN_DONE_HEADER) || fields.txt(POST_BOOKING_ADMIN_DONE_HEADER));
  if (mode === 'live' && done.kind === 'live') {
    result.skipped = true;
    result.reason = 'already_done';
    return result;
  }
  if (mode === 'dryrun' && (done.kind === 'dryrun' || done.kind === 'live')) {
    result.skipped = true;
    result.reason = 'already_previewed';
    return result;
  }

  var method = methodHint === 'card' || methodHint === 'ach' ? methodHint : lookupRetainerStripeMethod_(couple.token);
  var live = mode === 'live';
  var slug = postBookingEnsureShortLink_(couple, fields, live);
  fields = coupleRowFields_(couple.sheet, couple.row);
  var gig = postBookingGigFromFields_(couple, fields, method);
  if (slug) gig.slug = slug;
  gig.plannerUrl = couplePlannerLink_(couple.token);
  var report = { lines: [], skipped: [], failed: [], flags: [] };
  try { applyPostBookingDefaultPay_(couple, gig, live, report); }
  catch (defaultPayErr) { postBookingFail_(report, 'default pay', defaultPayErr); }
  var steps = [
    ['contract', function () { runPostBookingContractStep_(gig, live, report); }],
    ['main calendar', function () { runPostBookingMainCalendarStep_(gig, live, report); }],
    ['leads calendar', function () { runPostBookingLeadCalendarStep_(gig, live, report); }],
    ['ben calendar', function () { runPostBookingBenCalendarStep_(gig, live, report); }],
    ['gig log', function () { runPostBookingGigLogStep_(gig, live, report); }],
    ['ben gigs', function () { runPostBookingMusicianSheetStep_(gig, live, report, 'Ben'); }],
    ['angella gigs', function () { runPostBookingMusicianSheetStep_(gig, live, report, 'Angella'); }],
    ['photo booth', function () { runPostBookingBoothSteps_(gig, live, report); }],
    ['reminders', function () { runPostBookingRemindersStep_(gig, live, report); }]
  ];
  for (var i = 0; i < steps.length; i++) {
    try { steps[i][1](); }
    catch (err) { postBookingFail_(report, steps[i][0], err); }
  }
  try { markTeamPayAdded_(couple, gig, live, report); }
  catch (payErr) { postBookingFail_(report, 'team pay', payErr); }

  try { sendPostBookingAdminEmail_(gig, mode, report); }
  catch (mailErr) { Logger.log('runPostBookingAdmin_: email failed: ' + (mailErr && mailErr.message ? mailErr.message : mailErr)); }

  if (live && !report.failed.length) {
    putCoupleField_(couple.sheet, couple.row, POST_BOOKING_ADMIN_DONE_HEADER, postBookingAdminStamp_());
  } else if (!live) {
    putCoupleField_(couple.sheet, couple.row, POST_BOOKING_ADMIN_DONE_HEADER, 'dryrun ' + postBookingAdminStamp_());
  }
  SpreadsheetApp.flush();
  result.ok = report.failed.length === 0;
  result.report = report;
  result.reason = report.failed.length ? 'partial' : 'done';
  return result;
}

/** Manual Apps Script entry point. mode may be off, dryrun, or live. */
function runPostBookingAdminFor(token, mode) {
  return runPostBookingAdmin_(token, mode);
}

/**
 * One-time editor helper: touch CalendarApp and the post-booking calendars so
 * Apps Script asks for https://www.googleapis.com/auth/calendar. Run this once
 * after deploying; existing triggers keep the previous grant until then.
 */
function authorizeCalendarAccess() {
  var defaultCal = CalendarApp.getDefaultCalendar();
  var names = [defaultCal ? defaultCal.getName() : 'default'];
  var ids = [POST_BOOKING_LEADS_CAL_ID, POST_BOOKING_BEN_CAL_ID, POST_BOOKING_REMINDERS_CAL_ID];
  for (var i = 0; i < ids.length; i++) {
    var cal = CalendarApp.getCalendarById(ids[i]);
    names.push(cal ? cal.getName() : ids[i]);
  }
  Logger.log('authorizeCalendarAccess: ' + names.join(' | '));
  return names;
}

function postBookingAdminAction_(body) {
  var token = String((body && (body.token || body.c)) || '').trim();
  var mode = body && body.mode != null ? body.mode : 'dryrun';
  if (!token) return json_({ ok: false, error: 'invalid_token' });
  return json_(runPostBookingAdmin_(token, mode));
}

/* ---------- Pipeline reminders (AHM Reminders calendar) ---------- */

var PIPELINE_REMINDER_DONE_TAG = 'ahmPipelineDone';
var PIPELINE_REMINDER_DONE_VALUE = '1';
var PIPELINE_REMINDER_DONE_PREFIX = '✓ ';
var PIPELINE_REMINDER_PAST_DAYS = 60;
var PIPELINE_REMINDER_FUTURE_DAYS = 120;

function reminderTitlePlain_(title) {
  return String(title || '').replace(/^✓\s*/, '').trim();
}

function reminderTitleDone_(title) {
  return /^✓(\s|$)/.test(String(title || '').trim());
}

function reminderTagDone_(event) {
  try {
    var tag = String(event.getTag(PIPELINE_REMINDER_DONE_TAG) || '').trim().toLowerCase();
    return tag === PIPELINE_REMINDER_DONE_VALUE || tag === 'done' || tag === 'true' || tag === 'yes';
  } catch (err) {
    return false;
  }
}

function reminderEventDone_(event) {
  if (reminderTagDone_(event)) return true;
  try { return reminderTitleDone_(event.getTitle()); }
  catch (err) { return false; }
}

function reminderDateIso_(event) {
  try {
    if (event.isAllDayEvent()) {
      return Utilities.formatDate(event.getAllDayStartDate(), 'America/New_York', 'yyyy-MM-dd');
    }
  } catch (allDayErr) {}
  try {
    return Utilities.formatDate(event.getStartTime(), 'America/New_York', 'yyyy-MM-dd');
  } catch (startErr) {
    return '';
  }
}

function reminderTimeLabel_(event) {
  try {
    if (event.isAllDayEvent()) return '';
    return Utilities.formatDate(event.getStartTime(), 'America/New_York', 'h:mm a');
  } catch (err) {
    return '';
  }
}

function reminderTokenFromPlannerUrl_(text) {
  var raw = String(text || '');
  var match = /(?:andershyattmusic\.com\/planner\/?\?|[?&])c=([^&\s#]+)/i.exec(raw);
  if (!match) match = /[?&]c=([^&\s#]+)/i.exec(raw);
  if (!match) return '';
  try { return decodeURIComponent(match[1]).trim(); }
  catch (err) { return String(match[1] || '').trim(); }
}

function reminderSlugFromText_(text) {
  var match = /https?:\/\/(?:www\.)?andershyattmusic\.com\/(\d{6}[A-Za-z]+Planner\d*)\b/i.exec(String(text || ''));
  return match ? match[1] : '';
}

function reminderTokenFromSlug_(slug) {
  var needle = String(slug || '').trim().toLowerCase();
  if (!needle) return '';
  try {
    var sh = couplesSheet_();
    var headers = headerRow_(sh);
    var col = headers.indexOf(SHORT_LINK_HEADER);
    var tokenCol = headers.indexOf('Token');
    var last = sh.getLastRow();
    if (col < 0 || tokenCol < 0 || last < 2) return '';
    var slugs = sh.getRange(2, col + 1, last - 1, 1).getValues();
    var tokens = sh.getRange(2, tokenCol + 1, last - 1, 1).getValues();
    for (var i = 0; i < slugs.length; i++) {
      if (String(slugs[i][0] || '').trim().toLowerCase() === needle) return String(tokens[i][0] || '').trim();
    }
  } catch (err) {}
  return '';
}

function reminderTokenFromEvent_(title, description) {
  var blob = String(description || '') + '\n' + String(title || '');
  var token = reminderTokenFromPlannerUrl_(blob);
  if (token) return token;
  var slug = reminderSlugFromText_(blob);
  return slug ? reminderTokenFromSlug_(slug) : '';
}

function reminderNameFromTitle_(title) {
  var text = reminderTitlePlain_(title);
  var checkin = /^Check in with (.+):\s*planner$/i.exec(text);
  if (checkin) return String(checkin[1] || '').trim();
  var attendant = /^Find photo booth attendant:\s*(.+?)(?:\s+\d{1,2}\/\d{1,2})?$/i.exec(text);
  if (attendant) return String(attendant[1] || '').trim();
  return '';
}

function reminderCoupleNamesByToken_() {
  var map = {};
  try {
    var sh = couplesSheet_();
    var headers = headerRow_(sh);
    var tokenCol = headers.indexOf('Token');
    var nameCol = headers.indexOf('Couple Names');
    var last = sh.getLastRow();
    if (tokenCol < 0 || nameCol < 0 || last < 2) return map;
    var values = sh.getRange(2, 1, last - 1, headers.length).getValues();
    for (var i = 0; i < values.length; i++) {
      var token = String(values[i][tokenCol] || '').trim();
      if (!token) continue;
      map[token.toLowerCase()] = String(values[i][nameCol] || '').trim();
    }
  } catch (err) {}
  return map;
}

function reminderPayload_(event, namesByToken, todayIso) {
  var rawTitle = '';
  var description = '';
  var id = '';
  try { rawTitle = String(event.getTitle() || ''); } catch (titleErr) {}
  try { description = String(event.getDescription() || ''); } catch (descErr) {}
  try { id = String(event.getId() || ''); } catch (idErr) {}
  var title = reminderTitlePlain_(rawTitle);
  var date = reminderDateIso_(event);
  var token = reminderTokenFromEvent_(rawTitle, description);
  var allDay = false;
  var recurring = false;
  try { allDay = event.isAllDayEvent() === true; } catch (allDayErr) {}
  try { recurring = event.isRecurringEvent() === true; } catch (recurringErr) {}
  var coupleName = '';
  if (token && namesByToken && namesByToken[token.toLowerCase()]) coupleName = namesByToken[token.toLowerCase()];
  if (!coupleName) coupleName = reminderNameFromTitle_(title);
  return {
    id: id,
    title: title,
    date: date,
    allDay: allDay,
    time: reminderTimeLabel_(event),
    description: description,
    token: token,
    plannerUrl: token ? couplePlannerLink_(token) : '',
    coupleName: coupleName,
    done: reminderEventDone_(event),
    pastDue: Boolean(date && todayIso && date < todayIso),
    recurring: recurring
  };
}

function reminderWindow_(todayIso) {
  var startIso = isoAddDays_(todayIso, -PIPELINE_REMINDER_PAST_DAYS);
  var endIso = isoAddDays_(todayIso, PIPELINE_REMINDER_FUTURE_DAYS + 1);
  var startParts = isoParts_(startIso);
  var endParts = isoParts_(endIso);
  if (!startParts || !endParts) return null;
  return {
    start: new Date(startParts.y, startParts.m - 1, startParts.d, 0, 0, 0),
    end: new Date(endParts.y, endParts.m - 1, endParts.d, 0, 0, 0)
  };
}

/** Expand recurring occurrences in the window. CalendarApp getEvents does this. */
function adminReminders_() {
  var cal = CalendarApp.getCalendarById(POST_BOOKING_REMINDERS_CAL_ID);
  if (!cal) return json_({ ok: false, error: 'missing_calendar', message: 'AHM Reminders calendar is missing' });
  var today = todayIso_();
  var window = reminderWindow_(today);
  if (!window) return json_({ ok: false, error: 'bad_date' });
  var events = [];
  try { events = cal.getEvents(window.start, window.end) || []; }
  catch (err) {
    return json_({ ok: false, error: 'calendar_read_failed', message: String(err && err.message ? err.message : err) });
  }
  var namesByToken = reminderCoupleNamesByToken_();
  var reminders = [];
  for (var i = 0; i < events.length; i++) {
    var item = reminderPayload_(events[i], namesByToken, today);
    if (!item.id || !item.date) continue;
    reminders.push(item);
  }
  reminders.sort(function (left, right) {
    return String(left.date).localeCompare(String(right.date)) || String(left.title).localeCompare(String(right.title));
  });
  return json_({ ok: true, today: today, reminders: reminders });
}

/**
 * Mark one occurrence done without deleting it.
 * Prefer a CalendarApp tag on this occurrence so titles stay intact for the office assistant.
 * Fall back to a '✓ ' title prefix when setTag is not allowed (for example, another writer created the event).
 */
function markReminderDone_(event) {
  try {
    event.setTag(PIPELINE_REMINDER_DONE_TAG, PIPELINE_REMINDER_DONE_VALUE);
    if (reminderTagDone_(event)) return 'tag';
  } catch (tagErr) {}
  var title = '';
  try { title = String(event.getTitle() || ''); } catch (titleErr) {}
  if (!reminderTitleDone_(title)) event.setTitle(PIPELINE_REMINDER_DONE_PREFIX + reminderTitlePlain_(title));
  return 'title';
}

function findReminderOccurrence_(cal, id, dateIso) {
  var events = calendarEventsOnDate_(cal, dateIso);
  var want = String(id || '').trim();
  for (var i = 0; i < events.length; i++) {
    if (String(events[i].getId() || '') === want && reminderDateIso_(events[i]) === dateIso) return events[i];
  }
  return null;
}

function adminReminderDone_(body) {
  var id = String((body && body.id) || '').trim();
  var date = String((body && body.date) || '').trim();
  if (!id || !isoParts_(date)) return json_({ ok: false, error: 'invalid_reminder' });
  var cal = CalendarApp.getCalendarById(POST_BOOKING_REMINDERS_CAL_ID);
  if (!cal) return json_({ ok: false, error: 'missing_calendar', message: 'AHM Reminders calendar is missing' });
  var hit = findReminderOccurrence_(cal, id, date);
  if (!hit) return json_({ ok: false, error: 'not_found' });
  var markedBy = markReminderDone_(hit);
  return json_({ ok: true, id: id, date: date, done: true, markedBy: markedBy });
}

/* ---------- Final balance reminder drafts (never sent to clients) ---------- */

var BALANCE_REMINDERS_HEADER = 'Balance reminders';
var BALANCE_REMINDERS_ENABLED_PROP = 'BALANCE_REMINDERS_ENABLED';
var BALANCE_REMINDER_TRIGGER_SPEC = 'v1-daily-8-america-new-york';
var BALANCE_REMINDER_TRIGGER_SPEC_PROP = 'balanceReminderTriggerSpec';

function balanceRemindersEnabled_() {
  var raw = '';
  try { raw = String(PropertiesService.getScriptProperties().getProperty(BALANCE_REMINDERS_ENABLED_PROP) || '').trim(); }
  catch (err) { raw = ''; }
  if (!raw) return true;
  var text = raw.toLowerCase();
  return !(text === 'false' || text === '0' || text === 'no' || text === 'off');
}

function installBalanceReminderTrigger() {
  try { ensureBalanceReminderTrigger_(); } catch (err) { rememberBalanceReminderTriggerError_(err); }
}

function rememberBalanceReminderTriggerError_(err) {
  try { PropertiesService.getScriptProperties().setProperty('balanceReminderTriggerError', String(err)); } catch (ignore) {}
}

function ensureBalanceReminderTrigger_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty(BALANCE_REMINDER_TRIGGER_SPEC_PROP) === BALANCE_REMINDER_TRIGGER_SPEC) return;
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() !== 'sendBalanceReminders') continue;
    ScriptApp.deleteTrigger(triggers[i]);
  }
  ScriptApp.newTrigger('sendBalanceReminders')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .inTimezone('America/New_York')
    .create();
  props.setProperty(BALANCE_REMINDER_TRIGGER_SPEC_PROP, BALANCE_REMINDER_TRIGGER_SPEC);
  props.deleteProperty('balanceReminderTriggerError');
}

/** Daily clock handler. Creates unsent Gmail drafts only; never emails clients. */
function sendBalanceReminders() {
  try { ensureBalanceReminderTrigger_(); } catch (err) { rememberBalanceReminderTriggerError_(err); }
  return processBalanceReminders_(todayIso_());
}

function balanceReminderMonthDay_(iso) {
  var value = contractIso_(iso);
  if (!contractValidIso_(value)) return '';
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var parts = value.split('-');
  return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]);
}

function balanceReminderIsWedding_(eventType, gigType) {
  var type = String(eventType || gigType || '').trim();
  if (!type) return true;
  return gigTypeOf_(type) === 'Wedding' || /^wedding/i.test(type);
}

function balanceReminderDueValue_(fields, todayIso) {
  var stored = String(fields.txt('Balance due date') || fields.get('Balance due date') || '').trim();
  if (/^upon signing$/i.test(stored)) return 'Upon signing';
  var storedIso = contractIso_(stored);
  if (contractValidIso_(storedIso)) return storedIso;
  var eventIso = dayOf_(fields.get('Event Date'), fields.txt('Event Date'));
  if (!contractValidIso_(eventIso)) eventIso = contractIso_(fields.txt('Event Date') || fields.get('Event Date'));
  var eventType = fields.txt('Event Type') || fields.txt('Gig type') || 'Wedding';
  var bookedIso = dayOf_(fields.get('Date booked'), fields.txt('Date booked'));
  if (!contractValidIso_(bookedIso)) bookedIso = contractIso_(fields.txt('Date booked') || fields.get('Date booked'));
  if (!contractValidIso_(bookedIso)) bookedIso = todayIso;
  return contractDefaultBalanceDue_(eventIso, eventType, bookedIso);
}

function balanceReminderRecordHas_(recorded, kind) {
  var text = String(recorded || '');
  var re = new RegExp('(?:^|;\\s*)' + kind + ':');
  return re.test(text);
}

function balanceReminderRecordAdd_(recorded, kind, stamp) {
  var next = kind + ':' + stamp;
  var current = String(recorded || '').trim();
  return current ? current + '; ' + next : next;
}

/**
 * Decide which reminder drafts to create for one Couples row.
 * Pure scheduling: no Gmail or sheet writes.
 */
function balanceReminderPlan_(row, todayIso) {
  var today = contractValidIso_(todayIso) ? todayIso : todayIso_();
  var plan = { skip: true, reason: '', due: '', create7d: false, createDue: false, mark7dSkipped: false };
  if (!row) {
    plan.reason = 'missing';
    return plan;
  }
  if (leadStage_(row.bookingStatus) !== 'Booked') {
    plan.reason = 'not_booked';
    return plan;
  }
  if (!(row.balance > 0)) {
    plan.reason = 'no_balance';
    return plan;
  }
  if (row.balancePaid) {
    plan.reason = 'paid';
    return plan;
  }
  if (row.balancePending) {
    plan.reason = 'pending';
    return plan;
  }
  var eventIso = contractIso_(row.eventDate) || String(row.eventDate || '').trim();
  if (!contractValidIso_(eventIso) || eventIso < today) {
    plan.reason = 'past_event';
    return plan;
  }
  var due = String(row.due || '').trim();
  plan.due = due;
  if (!due) {
    plan.reason = 'no_due';
    return plan;
  }
  var recorded = String(row.reminders || '');
  var firstSeen = !recorded;
  var uponSigning = /^upon signing$/i.test(due);
  var dueIso = uponSigning ? '' : (contractIso_(due) || due);
  if (!uponSigning && !contractValidIso_(dueIso)) {
    plan.reason = 'bad_due';
    return plan;
  }

  var dueAlreadyPast = uponSigning || dueIso < today;
  if (firstSeen && dueAlreadyPast) plan.mark7dSkipped = !balanceReminderRecordHas_(recorded, '7d');

  if (!balanceReminderRecordHas_(recorded, '7d') && !plan.mark7dSkipped && !uponSigning) {
    var weekBefore = contractAddDays_(dueIso, -7);
    if (today >= weekBefore && today < dueIso) plan.create7d = true;
  }

  if (!balanceReminderRecordHas_(recorded, 'due')) {
    if (uponSigning) plan.createDue = true;
    else if (today >= dueIso) plan.createDue = true;
  }

  plan.skip = !plan.create7d && !plan.createDue && !plan.mark7dSkipped;
  if (plan.skip) plan.reason = 'idle';
  return plan;
}

function balanceReminderGreeting_(names, wedding) {
  if (wedding) {
    var firsts = coupleFirstNames_(names);
    return firsts ? 'Hi ' + firsts + ',' : 'Hi,';
  }
  var first = firstNameOf_(names) || String(names || '').trim();
  return first ? 'Hi ' + first + ',' : 'Hi,';
}

function balanceReminderAmount_(value) {
  var amount = contractAmount_(value);
  if (amount) return amount;
  var n = contractNum_(value);
  if (n !== null && n > 0) return contractAmount_(n);
  n = paymentAmountDollars_(value);
  return n ? contractAmount_(n) : String(value || '').replace(/^\$/, '');
}

function balanceReminderDuePhrase_(due, todayIso) {
  var stored = String(due || '').trim();
  if (/^upon signing$/i.test(stored)) return 'which was due upon signing';
  var dueIso = contractIso_(stored) || stored;
  var today = contractValidIso_(todayIso) ? todayIso : todayIso_();
  if (contractValidIso_(dueIso) && dueIso === today) return 'which was due today';
  var dueDay = balanceReminderMonthDay_(dueIso);
  return dueDay ? 'which was due on ' + dueDay : 'which was due today';
}

function balanceReminderDraftBodies_(row, kind, todayIso) {
  var wedding = balanceReminderIsWedding_(row.eventType, row.gigType);
  var greeting = balanceReminderGreeting_(row.names, wedding);
  var amount = balanceReminderAmount_(row.balance);
  var eventDay = balanceReminderMonthDay_(row.eventDate);
  var dueDay = /^upon signing$/i.test(row.due) ? 'upon signing' : balanceReminderMonthDay_(row.due);
  var duePhrase = balanceReminderDuePhrase_(row.due, todayIso);
  var occasion = wedding ? 'wedding' : 'event';
  var link = couplePayLink_(row.token);
  var payText = 'You can pay it HERE (' + link + ') by bank transfer (ACH) to save 1%, or by card or Apple Pay.';
  var payHtml = 'You can pay it <a href="' + htmlEscape_(link) + '">HERE</a> by bank transfer (ACH) to save 1%, or by card or Apple Pay.';
  var line;
  if (kind === 'due') {
    line = greeting.replace(/,$/, '') + ', just checking in on the final balance of $' + amount +
      ' for your ' + occasion + ' on ' + eventDay + ', ' + duePhrase + '. ' + payText;
  } else {
    line = 'Just a friendly reminder that the final balance of $' + amount +
      ' for your ' + occasion + ' on ' + eventDay + ' is due ' + dueDay + '. ' + payText;
  }
  var text = kind === 'due'
    ? [line, '', 'Let me know if you have any questions!', '', 'Best,', 'Anders'].join('\n')
    : [greeting, '', line, '', 'Let me know if you have any questions!', '', 'Best,', 'Anders'].join('\n');
  var htmlLine;
  if (kind === 'due') {
    htmlLine = htmlEscape_(greeting.replace(/,$/, '')) + ', just checking in on the final balance of $' + htmlEscape_(amount) +
      ' for your ' + occasion + ' on ' + htmlEscape_(eventDay) + ', ' + htmlEscape_(duePhrase) + '. ' + payHtml;
  } else {
    htmlLine = 'Just a friendly reminder that the final balance of $' + htmlEscape_(amount) +
      ' for your ' + occasion + ' on ' + htmlEscape_(eventDay) + ' is due ' + htmlEscape_(dueDay) + '. ' + payHtml;
  }
  var html = kind === 'due'
    ? [htmlLine, '', 'Let me know if you have any questions!', '', 'Best,', 'Anders'].join('<br>')
    : [htmlEscape_(greeting), '', htmlLine, '', 'Let me know if you have any questions!', '', 'Best,', 'Anders'].join('<br>');
  var subject = wedding ? 'Final balance reminder' : 'Final balance reminder for your event';
  return {
    text: withClientEmailSignatureText_(text),
    html: withClientEmailSignatureHtml_(html),
    subject: subject
  };
}

function createBalanceReminderDraft_(emails, bodies) {
  var list = emails || [];
  var primary = String(list[0] || '').trim();
  var to = list.join(', ');
  if (!primary) return { created: false };
  try {
    var thread = null;
    try { thread = findCoupleConversationThread_(primary); }
    catch (searchErr) {
      Logger.log('balanceReminders_: Gmail thread search failed: ' + (searchErr && searchErr.message ? searchErr.message : searchErr));
    }
    var draft;
    var options = bodies.html ? { htmlBody: bodies.html } : null;
    if (thread) {
      var last = lastNonDraftGmailMessage_(thread);
      var threadEmails = [primary.toLowerCase()];
      if (last && messageFromCouple_(last, threadEmails)) draft = options ? thread.createDraftReply(bodies.text, options) : thread.createDraftReply(bodies.text);
      else draft = options ? thread.createDraftReplyAll(bodies.text, options) : thread.createDraftReplyAll(bodies.text);
      draft = addressCoupleDraft_(draft, to, bodies.subject, bodies.text, bodies.html);
    } else {
      draft = options ? GmailApp.createDraft(to, bodies.subject, bodies.text, options) : GmailApp.createDraft(to, bodies.subject, bodies.text);
    }
    return { created: true, threaded: !!thread, url: gmailDraftOpenUrl_(draft) };
  } catch (err) {
    Logger.log('balanceReminders_: Gmail draft failed: ' + (err && err.message ? err.message : err));
    return { created: false };
  }
}

function notifyBalanceReminderDraft_(names, kind) {
  var who = String(names || '').trim() || 'Couple';
  var label = kind === 'due' ? 'due-date' : '7-day';
  var line = who + ': a ' + label + ' final balance reminder draft is waiting.';
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject: 'Balance reminder draft: ' + who,
    body: line
  });
}

function processBalanceReminders_(todayIso) {
  var today = contractValidIso_(todayIso) ? todayIso : todayIso_();
  var result = { ok: true, checked: 0, drafted: 0, skipped: 0, errors: 0, disabled: false };
  if (!balanceRemindersEnabled_()) {
    result.disabled = true;
    return result;
  }
  var lock = null;
  try {
    lock = LockService.getScriptLock();
    if (lock && !lock.tryLock(5000)) {
      Logger.log('balanceReminders_: skipped because another run holds the lock.');
      result.locked = true;
      return result;
    }
  } catch (lockErr) { lock = null; }

  try {
    var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sh = ss.getSheetByName(COUPLES_SHEET);
    if (!sh || sh.getLastRow() < 2) return result;
    ensureHeaders_(sh, [BALANCE_REMINDERS_HEADER]);
    var headers = headerRow_(sh);
    var count = sh.getLastRow() - 1;
    var values = sh.getRange(2, 1, count, headers.length).getValues();
    var display = sh.getRange(2, 1, count, headers.length).getDisplayValues();
    var reminderCol = headers.indexOf(BALANCE_REMINDERS_HEADER);

    for (var i = 0; i < values.length; i++) {
      result.checked++;
      try {
        var fields = {
          headers: headers,
          get: function (name) {
            var col = headers.indexOf(name);
            return col === -1 ? '' : values[i][col];
          },
          txt: function (name) {
            var col = headers.indexOf(name);
            return col === -1 ? '' : String(display[i][col] == null ? '' : display[i][col]).trim();
          }
        };
        var recorded = fields.txt(BALANCE_REMINDERS_HEADER);
        var row = {
          token: fields.txt('Token'),
          names: fields.txt('Couple Names'),
          eventDate: dayOf_(fields.get('Event Date'), fields.txt('Event Date')) || fields.txt('Event Date'),
          eventType: fields.txt('Event Type'),
          gigType: fields.txt('Gig type'),
          bookingStatus: fields.txt('Booking status'),
          balance: paymentAmountDollars_(fields.txt('Balance') || fields.get('Balance')),
          balancePaid: yesFlag_(fields.get('Balance paid')) || yesFlag_(fields.txt('Balance paid')),
          balancePending: yesFlag_(fields.get('Balance pending')) || yesFlag_(fields.txt('Balance pending')),
          reminders: recorded,
          due: ''
        };
        row.due = balanceReminderDueValue_(fields, today);
        var plan = balanceReminderPlan_(row, today);
        if (plan.skip) {
          result.skipped++;
          continue;
        }
        var emails = coupleClientEmails_({ clientEmail: fields.txt('Client email') || fields.txt('Email') });
        var nextRecord = recorded;
        if (plan.mark7dSkipped && !balanceReminderRecordHas_(nextRecord, '7d')) {
          nextRecord = balanceReminderRecordAdd_(nextRecord, '7d', 'skipped');
        }
        if (plan.create7d) {
          if (!emails.length) {
            result.errors++;
            Logger.log('balanceReminders_: no client email for ' + row.names);
          } else {
            var bodies7 = balanceReminderDraftBodies_(row, '7d', today);
            var draft7 = createBalanceReminderDraft_(emails, bodies7);
            if (draft7 && draft7.created) {
              nextRecord = balanceReminderRecordAdd_(nextRecord, '7d', today);
              result.drafted++;
              try { notifyBalanceReminderDraft_(row.names, '7d'); } catch (mailErr) {
                Logger.log('balanceReminders_: heads-up failed: ' + (mailErr && mailErr.message ? mailErr.message : mailErr));
              }
            } else result.errors++;
          }
        }
        if (plan.createDue) {
          if (!emails.length) {
            result.errors++;
            Logger.log('balanceReminders_: no client email for ' + row.names);
          } else {
            var bodiesDue = balanceReminderDraftBodies_(row, 'due', today);
            var draftDue = createBalanceReminderDraft_(emails, bodiesDue);
            if (draftDue && draftDue.created) {
              nextRecord = balanceReminderRecordAdd_(nextRecord, 'due', today);
              result.drafted++;
              try { notifyBalanceReminderDraft_(row.names, 'due'); } catch (dueMailErr) {
                Logger.log('balanceReminders_: heads-up failed: ' + (dueMailErr && dueMailErr.message ? dueMailErr.message : dueMailErr));
              }
            } else result.errors++;
          }
        }
        if (nextRecord !== recorded && reminderCol >= 0) {
          sh.getRange(i + 2, reminderCol + 1).setValue(nextRecord);
        }
      } catch (rowErr) {
        result.errors++;
        Logger.log('balanceReminders_: row ' + (i + 2) + ' failed: ' + (rowErr && rowErr.message ? rowErr.message : rowErr));
      }
    }
    if (result.errors) result.ok = false;
    return result;
  } finally {
    try { if (lock) lock.releaseLock(); } catch (releaseErr) {}
  }
}

