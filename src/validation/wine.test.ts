import { describe, expect, it } from "vitest";
import { messagesFor } from "@/test-support/messages-for";
import {
  wineFormSchema,
  wineIdSchema,
  wineInputSchema,
  wineMoveDirectionSchema,
} from "./wine";

const valid = { name: "Barolo", type: "red" };

describe("wineInputSchema", () => {
  it("godtar bara namn och vintyp och sätter övriga fält till null", () => {
    expect(wineInputSchema.parse(valid)).toEqual({
      name: "Barolo",
      type: "red",
      producer: null,
      grape: null,
      region: null,
      country: null,
      vintage: null,
      price: null,
      articleNumber: null,
      sweetness: null,
      body: null,
      astringency: null,
      acidity: null,
    });
  });

  it("kräver namn efter trimning", () => {
    expect(messagesFor(wineInputSchema, { ...valid, name: "   " })).toEqual([
      "Ange vinets namn",
    ]);
    expect(messagesFor(wineInputSchema, { type: "red" })).toEqual([
      "Ange vinets namn",
    ]);
  });

  it("godtar namn på 120 tecken men inte 121", () => {
    expect(
      wineInputSchema.safeParse({ ...valid, name: "a".repeat(120) }).success,
    ).toBe(true);
    expect(
      messagesFor(wineInputSchema, { ...valid, name: "a".repeat(121) }),
    ).toEqual(["Namnet får vara högst 120 tecken"]);
  });

  it("trimmar valfria textfält och gör tomma till null", () => {
    const result = wineInputSchema.parse({
      ...valid,
      producer: "  Giacomo Conterno ",
      grape: "",
      region: "   ",
    });
    expect(result.producer).toBe("Giacomo Conterno");
    expect(result.grape).toBeNull();
    expect(result.region).toBeNull();
  });

  it("avvisar valfria textfält över 100 tecken", () => {
    expect(
      messagesFor(wineInputSchema, { ...valid, country: "a".repeat(101) }),
    ).toEqual(["Landet får vara högst 100 tecken"]);
  });

  describe("vintyp", () => {
    it.each(["red", "white", "rose", "sparkling"])("godtar %s", (type) => {
      expect(wineInputSchema.parse({ ...valid, type }).type).toBe(type);
    });

    it.each([undefined, "", "orange"])("avvisar %s", (type) => {
      expect(messagesFor(wineInputSchema, { ...valid, type })).toEqual([
        "Välj vintyp",
      ]);
    });
  });

  describe("årgång", () => {
    const thisYear = new Date().getFullYear();

    it.each([1900, thisYear])("godtar %i", (vintage) => {
      expect(wineInputSchema.parse({ ...valid, vintage }).vintage).toBe(
        vintage,
      );
    });

    it("godtar null som årgångslöst", () => {
      expect(
        wineInputSchema.parse({ ...valid, vintage: null }).vintage,
      ).toBeNull();
    });

    it.each([1899, thisYear + 1])("avvisar %i", (vintage) => {
      expect(messagesFor(wineInputSchema, { ...valid, vintage })).toEqual([
        "Årgången måste vara mellan 1900 och i år",
      ]);
    });

    it("avvisar decimaltal och text", () => {
      expect(
        messagesFor(wineInputSchema, { ...valid, vintage: 2019.5 }),
      ).toEqual(["Ange ett årtal eller lämna tomt"]);
      expect(
        messagesFor(wineInputSchema, { ...valid, vintage: "2019" }),
      ).toEqual(["Ange ett årtal eller lämna tomt"]);
    });
  });

  describe("pris", () => {
    it.each([0, 100_000])("godtar %i kr", (price) => {
      expect(wineInputSchema.parse({ ...valid, price }).price).toBe(price);
    });

    it.each([-1, 100_001, 99.5])("avvisar %s kr", (price) => {
      expect(messagesFor(wineInputSchema, { ...valid, price })).toEqual([
        "Ange ett pris i hela kronor, mellan 0 och 100000",
      ]);
    });
  });

  describe("artikelnummer", () => {
    it.each(["262", "262708", "7424701"])("godtar %s", (articleNumber) => {
      expect(
        wineInputSchema.parse({ ...valid, articleNumber }).articleNumber,
      ).toBe(articleNumber);
    });

    it.each(["26", "74247011", "2627-08", "abc", 262708])(
      "avvisar %j",
      (articleNumber) => {
        expect(
          messagesFor(wineInputSchema, { ...valid, articleNumber }),
        ).toEqual(["Ange artikelnumret med 3–7 siffror, till exempel 262708"]);
      },
    );
  });
});

describe("wineFormSchema", () => {
  it("gör om tal i text till tal", () => {
    const result = wineFormSchema.parse({
      ...valid,
      vintage: " 2019 ",
      price: "450",
    });
    expect(result.vintage).toBe(2019);
    expect(result.price).toBe(450);
  });

  it.each(["1 200", "1\u00a0200", "1\u202f200", " 1 200 "])(
    "godtar tusentalsmellanslag i %j",
    (price) => {
      expect(wineFormSchema.parse({ ...valid, price }).price).toBe(1200);
    },
  );

  it("gör tomma talfält och saknade fält till null", () => {
    const result = wineFormSchema.parse({ ...valid, vintage: "", price: "  " });
    expect(result.vintage).toBeNull();
    expect(result.price).toBeNull();
    expect(
      wineFormSchema.parse({ ...valid, vintage: null }).vintage,
    ).toBeNull();
  });

  it("ger samma felmeddelanden som för tal", () => {
    expect(
      messagesFor(wineFormSchema, { ...valid, vintage: "nittonhundra" }),
    ).toEqual(["Ange ett årtal eller lämna tomt"]);
    expect(messagesFor(wineFormSchema, { ...valid, vintage: "1899" })).toEqual([
      "Årgången måste vara mellan 1900 och i år",
    ]);
    expect(messagesFor(wineFormSchema, { ...valid, price: "12,50" })).toEqual([
      "Ange ett pris i hela kronor, mellan 0 och 100000",
    ]);
  });

  it.each([" 262708 ", "2627 08", "2627 08"])(
    "tar bort blanktecken i artikelnumret %j",
    (articleNumber) => {
      expect(
        wineFormSchema.parse({ ...valid, articleNumber }).articleNumber,
      ).toBe("262708");
    },
  );

  it("gör tomt artikelnummer till null", () => {
    expect(
      wineFormSchema.parse({ ...valid, articleNumber: "  " }).articleNumber,
    ).toBeNull();
  });

  it("gör smakklockor i text till tal och tomma till null", () => {
    expect(
      wineFormSchema.parse({
        ...valid,
        body: " 12 ",
        acidity: "1",
        sweetness: "",
      }),
    ).toMatchObject({
      body: 12,
      acidity: 1,
      sweetness: null,
      astringency: null,
    });
  });

  it.each(["0", "13", "7,5", "hög"])("avvisar smakklockan %j", (body) => {
    expect(messagesFor(wineFormSchema, { ...valid, body })).toEqual([
      "Välj ett värde mellan 1 och 12 eller lämna tomt",
    ]);
  });

  it("trimmar och kräver namn som vanligt", () => {
    expect(messagesFor(wineFormSchema, { ...valid, name: "  " })).toEqual([
      "Ange vinets namn",
    ]);
  });
});

describe("wineMoveDirectionSchema", () => {
  it("godtar upp och ner och nekar annat", () => {
    expect(wineMoveDirectionSchema.safeParse("up").success).toBe(true);
    expect(wineMoveDirectionSchema.safeParse("down").success).toBe(true);
    expect(wineMoveDirectionSchema.safeParse("left").success).toBe(false);
    expect(wineMoveDirectionSchema.safeParse(null).success).toBe(false);
  });
});

describe("wineIdSchema", () => {
  it("godtar ett uuid och nekar annat", () => {
    expect(
      wineIdSchema.safeParse("6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b").success,
    ).toBe(true);
    expect(wineIdSchema.safeParse("1").success).toBe(false);
  });
});
