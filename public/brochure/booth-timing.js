/**
 * Photo booth timing for the package builder.
 * Booth times must sit inside the music window. Defaults: booth end = music end,
 * booth start = music start + 2 hours (or the whole window when music is 2 hours or shorter).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.AHMBoothTiming = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DAY = 1440;
  var STEP = 30;
  var DEFAULT_OFFSET_MIN = 120;

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function parseClock(value) {
    var text = String(value == null ? "" : value).trim();
    if (!text) return null;
    var twelve = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])$/.exec(text);
    if (twelve) {
      var hour12 = Number(twelve[1]);
      var minute12 = Number(twelve[2]);
      if (hour12 < 1 || hour12 > 12 || minute12 > 59) return null;
      var suffix = twelve[3].toUpperCase();
      if (suffix === "AM") hour12 = hour12 === 12 ? 0 : hour12;
      else hour12 = hour12 === 12 ? 12 : hour12 + 12;
      return hour12 * 60 + minute12;
    }
    var plain = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(text);
    if (!plain) return null;
    var hour = Number(plain[1]);
    var minute = Number(plain[2]);
    if (hour > 23 || minute > 59) return null;
    return hour * 60 + minute;
  }

  function toHHMM(mins) {
    var t = ((mins % DAY) + DAY) % DAY;
    return pad2(Math.floor(t / 60)) + ":" + pad2(t % 60);
  }

  function to12(value) {
    var mins = typeof value === "number" ? value : parseClock(value);
    if (mins == null) return "";
    var t = ((mins % DAY) + DAY) % DAY;
    var h = Math.floor(t / 60);
    var m = t % 60;
    return ((h % 12) || 12) + ":" + pad2(m) + (h < 12 ? " AM" : " PM");
  }

  function spanMinutes(start, end) {
    var a = typeof start === "number" ? start : parseClock(start);
    var b = typeof end === "number" ? end : parseClock(end);
    if (a == null || b == null) return null;
    var mins = b - a;
    if (mins <= 0) mins += DAY;
    return mins;
  }

  function offsetFrom(origin, value) {
    var a = typeof origin === "number" ? origin : parseClock(origin);
    var b = typeof value === "number" ? value : parseClock(value);
    if (a == null || b == null) return null;
    var mins = b - a;
    if (mins < 0) mins += DAY;
    return mins;
  }

  function addMinutes(value, delta) {
    var mins = typeof value === "number" ? value : parseClock(value);
    if (mins == null) return "";
    return toHHMM(mins + delta);
  }

  function windowSlots(musicStart, musicEnd) {
    var start = parseClock(musicStart);
    var span = spanMinutes(musicStart, musicEnd);
    if (start == null || span == null) return [];
    var slots = [];
    for (var m = 0; m <= span; m += STEP) slots.push(toHHMM(start + m));
    if (slots[slots.length - 1] !== toHHMM(start + span)) slots.push(toHHMM(start + span));
    return slots;
  }

  function defaultBoothTimes(musicStart, musicEnd) {
    var start = parseClock(musicStart);
    var span = spanMinutes(musicStart, musicEnd);
    if (start == null || span == null) return { start: "", end: "" };
    var boothStart = span <= DEFAULT_OFFSET_MIN ? start : start + DEFAULT_OFFSET_MIN;
    return { start: toHHMM(boothStart), end: toHHMM(start + span) };
  }

  function isInsideWindow(musicStart, musicEnd, boothStart, boothEnd) {
    var span = spanMinutes(musicStart, musicEnd);
    var startOff = offsetFrom(musicStart, boothStart);
    var endOff = offsetFrom(musicStart, boothEnd);
    if (span == null || startOff == null || endOff == null) return false;
    return startOff >= 0 && startOff < span && endOff > startOff && endOff <= span;
  }

  function nearestWindowOffset(musicStart, musicEnd, value) {
    var origin = parseClock(musicStart);
    var span = spanMinutes(musicStart, musicEnd);
    var mins = parseClock(value);
    if (origin == null || span == null || mins == null) return null;
    var off = offsetFrom(origin, mins);
    if (off <= span) return off;
    var backToStart = (origin - mins + DAY) % DAY;
    var endMin = (origin + span) % DAY;
    var forwardFromEnd = (mins - endMin + DAY) % DAY;
    return backToStart <= forwardFromEnd ? 0 : span;
  }

  function clampBoothTimes(musicStart, musicEnd, boothStart, boothEnd) {
    var defaults = defaultBoothTimes(musicStart, musicEnd);
    var span = spanMinutes(musicStart, musicEnd);
    if (span == null) return { start: boothStart || "", end: boothEnd || "", clamped: false };
    var startOff = nearestWindowOffset(musicStart, musicEnd, boothStart);
    var endOff = nearestWindowOffset(musicStart, musicEnd, boothEnd);
    if (startOff == null || endOff == null) {
      return { start: defaults.start, end: defaults.end, clamped: true };
    }
    var nextStart = Math.max(0, Math.min(startOff, Math.max(0, span - STEP)));
    var nextEnd = Math.max(0, Math.min(endOff, span));
    if (nextEnd <= nextStart) nextEnd = Math.min(span, nextStart + STEP);
    if (nextEnd <= nextStart) {
      return { start: defaults.start, end: defaults.end, clamped: true };
    }
    var origin = parseClock(musicStart);
    var start = toHHMM(origin + nextStart);
    var end = toHHMM(origin + nextEnd);
    var clamped = toHHMM(parseClock(boothStart)) !== start || toHHMM(parseClock(boothEnd)) !== end;
    return { start: start, end: end, clamped: clamped };
  }

  function boothStartOptions(musicStart, musicEnd) {
    var slots = windowSlots(musicStart, musicEnd);
    return slots.length > 1 ? slots.slice(0, -1) : [];
  }

  function boothEndOptions(musicStart, musicEnd, boothStart) {
    var slots = windowSlots(musicStart, musicEnd);
    if (!slots.length) return [];
    var startOff = boothStart ? offsetFrom(musicStart, boothStart) : 0;
    if (startOff == null) startOff = 0;
    return slots.filter(function (slot) {
      var off = offsetFrom(musicStart, slot);
      return off != null && off > startOff;
    });
  }

  function windowNote(musicStart, musicEnd) {
    if (parseClock(musicStart) == null || parseClock(musicEnd) == null) return "";
    return "The photo booth runs during the music, between " + to12(musicStart) + " and " + to12(musicEnd) + ".";
  }

  function boothHours(boothStart, boothEnd) {
    var mins = spanMinutes(boothStart, boothEnd);
    return mins == null ? null : mins / 60;
  }

  return {
    parseClock: parseClock,
    toHHMM: toHHMM,
    to12: to12,
    spanMinutes: spanMinutes,
    offsetFrom: offsetFrom,
    addMinutes: addMinutes,
    windowSlots: windowSlots,
    defaultBoothTimes: defaultBoothTimes,
    isInsideWindow: isInsideWindow,
    nearestWindowOffset: nearestWindowOffset,
    clampBoothTimes: clampBoothTimes,
    boothStartOptions: boothStartOptions,
    boothEndOptions: boothEndOptions,
    windowNote: windowNote,
    boothHours: boothHours,
  };
});
