# One Sneeze

**One kid is sick. You have 3 moves.**

A game and a planning tool about how a germ travels round a classroom, built for HackTheCure.
Plain HTML, CSS and JavaScript. No build step, no accounts, no tracking, nothing paid.

> **A school project, not medical advice.** It is a simple model and it has never been tested in a real school.

## How to open it

Double-click `index.html`. That is all. It works offline.

## How to put it on GitHub Pages

1. Make a new repository on GitHub and upload every file in this folder.
2. Go to **Settings → Pages**, and under **Branch** choose `main` and `/ (root)`, then **Save**.
3. Wait a minute. Your site appears at `https://YOUR-NAME.github.io/YOUR-REPO/`.

Every link is relative and no code is loaded from anywhere else, so it works straight away
in a subfolder.

## What is in it

| File | What it is |
|---|---|
| `index.html` | **The game.** Pick 3 of 7 moves, watch one school week, see who stayed well |
| `check.html` | **The real tool.** Put in your own classroom, get the one change that helps most |
| `about.html` | The problem, the maths, every source and the honest limits |
| `js/numbers.js` | **Every number in the project**, each one with its source |
| `js/model.js` | The Wells-Riley maths. No drawing, so the tests can run it on its own |
| `js/classroom.js` | Draws the 3D classroom. No 3D library: it works out the perspective itself |
| `js/game.js`, `js/check.js` | The buttons on each page |
| `css/style.css` | How it all looks |
| `tests/model.test.js` | The checks |

## The maths

The **Wells-Riley model**, the standard way to work out the chance of catching something
from the air in a room:

1. The sick child breathes out germs; fresh air, an air cleaner, dust settling and the virus
   dying take them away.
2. Each child breathes some in. That is their **dose**.
3. Chance of falling ill = 1 − e<sup>−dose</sup>.
4. People differ enormously in how much germ they give off, so we run each classroom
   **1,000 times** and report a range.

## What it found

An ordinary classroom, windows shut, one sick child, over one school week:

| Move | Children who catch it, on an average week |
|---|---|
| Nothing done | 5.6 |
| Sick child goes home | 2.6 |
| Air cleaner | 2.6 |
| **Open the windows and the door** | **2.9** |
| Open the windows | 3.7 |
| Sick child wears a mask | 4.4 |
| Everyone washes hands | 4.6 |
| Move the desks apart | 5.6 — no change at all |

Opening the door as well as the windows is worth roughly as much again as opening the
windows alone, because a draught right through the room shifts about twice the air.

**The average hides the real story.** In about 4 weeks in 10 nobody else catches it, but in
about 1 week in 8, half the class or more goes down. The measures earn their keep in the rare
bad week, not the ordinary one.

**Moving the desks apart does nothing in this model**, and that is a true result, not a bug.
Wells-Riley treats the air as evenly mixed, so spacing cannot help against it. Distance still
helps against a close-up cough, which this model does not cover. It is explained on the About page.

## How we checked it

```bash
node --test tests/
```

Needs [Node.js](https://nodejs.org) 18 or newer. 17 tests, including the two the task asked for:

- **more fresh air must never make more children sick** — checked across thousands of
  combinations of air change rate, hours and germ level, and on the full 1,000-week run
  across all four states: windows shut, open, open with the door, and with an air cleaner too;
- **more hours must never make fewer children sick** — likewise;
- the dose matches the Wells-Riley equation worked out by hand on paper;
- every number in `js/numbers.js` matches the figure printed in its source;
- no move ever makes things worse, and moving the desks apart changes nothing at all;
- a change the room already has is never suggested again;
- flu comes out far below COVID-19, which is what the source says;
- every page carries the safety line, uses relative links and loads no outside code.

All 17 pass.

## Sources

Opened and read on 28 December 2026. Full details on the About page.

1. **Stabile L et al. (2021)**, *Building and Environment* 202:108042 —
   https://pmc.ncbi.nlm.nih.gov/articles/PMC8189751/ — **nearly every number in the model**:
   the quanta emission rates, the breathing rate, the air change rates for shut and open
   windows, the settling and decay rates and the mask figure.
2. Buonanno G et al. (2022), *Frontiers in Public Health* 10:1087087 —
   https://pmc.ncbi.nlm.nih.gov/articles/PMC9787545/ — 10,441 Italian classrooms.
   **Careful:** its 74% is for *mechanical ventilation compared with ordinary classrooms that
   already open their windows*. It is **not** the benefit of opening a window, and we never use it as one.
3. CDC, Handwashing Facts — https://www.cdc.gov/clean-hands/data-research/facts-stats/ — 16–21%.
4. CDC NIOSH, "Aim for 5" — https://www.cdc.gov/niosh/ventilation/prevention/Aim-for-5.html
5. EPA, Guide to Air Cleaners in the Home — https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home

The Wells-Riley model is from Riley, Murphy & Riley (1978), *Am J Epidemiol* 107(5):421–432.
We could not open that paper; we took the equations from source 1, which is free to read.

## Limits

The About page lists these in full. The short version: it is COVID-19 maths, only the first
sick child spreads anything, the mask figure is borrowed from a different situation, the two
window figures are one number each for every building and every kind of weather, and **none of
it has ever been checked against a real school**.

## How AI helped

Built with Claude Code (Claude Opus 5, by Anthropic). The student chose the problem, the moves,
the design and what the site should be honest about. The AI read the papers, wrote the code and
tests, and drafted the words.

The AI also made mistakes the checks caught: it first read the Italian study's 74% as the
benefit of opening a window; it sized the children in fixed pixels so they overlapped on a
phone; and it hid the classroom during the animation so the first run showed an empty screen.

**Before you hand this in:**

- [ ] Run `node --test tests/` yourself.
- [ ] Open the five sources and read at least the abstracts.
- [ ] Check your competition's rules on what AI is allowed to do.
- [ ] Put the write-up in your own words where the rules ask for it.
