import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { formatPoints } from '@/lib/championship';

/**
 * The season's champions, from the race that decided each title.
 *
 * A title is often won with rounds to spare, and from then on "who leads" is
 * the wrong question. This says who won and where, as soon as it is
 * mathematically true (lib/championship.ts), and stays until next season's
 * calendar arrives. Either card can show without the other: the two titles
 * are rarely decided at the same race.
 */

type Decided = {
  points: number;
  gap: number;
  raceSlug: string;
  raceName: string;
  grandsPrixLeft: number;
};

export type DriverChampion = Decided & {
  driver: { name: string };
  team: { name: string; color: string | null };
};

export type ConstructorChampion = Decided & {
  team: { name: string; color: string | null };
};

export function Champions({
  season,
  driver,
  constructor,
}: {
  season: number;
  driver: DriverChampion | null;
  constructor: ConstructorChampion | null;
}) {
  if (!driver && !constructor) return null;

  return (
    <section className="reveal mb-14" aria-labelledby="champions-heading">
      <h2 id="champions-heading" className="text-eyebrow font-bold uppercase text-muted">
        {season} champions
      </h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {driver ? (
          <ChampionCard
            label="Drivers' champion"
            name={driver.driver.name}
            detail={driver.team.name}
            color={driver.team.color}
            decided={driver}
          />
        ) : null}
        {constructor ? (
          <ChampionCard
            label="Constructors' champion"
            name={constructor.team.name}
            color={constructor.team.color}
            decided={constructor}
          />
        ) : null}
      </div>
    </section>
  );
}

function ChampionCard({
  label,
  name,
  detail,
  color,
  decided,
}: {
  label: string;
  name: string;
  detail?: string;
  color: string | null;
  decided: Decided;
}) {
  const left = decided.grandsPrixLeft;
  return (
    <Card flush className="flex flex-col p-7">
      <div className="flex items-center gap-3">
        <span
          className="h-12 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: color ?? 'var(--muted)' }}
          aria-hidden
        />
        <div>
          <p className="text-eyebrow font-semibold uppercase text-subtle">{label}</p>
          <p className="type-page-title mt-0.5">{name}</p>
          {detail ? <p className="text-sm text-muted">{detail}</p> : null}
        </div>
      </div>
      <p className="mt-auto pt-6 text-sm leading-6 text-muted">
        Won at{' '}
        <Link
          href={`/races/${decided.raceSlug}`}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {decided.raceName}
        </Link>
        {left > 0 ? ` with ${left} ${left === 1 ? 'round' : 'rounds'} to spare` : ' at the final round'}
        , on <span className="tabular">{formatPoints(decided.points)}</span> points,{' '}
        <span className="tabular">{formatPoints(decided.gap)}</span> clear of second.
      </p>
    </Card>
  );
}
