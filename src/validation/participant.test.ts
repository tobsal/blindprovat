import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { messagesFor } from "@/test-support/messages-for";
import {
  joinTastingInputSchema,
  sessionTokenSchema,
  tastingCodeSchema,
} from "./participant";

const validInput = { code: "ABCDE23456", displayName: "Kim" };

describe("joinTastingInputSchema", () => {
  it("normaliserar koden till versaler utan mellanslag och bindestreck", () => {
    expect(
      joinTastingInputSchema.parse({ ...validInput, code: " abcde-234 56 " })
        .code,
    ).toBe("ABCDE23456");
  });

  it("säger att längden är fel när koden har fel antal tecken", () => {
    const message =
      "Koden består av 10 tecken. Kontrollera att du skrivit rätt.";
    for (const code of ["", "ABCDE2345", "ABCDE234567", undefined]) {
      expect(
        messagesFor(joinTastingInputSchema, { ...validInput, code }),
      ).toEqual([message]);
    }
  });

  it("säger vilka tecken som får användas när koden har andra tecken", () => {
    const message =
      "Koden innehåller bara bokstäver och siffrorna 2–9. Kontrollera att du inte skrivit 0, O, 1 eller I.";
    // Även en kod med både fel tecken och fel längd ger bara det felet.
    for (const code of [
      "ABCDE23450",
      "ABCDE2345O",
      "ABCDE23451",
      "ABCDE2345I",
      "ABCDE2345!",
      "ABC0",
    ]) {
      expect(
        messagesFor(joinTastingInputSchema, { ...validInput, code }),
      ).toEqual([message]);
    }
  });

  it("trimmar namnet och kräver att det finns", () => {
    expect(
      joinTastingInputSchema.parse({ ...validInput, displayName: "  Kim " })
        .displayName,
    ).toBe("Kim");
    expect(
      messagesFor(joinTastingInputSchema, { ...validInput, displayName: "  " }),
    ).toEqual(["Ange ditt namn"]);
  });

  it("godtar 30 tecken i namnet men inte 31", () => {
    expect(
      joinTastingInputSchema.safeParse({
        ...validInput,
        displayName: "a".repeat(30),
      }).success,
    ).toBe(true);
    expect(
      messagesFor(joinTastingInputSchema, {
        ...validInput,
        displayName: "a".repeat(31),
      }),
    ).toEqual(["Namnet får vara högst 30 tecken"]);
  });
});

describe("tastingCodeSchema", () => {
  it("godtar koden i en deltagarlänk och normaliserar den", () => {
    expect(tastingCodeSchema.parse("abcde-23456")).toBe("ABCDE23456");
  });

  it("nekar saknad, ogiltig och upprepad parameter", () => {
    const repeated = ["ABCDE23456", "ABCDE23456"];
    for (const value of [undefined, "", "ABC", repeated]) {
      expect(tastingCodeSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe("sessionTokenSchema", () => {
  it("godtar en token som en deltagare får vid anslutning", () => {
    const token = randomBytes(32).toString("base64url");
    expect(sessionTokenSchema.safeParse(token).success).toBe(true);
  });

  it("nekar fel längd, tecken utanför base64url och saknat värde", () => {
    expect(sessionTokenSchema.safeParse("a".repeat(42)).success).toBe(false);
    expect(sessionTokenSchema.safeParse("a".repeat(44)).success).toBe(false);
    expect(sessionTokenSchema.safeParse("a".repeat(42) + "=").success).toBe(
      false,
    );
    expect(sessionTokenSchema.safeParse(undefined).success).toBe(false);
  });
});
