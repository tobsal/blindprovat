"use client";

import { useActionState, useRef } from "react";
import { joinTastingAction, type JoinField } from "@/api/participant-actions";
import type { FormState } from "@/api/form-state";
import { FormError } from "@/app/_components/form-error";
import { keepInputOnFailure } from "@/app/_components/keep-input-on-failure";
import { TextField } from "@/app/_components/text-field";
import { useFocusOnChange } from "@/app/_components/use-focus-on-change";

const initialState: FormState<JoinField> = {};
const safeJoin = keepInputOnFailure(joinTastingAction, ["code", "displayName"]);

// linkedCode är koden från en deltagarlänk.
export function JoinForm({ linkedCode }: { linkedCode?: string }) {
  const [state, formAction, isPending] = useActionState(safeJoin, initialState);
  const codeInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);

  // Vid fel hamnar fokus på första felaktiga fältet.
  useFocusOnChange(state, () => {
    if (state.fieldErrors?.code) codeInput.current?.focus();
    else if (state.fieldErrors?.displayName) nameInput.current?.focus();
  });

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.formError && <FormError>{state.formError}</FormError>}
      <TextField
        ref={codeInput}
        id="join-code"
        name="code"
        label="Provningskod"
        hint={
          linkedCode
            ? "Koden är ifylld från länken."
            : "Du får koden av den som håller i provningen."
        }
        autoComplete="off"
        autoCapitalize="characters"
        required
        defaultValue={state.values?.code ?? linkedCode}
        error={state.fieldErrors?.code?.[0]}
      />
      <TextField
        ref={nameInput}
        id="join-name"
        name="displayName"
        label="Ditt namn"
        autoComplete="nickname"
        required
        defaultValue={state.values?.displayName}
        error={state.fieldErrors?.displayName?.[0]}
      />
      <button
        type="submit"
        disabled={isPending}
        className="btn-primary disabled:opacity-70"
      >
        {isPending ? "Går med …" : "Gå med"}
      </button>
    </form>
  );
}
