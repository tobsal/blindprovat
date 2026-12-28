"use client";

import { useState, useSyncExternalStore } from "react";
import { FormError } from "@/app/_components/form-error";

// Stödet ändras inte medan sidan är öppen, så det finns inget att lyssna på.
const subscribeToNothing = () => () => {};

// Alla webbläsare har inte delningsmenyn, och den kräver https. På servern
// antas den saknas, så att knappen visas först när den fungerar.
function useCanShare(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => typeof navigator.share === "function",
    () => false,
  );
}

function downloadText(text: string) {
  // Filen inleds med BOM, annars visar vissa textvisare å, ä och ö fel.
  const file = new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "blindprovning.txt";
  document.body.append(link);
  link.click();
  link.remove();
  // Vissa webbläsare läser filen först efter klicket, så adressen får leva kvar
  // en stund.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Sparar resultatet utanför appen, eftersom det annars bara går att nå så länge
// deltagarens session finns kvar.
export function SaveResult({ title, text }: { title: string; text: string }) {
  const canShare = useCanShare();
  const [shareFailed, setShareFailed] = useState(false);

  async function share() {
    setShareFailed(false);
    try {
      await navigator.share({ title, text });
    } catch (error) {
      // AbortError betyder att deltagaren stängde delningsmenyn. Andra fel är
      // väntade (till exempel att webbläsaren nekar) och visas för deltagaren.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareFailed(true);
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {canShare && (
          <button type="button" onClick={share} className="btn-primary">
            Dela resultatet
          </button>
        )}
        <button
          type="button"
          onClick={() => downloadText(text)}
          className="btn-secondary"
        >
          Ladda ner
        </button>
      </div>
      {shareFailed && (
        <FormError>
          Resultatet kunde inte delas. Ladda ner det i stället.
        </FormError>
      )}
      <p className="text-sm text-on-surface-variant">
        Innehåller dina betyg och anteckningar och gruppens snitt, men inte
        andras namn eller poäng.
      </p>
    </div>
  );
}
