/**
 * Is the title still live?
 *
 * The site would be making a claim here, and a confidently wrong one is worse
 * than none — so the arithmetic is its own function with its own test rather
 * than an expression inside a component.
 *
 * Only the maximum still available is modelled: a win is 25 and a sprint win is
 * 8. The point for the fastest lap is not counted, because it was dropped for
 * 2025 onward and including it would overstate what is reachable in exactly the
 * seasons this site is about. Overstating is the safer direction anyway — it
 * says "still possible" one race longer than it truly is, rather than declaring
 * a title settled that is not.
 */

const WIN_POINTS = 25;
const SPRINT_WIN_POINTS = 8;

export type RemainingRounds = {
  grandsPrix: number;
  sprints: number;
};

export function pointsStillAvailable({ grandsPrix, sprints }: RemainingRounds): number {
  return grandsPrix * WIN_POINTS + sprints * SPRINT_WIN_POINTS;
}

/**
 * Whether the leader can still be caught.
 *
 * A gap exactly equal to the points remaining is *not* settled: the challenger
 * could draw level, and a tie is broken by countback rather than by the leader
 * keeping it. The site's standings already break ties that way.
 */
export function isTitleSettled(pointsGap: number, remaining: RemainingRounds): boolean {
  return pointsGap > pointsStillAvailable(remaining);
}

/**
 * Points as a person writes them.
 *
 * Half points exist — a shortened race pays them — so the column is a Float,
 * and a whole total should still read as a whole number rather than "25.0".
 */
export const formatPoints = (points: number) =>
  Number.isInteger(points) ? String(points) : points.toFixed(1);

/**
 * The most one round can still pay toward a title.
 *
 * A driver can win; a constructor can finish 1–2 (25 + 18, sprint 8 + 7).
 * 2019–2024 paid a point for the fastest lap at a grand prix, so those
 * seasons add one. Sprint scales changed (2021 paid 3–2–1); the current
 * maximum is used for every year, which only ever overstates what is left —
 * the safe direction, as above.
 */
export type Title = 'DRIVERS' | 'CONSTRUCTORS';
export type RoundType = 'GRAND_PRIX' | 'SPRINT';

export function maxRoundPoints(title: Title, type: RoundType, season: number): number {
  if (type === 'SPRINT') return title === 'DRIVERS' ? SPRINT_WIN_POINTS : SPRINT_WIN_POINTS + 7;
  const fastestLap = season >= 2019 && season <= 2024 ? 1 : 0;
  return (title === 'DRIVERS' ? WIN_POINTS : WIN_POINTS + 18) + fastestLap;
}

/** One scored session of the season, in date order. Cancelled ones are left out by the caller. */
export type ScoredRound = {
  type: RoundType;
  completed: boolean;
  /** Points scored in this round, by entrant id. */
  points: ReadonlyMap<string, number>;
};

export type Clinch = {
  /** Index into the rounds passed in: the round after which nobody could catch the leader. */
  index: number;
  leader: string;
  points: number;
  gap: number;
  /** Grands prix still to run after it. */
  grandsPrixLeft: number;
};

/**
 * The round that decided a title, or null while it is still open.
 *
 * Points are added round by round; after each completed one the leader's lead
 * over second is set against the most the rounds still to come could pay
 * second. Strictly greater, as in isTitleSettled: a lead exactly equal to what
 * is left could become a tie, and a tie goes to countback.
 */
export function clinchedAt(rounds: ScoredRound[], maxFor: (round: ScoredRound) => number): Clinch | null {
  const totals = new Map<string, number>();
  for (let index = 0; index < rounds.length; index++) {
    const round = rounds[index];
    if (!round.completed) return null;
    for (const [id, points] of round.points) totals.set(id, (totals.get(id) ?? 0) + points);

    const [first, second] = [...totals].sort((a, b) => b[1] - a[1]);
    if (!first) continue;
    const later = rounds.slice(index + 1);
    const available = later.reduce((sum, r) => sum + maxFor(r), 0);
    const gap = first[1] - (second?.[1] ?? 0);
    if (gap > available) {
      return {
        index,
        leader: first[0],
        points: first[1],
        gap,
        grandsPrixLeft: later.filter((r) => r.type === 'GRAND_PRIX').length,
      };
    }
  }
  return null;
}
