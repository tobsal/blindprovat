import type { OwnWineRating } from "@/api/participant-tasting";
import type { ResultsWine } from "@/api/tasting-results";
import { tasteClockLabels } from "@/app/_components/taste-clock-labels";
import { describeWine, numberFormat } from "@/app/_components/tasting-results";
import {
  SCORE_MAX,
  TASTE_CLOCK_MAX,
  TASTE_CLOCKS,
  type TasteClockValues,
} from "@/domain/rating";
import { appearanceTagLabels, ratingTagLabels } from "./rating-tag-labels";

function describeClocks(label: string, values: TasteClockValues): string {
  const clocks = TASTE_CLOCKS.flatMap((clock) => {
    const value = values[clock];
    return value === null
      ? []
      : [`${tasteClockLabels[clock].name} ${value} av ${TASTE_CLOCK_MAX}`];
  });
  return clocks.length > 0 ? `${label}: ${clocks.join(", ")}` : "";
}

function describeOwnRating({ rating }: OwnWineRating): string[] {
  const tags = rating.tags.map((tag) => ratingTagLabels[tag]);
  const appearance = rating.appearance.map((tag) => appearanceTagLabels[tag]);
  return [
    describeClocks("Smakklockor", rating),
    appearance.length > 0 ? `Utseende: ${appearance.join(", ")}` : "",
    tags.length > 0 ? `Doft och smak: ${tags.join(", ")}` : "",
    rating.guess ? `Min gissning: ${rating.guess}` : "",
    rating.note ? `Min anteckning: ${rating.note}` : "",
  ];
}

function summarizeWine(wine: ResultsWine, own?: OwnWineRating): string {
  const { details, rating } = wine;
  const placement = rating ? `Plats ${rating.rank}` : "Ingen placering";
  const ownScore = own ? `${own.rating.score} av ${SCORE_MAX}` : "inget";
  const average = rating
    ? `${numberFormat.format(rating.average)} av ${SCORE_MAX}`
    : "inga betyg";
  return [
    `${placement} · Vin ${wine.blindNumber}: ${details.name}`,
    [details.producer, details.grape].filter(Boolean).join(", "),
    describeWine(wine),
    details.articleNumber ? `Artikelnummer ${details.articleNumber}` : "",
    describeClocks("Smakklockor enligt Systembolaget", details),
    `Mitt betyg: ${ownScore}`,
    `Gruppens snitt: ${average}`,
    ...(own ? describeOwnRating(own) : []),
  ]
    .filter(Boolean)
    .join("\n");
}

// Resultatet som ren text, för att delas eller laddas ner. Tar bara vinerna och
// inte hela ResultsView, så att andra deltagares namn och poäng aldrig kommer med.
export function buildResultSummary({
  tastingName,
  wines,
  ownRatings,
}: {
  tastingName: string;
  wines: readonly ResultsWine[];
  ownRatings: readonly OwnWineRating[];
}): string {
  const ownByWine = new Map(ownRatings.map((own) => [own.blindNumber, own]));
  return [
    `${tastingName}\nMitt resultat från Blindprovat`,
    ...wines.map((wine) =>
      summarizeWine(wine, ownByWine.get(wine.blindNumber)),
    ),
  ].join("\n\n");
}
