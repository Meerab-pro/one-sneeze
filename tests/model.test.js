/*
  Run with:   node --test tests/

  The two rules the task asks for are the first two tests. The others check that the
  maths matches the Wells-Riley equation worked out by hand, and that the pages say
  what they must say.
*/
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const N = require("../js/numbers.js");
const M = require("../js/model.js");
const ROOT = path.join(__dirname, "..");

const BASE = { area: 50, height: 3, children: 24, hours: 5, days: 5, windowsOpen: false, airCleaner: false };
const avg = (room, moves = []) => M.check(room, moves).average;

// ---------- The two rules from the task ----------

test("RULE 1: more fresh air must never make more children sick", (t) => {
  // Checked two ways: on the dose maths directly, and on the whole 1,000-week run.
  let worst = 0;
  for (let hours = 1; hours <= 8; hours++) {
    for (let germ = 0.1; germ <= 50; germ *= 3) {
      let before = Infinity;
      for (let air = 0.1; air <= 20; air += 0.1) {
        const dose = M.dosePerDay(germ, 150, air + N.DEPOSITION + N.VIRUS.decay, hours);
        worst = Math.max(worst, dose - before);
        assert.ok(dose <= before + 1e-12, `air ${air.toFixed(1)}, hours ${hours}, germ ${germ}`);
        before = dose;
      }
    }
  }
  // And on the real thing, each step letting in more air than the one before.
  const steps = [
    ["windows shut", {}],
    ["windows open", { windowsOpen: true }],
    ["windows + door", { windowsAndDoor: true }],
    ["windows + door + cleaner", { windowsAndDoor: true, airCleaner: true }],
  ].map(([name, extra]) => [name, { ...BASE, ...extra }]);
  let air = 0, before = Infinity;
  const seen = [];
  for (const [name, room] of steps) {
    const fresh = M.freshAir(room);
    assert.ok(fresh >= air, `${name} should let in at least as much air`);
    air = fresh;
    const ill = avg(room);
    assert.ok(ill <= before + 1e-9, `${name} gave ${ill}, worse than ${before}`);
    before = ill;
    seen.push(`${name} ${ill.toFixed(2)}`);
  }
  t.diagnostic(seen.join(" -> ") + " children ill");
});

test("RULE 2: more hours must never make fewer children sick", (t) => {
  for (let air = 0.2; air <= 12; air += 0.2) {
    let before = -Infinity;
    for (let hours = 0.25; hours <= 10; hours += 0.25) {
      const dose = M.dosePerDay(3, 150, air, hours);
      assert.ok(dose >= before - 1e-12, `air ${air.toFixed(1)}, hours ${hours}`);
      before = dose;
    }
  }
  let before = -Infinity;
  const seen = [];
  for (let hours = 1; hours <= 10; hours++) {
    const ill = avg({ ...BASE, hours });
    seen.push(ill);
    assert.ok(ill >= before - 1e-9, `${hours} hours gave ${ill}, fewer than ${before}`);
    before = ill;
  }
  t.diagnostic(`1 hour ${seen[0].toFixed(2)} -> 10 hours ${seen[9].toFixed(2)} children ill`);
});

// ---------- Is the maths right? ----------

test("the dose matches the Wells-Riley equation worked out by hand", () => {
  // A room of 100 m3, germs leaving at 2 per hour, a child making 10 quanta an hour, 4 hours.
  // Steady level = 10 / (100 x 2) = 0.05 quanta per m3.
  // Built-up part  = 4 - (1 - e^-8) / 2 = 4 - 0.4998323... = 3.5001677...
  // Dose = 0.54 x 0.05 x 3.5001677 = 0.0945045...
  const byHand = N.INHALATION_RATE * (10 / (100 * 2)) * (4 - (1 - Math.exp(-8)) / 2);
  assert.ok(Math.abs(M.dosePerDay(10, 100, 2, 4) - byHand) < 1e-12);
  assert.ok(Math.abs(byHand - 0.09450452) < 1e-7, byHand);
});

test("a tiny dose means a tiny chance, and a huge dose means almost certain", () => {
  const chance = (dose) => 1 - Math.exp(-dose);
  assert.ok(chance(M.dosePerDay(0.0001, 150, 10, 5)) < 0.0001);
  assert.ok(chance(M.dosePerDay(10000, 150, 0.5, 8)) > 0.999);
  assert.equal(M.dosePerDay(5, 150, 2, 0), 0);      // no time in the room, no dose
  assert.equal(M.dosePerDay(0, 150, 2, 5), 0);      // nobody breathing out germs
});

test("germs leave the air at the rate the sources give", () => {
  const shut = M.removalRate({ windowsOpen: false, airCleaner: false });
  assert.ok(Math.abs(shut - (N.AIR_WINDOWS_SHUT + N.DEPOSITION + N.VIRUS.decay)) < 1e-12);
  assert.ok(Math.abs(shut - 1.07) < 1e-9, shut);
  const open = M.removalRate({ windowsOpen: true, airCleaner: true });
  assert.ok(Math.abs(open - 7.87) < 1e-9, open);
});

// ---------- Do the moves do what they say? ----------

test("there are 7 moves, and every one helps or does nothing", (t) => {
  assert.equal(M.MOVES.length, 7);
  assert.deepEqual(M.MOVES.map((m) => m.id).sort(),
    ["cleaner", "desks", "handwash", "mask", "stayhome", "windows", "windowsdoor"]);
  const nothing = avg(BASE);
  const lines = [];
  for (const move of M.MOVES) {
    const after = avg(BASE, [move.id]);
    assert.ok(after <= nothing + 1e-9, `${move.id} made it worse: ${after} vs ${nothing}`);
    lines.push(`${move.id} ${after.toFixed(2)}`);
  }
  t.diagnostic(`no moves ${nothing.toFixed(2)} | ` + lines.join(" | "));
});

test("moving the desks apart changes nothing at all, on purpose", () => {
  // Not a bug: the model treats the air as evenly mixed. See DESKS_APART_EFFECT in numbers.js.
  assert.equal(N.DESKS_APART_EFFECT, 0);
  for (const room of [BASE, { ...BASE, children: 40 }, { ...BASE, windowsOpen: true }]) {
    assert.deepEqual(M.run(room, ["desks"]), M.run(room, []));
  }
});

test("a mask and washing hands both cut the number, by less than they cut the dose", () => {
  const nothing = avg(BASE);
  const masked = avg(BASE, ["mask"]);
  assert.ok(masked < nothing);
  // The mask cuts the dose by 40%, but not the number of children by 40%: a big dose
  // still makes you ill even after cutting it, so the benefit is smaller. That is the maths,
  // not a mistake.
  assert.ok((nothing - masked) / nothing < N.MASK_DOSE_CUT, "a 40% dose cut cannot give a 40% drop in cases");
  assert.ok(avg(BASE, ["handwash"]) < nothing);
});

test("opening the door as well beats opening the windows alone", () => {
  assert.ok(avg(BASE, ["windowsdoor"]) < avg(BASE, ["windows"]));
  // Already got the door open? Then neither window move should be offered again.
  const open = M.bestChange({ ...BASE, windowsAndDoor: true }).tried.map((row) => row.id);
  assert.ok(!open.includes("windows") && !open.includes("windowsdoor"), open.join(","));
  // Windows open but not the door? Then opening the door is still worth offering.
  const half = M.bestChange({ ...BASE, windowsOpen: true }).tried.map((row) => row.id);
  assert.ok(half.includes("windowsdoor") && !half.includes("windows"), half.join(","));
});

test("a smaller room, more children or more days all make things worse", () => {
  assert.ok(avg({ ...BASE, area: 30 }) >= avg({ ...BASE, area: 70 }));
  assert.ok(avg({ ...BASE, children: 34 }) >= avg(BASE));
  assert.ok(avg({ ...BASE, days: 10 }) >= avg({ ...BASE, days: 2 }));
});

test("sending the sick child home cuts the week short", () => {
  const kept = M.settings(BASE, []), sent = M.settings(BASE, ["stayhome"]);
  assert.equal(kept.days, N.DAYS);
  assert.equal(sent.days, N.SICK_CHILD_DAYS_IF_SENT_HOME);
});

// ---------- Is it the same every time? ----------

test("the same classroom always gives the same answer", () => {
  assert.deepEqual(M.run(BASE, ["windows"]), M.run(BASE, ["windows"]));
  assert.notDeepEqual(M.run(BASE, [], 50, 1), M.run(BASE, [], 50, 2));   // a different seed, a different week
});

test("we really do run it 1,000 times, and the range is in order", () => {
  const counts = M.run(BASE, []);
  assert.equal(counts.length, 1000);
  assert.equal(N.RUNS, 1000);
  const s = M.summarise(counts, 24);
  assert.ok(s.low <= s.typical && s.typical <= s.high);
  assert.ok(counts.every((c) => c >= 0 && c <= 24 && Number.isInteger(c)));
});

// ---------- Are the numbers the ones in the sources? ----------

test("the numbers file matches what the studies say", () => {
  const file = fs.readFileSync(path.join(ROOT, "js", "numbers.js"), "utf8");
  for (const link of ["PMC8189751", "PMC9787545", "cdc.gov/clean-hands", "Aim-for-5", "epa.gov"]) {
    assert.ok(file.includes(link), `numbers.js should name ${link}`);
  }
  // Quanta emission rates, straight from Table 2 of the classroom paper.
  assert.equal(N.VIRUS.breathing.log10mean, -0.240);
  assert.equal(N.VIRUS.speaking.log10mean, 0.410);
  assert.equal(N.VIRUS.breathing.log10sd, 1.200);
  assert.ok(Math.abs(Math.pow(10, N.VIRUS.breathing.log10mean) - 0.575) < 0.001, "median should be 0.575 quanta/h");
  assert.ok(Math.abs(Math.pow(10, N.VIRUS.speaking.log10mean) - 2.570) < 0.001, "median should be 2.570 quanta/h");
  // Flu, same table.
  assert.ok(Math.abs(Math.pow(10, N.FLU.breathing.log10mean) - 0.040) < 0.001);
  // Everything else.
  assert.equal(N.INHALATION_RATE, 0.54);
  assert.equal(N.DEPOSITION, 0.24);
  assert.equal(N.VIRUS.decay, 0.63);
  assert.equal(N.FLU.decay, 0.80);
  assert.equal(N.MASK_DOSE_CUT, 0.40);
  assert.deepEqual(N.HANDWASH_CUT, [0.16, 0.21]);
  assert.equal(N.AIR_CLEANER, 5.0);
  assert.equal(N.AIR_WINDOWS_SHUT, 0.2);
  assert.equal(N.AIR_WINDOWS_OPEN, 2.0);
  assert.equal(N.AIR_WINDOWS_DOOR, 4.0);
  assert.equal(N.ITALY.riskCut, 0.74);
  assert.equal(N.ITALY.classrooms, 10441);
});

test("flu spreads far less by air than COVID-19, as the source says", () => {
  // The classroom paper says the air change rate needed for flu is "< 0.1 h-1 for all
  // the scenarios", against up to 9.5 h-1 for COVID-19. So flu must come out much lower.
  const covid = avg(BASE);
  const flu = avg({ ...BASE, virus: N.FLU });
  assert.ok(flu < covid / 5, `flu ${flu} should be far below covid ${covid}`);
});

// ---------- Do the pages say what they must? ----------

const pages = ["index.html", "check.html", "about.html"].filter((p) => fs.existsSync(path.join(ROOT, p)));

test("every page carries the safety line and works as a plain file", () => {
  assert.equal(pages.length, 3, "all three pages should exist");
  for (const page of pages) {
    const html = fs.readFileSync(path.join(ROOT, page), "utf8");
    assert.match(html, /not medical advice/, page);
    assert.match(html, /never been tested in a real school/, page);
    assert.doesNotMatch(html, /(src|href)="\//, `${page} must use relative links so it works on GitHub Pages`);
    assert.doesNotMatch(html, /https?:\/\/[^"']*\.(js|css)/, `${page} must not load code from anywhere else`);
  }
});

test("the about page names every source and says AI helped", () => {
  const about = fs.readFileSync(path.join(ROOT, "about.html"), "utf8");
  for (const link of ["PMC8189751", "PMC9787545", "cdc.gov/clean-hands", "Aim-for-5", "epa.gov"]) {
    assert.ok(about.includes(link), `about.html should link to ${link}`);
  }
  assert.match(about, /Wells-Riley/);
  assert.match(about, /AI/);
  // The 74% must not be sold as the benefit of opening a window.
  assert.match(about, /not the (benefit|result) of opening/i);
});
