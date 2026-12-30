/**
 * Remaining-balance due dates for the package builder.
 * Same rule as contractDefaultBalanceDue_ in Code.gs:
 * weddings (and unspecified type) -> 1 month prior;
 * parties, corporate events, and other non-wedding types -> 14 days prior.
 * If that normal date is today or already past, use 2 weeks before the event.
 * If 2 weeks before is also today or past, the balance is due upon signing.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AHMBalanceDue = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function text(value) {
    return String(value == null ? "" : value).trim();
  }

  function daysInMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function validIso(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    var p = iso.split("-");
    var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }

  function isoDate(value) {
    var s = text(value);
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m) return m[1] + "-" + pad2(Number(m[2])) + "-" + pad2(Number(m[3]));
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
    if (m) return m[3] + "-" + pad2(Number(m[1])) + "-" + pad2(Number(m[2]));
    return "";
  }

  function addMonths(iso, months) {
    var p = iso.split("-");
    var y = Number(p[0]), m = Number(p[1]) - 1 + months, d = Number(p[2]);
    y += Math.floor(m / 12);
    m = ((m % 12) + 12) % 12;
    d = Math.min(d, daysInMonth(y, m + 1));
    return y + "-" + pad2(m + 1) + "-" + pad2(d);
  }

  function addDays(iso, days) {
    var p = iso.split("-");
    var dt = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + days));
    return dt.getUTCFullYear() + "-" + pad2(dt.getUTCMonth() + 1) + "-" + pad2(dt.getUTCDate());
  }

  function todayIso() {
    try {
      return new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
    } catch (e) {
      var d = new Date();
      return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
    }
  }

  function defaultBalanceDue(eventIso, eventType, today) {
    eventIso = isoDate(eventIso);
    if (!validIso(eventIso)) return "";
    var type = text(eventType) || "Wedding";
    var day = validIso(today) ? today : todayIso();
    var wedding = /^wedding/i.test(type);
    var normal = wedding ? addMonths(eventIso, -1) : addDays(eventIso, -14);
    if (normal > day) return normal;
    var twoWeeks = addDays(eventIso, -14);
    if (twoWeeks > day) return twoWeeks;
    return "Upon signing";
  }

  function brochureDueNote(eventIso, eventType, today) {
    var due = defaultBalanceDue(eventIso, eventType, today);
    if (!due) return "(due one month prior to wedding)";
    if (/^upon signing$/i.test(due)) return "(due upon signing)";
    var iso = isoDate(eventIso);
    var type = text(eventType) || "Wedding";
    var wedding = /^wedding/i.test(type);
    if (wedding && due === addMonths(iso, -1)) return "(due one month prior to wedding)";
    if (due === addDays(iso, -14)) {
      return wedding ? "(due two weeks before the wedding)" : "(due two weeks before the event)";
    }
    return "(due one month prior to wedding)";
  }

  return {
    validIso: validIso,
    isoDate: isoDate,
    addMonths: addMonths,
    addDays: addDays,
    todayIso: todayIso,
    defaultBalanceDue: defaultBalanceDue,
    brochureDueNote: brochureDueNote,
  };
});
