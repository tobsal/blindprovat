"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import type { FormState } from "@/api/form-state";
import { saveRatingAction, type RatingField } from "@/api/participant-actions";
import { FormError } from "@/app/_components/form-error";
import { keepInputOnFailure } from "@/app/_components/keep-input-on-failure";
import { tasteClockLabels } from "@/app/_components/taste-clock-labels";
import { TextArea } from "@/app/_components/text-area";
import { TextField } from "@/app/_components/text-field";
import { useToast } from "@/app/_components/toast";
import { useFocusOnChange } from "@/app/_components/use-focus-on-change";
import {
  APPEARANCE_TAGS,
  hasUnsavedRatingChanges,
  keepTasteClocksForWineType,
  MAX_TAGS,
  NOTE_MAX,
  RATING_TAG_GROUPS,
  SCORE_MAX,
  SCORE_MIN,
  TASTE_CLOCK_MAX,
  TASTE_CLOCK_MIN,
  TASTE_CLOCKS,
  tasteClocksForWineType,
  type AppearanceTag,
  type RatingDraft,
  type RatingTag,
  type RatingTagGroup,
  type TasteClock,
  type TasteClockValues,
} from "@/domain/rating";
import type { WineType } from "@/domain/wine";
import {
  appearanceTagLabels,
  ratingTagGroupLabels,
  ratingTagLabels,
} from "../../rating-tag-labels";
import { CheckIcon } from "./check-icon";
import { TagSection } from "./tag-section";
import { WineNavigation } from "./wine-navigation";

const initialState: FormState<RatingField> = {};
const scores = Array.from(
  { length: SCORE_MAX - SCORE_MIN + 1 },
  (_, index) => SCORE_MIN + index,
);
const clockValues = Array.from(
  { length: TASTE_CLOCK_MAX - TASTE_CLOCK_MIN + 1 },
  (_, index) => TASTE_CLOCK_MIN + index,
);
const ratingTagGroups = (
  Object.keys(RATING_TAG_GROUPS) as RatingTagGroup[]
).map((group) => ({
  heading: ratingTagGroupLabels[group],
  tags: RATING_TAG_GROUPS[group],
}));
const noClocks: TasteClockValues = {
  sweetness: null,
  body: null,
  astringency: null,
  acidity: null,
};
const emptyDraft: RatingDraft = {
  ...noClocks,
  score: null,
  note: null,
  tags: [],
  appearance: [],
  guess: null,
};

// Det som skickades vid en sparning, som det nya sparade betyget.
function draftFromFormData(formData: FormData): RatingDraft {
  const text = (field: string) => String(formData.get(field) ?? "");
  const number = (field: string) =>
    text(field) === "" ? null : Number(text(field));
  const clocks = { ...noClocks };
  for (const clock of TASTE_CLOCKS) clocks[clock] = number(clock);
  return {
    ...clocks,
    score: number("score"),
    note: text("note"),
    // Fälten fylls av formuläret självt med giltiga taggar.
    tags: formData.getAll("tags") as RatingTag[],
    appearance: formData.getAll("appearance") as AppearanceTag[],
    guess: text("guess"),
  };
}

type Props = {
  blindNumber: number;
  isOpen: boolean;
  type: WineType | null;
  initial:
    | ({
        score: number | null;
        note: string | null;
        tags: RatingTag[];
        appearance: AppearanceTag[];
        guess: string | null;
      } & TasteClockValues)
    | null;
  previousBlindNumber: number | null;
  nextBlindNumber: number | null;
};

const selectedButtonClass =
  "border-primary bg-primary text-on-primary hover:not-disabled:bg-primary-hover active:not-disabled:bg-primary-pressed";
const unselectedButtonClass =
  "border-outline text-on-surface hover:not-disabled:bg-surface-high active:not-disabled:bg-surface-highest";

// En smakklocka som tolv knappar i två rader. Ett tryck till på det valda
// värdet tar bort valet, eftersom klockorna är frivilliga.
function TasteClockScale({
  clock,
  value,
  onChange,
  error,
  firstButtonRef,
}: {
  clock: TasteClock;
  value: number | null;
  onChange: (value: number | null) => void;
  error?: string;
  firstButtonRef?: React.Ref<HTMLButtonElement>;
}) {
  const { name, low, high } = tasteClockLabels[clock];
  const headingId = `clock-${clock}-heading`;
  const scaleId = `clock-${clock}-scale`;
  const errorId = `clock-${clock}-error`;
  return (
    <div
      role="group"
      aria-labelledby={headingId}
      aria-describedby={[scaleId, error && errorId].filter(Boolean).join(" ")}
      className="flex flex-col gap-2"
    >
      <h3 id={headingId} className="font-medium">
        {name}
      </h3>
      <p
        id={scaleId}
        className="flex justify-between text-sm text-on-surface-variant"
      >
        <span>
          {TASTE_CLOCK_MIN} = {low}
        </span>
        <span>
          {TASTE_CLOCK_MAX} = {high}
        </span>
      </p>
      <div className="grid grid-cols-6 gap-2">
        {clockValues.map((option, index) => {
          const selected = value === option;
          return (
            <button
              key={option}
              ref={index === 0 ? firstButtonRef : undefined}
              type="button"
              aria-pressed={selected}
              aria-label={`${option} av ${TASTE_CLOCK_MAX}`}
              onClick={() => onChange(selected ? null : option)}
              className={`flex min-h-11 items-center justify-center rounded-lg border font-medium transition-colors motion-reduce:transition-none ${
                selected ? selectedButtonClass : unselectedButtonClass
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-on-surface-variant">
        {value === null
          ? "Inget valt."
          : `Du har valt ${value} av ${TASTE_CLOCK_MAX}.`}
      </p>
      {error && (
        <p id={errorId} className="text-error">
          <strong>Fel:</strong> {error}
        </p>
      )}
    </div>
  );
}

export function RatingForm({
  blindNumber,
  isOpen,
  type,
  initial,
  previousBlindNumber,
  nextBlindNumber,
}: Props) {
  const [score, setScore] = useState<number | null>(initial?.score ?? null);
  const [clocks, setClocks] = useState<TasteClockValues>(() =>
    initial
      ? {
          sweetness: initial.sweetness,
          body: initial.body,
          astringency: initial.astringency,
          acidity: initial.acidity,
        }
      : noClocks,
  );
  const [tags, setTags] = useState<RatingTag[]>(initial?.tags ?? []);
  const [appearance, setAppearance] = useState<AppearanceTag[]>(
    initial?.appearance ?? [],
  );
  const [guess, setGuess] = useState(initial?.guess ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [saved, setSaved] = useState<RatingDraft>(initial ?? emptyDraft);
  const visibleClocks = tasteClocksForWineType(type);
  // Klockor som inte visas sparas inte och räknas därför inte som ändringar.
  const hasUnsavedChanges = hasUnsavedRatingChanges(
    { ...saved, ...keepTasteClocksForWineType(saved, type) },
    {
      ...keepTasteClocksForWineType(clocks, type),
      score,
      note,
      tags,
      appearance,
      guess,
    },
  );
  // Har vinet varit öppet medan formuläret visats ska det ligga kvar, låst, när
  // vinet stängs. Annars skulle det som skrivits försvinna.
  const [seenOpen, setSeenOpen] = useState(isOpen);

  // Justeras under rendering i stället för i en effekt, så att det inte blir en
  // extra rendering efteråt.
  if (isOpen && !seenOpen) setSeenOpen(true);

  const showToast = useToast();
  const action = useMemo(() => {
    const save = keepInputOnFailure(
      saveRatingAction.bind(null, String(blindNumber)),
      ["note", "guess"],
    );
    return async (...[previous, formData]: Parameters<typeof save>) => {
      const result = await save(previous, formData);
      // Bara en lyckad sparning har ett meddelande. Det som ändrats medan
      // sparningen pågick räknas fortfarande som osparat.
      if (result.message) {
        setSaved(draftFromFormData(formData));
        // Visas här och inte i en effekt. Next döljer sidan vid navigering i
        // stället för att avmontera den, och kör om effekterna när den visas
        // igen. Då skulle en gammal bekräftelse visas en gång till.
        showToast(result.message);
      }
      return result;
    };
  }, [blindNumber, showToast]);
  const [state, formAction, isPending] = useActionState(action, initialState);

  const firstScoreButton = useRef<HTMLButtonElement>(null);
  const firstClockButtons = useRef<
    Partial<Record<TasteClock, HTMLButtonElement | null>>
  >({});
  const guessInput = useRef<HTMLInputElement>(null);
  const noteInput = useRef<HTMLTextAreaElement>(null);

  // Vid fel hamnar fokus på första felaktiga fältet.
  useFocusOnChange(state, () => {
    const invalidClock = visibleClocks.find(
      (clock) => state.fieldErrors?.[clock],
    );
    if (state.fieldErrors?.score) firstScoreButton.current?.focus();
    else if (invalidClock) firstClockButtons.current[invalidClock]?.focus();
    else if (state.fieldErrors?.guess) guessInput.current?.focus();
    else if (state.fieldErrors?.note) noteInput.current?.focus();
  });

  const navigation = (
    <WineNavigation
      previousBlindNumber={previousBlindNumber}
      nextBlindNumber={nextBlindNumber}
      hasUnsavedChanges={hasUnsavedChanges}
    />
  );

  if (!isOpen && !seenOpen && !initial) {
    return (
      <>
        <p>
          Vin {blindNumber} är inte öppet för betyg ännu. Sidan uppdateras när
          värden öppnar vinet.
        </p>
        {navigation}
      </>
    );
  }

  const scoreError = state.fieldErrors?.score?.[0];

  return (
    <>
      <form action={formAction} noValidate className="flex flex-col gap-6">
        {/* Felrutan annonseras med role="alert" när vinet stängs medan
            deltagaren skriver. Det som skrivits finns kvar. */}
        {!isOpen && (
          <FormError>
            Vinet har stängts för betyg. Det du skrivit finns kvar här men går
            inte längre att spara.
          </FormError>
        )}
        {state.formError && <FormError>{state.formError}</FormError>}

        <fieldset disabled={!isOpen} className="flex min-w-0 flex-col gap-6">
          <input type="hidden" name="score" value={score ?? ""} />
          {visibleClocks.map((clock) => (
            <input
              key={clock}
              type="hidden"
              name={clock}
              value={clocks[clock] ?? ""}
            />
          ))}
          <div
            role="group"
            aria-labelledby="score-heading"
            aria-describedby={scoreError ? "score-error" : undefined}
            className="flex flex-col gap-2"
          >
            <h2 id="score-heading" className="font-medium">
              Poäng
            </h2>
            <div className="grid grid-cols-5 gap-2">
              {scores.map((value, index) => {
                const selected = score === value;
                return (
                  <button
                    key={value}
                    ref={index === 0 ? firstScoreButton : undefined}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`${value} av ${SCORE_MAX}`}
                    onClick={() => setScore(value)}
                    className={`flex min-h-12 items-center justify-center gap-1 rounded-full border font-medium transition-colors motion-reduce:transition-none ${
                      selected
                        ? "border-primary bg-primary text-on-primary hover:not-disabled:bg-primary-hover active:not-disabled:bg-primary-pressed"
                        : "border-outline text-on-surface hover:not-disabled:bg-surface-high active:not-disabled:bg-surface-highest"
                    }`}
                  >
                    {selected && <CheckIcon />}
                    {value}
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-on-surface-variant">
              {score === null
                ? "Välj ett betyg."
                : `Du har valt ${score} av ${SCORE_MAX}.`}
            </p>
            {scoreError && (
              <p id="score-error" className="text-error">
                <strong>Fel:</strong> {scoreError}
              </p>
            )}
          </div>

          <section
            aria-labelledby="clocks-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <h2 id="clocks-heading" className="font-medium">
                Smakklockor (valfritt)
              </h2>
              <p className="text-sm text-on-surface-variant">
                Som på Systembolaget. Tryck på det valda värdet igen för att ta
                bort det.
              </p>
            </div>
            {visibleClocks.map((clock) => (
              <TasteClockScale
                key={clock}
                clock={clock}
                value={clocks[clock]}
                onChange={(value) =>
                  setClocks((current) => ({ ...current, [clock]: value }))
                }
                error={state.fieldErrors?.[clock]?.[0]}
                firstButtonRef={(button) => {
                  firstClockButtons.current[clock] = button;
                }}
              />
            ))}
          </section>

          <TagSection
            name="appearance"
            heading="Utseende (valfritt)"
            hint="Välj så många du vill. Ung färgton drar åt blått eller grönt, mogen åt tegel eller guld."
            groups={[{ heading: null, tags: APPEARANCE_TAGS }]}
            labels={appearanceTagLabels}
            selected={appearance}
            onChange={setAppearance}
            error={state.fieldErrors?.appearance?.[0]}
          />
          <TagSection
            name="tags"
            heading="Doft och smak (valfritt)"
            hint={`Välj högst ${MAX_TAGS}.`}
            groups={ratingTagGroups}
            labels={ratingTagLabels}
            selected={tags}
            onChange={setTags}
            maxSelected={MAX_TAGS}
            error={state.fieldErrors?.tags?.[0]}
          />

          <TextField
            ref={guessInput}
            id="rating-guess"
            name="guess"
            label="Gissning (valfritt)"
            hint="Druva, land eller årgång."
            value={guess}
            onChange={setGuess}
            error={state.fieldErrors?.guess?.[0]}
          />
          <TextArea
            ref={noteInput}
            id="rating-note"
            name="note"
            label="Anteckning (valfritt)"
            hint={`Högst ${NOTE_MAX} tecken.`}
            maxLength={NOTE_MAX}
            value={note}
            onChange={setNote}
            error={state.fieldErrors?.note?.[0]}
          />
        </fieldset>

        {/* Klistrad längst ner så att knappen nås med en hand utan att skrolla
            förbi klockor och taggar. Klassen ger sidan scroll-padding-bottom i
            globals.css, så att raden inte skymmer fokuserade fält (WCAG 2.4.11). */}
        <div className="sticky-actions sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t border-outline-variant bg-surface px-4 py-3">
          <div className="text-sm">
            <p>
              {score === null ? (
                "Inget betyg valt"
              ) : (
                <>
                  Ditt betyg:{" "}
                  <strong>
                    {score} av {SCORE_MAX}
                  </strong>
                </>
              )}
            </p>
            {/* Finns alltid, så att texten annonseras när den dyker upp. */}
            <p role="status" className="font-medium">
              {hasUnsavedChanges && "Ändringar inte sparade"}
            </p>
          </div>
          <button
            type="submit"
            disabled={!isOpen || isPending}
            className="btn-primary shrink-0 disabled:opacity-70"
          >
            {isPending ? "Sparar …" : "Spara betyg"}
          </button>
        </div>
      </form>
      {navigation}
    </>
  );
}
