/*
  model.js - the maths. No drawing here, so the tests can run it on its own.

  THE WELLS-RILEY MODEL, in plain words.

  A sick person breathes out "quanta". One quantum is the amount of germ that would
  make an average person ill. We follow four steps:

  1. Germs build up in the room's air.  The sick child adds them; fresh air, the air
     cleaner, settling dust and the virus dying all take them away.
  2. Each healthy child breathes some in.  That is their "dose".
  3. The bigger the dose, the more likely they fall ill:  chance = 1 - e^(-dose).
  4. We do not know how much germ the sick child makes: it varies enormously between
     people. So we run the whole week 1,000 times, drawing a different amount each time,
     and report the range.
*/
(function (root) {
  "use strict";
  const N = (typeof module !== "undefined" && module.exports) ? require("./numbers.js") : root.NUMBERS;

  // ---------- Random numbers we can repeat ----------
  // Same seed, same answers. That way the site shows the same result every time,
  // and "with your moves" and "with no moves" face exactly the same 1,000 weeks.
  function randomiser(seed) {
    let s = seed >>> 0;
    const next = () => {
      s = (s + 0x9e3779b9) >>> 0;              // a small, fast, well-known mixer
      let x = s;
      x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
      x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
      return ((x ^= x >>> 15) >>> 0) / 4294967296;
    };
    // Two even random numbers turned into a bell curve (the Box-Muller method).
    next.bell = () => {
      const a = Math.max(next(), 1e-12), b = next();
      return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
    };
    return next;
  }

  // ---------- Step 1 and 2: the dose one child breathes in over one school day ----------
  // germPerHour : quanta the sick child breathes out each hour
  // volume      : size of the room in cubic metres
  // removalRate : how fast germs leave the air, in "times per hour"
  // hours       : length of the school day
  function dosePerDay(germPerHour, volume, removalRate, hours) {
    if (removalRate <= 0 || volume <= 0 || hours <= 0) return 0;
    // Germs build up towards a steady level but never quite reach it, so we add up
    // (integrate) the amount in the air across the whole day.
    const steady = germPerHour / (volume * removalRate);
    const builtUp = hours - (1 - Math.exp(-removalRate * hours)) / removalRate;
    return N.INHALATION_RATE * steady * builtUp;
  }

  // How much fresh air comes in, in air changes per hour.
  function freshAir(room) {
    if (room.windowsAndDoor) return N.AIR_WINDOWS_DOOR;   // a draught right through the room
    if (room.windowsOpen) return N.AIR_WINDOWS_OPEN;      // air in and out of one wall
    return N.AIR_WINDOWS_SHUT;
  }

  // How fast germs leave the air altogether.
  function removalRate(room) {
    const fresh = freshAir(room);
    const cleaner = room.airCleaner ? N.AIR_CLEANER : 0;
    const virus = (room.virus || N.VIRUS);
    return fresh + cleaner + N.DEPOSITION + virus.decay;
  }

  // ---------- The six moves ----------
  const MOVES = [
    { id: "windows",  name: "Open the windows",      emoji: "🪟", short: "Windows open" },
    { id: "windowsdoor", name: "Open the windows and the door", emoji: "🚪", short: "Windows + door" },
    { id: "cleaner",  name: "Add an air cleaner",    emoji: "💨", short: "Air cleaner" },
    { id: "handwash", name: "Everyone washes hands", emoji: "🧼", short: "Washing hands" },
    { id: "stayhome", name: "Sick child goes home",  emoji: "🏠", short: "Stays home" },
    { id: "mask",     name: "Sick child wears a mask", emoji: "😷", short: "A mask" },
    { id: "desks",    name: "Move the desks apart",  emoji: "↔️", short: "Desks apart" },
  ];

  // Turn a room and a set of chosen moves into the numbers the maths needs.
  function settings(room, moves = []) {
    const has = (id) => moves.includes(id);
    const picked = { ...room,
      windowsOpen: room.windowsOpen || has("windows"),
      windowsAndDoor: room.windowsAndDoor || has("windowsdoor"),
      airCleaner: room.airCleaner || has("cleaner") };
    return {
      volume: picked.area * (picked.height || N.ROOM_HEIGHT),
      children: picked.children,
      hours: picked.hours,
      days: has("stayhome") ? Math.min(picked.days, N.SICK_CHILD_DAYS_IF_SENT_HOME) : picked.days,
      removal: removalRate(picked),
      maskCut: has("mask") ? N.MASK_DOSE_CUT : 0,
      handwash: has("handwash"),
      virus: picked.virus || N.VIRUS,
      // "desks" deliberately changes nothing. See DESKS_APART_EFFECT in numbers.js.
    };
  }

  // ---------- Steps 3 and 4: run the week 1,000 times ----------
  // Returns, for each run, how many of the children caught it.
  function run(room, moves = [], runs = N.RUNS, seed = N.SEED) {
    const s = settings(room, moves);
    const random = randomiser(seed);
    const out = new Array(runs);
    const speak = s.virus.speaking, breathe = s.virus.breathing;
    // Talking makes far more germ than quiet breathing. The sick child does both.
    const talkTimes = Math.pow(10, speak.log10mean - breathe.log10mean);
    const mix = (1 - N.SPEAKING_SHARE) + N.SPEAKING_SHARE * talkTimes;

    for (let i = 0; i < runs; i++) {
      // How much germ does THIS sick child make? Drawn from the measured spread.
      const germPerHour = Math.pow(10, breathe.log10mean + breathe.log10sd * random.bell()) * mix;
      let dose = dosePerDay(germPerHour, s.volume, s.removal, s.hours) * s.days;
      dose *= (1 - s.maskCut);
      let chance = 1 - Math.exp(-dose);
      if (s.handwash) {
        const [low, high] = N.HANDWASH_CUT;
        chance *= 1 - (low + random() * (high - low));
      }
      // Each child is a separate roll of the dice.
      let caught = 0;
      for (let c = 0; c < s.children; c++) if (random() < chance) caught++;
      out[i] = caught;
    }
    return out;
  }

  // ---------- Reading the 1,000 answers ----------
  function summarise(counts, children) {
    const sorted = [...counts].sort((a, b) => a - b);
    const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p / 100 * sorted.length))];
    const average = counts.reduce((a, b) => a + b, 0) / counts.length;
    return {
      runs: counts.length, children,
      average, typical: at(50),
      low: at(N.RANGE[0]), high: at(N.RANGE[1]),
      noneShare: counts.filter((c) => c === 0).length / counts.length,
    };
  }

  const check = (room, moves, runs, seed) => summarise(run(room, moves, runs, seed), room.children);

  // ---------- Which ONE change would help most? ----------
  // We try each change on its own, on exactly the same 1,000 weeks, and sort by how
  // many fewer children fall ill on average.
  function bestChange(room, options = MOVES.map((m) => m.id), runs = N.RUNS, seed = N.SEED) {
    const now = check(room, [], runs, seed);
    const tried = options
      // Don't suggest something the room already has.
      .filter((id) => !(id === "windows" && (room.windowsOpen || room.windowsAndDoor))
        && !(id === "windowsdoor" && room.windowsAndDoor)
        && !(id === "cleaner" && room.airCleaner))
      .map((id) => {
        const after = check(room, [id], runs, seed);
        return { id, move: MOVES.find((m) => m.id === id), after, saved: now.average - after.average };
      })
      .sort((a, b) => b.saved - a.saved);
    return { now, tried, best: tried[0] || null };
  }

  const api = { MOVES, randomiser, dosePerDay, freshAir, removalRate, settings, run, summarise, check, bestChange };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Model = api;
})(typeof self !== "undefined" ? self : this);
