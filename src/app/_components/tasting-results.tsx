import type {
  ResultsParticipant,
  ResultsView,
  ResultsWine,
} from "@/api/tasting-results";
import Link from "next/link";
import {
  SCORE_MAX,
  TASTE_CLOCK_MAX,
  TASTE_CLOCKS,
  type TasteClockValues,
} from "@/domain/rating";
import { SystembolagetLink } from "./systembolaget-link";
import { tasteClockLabels } from "./taste-clock-labels";

export const numberFormat = new Intl.NumberFormat("sv-SE", {
  maximumFractionDigits: 1,
});

export function describeWine({
  details,
}: Pick<ResultsWine, "details">): string {
  return [details.region, details.country, details.vintage ?? "Årgångslöst"]
    .filter(Boolean)
    .join(", ");
}

// Bara klockor som har ett värde visas.
function describeTasteClocks(
  label: string,
  values: TasteClockValues,
): string | null {
  const parts = TASTE_CLOCKS.flatMap((clock) => {
    const value = values[clock];
    return value === null
      ? []
      : [`${tasteClockLabels[clock].name} ${numberFormat.format(value)}`];
  });
  return parts.length > 0 ? `${label}: ${parts.join(" · ")}` : null;
}

function WineRow({
  wine,
  showOwnScore,
  href,
}: {
  wine: ResultsWine;
  showOwnScore: boolean;
  href?: string;
}) {
  const { rating } = wine;
  const tasteClocks = describeTasteClocks(
    `Smakklockor (snitt av ${TASTE_CLOCK_MAX})`,
    wine.tasteClocks,
  );
  const systembolagetClocks = describeTasteClocks(
    `Enligt Systembolaget (av ${TASTE_CLOCK_MAX})`,
    wine.details,
  );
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
      <div className="my-2 text-lg font-semibold">
        {showOwnScore && (
          <p>
            Ditt betyg:{" "}
            {wine.ownScore === null
              ? "inget"
              : `${wine.ownScore} av ${SCORE_MAX}`}
          </p>
        )}
        <p>
          Gruppens snitt:{" "}
          {rating
            ? `${numberFormat.format(rating.average)} av ${SCORE_MAX}`
            : "inga betyg"}
        </p>
      </div>
      {rating && (
        <p className="text-sm text-on-surface-variant">
          Lägst {rating.lowest} · högst {rating.highest} · {rating.count} betyg
        </p>
      )}
      {tasteClocks && (
        <p className="text-sm text-on-surface-variant">{tasteClocks}</p>
      )}
      {systembolagetClocks && (
        <p className="text-sm text-on-surface-variant">{systembolagetClocks}</p>
      )}
      {wine.details.articleNumber && (
        <p className="relative w-fit text-sm">
          <SystembolagetLink articleNumber={wine.details.articleNumber} />
        </p>
      )}
    </li>
  );
}

function ParticipantRow({
  participant,
  wineNames,
}: {
  participant: ResultsParticipant;
  wineNames: ReadonlyMap<number, string>;
}) {
  const name = participant.isSelf
    ? `${participant.displayName} (du)`
    : participant.displayName;
  return (
    <li className="px-4 py-3">
      <p className="text-base font-medium">{name}</p>
      {participant.scores.length > 0 ? (
        <ul className="text-sm">
          {participant.scores.map(({ blindNumber, score }) => (
            <li key={blindNumber}>
              Vin {blindNumber} · {wineNames.get(blindNumber)}: {score} av{" "}
              {SCORE_MAX}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">Inga betyg</p>
      )}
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

  const wineNames = new Map(
    results.wines.map((wine) => [wine.blindNumber, wine.details.name]),
  );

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
              showOwnScore={results.showOwnScore}
              href={
                linkOwnWines && wine.ownScore !== null
                  ? `/tasting/wines/${wine.blindNumber}`
                  : undefined
              }
            />
          ))}
        </ol>
      </section>

      {results.participants && (
        <section
          aria-labelledby="results-participants-heading"
          className="mt-6"
        >
          <h3
            id="results-participants-heading"
            className="text-base font-semibold"
          >
            Deltagarnas betyg
          </h3>
          <ul className={listClass}>
            {results.participants.map((participant) => (
              <ParticipantRow
                key={participant.displayName}
                participant={participant}
                wineNames={wineNames}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
