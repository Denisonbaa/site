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
      // Comes down on December 30, so the full Christmas treatment is
      // gone before New Year's Eve.
      name: 'christmas',
      fixed: { from: [12, 1], to: [12, 29] }
    },
    {
      // Wraps the turn of the year.
      name: 'newyear',
      fixed: { from: [12, 30], to: [1, 2] }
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

  // Days that get the full treatment: layered pine greenery, glowing
  // lights, decorated hero corners and drifting snow. The greenery is
  // a separate file fetched only on these days, so the site carries
  // none of its weight the rest of the year.
  //
  // Each entry names the file to fetch from /holiday/.
  var RICH = {
    christmas: '/holiday/christmas-rich.html'
  };

  // How many of each decoration to scatter. Lower these to calm the
  // whole thing down without touching anything else.
  var LIGHTS_IN_BAND = 26;
  var LIGHTS_IN_HERO = 14;
  var SNOWFLAKES = 22;

  // A phone screen is a fraction of the width but would otherwise get
  // the same number of decorations, which turns a light scatter into
  // clutter over the text. Counts are scaled to match, and the hero
  // corner greenery is dropped below this width - at that size it
  // reads as a smudge, and the garland carries the page on its own.
  var NARROW = 600;
  var isNarrow = window.innerWidth < NARROW;
  if (isNarrow) {
    LIGHTS_IN_BAND = 12;
    LIGHTS_IN_HERO = 6;
    SNOWFLAKES = 9;
  }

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

  if (!active || active === 'none') return;

  root.setAttribute('data-holiday', active);
  if (STILL.indexOf(active) !== -1) root.classList.add('is-still');


  // ── THE FULL TREATMENT ────────────────────────────────────────
  // Everything below runs only on a holiday listed in RICH, and only
  // once the page has finished laying itself out.

  if (!RICH[active]) return;

  // A small deterministic shuffle, so the scatter looks random but
  // lands in the same place every time rather than jittering between
  // page loads.
  function seeded(seed) {
    var s = seed;
    return function () {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s / 2147483648;
    };
  }

  function scatter(host, count, cls, seed, opts) {
    var rand = seeded(seed);
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var el = document.createElement('i');
      el.className = cls;
      var size = opts.min + rand() * (opts.max - opts.min);
      var xFrom = opts.xFrom === undefined ? 0 : opts.xFrom;
      var xTo = opts.xTo === undefined ? 100 : opts.xTo;
      el.style.left = (xFrom + rand() * (xTo - xFrom)).toFixed(2) + '%';
      el.style.top = (opts.topFrom + rand() * (opts.topTo - opts.topFrom)).toFixed(2) + '%';
      el.style.width = size.toFixed(1) + 'px';
      el.style.height = size.toFixed(1) + 'px';
      el.style.animationDelay = (-rand() * opts.cycle).toFixed(2) + 's';
      el.style.animationDuration = (opts.cycle * (0.65 + rand() * 0.8)).toFixed(2) + 's';
      if (opts.hues) {
        el.style.setProperty('--glow', opts.hues[Math.floor(rand() * opts.hues.length)]);
      }
      frag.appendChild(el);
    }
    host.appendChild(frag);
  }

  // The warm colors the lights glow in — amber, gold, warm white, a
  // soft red and a soft green, matching the BAA palette.
  var GLOW = ['#ffb347', '#ffd98a', '#fff4de', '#ff8f80', '#8fd9b6'];

  function decorate(markup) {
    var scratch = document.createElement('div');
    scratch.innerHTML = markup;

    // 1. The garland goes into the band under the menu.
    var band = document.querySelector('.holiday-band');
    var garland = scratch.querySelector('#g > svg');
    if (band && garland) {
      band.insertBefore(garland, band.firstChild);
      band.classList.add('is-rich');
      var lights = document.createElement('div');
      lights.className = 'holiday-lights';
      scatter(lights, LIGHTS_IN_BAND, 'holiday-light', 1337,
              { min: 5, max: 13, topFrom: 8, topTo: 72, cycle: 3.4, hues: GLOW });
      band.appendChild(lights);
    }

    // 2. The hero gets greenery in its corners, a few more lights and
    //    the snow. Every page has one of these two at the top.
    var hero = document.querySelector('.hero, .page-hero');
    if (!hero) return;

    var frame = document.createElement('div');
    frame.className = 'holiday-frame';
    frame.setAttribute('aria-hidden', 'true');

    if (!isNarrow) {
      var cl = scratch.querySelector('#cl > svg');
      var cr = scratch.querySelector('#cr > svg');
      if (cl) { cl.classList.add('holiday-corner-l'); frame.appendChild(cl); }
      if (cr) { cr.classList.add('holiday-corner-r'); frame.appendChild(cr); }
    }

    var heroLights = document.createElement('div');
    heroLights.className = 'holiday-lights';
    var half = Math.round(LIGHTS_IN_HERO / 2);
    scatter(heroLights, half, 'holiday-light', 909,
            { min: 6, max: 13, xFrom: -2, xTo: 22, topFrom: 0, topTo: 52, cycle: 4.6, hues: GLOW });
    scatter(heroLights, LIGHTS_IN_HERO - half, 'holiday-light', 5150,
            { min: 6, max: 13, xFrom: 78, xTo: 102, topFrom: 0, topTo: 52, cycle: 4.6, hues: GLOW });
    frame.appendChild(heroLights);

    // Snow is skipped for anyone who has asked for less motion.
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) {
      var snow = document.createElement('div');
      snow.className = 'holiday-snow';
      scatter(snow, SNOWFLAKES, 'holiday-flake', 4242,
              { min: 4, max: 9, topFrom: -16, topTo: -1, cycle: 11 });
      frame.appendChild(snow);
    }

    // The hero needs to be a positioning context for the frame, and
    // must clip the snow. Both are set here rather than in the
    // stylesheet so nothing changes for pages without decoration.
    var pos = window.getComputedStyle(hero).position;
    if (pos === 'static') hero.style.position = 'relative';
    hero.style.overflow = 'hidden';
    hero.insertBefore(frame, hero.firstChild);

    root.classList.add('holiday-rich-ready');
  }

  function load() {
    fetch(RICH[active], { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); })
      .then(decorate)
      // If the greenery cannot be fetched the plain garland that is
      // already on the page stays exactly as it is. Nothing breaks.
      .catch(function () {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
