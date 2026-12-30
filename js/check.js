/* check.js - page 2. Your own classroom, and the one change that helps most. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const N = window.NUMBERS, M = window.Model;
  const one = (x) => x.toFixed(x < 10 ? 1 : 0);

  function readForm() {
    const windows = document.querySelector("input[name=windows]:checked").value;
    const number = (id, low, high, fallback) => {
      const value = Number($(id).value);
      return Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback;
    };
    return {
      area: number("area", 10, 400, 50),
      height: N.ROOM_HEIGHT,
      children: Math.round(number("children", 2, 60, 24)),
      hours: number("hours", 1, 10, 5),
      days: N.DAYS,
      windowsOpen: windows === "open",
      windowsAndDoor: windows === "door",
      airCleaner: document.querySelector("input[name=cleaner]:checked").value === "yes",
    };
  }

  function dots(box, ill, total) {
    box.replaceChildren(...Array.from({ length: total }, (_, i) => {
      const dot = document.createElement("i");
      if (i < ill) dot.className = "ill";
      return dot;
    }));
  }

  function show(event) {
    event.preventDefault();
    const room = readForm();
    const { now, tried, best } = M.bestChange(room);
    const ill = now.average;

    $("now").textContent = one(ill);
    $("now").className = "big " + (ill < 1 ? "good" : "bad");
    $("nowline").textContent = `${ill < 1 ? "child" : "children"} out of ${room.children} would catch it, on an average week.`;
    dots($("nowdots"), Math.round(ill), room.children);
    $("range").textContent =
      `That is the average of ${N.RUNS.toLocaleString("en-GB")} pretend weeks. Weeks differ a lot: in ` +
      `${Math.round(now.noneShare * 100)} out of every 100, nobody catches it, but in the worst 5 out of 100, ` +
      `${now.high} or more do. One very infectious child can change everything.`;

    if (!best || best.saved <= 0.05) {
      $("bestname").textContent = "Nothing we can test would change much here.";
      $("bestline").textContent = (room.windowsOpen || room.windowsAndDoor) && room.airCleaner
        ? "Your windows are already open and you already have an air cleaner, which are the two biggest things in this model."
        : "The risk here is already low, so no single change makes much difference.";
      $("barnow").style.width = "0%"; $("barafter").style.width = "0%";
      $("numnow").textContent = ""; $("numafter").textContent = "";
    } else {
      const after = best.after.average;
      $("bestname").textContent = best.move.emoji + "  " + best.move.name;
      const scale = Math.max(ill, 0.001);
      $("barnow").style.width = "100%";
      $("barafter").style.width = Math.max(2, (after / scale) * 100) + "%";
      $("numnow").textContent = one(ill);
      $("numafter").textContent = one(after);
      $("bestline").textContent =
        `That takes it from about ${one(ill)} to about ${one(after)} children a week — ` +
        `${Math.round((best.saved / scale) * 100)}% fewer.`;
    }

    $("rest").replaceChildren(...tried.map((row) => {
      const tr = document.createElement("tr");
      const saved = row.saved <= 0.05 ? "nothing" : Math.round((row.saved / Math.max(ill, 0.001)) * 100) + "% fewer";
      for (const text of [row.move.name, one(row.after.average), saved]) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.append(td);
      }
      return tr;
    }));
    const left = [];
    if (room.windowsAndDoor) left.push("your windows and door are already open");
    else if (room.windowsOpen) left.push("your windows are already open");
    if (room.airCleaner) left.push("you already have an air cleaner");
    $("restnote").textContent =
      (left.length ? `We left out ${left.join(" and ")}. ` : "") +
      "Moving the desks apart is in the list and saves nothing. That is not a mistake: this model treats the air " +
      "as evenly mixed, so distance cannot help. It still helps against a close-up cough, which we do not model.";

    $("answer").hidden = false;
    $("answer").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("form").addEventListener("submit", show);
})();
