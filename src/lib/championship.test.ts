import { describe, expect, it } from 'vitest';
import {
  clinchedAt, isTitleSettled, maxRoundPoints, pointsStillAvailable, type ScoredRound,
} from './championship';

describe('pointsStillAvailable', () => {
  it('counts a win and a sprint win, and nothing else', () => {
    expect(pointsStillAvailable({ grandsPrix: 4, sprints: 2 })).toBe(4 * 25 + 2 * 8);
    expect(pointsStillAvailable({ grandsPrix: 0, sprints: 0 })).toBe(0);
  });
});

describe('isTitleSettled', () => {
  it('is not settled while the gap is reachable', () => {
    // Two rounds left, one with a sprint: 58 points on the table.
    const remaining = { grandsPrix: 2, sprints: 1 };
    expect(isTitleSettled(57, remaining)).toBe(false);
    expect(isTitleSettled(59, remaining)).toBe(true);
  });

  it('treats an exactly-equal gap as still live, because a tie is not a win', () => {
    // The challenger can draw level, and the standings break a tie by
    // countback rather than by leaving the leader in front.
    expect(isTitleSettled(25, { grandsPrix: 1, sprints: 0 })).toBe(false);
  });

  it('settles once nothing is left to score', () => {
    expect(isTitleSettled(1, { grandsPrix: 0, sprints: 0 })).toBe(true);
    // A dead heat at the end of the season is still not "settled" by points.
    expect(isTitleSettled(0, { grandsPrix: 0, sprints: 0 })).toBe(false);
  });
});

const round = (type: ScoredRound['type'], points: Record<string, number> | null): ScoredRound => ({
  type,
  completed: points !== null,
  points: new Map(Object.entries(points ?? {})),
});
const drivers2026 = (r: ScoredRound) => maxRoundPoints('DRIVERS', r.type, 2026);

describe('maxRoundPoints', () => {
  it('pays a win to a driver and a 1–2 to a constructor', () => {
    expect(maxRoundPoints('DRIVERS', 'GRAND_PRIX', 2026)).toBe(25);
    expect(maxRoundPoints('CONSTRUCTORS', 'GRAND_PRIX', 2026)).toBe(43);
    expect(maxRoundPoints('DRIVERS', 'SPRINT', 2026)).toBe(8);
    expect(maxRoundPoints('CONSTRUCTORS', 'SPRINT', 2026)).toBe(15);
  });

  it('adds the fastest-lap point for 2019–2024 grands prix only', () => {
    expect(maxRoundPoints('DRIVERS', 'GRAND_PRIX', 2021)).toBe(26);
    expect(maxRoundPoints('CONSTRUCTORS', 'GRAND_PRIX', 2024)).toBe(44);
    expect(maxRoundPoints('DRIVERS', 'GRAND_PRIX', 2018)).toBe(25);
    expect(maxRoundPoints('DRIVERS', 'SPRINT', 2022)).toBe(8);
  });
});

describe('clinchedAt', () => {
  it('finds the first round after which the leader cannot be caught', () => {
    const rounds = [
      round('GRAND_PRIX', { A: 25, B: 0 }),
      round('GRAND_PRIX', { A: 25, B: 0 }), // 50 clear, 50 left: not yet
      round('GRAND_PRIX', { A: 25, B: 0 }), // 75 clear, 25 left: decided
      round('GRAND_PRIX', null),
    ];
    expect(clinchedAt(rounds, drivers2026)).toEqual({ index: 2, leader: 'A', points: 75, gap: 75, grandsPrixLeft: 1 });
  });

  it('does not call a lead exactly equal to what is left', () => {
    const rounds = [round('GRAND_PRIX', { A: 25, B: 0 }), round('GRAND_PRIX', null)];
    expect(clinchedAt(rounds, drivers2026)).toBeNull();
  });

  it('counts a sprint still to run as points still available', () => {
    const rounds = [round('GRAND_PRIX', { A: 30, B: 0 }), round('SPRINT', null), round('GRAND_PRIX', null)];
    // 30 clear, 8 + 25 = 33 left.
    expect(clinchedAt(rounds, drivers2026)).toBeNull();
  });

  it('stops at the first round not yet run', () => {
    const rounds = [round('GRAND_PRIX', { A: 25, B: 18 }), round('GRAND_PRIX', null)];
    expect(clinchedAt(rounds, drivers2026)).toBeNull();
  });

  it('decides a season-long dead heat by nobody, and a final-round lead by the leader', () => {
    expect(clinchedAt([round('GRAND_PRIX', { A: 25, B: 25 })], drivers2026)).toBeNull();
    expect(clinchedAt([round('GRAND_PRIX', { A: 25, B: 18 })], drivers2026))
      .toMatchObject({ index: 0, leader: 'A', grandsPrixLeft: 0 });
  });
});
