import Link from "next/link";
import type { ParticipantWineDetail } from "@/api/participant-wine";
import { tasteClockLabels } from "@/app/_components/taste-clock-labels";
import { describeWine } from "@/app/_components/tasting-results";
import {
  SCORE_MAX,
  TASTE_CLOCK_MAX,
  TASTE_CLOCKS,
  type TasteClock,
} from "@/domain/rating";
import { appearanceTagLabels, ratingTagLabels } from "../../rating-tag-labels";

type Props = Pick<ParticipantWineDetail, "blindNumber" | "rating"> & {
  details: NonNullable<ParticipantWineDetail["details"]>;
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-sm text-on-surface-variant">{label}</dt>
      <dd className="wrap-anywhere whitespace-pre-wrap">{value}</dd>
    </div>
  );
}

// Det egna värdet bredvid Systembolagets. Klockor där båda saknas visas inte.
function describeClock(
  clock: TasteClock,
  own: number | null,
  systembolaget: number | null,
): string[] {
  if (own === null && systembolaget === null) return [];
  const { name } = tasteClockLabels[clock];
  const ownText =
    own === null
      ? `${name}: inte angivet`
      : `${name} ${own} av ${TASTE_CLOCK_MAX}`;
  return systembolaget === null
    ? [ownText]
    : [`${ownText} (Systembolaget: ${systembolaget})`];
}

function OwnRating({ rating, details }: Pick<Props, "rating" | "details">) {
  if (!rating) return <p>Du betygsatte inte det här vinet.</p>;

  const clocks = TASTE_CLOCKS.flatMap((clock) =>
    describeClock(clock, rating[clock], details[clock]),
  );

  return (
    <dl className="divide-y divide-outline-variant overflow-hidden rounded-2xl bg-surface-low">
      <Field label="Poäng" value={`${rating.score} av ${SCORE_MAX}`} />
      {clocks.length > 0 && (
        <Field label="Smakklockor" value={clocks.join("\n")} />
      )}
      {rating.appearance.length > 0 && (
        <Field
          label="Utseende"
          value={rating.appearance
            .map((tag) => appearanceTagLabels[tag])
            .join(", ")}
        />
      )}
      {rating.tags.length > 0 && (
        <Field
          label="Doft och smak"
          value={rating.tags.map((tag) => ratingTagLabels[tag]).join(", ")}
        />
      )}
      {rating.guess && <Field label="Gissning" value={rating.guess} />}
      <Field
        label="Anteckning"
        value={rating.note || "Du skrev ingen anteckning."}
      />
    </dl>
  );
}

// Det egna betyget efter avslöjandet, tillsammans med vilket vin det var.
export function WineReview({ blindNumber, details, rating }: Props) {
  return (
    <>
      <Link
        href="/tasting"
        className="inline-flex min-h-11 items-center font-medium underline"
      >
        Tillbaka till resultatet
      </Link>
      <p className="mt-2 text-sm text-on-surface-variant">Vin {blindNumber}</p>
      <h1 className="text-2xl font-semibold wrap-anywhere">{details.name}</h1>
      <p className="text-on-surface-variant">{describeWine({ details })}</p>
      <h2 className="mt-6 mb-2 text-lg font-semibold">Ditt betyg</h2>
      <OwnRating rating={rating} details={details} />
    </>
  );
}
