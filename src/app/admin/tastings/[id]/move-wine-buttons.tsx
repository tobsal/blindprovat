"use client";

import { useActionState } from "react";
import { FormError } from "@/app/_components/form-error";
import { keepInputOnFailure } from "@/app/_components/keep-input-on-failure";
import { useToast } from "@/app/_components/toast";
import {
  moveWineAction,
  type StatusFormState,
} from "@/api/admin-tasting-actions";
import type { WineMoveDirection } from "@/domain/wine";

const initialState: StatusFormState = {};

// Knapparna följer med vinet när det flyttas och behåller fokus, så att samma
// knapp går att trycka flera gånger i rad. Kvittot visas som en toast.
export function MoveWineButtons({
  wineId,
  blindNumber,
  wineCount,
}: {
  wineId: string;
  blindNumber: number;
  wineCount: number;
}) {
  const showToast = useToast();
  const [state, formAction, isPending] = useActionState(
    keepInputOnFailure(async (_previous, formData) => {
      const result = await moveWineAction(wineId, formData.get("direction"));
      if (result.message) showToast(result.message);
      return result;
    }, []),
    initialState,
  );

  return (
    <form
      action={formAction}
      aria-busy={isPending}
      className="flex flex-col gap-2"
    >
      {state.formError && <FormError>{state.formError}</FormError>}
      <div className="flex gap-2">
        <MoveButton
          direction="up"
          label={`Flytta upp Vin ${blindNumber}`}
          isAtEdge={blindNumber === 1}
        />
        <MoveButton
          direction="down"
          label={`Flytta ner Vin ${blindNumber}`}
          isAtEdge={blindNumber === wineCount}
        />
      </div>
    </form>
  );
}

// aria-disabled i stället för disabled: annars tappar knappen fokus när vinet
// når först eller sist i listan.
function MoveButton({
  direction,
  label,
  isAtEdge,
}: {
  direction: WineMoveDirection;
  label: string;
  isAtEdge: boolean;
}) {
  return (
    <button
      type="submit"
      name="direction"
      value={direction}
      aria-label={label}
      title={label}
      aria-disabled={isAtEdge}
      onClick={(event) => {
        if (isAtEdge) event.preventDefault();
      }}
      className="btn-secondary aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path
          d={
            direction === "up"
              ? "M12 19V5M5 12l7-7 7 7"
              : "M12 5v14M5 12l7 7 7-7"
          }
        />
      </svg>
    </button>
  );
}
