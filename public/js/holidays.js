/* ================================================================
   DENISON BAA — HOLIDAY DECORATION ENGINE
   ================================================================

   WHAT THIS DOES
   Works out whether today falls inside a holiday window. If it does,
   it tags the page with that holiday's name and the stylesheet
   (public/css/holidays.css) draws the decoration. If it doesn't,
   nothing is drawn and nothing is downloaded.

   This runs in the visitor's browser, not at build time. That means
   decorations appear and disappear on their own schedule. Nobody has
   to remember to put them up or take them down, and no rebuild of
   the site is needed.

   HOW TO ADD A HOLIDAY
   Add an entry to the HOLIDAYS list below, then add a matching
   style block in public/css/holidays.css. Nothing else to change.

   HOW TO PREVIEW ONE OUT OF SEASON
   Add ?holiday=NAME to any page URL. For example:
     https://denisonbaa.org/?holiday=christmas
   To see a page with no decoration at all:
     https://denisonbaa.org/?holiday=none

   ================================================================ */

(function () {
  'use strict';

  // ── THE HOLIDAY CALENDAR ──────────────────────────────────────
  //
  // Each entry has a name and a window. Two kinds of window:
  //
  //   fixed:  { from: [month, day], to: [month, day] }
  //           Months are 1-12. A window may cross into January.
  //
  //   nth:    { month, weekday, nth, startsBefore, endsAfter }
  //           For holidays that move, like "the fourth Thursday in
  //           November." weekday is 0=Sunday through 6=Saturday.
  //           startsBefore / endsAfter are days of padding either
  //           side of the holiday itself.
  //
  // Order matters. The first match wins, so put narrower windows
  // above wider ones that overlap them.

  var HOLIDAYS = [
    // ── November ──────────────────────────────────────────────
    {
      // Veterans Day, November 11. A still, dignified band.
      name: 'veterans',
      fixed: { from: [11, 9], to: [11, 12] }
    },
    {
      // Thanksgiving, the fourth Thursday in November. Runs from
      // the Friday before through the Saturday after.
      name: 'thanksgiving',
      nth: { month: 11, weekday: 4, nth: 4, startsBefore: 6, endsAfter: 2 }
    },

    // ── December and the new year ─────────────────────────────
    {
      name: 'christmas',
      fixed: { from: [12, 1], to: [12, 26] }
    },
    {
      // Wraps the turn of the year.
      name: 'newyear',
      fixed: { from: [12, 27], to: [1, 2] }
    },

    // ── January ───────────────────────────────────────────────
    {
      // Martin Luther King Jr. Day, the third Monday in January.
      // A still, dignified band — see the note in holidays.css.
      name: 'mlk',
      nth: { month: 1, weekday: 1, nth: 3, startsBefore: 3, endsAfter: 1 }
    },

    // ── February ──────────────────────────────────────────────
    {
      name: 'valentines',
      fixed: { from: [2, 10], to: [2, 15] }
    }
  ];

  // Days that get the still ribbon instead of the swinging garland.
  // Add a holiday's name here and it loses all movement and all
  // ornaments, whatever its colors say.
  var STILL = ['veterans', 'mlk'];

  // ── NOTHING BELOW HERE NEEDS EDITING TO ADD A HOLIDAY ─────────

  var root = document.documentElement;

  // Turn [month, day] into a sortable "MMDD" number.
  function stamp(month, day) { return month * 100 + day; }

  function matchesFixed(win, month, day) {
    var now = stamp(month, day);
    var start = stamp(win.from[0], win.from[1]);
    var end = stamp(win.to[0], win.to[1]);
    // A window that wraps the new year, e.g. Dec 26 → Jan 2.
    if (start > end) return now >= start || now <= end;
    return now >= start && now <= end;
  }

  // Date of the nth given weekday of a month, e.g. 4th Thursday of Nov.
  function nthWeekdayOf(year, month, weekday, nth) {
    var first = new Date(year, month - 1, 1);
    var offset = (weekday - first.getDay() + 7) % 7;
    return new Date(year, month - 1, 1 + offset + (nth - 1) * 7);
  }

  function matchesNth(win, today) {
    var target = nthWeekdayOf(today.getFullYear(), win.month, win.weekday, win.nth);
    var start = new Date(target);
    start.setDate(start.getDate() - (win.startsBefore || 0));
    var end = new Date(target);
    end.setDate(end.getDate() + (win.endsAfter || 0));
    // Compare on date alone, ignoring the clock.
    var floor = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
    return floor(today) >= floor(start) && floor(today) <= floor(end);
  }

  function activeHoliday(today) {
    var month = today.getMonth() + 1;
    var day = today.getDate();
    for (var i = 0; i < HOLIDAYS.length; i++) {
      var h = HOLIDAYS[i];
      if (h.fixed && matchesFixed(h.fixed, month, day)) return h.name;
      if (h.nth && matchesNth(h.nth, today)) return h.name;
    }
    return null;
  }

  // A ?holiday= value in the URL overrides the calendar, so a
  // decoration can be previewed or suppressed on the spot.
  function override() {
    var match = /[?&]holiday=([a-z0-9-]+)/i.exec(window.location.search);
    return match ? match[1].toLowerCase() : null;
  }

  function remembered() {
    try { return sessionStorage.getItem('baaHoliday'); } catch (e) { return null; }
  }

  function remember(value) {
    try { sessionStorage.setItem('baaHoliday', value); } catch (e) {}
  }

  // Decide, in order: the URL wins, then an override set earlier in
  // this visit, then the calendar.
  var forced = override();
  var active;

  if (forced !== null) {
    remember(forced);
    active = forced;
  } else {
    var held = remembered();
    active = held !== null ? held : activeHoliday(new Date());
  }

  if (active && active !== 'none') {
    root.setAttribute('data-holiday', active);
    if (STILL.indexOf(active) !== -1) root.classList.add('is-still');
  }
})();
