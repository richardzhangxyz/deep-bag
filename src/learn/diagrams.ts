/**
 * Top-down half-court play diagrams. Court units: 100 wide x 94 deep (2 units per foot), hoop near
 * the top at (50, 10.5). Each step moves players from the previous step's spots to the new ones.
 */
export type Pt = [number, number];

export interface Actor {
  id: string;
  team: "o" | "d";
  /** Label inside the circle. */
  n: string;
}

export interface Move {
  kind: "cut" | "dribble" | "screen" | "pass";
  /** Mover (cut, dribble, screen) or passer (pass). */
  who: string;
  /** Pass receiver. */
  to?: string;
}

export interface Step {
  cap: string;
  at: Record<string, Pt>;
  /** Who has the ball. */
  ball: string | null;
  moves?: Move[];
}

export interface Zone {
  kind: "paint" | "three" | "ft" | "rim" | "corner" | "half";
  label: string;
}

export interface Diagram {
  id: string;
  title: string;
  actors: Actor[];
  steps: Step[];
  zones?: Zone[];
}

// Common spots.
const S = {
  top: [50, 62] as Pt,
  lw: [17, 44] as Pt,
  rw: [83, 44] as Pt,
  lc: [8, 9] as Pt,
  rc: [92, 9] as Pt,
  le: [35, 38] as Pt,
  re: [65, 38] as Pt,
  lb: [37, 16] as Pt,
  rb: [63, 16] as Pt,
  ls: [32, 58] as Pt,
  rs: [68, 58] as Pt,
  rim: [50, 14] as Pt,
};
const o = (n: string): Actor => ({ id: n, team: "o", n });
const d = (n: string): Actor => ({ id: `x${n}`, team: "d", n: "X" });
const near = (p: Pt, dx: number, dy: number): Pt => [p[0] + dx, p[1] + dy];
const FIVE = [o("1"), o("2"), o("3"), o("4"), o("5")];

export const DIAGRAMS: Record<string, Diagram> = {
  areas: {
    id: "areas",
    title: "Parts of the court",
    actors: [],
    steps: [{ cap: "Tap a step to see each area.", at: {}, ball: null }],
    zones: [
      { kind: "rim", label: "Rim (10 ft high)" },
      { kind: "paint", label: "The paint (the lane)" },
      { kind: "ft", label: "Free-throw line (15 ft)" },
      { kind: "three", label: "Three-point line" },
      { kind: "corner", label: "Corner three (shortest)" },
      { kind: "half", label: "Half-court line" },
    ],
  },

  positions: {
    id: "positions",
    title: "The five spots",
    actors: FIVE,
    steps: [
      { cap: "1 = point guard: brings the ball up and runs the offense.", at: { 1: S.top, 2: S.rw, 3: S.lc, 4: S.le, 5: S.rb }, ball: "1" },
      { cap: "2 = shooting guard and 3 = small forward: the wings, usually the scorers and shooters.", at: { 1: S.top, 2: S.rw, 3: S.lc, 4: S.le, 5: S.rb }, ball: "1" },
      { cap: "4 = power forward and 5 = center: the bigs, who screen, rebound and protect the rim.", at: { 1: S.top, 2: S.rw, 3: S.lc, 4: S.le, 5: S.rb }, ball: "1" },
    ],
  },

  pnr: {
    id: "pnr",
    title: "Pick-and-roll",
    actors: [o("1"), o("5"), d("1"), d("5")],
    steps: [
      { cap: "The guard (1) has the ball up top. Each has a defender (X).", at: { 1: S.top, 5: S.re, x1: near(S.top, 0, -6), x5: near(S.re, -2, -6) }, ball: "1" },
      { cap: "The big (5) sets a screen: he plants his body next to the guard's defender.", at: { 1: S.top, 5: near(S.top, 8, -6), x1: near(S.top, 0, -6), x5: near(S.top, 9, -15) }, ball: "1", moves: [{ kind: "screen", who: "5" }] },
      { cap: "The guard dribbles off the screen. His defender gets stuck behind the big.", at: { 1: [66, 42], 5: near(S.top, 8, -6), x1: near(S.top, 1, -2), x5: [60, 34] }, ball: "1", moves: [{ kind: "dribble", who: "1" }] },
      { cap: "The big rolls to the rim. Two defenders were busy with the guard, so nobody is on him.", at: { 1: [68, 40], 5: [52, 18], x1: [60, 46], x5: [62, 31] }, ball: "1", moves: [{ kind: "cut", who: "5" }] },
      { cap: "Bounce pass to the rolling big for a layup or dunk.", at: { 1: [68, 40], 5: [50, 14], x1: [61, 45], x5: [60, 27] }, ball: "5", moves: [{ kind: "pass", who: "1", to: "5" }] },
    ],
  },

  pop: {
    id: "pop",
    title: "Pick-and-pop",
    actors: [o("1"), o("4"), d("1"), d("4")],
    steps: [
      { cap: "Same start: guard with the ball, a big coming to screen.", at: { 1: S.top, 4: S.le, x1: near(S.top, 0, -6), x4: near(S.le, 2, -6) }, ball: "1" },
      { cap: "The big screens the guard's defender.", at: { 1: S.top, 4: near(S.top, -8, -6), x1: near(S.top, 0, -6), x4: near(S.top, -9, -15) }, ball: "1", moves: [{ kind: "screen", who: "4" }] },
      { cap: "The guard drives right. The big's defender steps up to stop him.", at: { 1: [64, 42], 4: near(S.top, -8, -6), x1: near(S.top, -1, -2), x4: [56, 35] }, ball: "1", moves: [{ kind: "dribble", who: "1" }] },
      { cap: "Instead of rolling, the big 'pops' out behind the three-point line, wide open.", at: { 1: [62, 40], 4: [26, 62], x1: [58, 46], x4: [52, 38] }, ball: "1", moves: [{ kind: "cut", who: "4" }] },
      { cap: "Kick-out pass for an open three. This is why modern bigs learn to shoot.", at: { 1: [62, 40], 4: [26, 62], x1: [58, 46], x4: [40, 46] }, ball: "4", moves: [{ kind: "pass", who: "1", to: "4" }] },
    ],
  },

  giveAndGo: {
    id: "giveAndGo",
    title: "Give-and-go",
    actors: [o("1"), o("2"), d("1"), d("2")],
    steps: [
      { cap: "Guard (1) up top, wing (2) on the right.", at: { 1: S.top, 2: S.rw, x1: near(S.top, 0, -6), x2: near(S.rw, -4, -5) }, ball: "1" },
      { cap: "Give: 1 passes to the wing. His defender relaxes and turns to watch the ball.", at: { 1: S.top, 2: S.rw, x1: near(S.top, 6, -4), x2: near(S.rw, -4, -5) }, ball: "2", moves: [{ kind: "pass", who: "1", to: "2" }] },
      { cap: "Go: 1 cuts hard to the basket right past his defender.", at: { 1: [54, 18], 2: S.rw, x1: [58, 40], x2: near(S.rw, -4, -5) }, ball: "2", moves: [{ kind: "cut", who: "1" }] },
      { cap: "The wing passes it right back for an easy layup.", at: { 1: S.rim, 2: S.rw, x1: [56, 30], x2: near(S.rw, -4, -5) }, ball: "1", moves: [{ kind: "pass", who: "2", to: "1" }] },
    ],
  },

  backdoor: {
    id: "backdoor",
    title: "Backdoor cut",
    actors: [o("1"), o("3"), d("3")],
    steps: [
      { cap: "The wing (3) wants the ball, but his defender is 'denying': standing in the passing lane.", at: { 1: S.top, 3: S.lw, x3: [24, 50] }, ball: "1" },
      { cap: "3 takes a step up as if he's coming to get it. The defender follows him higher.", at: { 1: S.top, 3: [22, 54], x3: [28, 58] }, ball: "1", moves: [{ kind: "cut", who: "3" }] },
      { cap: "Then 3 plants and cuts 'backdoor', behind the defender, straight to the rim.", at: { 1: S.top, 3: [44, 16], x3: [30, 52] }, ball: "1", moves: [{ kind: "cut", who: "3" }] },
      { cap: "Bounce pass to the cutter. Over-eager defenders get punished.", at: { 1: S.top, 3: S.rim, x3: [34, 40] }, ball: "3", moves: [{ kind: "pass", who: "1", to: "3" }] },
    ],
  },

  curl: {
    id: "curl",
    title: "Down screen and curl",
    actors: [o("1"), o("2"), o("5"), d("2")],
    steps: [
      { cap: "The shooter (2) starts near the basket. His defender is glued to him.", at: { 1: S.rw, 2: S.lb, 5: S.le, x2: near(S.lb, 5, 4) }, ball: "1" },
      { cap: "The big (5) comes down and screens the shooter's defender. That's a down screen.", at: { 1: S.rw, 2: S.lb, 5: [37, 25], x2: near(S.lb, 5, 5) }, ball: "1", moves: [{ kind: "screen", who: "5" }] },
      { cap: "The defender chases from behind, so the shooter curls tight around the screen toward the middle.", at: { 1: S.rw, 2: [48, 34], 5: [37, 25], x2: [40, 30] }, ball: "1", moves: [{ kind: "cut", who: "2" }] },
      { cap: "Pass on the move: he can shoot or drive. If the defender cuts under instead, he'd pop out for a jumper.", at: { 1: S.rw, 2: [52, 30], 5: [37, 25], x2: [45, 31] }, ball: "2", moves: [{ kind: "pass", who: "1", to: "2" }] },
    ],
  },

  dho: {
    id: "dho",
    title: "Dribble handoff",
    actors: [o("2"), o("5"), d("2"), d("5")],
    steps: [
      { cap: "The big (5) has the ball at the top. The guard (2) is on the wing.", at: { 5: S.top, 2: S.lw, x5: near(S.top, 0, -6), x2: near(S.lw, 4, -4) }, ball: "5" },
      { cap: "The big dribbles toward the guard while the guard runs at him.", at: { 5: [36, 56], 2: [30, 52], x5: [38, 48], x2: [30, 46] }, ball: "5", moves: [{ kind: "dribble", who: "5" }, { kind: "cut", who: "2" }] },
      { cap: "Handoff: the big hands the ball over and his body becomes a screen.", at: { 5: [36, 56], 2: [42, 54], x5: [40, 48], x2: [34, 50] }, ball: "2", moves: [{ kind: "pass", who: "5", to: "2" }] },
      { cap: "The guard turns the corner downhill. It works like a pick-and-roll that starts with a pass.", at: { 5: [32, 40], 2: [56, 26], x5: [44, 40], x2: [42, 48] }, ball: "2", moves: [{ kind: "dribble", who: "2" }, { kind: "cut", who: "5" }] },
    ],
  },

  coverage: {
    id: "coverage",
    title: "Defending the pick-and-roll",
    actors: [o("1"), o("5"), d("1"), d("5")],
    steps: [
      { cap: "The screen is set. The defense must decide how the two defenders handle it.", at: { 1: S.top, 5: near(S.top, 8, -6), x1: near(S.top, 0, -6), x5: near(S.top, 9, -15) }, ball: "1" },
      { cap: "DROP: the big's defender sinks back toward the rim to wall off the lob and layup, giving up a pull-up jumper.", at: { 1: [62, 44], 5: near(S.top, 8, -6), x1: near(S.top, 1, -1), x5: [56, 26] }, ball: "1", moves: [{ kind: "dribble", who: "1" }] },
      { cap: "SWITCH: the two defenders swap men. Nobody is left open, but now a big may guard a quick guard.", at: { 1: [62, 44], 5: [52, 20], x1: [54, 26], x5: [62, 38] }, ball: "1", moves: [{ kind: "cut", who: "5" }] },
      { cap: "BLITZ (trap): both defenders jump the ball handler to force the ball out of his hands. Someone has to rotate to the roller.", at: { 1: [62, 46], 5: [52, 20], x1: [58, 50], x5: [66, 42] }, ball: "1" },
    ],
  },

  zone23: {
    id: "zone23",
    title: "2-3 zone",
    actors: [d("1"), d("2"), d("3"), d("4"), d("5")],
    steps: [
      { cap: "In a zone, each defender guards an area instead of a person. A 2-3 has two up top and three across the back.", at: { x1: [38, 42], x2: [62, 42], x3: [20, 20], x4: [50, 16], x5: [80, 20] }, ball: null },
      { cap: "Ball goes to the wing: the whole zone slides together toward it.", at: { x1: [34, 40], x2: [72, 40], x3: [30, 20], x4: [56, 16], x5: [86, 24] }, ball: null },
      { cap: "Weak spots: the high post (free-throw line), short corners and open threes when the zone is slow to slide.", at: { x1: [34, 40], x2: [72, 40], x3: [30, 20], x4: [56, 16], x5: [86, 24] }, ball: null },
    ],
  },

  horns: {
    id: "horns",
    title: "Horns set",
    actors: FIVE,
    steps: [
      { cap: "Horns: two bigs at the elbows (the 'horns'), shooters in both corners, guard up top.", at: { 1: S.top, 2: S.lc, 3: S.rc, 4: S.le, 5: S.re }, ball: "1" },
      { cap: "The guard can use either big's screen, so the defense can't load up on one side.", at: { 1: [50, 58], 2: S.lc, 3: S.rc, 4: [44, 52], 5: [56, 52] }, ball: "1", moves: [{ kind: "screen", who: "4" }, { kind: "screen", who: "5" }] },
      { cap: "He goes right: one big rolls to the rim, the other pops to the top for a three.", at: { 1: [70, 40], 2: S.lc, 3: S.rc, 4: [40, 62], 5: [56, 18] }, ball: "1", moves: [{ kind: "dribble", who: "1" }, { kind: "cut", who: "5" }, { kind: "cut", who: "4" }] },
      { cap: "Every option is spaced out: lob, kick to the popper, or kick to a corner shooter.", at: { 1: [70, 40], 2: S.lc, 3: S.rc, 4: [40, 62], 5: [54, 16] }, ball: "5", moves: [{ kind: "pass", who: "1", to: "5" }] },
    ],
  },

  fastbreak: {
    id: "fastbreak",
    title: "Fast break",
    actors: [o("1"), o("2"), o("3"), d("1")],
    steps: [
      { cap: "After a steal or rebound, the offense sprints before the defense sets up.", at: { 1: [50, 92], 2: [12, 90], 3: [88, 90], x1: [50, 40] }, ball: "1" },
      { cap: "Fill the lanes: ball in the middle, runners wide on both sides.", at: { 1: [50, 62], 2: [12, 40], 3: [88, 40], x1: [50, 34] }, ball: "1", moves: [{ kind: "dribble", who: "1" }, { kind: "cut", who: "2" }, { kind: "cut", who: "3" }] },
      { cap: "3-on-1: the lone defender has to pick someone. The guard waits for him to commit.", at: { 1: [50, 46], 2: [20, 20], 3: [80, 20], x1: [46, 32] }, ball: "1", moves: [{ kind: "dribble", who: "1" }, { kind: "cut", who: "2" }, { kind: "cut", who: "3" }] },
      { cap: "He stepped toward the ball, so the pass goes to the open runner for a layup.", at: { 1: [50, 46], 2: [20, 20], 3: [58, 14], x1: [48, 36] }, ball: "3", moves: [{ kind: "pass", who: "1", to: "3" }, { kind: "cut", who: "3" }] },
    ],
  },
};
