import type { RepositoryError } from "@/repositories/result";

// En saknad provning och någon annans provning ger samma svar (princip 14).
export const tastingNotFoundMessage =
  "Provningen finns inte, eller så har du inte åtkomst till den.";

// Ett saknat vin och ett vin i någon annans provning ger samma svar (princip 14).
export const adminWineNotFoundMessage =
  "Vinet finns inte längre. Ladda om sidan.";

// Vid invalid_state har sidan oftast blivit inaktuell, till exempel för att
// provningen startats i en annan flik. Vad som inte gick beror på vad som
// försöktes, så anroparen anger den texten.
function invalidState(message: string): string {
  return `${message} Ladda om sidan för att se aktuell status.`;
}

export function messageForRepositoryError(
  error: RepositoryError,
  invalidStateMessage: string,
): string {
  return error === "not_found"
    ? tastingNotFoundMessage
    : invalidState(invalidStateMessage);
}

// Som ovan, för åtgärder på ett enskilt vin.
export function messageForWineError(
  error: RepositoryError,
  invalidStateMessage: string,
): string {
  return error === "not_found"
    ? adminWineNotFoundMessage
    : invalidState(invalidStateMessage);
}

// En saknad, felskriven och avslöjad provning ger samma svar vid anslutning.
export const joinNotFoundMessage =
  "Vi hittar ingen provning med den koden. Kontrollera koden eller fråga den som håller i provningen.";

export const wineNotFoundMessage = "Vinet finns inte i den här provningen.";

export const wineClosedMessage =
  "Vinet är stängt för betyg. Det du skrivit har inte sparats.";
