"use client";

import { useSyncExternalStore } from "react";

// Adressen ändras aldrig medan sidan visas, så det finns inget att lyssna på.
const subscribe = () => () => {};

// Startsidans adress, för den som får koden uppläst. Den läses i webbläsaren,
// på samma sätt som för länken som kopieras, och visas därför först där.
export function JoinAddress() {
  const host = useSyncExternalStore(
    subscribe,
    () => window.location.host,
    () => null,
  );
  if (host === null) return null;

  return (
    <p className="mt-2 wrap-anywhere">
      Deltagarna går till <strong>{host}</strong> och skriver in koden.
    </p>
  );
}
