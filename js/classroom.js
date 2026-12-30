/*
  classroom.js - draws the 3D classroom.

  There is no 3D library here. We work out where each child sits on the floor
  (a column and a row), then squash that grid the way your eye does: rows further
  away are drawn smaller, higher up the screen, and closer together.
*/
(function (root) {
  "use strict";

  const COLUMNS = 6;
  const FRONT = { y: 0.955, scale: 1.00, spread: 0.150 };   // the row nearest you
  const BACK  = { y: 0.655, scale: 0.54, spread: 0.100 };   // the row by the blackboard

  function seat(index, total) {
    const rows = Math.ceil(total / COLUMNS);
    const row = Math.floor(index / COLUMNS), column = index % COLUMNS;
    const inThisRow = Math.min(COLUMNS, total - row * COLUMNS);
    // 0 at the back, 1 at the front
    const depth = rows < 2 ? 1 : 1 - row / (rows - 1);
    const mix = (a, b) => b + (a - b) * depth;
    const scale = mix(FRONT.scale, BACK.scale), spread = mix(FRONT.spread, BACK.spread);
    return {
      x: 0.5 + (column - (inThisRow - 1) / 2) * spread,
      y: mix(FRONT.y, BACK.y),
      scale, depth,
    };
  }

  function build(box, total, options = {}) {
    const mini = !!options.mini;
    box.className = "room" + (mini ? " mini" : "");
    box.replaceChildren();
    for (const part of ["wallback", "board", "skirting", "floor"]) {
      const bit = document.createElement("div");
      bit.className = part;
      box.append(bit);
    }

    const kids = [], seats = [];
    // Back rows first, so nearer children are drawn on top of further ones.
    const order = Array.from({ length: total }, (_, i) => i).sort((a, b) => seat(a, total).depth - seat(b, total).depth);
    for (const i of order) {
      const where = seat(i, total);
      seats[i] = where;
      const desk = document.createElement("div");
      desk.className = "desk";
      desk.style.transform = `translate(${where.x * 100}cqw, ${where.y * 100}cqh) scale(${where.scale})`;
      const kid = document.createElement("div");
      kid.className = "kid";
      kid.dataset.state = "well";
      const lift = where.y - 0.012 * where.scale;
      kid.style.setProperty("--t", `translate(${where.x * 100}cqw, ${lift * 100}cqh) scale(${where.scale})`);
      kid.style.transform = kid.style.getPropertyValue("--t");
      kid.innerHTML = '<i class="body"></i><i class="head"></i><span class="face"></span>';
      box.append(kid, desk);   // desk last, so the child looks seated behind it
      kids[i] = kid;
    }

    const germs = [];
    if (!mini) {
      for (let i = 0; i < 26; i++) {
        const dot = document.createElement("div");
        dot.className = "germ";
        dot.style.opacity = "0";
        box.append(dot);
        germs.push({ dot, seed: Math.random() * 1000 });
      }
    }

    const labels = {};
    if (options.labels) {
      for (const which of ["day", "tally"]) {
        const tag = document.createElement("div");
        tag.className = which;
        tag.textContent = "";
        box.append(tag);
        labels[which] = tag;
      }
    }
    // Sizes are given in cqw/cqh, so the room scales with its own box.
    box.style.containerType = "size";
    return { box, kids, seats, germs, labels, total };
  }

  // ---------- changing what you see ----------
  function setState(room, index, state) {
    const kid = room.kids[index];
    if (!kid || kid.dataset.state === state) return;
    kid.dataset.state = state;
    kid.querySelector(".face").textContent = state === "well" ? "" : "🤒";
    if (state !== "well") {
      kid.dataset.just = "yes";
      setTimeout(() => kid.removeAttribute("data-just"), 600);
    }
  }

  function sneezing(room, index, on) {
    room.box.querySelector(".sneeze")?.remove();
    if (!on) return;
    const where = room.seats[index];
    // The puff sits in an outer box that holds its place, and an inner span that wobbles.
    // (A CSS animation on transform would otherwise wipe out the position.)
    const puff = document.createElement("div");
    puff.className = "sneeze";
    puff.style.transform = `translate(${where.x * 100}cqw, ${where.y * 100}cqh) scale(${where.scale})`;
    puff.innerHTML = '<span aria-hidden="true">💨</span>';
    room.box.append(puff);
  }

  // level 0 to 1: how thick the germs in the air are.
  function setGerms(room, level, time = 0) {
    const show = Math.round(Math.min(1, Math.max(0, level)) * room.germs.length);
    room.germs.forEach((germ, i) => {
      if (i >= show) { germ.dot.style.opacity = "0"; return; }
      const t = time / 1000 + germ.seed;
      const x = 10 + ((germ.seed * 37) % 80) + Math.sin(t * 0.7 + germ.seed) * 7;
      const y = 22 + ((germ.seed * 53) % 58) + Math.cos(t * 0.5 + germ.seed) * 6;
      germ.dot.style.transform = `translate(${x}cqw, ${y}cqh)`;
      germ.dot.style.opacity = String(0.22 + 0.4 * Math.min(1, level));
    });
  }

  function reset(room) {
    room.kids.forEach((_, i) => setState(room, i, "well"));
    setGerms(room, 0);
    sneezing(room, -1, false);
  }

  const api = { COLUMNS, seat, build, setState, setGerms, sneezing, reset };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Classroom = api;
})(typeof self !== "undefined" ? self : this);
