import type {
  ResultsParticipant,
  ResultsView,
  ResultsWine,
} from "@/api/tasting-results";
import Link from "next/link";
import { SCORE_MAX, TASTE_CLOCK_MAX, TASTE_CLOCKS } from "@/domain/rating";
import { SystembolagetLink } from "./systembolaget-link";
import { tasteClockLabels } from "./taste-clock-labels";

const numberFormat = new Intl.NumberFormat("sv-SE", {
  maximumFractionDigits: 1,
});

export function describeWine({
  details,
}: Pick<ResultsWine, "details">): string {
  return [details.region, details.country, details.vintage ?? "Årgångslöst"]
    .filter(Boolean)
    .join(", ");
}

// Bara klockor som någon har fyllt i visas.
function describeTasteClocks({ tasteClocks }: ResultsWine): string | null {
  const parts = TASTE_CLOCKS.flatMap((clock) => {
    const average = tasteClocks[clock];
    return average === null
      ? []
      : [`${tasteClockLabels[clock].name} ${numberFormat.format(average)}`];
  });
  return parts.length > 0
    ? `Smakklockor (snitt av ${TASTE_CLOCK_MAX}): ${parts.join(" · ")}`
    : null;
}

function WineRow({ wine, href }: { wine: ResultsWine; href?: string }) {
  const { rating } = wine;
  const tasteClocks = describeTasteClocks(wine);
  return (
    <li
      className={`px-4 py-3 ${href ? "relative hover:bg-surface-high active:bg-surface-highest" : ""}`}
    >
      <p className="text-sm text-on-surface-variant">
        {rating ? `Plats ${rating.rank}` : "Ingen placering"} · Vin{" "}
        {wine.blindNumber}
      </p>
      <p className="text-base font-medium">
        {href ? (
          // after-elementet gör hela raden klickbar utan att länkar nästlas.
          <Link href={href} className="underline after:absolute after:inset-0">
            {wine.details.name}
          </Link>
        ) : (
          wine.details.name
        )}
      </p>
      <p className="text-sm text-on-surface-variant">{describeWine(wine)}</p>
      {wine.details.articleNumber && (
        <p className="relative w-fit text-sm">
          <SystembolagetLink articleNumber={wine.details.articleNumber} />
        </p>
      )}
      <p className="mt-1 text-sm">
        {rating
          ? `Snitt ${numberFormat.format(rating.average)} av ${SCORE_MAX} · lägst ${rating.lowest} · högst ${rating.highest} · ${rating.count} betyg`
          : "Inga betyg"}
      </p>
      {tasteClocks && <p className="mt-1 text-sm">{tasteClocks}</p>}
      {wine.ownScore !== null && (
        <p className="mt-1 text-sm font-medium">
          Ditt betyg: {wine.ownScore} av {SCORE_MAX}
        </p>
      )}
    </li>
  );
}

function ParticipantRow({ participant }: { participant: ResultsParticipant }) {
  const name = participant.isSelf
    ? `${participant.displayName} (du)`
    : participant.displayName;
  return (
    <li className="px-4 py-3">
      <p className="text-sm text-on-surface-variant">
        {participant.rank !== null
          ? `Plats ${participant.rank}`
          : "Ingen placering"}
      </p>
      <p className="text-base font-medium">{name}</p>
      <p className="text-sm">
        {participant.meanDeviation !== null
          ? `I snitt ${numberFormat.format(participant.meanDeviation)} poäng från gruppen (${participant.comparedWineCount} ${participant.comparedWineCount === 1 ? "vin" : "viner"})`
          : "För få betyg för att jämföras"}
      </p>
    </li>
  );
}

const listClass =
  "mt-2 divide-y divide-outline-variant overflow-hidden rounded-2xl bg-surface-low";

// linkOwnWines gör de viner man själv har betygsatt klickbara. Bara för
// deltagare, eftersom länken går till deltagarens vinsida.
export function TastingResults({
  results,
  linkOwnWines = false,
}: {
  results: ResultsView;
  linkOwnWines?: boolean;
}) {
  const hasRatings = results.wines.some((wine) => wine.rating !== null);
  if (!hasRatings) return <p>Inga betyg lämnades i provningen.</p>;

  return (
    <>
      <section aria-labelledby="results-wines-heading">
        <h3 id="results-wines-heading" className="text-base font-semibold">
          Vinerna
        </h3>
        <ol className={listClass}>
          {results.wines.map((wine) => (
            <WineRow
              key={wine.blindNumber}
              wine={wine}
              href={
                linkOwnWines && wine.ownScore !== null
                  ? `/tasting/wines/${wine.blindNumber}`
                  : undefined
              }
            />
          ))}
        </ol>
      </section>

      <section aria-labelledby="results-participants-heading" className="mt-6">
        <h3
          id="results-participants-heading"
          className="text-base font-semibold"
        >
          Närmast gruppen
        </h3>
        <ol className={listClass}>
          {results.participants.map((participant) => (
            <ParticipantRow
              key={participant.displayName}
              participant={participant}
            />
          ))}
        </ol>
      </section>
    </>
  );
}
