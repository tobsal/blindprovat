import type { WineType } from "./wine";

export const SCORE_MIN = 1;
export const SCORE_MAX = 10;

export const NOTE_MAX = 500;
export const GUESS_MAX = 100;

// Doft och smak, grupperade ungefär som i WSET: först druvans egna (primära),
// sedan från fat och jäst (sekundära), sist från mognad (tertiära). Struktur
// (sötma, syra, strävhet, fyllighet) bedöms med smakklockorna i stället.
export const RATING_TAG_GROUPS = {
  fruit: [
    "fruity",
    "citrus",
    "orchard_fruit",
    "stone_fruit",
    "tropical_fruit",
    "red_berries",
    "dark_berries",
  ],
  floralSpiceMineral: ["floral", "herbal", "spicy", "pepper", "mineral"],
  oakYeast: ["oaky", "vanilla", "toasted", "smoky", "bready"],
  maturity: ["dried_fruit", "nutty", "honey", "leather", "earthy"],
} as const;

export type RatingTagGroup = keyof typeof RATING_TAG_GROUPS;
export type RatingTag = (typeof RATING_TAG_GROUPS)[RatingTagGroup][number];

export const RATING_TAGS: readonly RatingTag[] =
  Object.values(RATING_TAG_GROUPS).flat();

export const MAX_TAGS = 8;

// Utseende: färgdjup, klarhet och färgton. Samma för alla vintyper.
export const APPEARANCE_TAGS = [
  "pale",
  "medium",
  "deep",
  "clear",
  "cloudy",
  "youthful",
  "mature",
] as const;

export type AppearanceTag = (typeof APPEARANCE_TAGS)[number];

// Smakklockor som Systembolagets, med samma skala.
export const TASTE_CLOCKS = [
  "sweetness",
  "body",
  "astringency",
  "acidity",
] as const;

export type TasteClock = (typeof TASTE_CLOCKS)[number];

export const TASTE_CLOCK_MIN = 1;
export const TASTE_CLOCK_MAX = 12;

// null betyder att deltagaren inte har angett något.
export type TasteClockValues = Record<TasteClock, number | null>;

const RED_WINE_CLOCKS = ["body", "astringency", "acidity"] as const;
const OTHER_WINE_CLOCKS = ["sweetness", "body", "acidity"] as const;

// Systembolaget visar strävhet för rött och sötma för övriga viner. Viner
// som lades till innan vintypen fanns saknar typ och får alla klockor.
export function tasteClocksForWineType(
  type: WineType | null,
): readonly TasteClock[] {
  if (type === null) return TASTE_CLOCKS;
  return type === "red" ? RED_WINE_CLOCKS : OTHER_WINE_CLOCKS;
}

// Klockor som inte hör till vintypen nollställs.
export function keepTasteClocksForWineType(
  values: TasteClockValues,
  type: WineType | null,
): TasteClockValues {
  const clocks = tasteClocksForWineType(type);
  return {
    sweetness: clocks.includes("sweetness") ? values.sweetness : null,
    body: clocks.includes("body") ? values.body : null,
    astringency: clocks.includes("astringency") ? values.astringency : null,
    acidity: clocks.includes("acidity") ? values.acidity : null,
  };
}

// Det deltagaren kan ändra i ett betyg. Tom text och null betyder inget värde.
export type RatingDraft = TasteClockValues & {
  score: number | null;
  note: string | null;
  tags: readonly RatingTag[];
  appearance: readonly AppearanceTag[];
  guess: string | null;
};

// Jämför texten som den sparas, utan blanksteg runt om. Radbrytningar kan
// komma tillbaka från servern som CRLF, medan textfält ger LF.
function comparableText(text: string | null): string {
  return (text ?? "").replace(/\r\n/g, "\n").trim();
}

// Ordningen spelar ingen roll. Varje tagg finns högst en gång.
function hasSameTags<Tag extends string>(
  a: readonly Tag[],
  b: readonly Tag[],
): boolean {
  return a.length === b.length && a.every((tag) => b.includes(tag));
}

// Om formuläret skiljer sig från det sparade betyget.
export function hasUnsavedRatingChanges(
  saved: RatingDraft,
  draft: RatingDraft,
): boolean {
  return (
    saved.score !== draft.score ||
    TASTE_CLOCKS.some((clock) => saved[clock] !== draft[clock]) ||
    !hasSameTags(saved.tags, draft.tags) ||
    !hasSameTags(saved.appearance, draft.appearance) ||
    comparableText(saved.note) !== comparableText(draft.note) ||
    comparableText(saved.guess) !== comparableText(draft.guess)
  );
}
