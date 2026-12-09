# Seasonal decoration on denisonbaa.org

This explains the holiday decoration that appears on the site, where it lives, and how to change or remove it. You do not need to know how to code to use the first two sections.

---

## What it does

During a holiday period, a narrow decorated band appears across the site directly under the top menu — a hanging garland with small ornaments and a few stars that twinkle. It shows up on every page at once, because it is built into the shared page frame rather than added page by page.

Outside those periods it is not there at all. It does not sit hidden behind something or shrink to nothing; the page is built exactly as it was before, and nothing extra is downloaded.

Nobody has to put it up or take it down. The dates are built in. On December 30 the Christmas decoration will be gone on its own, this year and every year after.

The decoration is purely visual. It cannot be clicked, it is skipped entirely by screen readers, and if a visitor has told their phone or computer to reduce motion, the decoration still appears but holds still instead of swinging and blinking.

---

## How to turn it off

Go to **denisonbaa.org/admin**, open **Site Settings** in the left-hand list, and switch **Show seasonal decoration** off. Save and publish the way you would any other change.

Netlify rebuilds the site within a minute or two and the decoration is gone everywhere. The switch stays off until you turn it back on, so it will not reappear at the next holiday until you do.

If you want to look at a page without the decoration before deciding, add `?holiday=none` to the end of any address, like this:

```
https://denisonbaa.org/?holiday=none
```

That only affects your own browser. Nobody else sees the difference. To preview a holiday out of season, use the holiday's name instead:

```
https://denisonbaa.org/?holiday=christmas
```

---

## Where the pieces live

Four files, all in the `Denisonbaa/site` repository.

**`public/js/holidays.js`** holds the calendar. Each holiday is listed with the window of dates it covers. This is the only file that decides *when* something shows.

**`public/css/holidays.css`** holds the appearance — the colors of the rope, the ornaments, and the stars, and how they move. This is the only file that decides *what* it looks like. Each holiday has its own small block near the bottom.

**`_includes/holiday.njk`** is the decoration itself — the rope, seven ornaments, twelve stars. It is included once in the shared page frame, so one copy covers the entire site.

**`_data/settings.json`** holds the on/off switch. This is the file the Site Settings toggle in the CMS actually writes to.

Two existing files were also touched: `_includes/base.njk` now loads the three files above, and `admin/config.yml` gained the Site Settings section that puts the toggle in the CMS.

---

## How the timing works

The date check runs in the visitor's browser when the page opens, not when the site is built. That matters because the site only rebuilds when somebody changes something. If the date were checked at build time, the decoration would appear or vanish only on the next rebuild, which might be weeks away — somebody would have to remember to trigger one on December 1 and again on December 30. Checking in the browser removes that chore completely.

The cost of doing it this way is a small script on every page. It is about four kilobytes and it runs once. Nothing is fetched from anywhere else, no outside service is involved, and no information about the visitor is collected or sent anywhere.

---

## The full Christmas treatment

Christmas gets more than the plain garland: layered pine greenery, glowing lights, decorated corners on the hero, drifting snow and a slow shimmer across the headline.

That greenery is a large piece of artwork, so it is **not** carried in the pages. It lives in `public/holiday/christmas-rich.html` and is fetched only on a day Christmas is running. The other eleven months of the year the site downloads none of it. If the fetch ever fails, the plain garland that is already on the page simply stays, and nothing breaks.

To give another holiday the same treatment, add it to the `RICH` list in `public/js/holidays.js` with the path to its own artwork file.

**Turning the volume up or down.** Near the top of `public/js/holidays.js` are three numbers - how many lights go in the garland band, how many in the hero, and how many snowflakes. Change those and nothing else needs touching. Setting the snow to `0` removes it entirely.

**The greenery is generated, not hand-drawn.** `public/holiday/generate.py` is the script that produces the artwork file. Running `python3 generate.py` and saving the output regenerates it. It is deterministic, so the same script always produces the same garland. Editing the artwork file by hand is possible but pointless - change the script instead.

**On a phone,** the light and snow counts drop automatically and the hero corner greenery is left off, because at that size it reads as a smudge rather than a bough. The garland carries the page on its own.

**Motion.** Anyone who has asked their device to reduce motion gets the greenery, the ornaments and the lights with no movement at all, and no snow - the flakes are never added to the page for them.

---

## Adding another holiday

Two edits, in the two files named above.

First, add the dates to the `HOLIDAYS` list at the top of `public/js/holidays.js`. For a holiday on fixed dates:

```js
{ name: 'valentines', fixed: { from: [2, 10], to: [2, 15] } }
```

For one that moves each year, like the fourth Thursday in November:

```js
{ name: 'thanksgiving',
  nth: { month: 11, weekday: 4, nth: 4, startsBefore: 6, endsAfter: 2 } }
```

`weekday` runs 0 for Sunday through 6 for Saturday. `startsBefore` and `endsAfter` are how many days either side of the day itself the decoration should run.

The list is checked top to bottom and the first match wins, so a narrow window should sit above a wider one that overlaps it.

Second, add a matching block at the bottom of `public/css/holidays.css`. Copy the Christmas block, change `christmas` in each selector to the new name, and set the rope color, star color, and ornament colors.

Nothing else needs changing. The decoration band, the swinging, the twinkling, the mobile sizing, and the reduced-motion handling are shared by every holiday.

---

## The calendar as it stands

| Holiday | When it shows | Treatment |
|---|---|---|
| Veterans Day | November 9–12 | Still band |
| Thanksgiving | Friday before through Saturday after the fourth Thursday | Garland, harvest colors |
| Christmas | December 1–29 | Full treatment (see below) |
| New Year | December 30 – January 2 | Garland, gold and cream |
| Martin Luther King Jr. Day | The weekend through the third Monday in January | Still band |
| Valentine's Day | February 10–15 | Garland, crimson and rose |

---

## Two treatments, and why

Most of these use the garland — a rope with ornaments that swing gently and a few stars that twinkle.

Veterans Day and Martin Luther King Jr. Day do not. Those two get a **still band** instead: a single stripe of color under the menu, no ornaments, no movement of any kind. Red, black and green for Dr. King's day, in the BAA's own crimson and liberation green rather than flat primaries. Red, cream and navy for Veterans Day.

This is deliberate. A blinking ornament on the day this association marks Dr. King would be the wrong note, and the same holds for Veterans Day. These days are marked, not decorated.

To move a holiday between the two treatments, add or remove its name from the `STILL` list near the top of `public/js/holidays.js`. Nothing else changes.

**If you want words on the site for either day** — a line about Dr. King, a note of thanks to veterans — that should not go in this decoration. The band is hidden from screen readers, which is right for an ornament and wrong for a message. Words belong in the page itself, as real content somebody wrote.

---

## One thing worth deciding

February 10–15 is set up for Valentine's Day, but February is also Black History Month. For this association that is the more significant month by a wide margin, and a full-month treatment would be straightforward to add on the same system.

The two would overlap. Worth deciding whether Valentine's Day interrupts a Black History Month treatment for six days, replaces it, or whether Valentine's comes off the calendar entirely.

---

*Built December 2026. If the site's colors or layout change substantially, the decoration band may need adjusting to match.*
