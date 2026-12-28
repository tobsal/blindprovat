import { describe, expect, it } from "vitest";
import {
  adminWineNotFoundMessage,
  messageForRepositoryError,
  messageForWineError,
  tastingNotFoundMessage,
} from "./error-messages";

describe("messageForRepositoryError", () => {
  it("ger samma text för saknad provning oavsett vad som försöktes", () => {
    expect(messageForRepositoryError("not_found", "A")).toBe(
      tastingNotFoundMessage,
    );
    expect(messageForRepositoryError("not_found", "B")).toBe(
      tastingNotFoundMessage,
    );
  });

  it("ger anroparens text och en väg vidare för ogiltigt tillstånd", () => {
    expect(messageForRepositoryError("invalid_state", "Redan startad.")).toBe(
      "Redan startad. Ladda om sidan för att se aktuell status.",
    );
  });
});

describe("messageForWineError", () => {
  it("säger att vinet saknas, inte provningen", () => {
    expect(messageForWineError("not_found", "A")).toBe(
      adminWineNotFoundMessage,
    );
  });

  it("ger anroparens text och en väg vidare för ogiltigt tillstånd", () => {
    expect(messageForWineError("invalid_state", "Redan startad.")).toBe(
      "Redan startad. Ladda om sidan för att se aktuell status.",
    );
  });
});
