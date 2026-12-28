"use client";

import { useActionState, useRef } from "react";
import { FormError } from "@/app/_components/form-error";
import { keepInputOnFailure } from "@/app/_components/keep-input-on-failure";
import { TextField } from "@/app/_components/text-field";
import { useFocusOnChange } from "@/app/_components/use-focus-on-change";
import {
  createTastingAction,
  type TastingField,
} from "@/api/admin-tasting-actions";
import type { FormState } from "@/api/form-state";

const initialState: FormState<TastingField> = {};
const safeCreateTasting = keepInputOnFailure(createTastingAction, ["name"]);

export function CreateTastingForm() {
  const [state, formAction, isPending] = useActionState(
    safeCreateTasting,
    initialState,
  );
  const nameInput = useRef<HTMLInputElement>(null);

  // Vid fel hamnar fokus på det felaktiga fältet.
  useFocusOnChange(state, () => {
    if (state.fieldErrors?.name) nameInput.current?.focus();
  });

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4" noValidate>
      {state.formError && <FormError>{state.formError}</FormError>}
      <TextField
        ref={nameInput}
        id="tasting-name"
        name="name"
        label="Namn på provningen"
        required
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name?.[0]}
      />
      <button
        type="submit"
        disabled={isPending}
        className="btn-primary self-start disabled:opacity-70"
      >
        {isPending ? "Skapar …" : "Skapa provning"}
      </button>
    </form>
  );
}
