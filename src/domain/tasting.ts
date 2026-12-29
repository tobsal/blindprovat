export const TASTING_NAME_MAX = 80;

// Hur ofta admin och deltagare hämtar provningens läge (princip 8).
export const POLL_INTERVAL_MS = 4000;

// Statusen går bara framåt, i den här ordningen.
export const TASTING_STATUSES = ["draft", "live", "revealed"] as const;

export type TastingStatus = (typeof TASTING_STATUSES)[number];

export function nextTastingStatus(status: TastingStatus): TastingStatus | null {
  const index = TASTING_STATUSES.indexOf(status);
  return TASTING_STATUSES[index + 1] ?? null;
}

// En provning utan viner går inte att starta. En pågående provning kan alltid
// avslutas, och en avslöjad har inget steg kvar.
export function canAdvanceTasting(
  status: TastingStatus,
  wineCount: number,
): boolean {
  if (status === "draft") return wineCount > 0;
  return nextTastingStatus(status) !== null;
}

// Viner läggs till, ändras, flyttas och tas bort bara medan provningen förbereds.
// Då finns inga betyg, så blindnumren kan numreras om utan att något tappas.
export function canEditWines(status: TastingStatus): boolean {
  return status === "draft";
}

export function canOpenWines(status: TastingStatus): boolean {
  return status === "live";
}

export function canRateWines(status: TastingStatus): boolean {
  return status === "live";
}

// En avslöjad provning går inte att gå med i.
export function canJoinTasting(status: TastingStatus): boolean {
  return status !== "revealed";
}

// Den enda regeln som avgör när deltagare får se vinets riktiga uppgifter.
export function canRevealWineDetails(status: TastingStatus): boolean {
  return status === "revealed";
}

// Resultatet visas för admin och deltagare först när provningen är avslöjad.
export function canShowResults(status: TastingStatus): boolean {
  return status === "revealed";
}

// Om deltagarna ska få se varandras poäng går att ändra fram till
// avslöjandet, så att det som visats inte byts i efterhand.
export function canChangeScoreVisibility(status: TastingStatus): boolean {
  return status !== "revealed";
}

// 32 tecken utan de lättförväxlade 0, O, 1 och I. Med 10 tecken blir det
// 50 bitar slump, vilket inte går att gissa fram.
export const TASTING_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const TASTING_CODE_LENGTH = 10;

// Koden i två grupper, så att den går lättare att läsa upp och skriva av.
// Bindestrecket godtas när koden skrivs in.
export function groupTastingCode(code: string): string {
  const half = TASTING_CODE_LENGTH / 2;
  return `${code.slice(0, half)}-${code.slice(half)}`;
}

// Slumpen skickas in så att funktionen förblir ren. Eftersom 256 är delbart
// med 32 ger varje byte ett jämnt fördelat tecken.
export function formatTastingCode(randomBytes: Uint8Array): string {
  if (randomBytes.length < TASTING_CODE_LENGTH) {
    throw new Error(
      `formatTastingCode behöver minst ${TASTING_CODE_LENGTH} byte slump`,
    );
  }
  return Array.from(
    randomBytes.subarray(0, TASTING_CODE_LENGTH),
    (byte) => TASTING_CODE_ALPHABET[byte % TASTING_CODE_ALPHABET.length],
  ).join("");
}
