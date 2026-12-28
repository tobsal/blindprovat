"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { FormError } from "@/app/_components/form-error";
import { keepInputOnFailure } from "@/app/_components/keep-input-on-failure";
import { useToast } from "@/app/_components/toast";
import { addWineAction, type WineField } from "@/api/admin-tasting-actions";
import type { FormState } from "@/api/form-state";
import {
  firstInvalidWineField,
  WineFields,
  wineFieldOrder,
  type WineInputs,
} from "./wine-fields";

const initialState: FormState<WineField> = {};
const formId = "add-wine";
const headingId = `${formId}-heading`;

// Knappen fäller ut formuläret, på samma sätt som när ett vin ändras
// (edit-wine.tsx). Formuläret monteras bara när det är öppet, så att det
// alltid börjar tomt.
export function AddWine({ tastingId }: { tastingId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  function close() {
    setIsOpen(false);
    toggle.current?.focus();
  }

  return (
    <div className="mt-4 flex flex-col gap-2">
      <button
        ref={toggle}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? formId : undefined}
        onClick={() => setIsOpen(!isOpen)}
        className="btn-secondary self-start"
      >
        Lägg till vin
      </button>
      {isOpen && <AddWineForm tastingId={tastingId} onClose={close} />}
    </div>
  );
}

function AddWineForm({
  tastingId,
  onClose,
}: {
  tastingId: string;
  onClose: () => void;
}) {
  const showToast = useToast();
  const [state, formAction, isPending] = useActionState(
    keepInputOnFailure(async (previous, formData) => {
      const result = await addWineAction(tastingId, previous, formData);
      if (result.message) {
        showToast(result.message);
        onClose();
      }
      return result;
    }, wineFieldOrder),
    initialState,
  );
  const inputs = useRef<WineInputs>({});
  const hasFieldErrors = Object.keys(state.fieldErrors ?? {}).length > 0;

  // Namnfältet får fokus när formuläret öppnas, och vid fel det första
  // felaktiga fältet. Refen gör att fokus inte flyttas igen när sidan visas på
  // nytt efter navigering (se use-focus-on-change.ts). Den börjar tom, så att
  // även öppnandet räknas.
  const handledState = useRef<FormState<WineField> | null>(null);
  useEffect(() => {
    if (handledState.current === state) return;
    handledState.current = state;
    const firstInvalid = firstInvalidWineField(state);
    inputs.current[firstInvalid ?? "name"]?.focus();
  }, [state]);

  return (
    <form
      id={formId}
      action={formAction}
      noValidate
      aria-labelledby={headingId}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isPending) onClose();
      }}
      className="flex flex-col gap-4 rounded-2xl border border-outline-variant p-4"
    >
      <h3 id={headingId} className="font-semibold">
        Lägg till vin
      </h3>
      {state.formError && <FormError>{state.formError}</FormError>}
      {hasFieldErrors && <FormError>Rätta de markerade fälten.</FormError>}
      <WineFields idPrefix="wine" state={state} inputs={inputs} />
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="btn-primary disabled:opacity-70"
        >
          {isPending ? "Sparar …" : "Spara"}
        </button>
        <button
          type="button"
          onClick={() => onClose()}
          disabled={isPending}
          className="btn-secondary"
        >
          Avbryt
        </button>
      </div>
    </form>
  );
}
