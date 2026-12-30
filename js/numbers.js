/*
  numbers.js - EVERY number the website uses, in one place.

  Each one says where it comes from. Nothing here is made up: if a number is our own
  choice rather than a measurement, it is marked ASSUMPTION and explained.

  SOURCES
  [S1] Stabile L, Pacitto A, Mikszewski A, Morawska L, Buonanno G (2021).
       "Ventilation procedures to minimize the airborne transmission of viruses in classrooms."
       Building and Environment 202:108042. doi:10.1016/j.buildenv.2021.108042
       Free full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC8189751/
  [S2] Buonanno G, Ricolfi L, Morawska L, Stabile L (2022).
       "Increasing ventilation reduces SARS-CoV-2 airborne transmission in schools:
        A retrospective cohort study in Italy's Marche region."
       Frontiers in Public Health 10:1087087. doi:10.3389/fpubh.2022.1087087
       Free full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC9787545/
  [S3] CDC, "Handwashing Facts", page dated 17 April 2024.
       https://www.cdc.gov/clean-hands/data-research/facts-stats/
  [S4] CDC NIOSH, "How Much Ventilation Is Enough?" (the "Aim for 5" page).
       https://www.cdc.gov/niosh/ventilation/prevention/Aim-for-5.html
  [S5] EPA, "Guide to Air Cleaners in the Home".
       https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home

  All five were opened and read on 28 December 2026.
*/
(function (root) {
  "use strict";

  const NUMBERS = {

    // ---------- The classroom ----------
    // [S1] models "a floor area of 50 m2 and a height of 3 m (V = 150 m3)" with 25 people.
    ROOM_AREA: 50,              // m², [S1]
    ROOM_HEIGHT: 3,             // m, [S1]
    CHILDREN: 24,               // susceptible children. [S1] uses 24 exposed susceptibles + 1 infected.
    HOURS_PER_DAY: 5,           // [S1]: "A total school-time of 5 hours was considered."
    DAYS: 5,                    // ASSUMPTION: one school week. [S1] models a single day.

    // ---------- Breathing ----------
    // [S1]: "The exposed susceptibles were considered performing activities in a sitting
    // position then inhaling at IR = 0.54 m3 h-1".
    INHALATION_RATE: 0.54,      // m³ of air breathed in per hour

    // ---------- How much virus the sick child breathes out ----------
    // "Quanta" are the unit of infectious dose. [S1] Table 2 gives the quanta emission rate
    // as a log-normal spread: log10 of the rate is a normal curve with this mean and spread.
    // We use SARS-CoV-2 because that is what both of our main studies measured.
    VIRUS: {
      name: "COVID-19 (SARS-CoV-2)",
      breathing: { log10mean: -0.240, log10sd: 1.200 },   // [S1] Table 2. Median 0.575 quanta/h
      speaking:  { log10mean:  0.410, log10sd: 1.200 },   // [S1] Table 2. Median 2.570 quanta/h
      decay: 0.63,              // per hour, how fast the virus dies. [S1] section 2.4
    },
    // [S1] Table 2 also gives seasonal flu. We do not use it on the site, but it shows
    // that flu spreads far less by air: [S1] says the air change rate needed for flu is
    // "< 0.1 h-1 for all the scenarios", versus up to 9.5 h-1 for COVID-19.
    FLU: {
      name: "Seasonal influenza",
      breathing: { log10mean: -1.400, log10sd: 0.840 },   // [S1] Table 2. Median 0.040 quanta/h
      speaking:  { log10mean: -0.770, log10sd: 0.840 },   // [S1] Table 2. Median 0.170 quanta/h
      decay: 0.80,              // per hour. [S1] section 2.4
    },

    // How much of the school day the sick child spends talking rather than just breathing.
    // [S1] models exactly this, in its scenarios S-10%-S to S-40%-S. We use 20%.
    SPEAKING_SHARE: 0.20,       // ASSUMPTION, but one of [S1]'s own scenarios (S-20%-S)

    // ---------- How germs leave the air ----------
    DEPOSITION: 0.24,           // per hour, germs settling on surfaces. [S1] section 2.4

    // Air changes per hour (ACH): how many times an hour the room's air is replaced.
    // [S1] section 2.4 and 3.2: with windows shut the rate is "typically lower than 1 h-1",
    // and measured values were "< 0.3 h-1"; [S1] uses 0.2 h-1 in its worked example.
    AIR_WINDOWS_SHUT: 0.2,      // ACH, [S1]
    // [S1]: "the AER for manual airing (mainly side-ventilation) are < 5 h-1",
    // and its worked examples use 4.0 and 2.0 h-1. We take 2.0 as a cautious middle value.
    AIR_WINDOWS_OPEN: 2.0,      // ACH, [S1]
    // Opening the door as well makes a draught right through the room ("cross ventilation")
    // instead of air sloshing in and out of one wall ("single-sided"). [S1] names exactly this
    // as a reason the rate varies: it lists "the windows positioning within the classroom
    // (single-sided vs. cross ventilation)" among the things that change the air exchange rate,
    // and its own worked examples use 4.0 h-1 as well as 2.0 h-1.
    // ASSUMPTION: [S1] does not say which of its two numbers goes with which case. Giving the
    // higher one to windows-and-door is our own choice. Both are inside the measured range.
    AIR_WINDOWS_DOOR: 4.0,      // ACH, [S1]

    // An air cleaner does not bring in fresh air, but it removes germs, so it counts as
    // "equivalent" air changes. [S1] section 2.1 says to add these to the removal term.
    // [S4]: "5 ACH is what portable air cleaners provide (as eACH) when properly sized
    // following the Environmental Protection Agency's guidance". [S5] gives that sizing:
    // about 0.65 cfm of clean air delivery rate per square foot of floor.
    AIR_CLEANER: 5.0,           // equivalent ACH, [S4]

    // ---------- What the moves do ----------
    // [S1] section 2.3: "The effect of the mask was simulated considering an overall 40%
    // reduction of the dose of quanta received by the susceptibles". In [S1] that is for
    // EVERYONE wearing a surgical mask. We apply it when only the sick child wears one.
    // ASSUMPTION: we cannot support that swap with our sources. It may be too generous.
    MASK_DOSE_CUT: 0.40,

    // [S3]: handwashing education "Reduces respiratory illnesses, like colds, in the
    // general population by 16-21%". This is NOT part of the air model: it covers germs
    // passed by touching. We apply it on top, and pick a value in the range each run.
    HANDWASH_CUT: [0.16, 0.21],

    // ASSUMPTION: a sick child sent home is in school for the first day only, because that
    // is the day they are noticed. No source: this is our own rule, and it is a kind one.
    SICK_CHILD_DAYS_IF_SENT_HOME: 1,

    // Moving desks apart changes NOTHING in this model, and that is a real result, not a bug.
    // The model assumes the air in the room is evenly mixed, so a germ breathed out at the
    // front is just as likely to reach the back. [S1] assumes "the students are adequately
    // spaced so that ballistic deposition of large respiratory particles (>100 um) onto
    // mucous membranes is considered negligible; thus, virus transmission results solely
    // from the inhalation of airborne particles". Distance still helps against the big
    // droplets of a close-range cough or sneeze, which this model does not cover at all.
    DESKS_APART_EFFECT: 0,

    // ---------- How many times we run each classroom ----------
    RUNS: 1000,                 // the task asks for 1,000
    RANGE: [5, 95],             // we show the 5th to 95th out of 100, i.e. 9 weeks in 10
    SEED: 2027,                 // the same seed gives the same answer every time

    // ---------- Only used for the About page text ----------
    // [S2] studied 10,441 classrooms in Italy's Marche region, 316 of them with mechanical
    // ventilation, 13 Sept 2021 to 31 Jan 2022, 205,347 students.
    // Its most cautious result: risk fell 74% in mechanically ventilated classrooms versus
    // classrooms with natural ventilation, rising to 80% above 10 L/s per student.
    // IMPORTANT: the 74% compares MACHINE ventilation against ordinary classrooms that
    // already open their windows. It is NOT the benefit of opening a window.
    ITALY: { classrooms: 10441, withMachine: 316, students: 205347, riskCut: 0.74, riskCutHigh: 0.80 },
  };

  if (typeof module !== "undefined" && module.exports) module.exports = NUMBERS;
  else root.NUMBERS = NUMBERS;
})(typeof self !== "undefined" ? self : this);
