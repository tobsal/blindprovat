"use client";

import { startTransition, useActionState, useOptimistic } from "react";
import { FormError } from "@/app/_components/form-error";
import { keepInputOnFailure } from "@/app/_components/keep-input-on-failure";
import { useToast } from "@/app/_components/toast";
import {
  setShowIndividualScoresAction,
  type StatusFormState,
} from "@/api/admin-tasting-actions";

const initialState: StatusFormState = {};

// Sparas direkt när rutan kryssas i eller ur. Misslyckas det går rutan
// tillbaka till det sparade värdet och felet visas.
export function ScoreVisibilityToggle({
  tastingId,
  show,
}: {
  tastingId: string;
  show: boolean;
}) {
  const showToast = useToast();
  const [checked, setChecked] = useOptimistic(show);
  const [state, formAction] = useActionState(
    keepInputOnFailure(async (_previous, formData) => {
      const result = await setShowIndividualScoresAction(
        tastingId,
        formData.has("show"),
      );
      if (result.message) showToast(result.message);
      return result;
    }, []),
    initialState,
  );

  return (
    <div className="mt-4 flex flex-col gap-2">
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5"
          checked={checked}
          onChange={(event) => {
            const next = event.target.checked;
            const formData = new FormData();
            if (next) formData.set("show", "on");
            startTransition(() => {
              setChecked(next);
              formAction(formData);
            });
          }}
        />
        Visa allas poäng för deltagarna
      </label>
      {state.formError && <FormError>{state.formError}</FormError>}
    </div>
  );
}
