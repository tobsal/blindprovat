import { useEffect, useRef } from "react";

// Kör moveFocus en gång varje gång value byts, efter renderingen. Next döljer
// sidan vid navigering i stället för att avmontera den, och kör om effekterna
// när den visas igen. Därför minns en ref vilket värde som redan hanterats,
// annars skulle fokus flyttas en gång till för samma svar (princip 13).
export function useFocusOnChange<T>(value: T, moveFocus: () => void) {
  const handled = useRef(value);

  useEffect(() => {
    if (handled.current === value) return;
    handled.current = value;
    moveFocus();
  });
}
