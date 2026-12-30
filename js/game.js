/* game.js - page 1. Pick 3 moves, watch the week, see the result. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const N = window.NUMBERS, M = window.Model, C = window.Classroom;
  const ROOM = { area: N.ROOM_AREA, height: N.ROOM_HEIGHT, children: N.CHILDREN,
    hours: N.HOURS_PER_DAY, days: N.DAYS, windowsOpen: false, airCleaner: false };
  const SICK_CHILD = 15;            // where the first sick child sits
  const WEEK_MS = 15000;            // the task asks for 15 seconds
  const PICK = 3;

  let big = null, miniYours = null, miniNone = null, chosen = [], playing = 0;

  // ---------- set up ----------
  function moveCards() {
    $("moves").replaceChildren(...M.MOVES.map((move) => {
      const label = document.createElement("label");
      label.className = "move";
      label.innerHTML = `<input type="checkbox" value="${move.id}">` +
        `<span><b aria-hidden="true">${move.emoji}</b>${move.name}</span>`;
      label.querySelector("input").addEventListener("change", picked);
      return label;
    }));
  }

  function picked() {
    chosen = [...document.querySelectorAll("#moves input:checked")].map((i) => i.value);
    for (const box of document.querySelectorAll("#moves input")) box.disabled = !box.checked && chosen.length >= PICK;
    const left = PICK - chosen.length;
    $("counter").textContent = left === 0 ? "Ready!" : `Pick ${left} more`;
    $("play").disabled = chosen.length !== PICK;
  }

  function show(which) {
    for (const name of ["start", "pick", "week", "result"]) $(name).hidden = name !== which;
    // One classroom, moved to whichever screen needs it, so the animation is never hidden.
    const slot = $("slot-" + which);
    $("bigroom").hidden = !slot;
    if (slot) slot.append($("bigroom"));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- working out the week ----------
  // We run the week 1,000 times. The headline is the average, because one week on its
  // own can be lucky or unlucky. We then pick a run that matches the average to show,
  // so the picture and the number always agree.
  function playWeek(moves) {
    const counts = M.run(ROOM, moves);
    const summary = M.summarise(counts, ROOM.children);
    const target = Math.round(summary.average);
    let pick = 0;
    for (let i = 1; i < counts.length; i++) {
      if (Math.abs(counts[i] - target) < Math.abs(counts[pick] - target)) pick = i;
    }
    // Who catches it, and on which day. Every day is the same, so the day is a fair draw.
    const random = M.randomiser(N.SEED + 99);
    const seats = [...Array(ROOM.children).keys()].filter((i) => i !== SICK_CHILD);
    for (let i = seats.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [seats[i], seats[j]] = [seats[j], seats[i]];
    }
    const lastDay = moves.includes("stayhome") ? N.SICK_CHILD_DAYS_IF_SENT_HOME : N.DAYS;
    const caught = seats.slice(0, counts[pick]).map((seat) => ({ seat, day: Math.floor(random() * lastDay) }));
    return { summary, caught, sick: counts[pick], counts };
  }

  function germLevel(moves, dayPart) {
    // Roughly how thick the germs are: builds up through the day, clears overnight.
    const kept = M.settings(ROOM, moves);
    const shut = M.removalRate({ windowsOpen: false, airCleaner: false });
    const thickness = shut / kept.removal;             // 1 with nothing done, less with moves
    return Math.min(1, thickness * (1 - Math.exp(-kept.removal * dayPart * ROOM.hours)) * 0.9);
  }

  function animate(plan, moves) {
    const gone = moves.includes("stayhome");
    C.reset(big);
    C.setState(big, SICK_CHILD, "index");
    C.sneezing(big, SICK_CHILD, true);
    const start = performance.now();
    cancelAnimationFrame(playing);

    (function frame(now) {
      const through = Math.min(1, (now - start) / WEEK_MS);
      const spot = through * N.DAYS, day = Math.min(N.DAYS - 1, Math.floor(spot));
      const inDay = spot - day;
      const away = gone && day >= N.SICK_CHILD_DAYS_IF_SENT_HOME;

      big.labels.day.textContent = `Day ${day + 1} of ${N.DAYS}`;
      C.setGerms(big, away ? germLevel(moves, inDay) * Math.exp(-3 * inDay) : germLevel(moves, inDay), now);
      big.kids[SICK_CHILD].style.opacity = away ? "0.25" : "1";
      if (away) C.sneezing(big, SICK_CHILD, false);

      let ill = 0;
      for (const who of plan.caught) {
        const due = who.day + 0.75;
        if (spot >= due) { C.setState(big, who.seat, "sick"); ill++; }
      }
      big.labels.tally.textContent = `${ROOM.children - ill} of ${ROOM.children} well`;

      if (through < 1) playing = requestAnimationFrame(frame);
      else setTimeout(() => showResult(plan, moves), 700);
    })(start);
  }

  // ---------- the result ----------
  function fillMini(room, plan) {
    C.reset(room);
    C.setState(room, SICK_CHILD, "index");
    for (const who of plan.caught) C.setState(room, who.seat, "sick");
  }

  function showResult(plan, moves) {
    const nothing = playWeek([]);
    const well = ROOM.children - Math.round(plan.summary.average);
    const wellNone = ROOM.children - Math.round(nothing.summary.average);

    $("score").textContent = `${well}`;
    $("scoreline").textContent = `of ${ROOM.children} children stayed healthy`;
    $("yours-title").textContent = "Your 3 moves";
    $("none-title").textContent = "No moves at all";
    $("yours-sub").textContent = `${well} of ${ROOM.children} well`;
    $("none-sub").textContent = `${wellNone} of ${ROOM.children} well`;
    $("chosen").textContent = moves.map((id) => M.MOVES.find((m) => m.id === id).name).join(" · ");

    const better = well - wellNone;
    $("verdict").textContent = better > 0 ? `That is ${better} more ${better === 1 ? "child" : "children"} than doing nothing.`
      : better === 0 ? "That is the same as doing nothing." : `That is ${-better} fewer than doing nothing.`;

    // The honest part: most weeks are quiet, and the moves work on the rare bad weeks.
    const badYours = plan.counts.filter((c) => c >= 12).length;
    const badNone = nothing.counts.filter((c) => c >= 12).length;
    $("spread").textContent =
      `We played this week ${N.RUNS.toLocaleString("en-GB")} times. Most weeks are quiet. ` +
      `But ${badNone} weeks in ${N.RUNS.toLocaleString("en-GB")} went badly with no moves, and half the class or more fell ill. ` +
      `With your 3 moves that happened ${badYours} times.`;

    if (moves.includes("desks")) {
      $("note").textContent = "Moving the desks apart changed nothing here. Our model treats the air as evenly mixed, so a germ at the front reaches the back just the same. Distance does help against a close-up cough, which this model does not cover.";
    } else $("note").textContent = "";

    fillMini(miniYours, plan);
    fillMini(miniNone, nothing);
    show("result");
  }

  // ---------- buttons ----------
  $("save").addEventListener("click", () => { show("pick"); picked(); });
  $("play").addEventListener("click", () => {
    show("week");
    animate(playWeek(chosen), chosen);
  });
  $("again").addEventListener("click", () => {
    for (const box of document.querySelectorAll("#moves input")) { box.checked = false; box.disabled = false; }
    picked();
    show("pick");
  });
  $("skip").addEventListener("click", () => {
    cancelAnimationFrame(playing);
    showResult(playWeek(chosen), chosen);
  });

  // ---------- go ----------
  moveCards();
  big = C.build($("bigroom"), ROOM.children, { labels: true });
  miniYours = C.build($("miniyours"), ROOM.children, { mini: true });
  miniNone = C.build($("minenone"), ROOM.children, { mini: true });
  C.setState(big, SICK_CHILD, "index");
  C.sneezing(big, SICK_CHILD, true);
  show("start");
  big.labels.day.textContent = "Monday";
  big.labels.tally.textContent = `${ROOM.children} of ${ROOM.children} well`;
  picked();
})();
