import { describe, expect, it } from "vitest";
import type { OwnWineRating } from "@/api/participant-tasting";
import type { ResultsWine } from "@/api/tasting-results";
import { buildResultSummary } from "./result-summary";

const noClocks = {
  sweetness: null,
  body: null,
  astringency: null,
  acidity: null,
};

const barolo: ResultsWine = {
  blindNumber: 2,
  details: {
    name: "Barolo Castiglione",
    producer: "Vietti",
    grape: "Nebbiolo",
    region: "Piemonte",
    country: "Italien",
    vintage: 2019,
    price: 450,
    articleNumber: "262708",
    ...noClocks,
    body: 10,
    astringency: 11,
  },
  rating: { rank: 1, average: 7.5, lowest: 7, highest: 8, count: 2 },
  ownScore: 8,
  tasteClocks: noClocks,
};

const plainWine: ResultsWine = {
  ...barolo,
  blindNumber: 1,
  details: {
    name: "Husets vin",
    producer: null,
    grape: null,
    region: null,
    country: null,
    vintage: null,
    price: null,
    articleNumber: null,
    ...noClocks,
  },
  ownScore: null,
};

const fullRating: OwnWineRating = {
  blindNumber: 2,
  rating: {
    score: 8,
    note: "Mörka körsbär",
    tags: ["fruity", "oaky"],
    appearance: ["deep", "clear"],
    guess: "Chianti",
    ...noClocks,
    body: 9,
    acidity: 7,
  },
};

function summarize(wine: ResultsWine, ownRatings: OwnWineRating[]) {
  return buildResultSummary({
    tastingName: "Höstens Barolo",
    wines: [wine],
    ownRatings,
  });
}

describe("buildResultSummary", () => {
  it("tar med vinets uppgifter, det egna betyget och gruppens snitt", () => {
    expect(summarize(barolo, [fullRating])).toBe(
      `Höstens Barolo
Mitt resultat från Blindprovat

Plats 1 · Vin 2: Barolo Castiglione
Vietti, Nebbiolo
Piemonte, Italien, 2019
Artikelnummer 262708
Smakklockor enligt Systembolaget: Fyllighet 10 av 12, Strävhet 11 av 12
Mitt betyg: 8 av 10
Gruppens snitt: 7,5 av 10
Smakklockor: Fyllighet 9 av 12, Fruktsyra 7 av 12
Utseende: Djupt, Klart
Doft och smak: Fruktigt, Ekfat
Min gissning: Chianti
Min anteckning: Mörka körsbär`,
    );
  });

  it("utelämnar fält utan värde", () => {
    const own: OwnWineRating = {
      blindNumber: 1,
      rating: {
        score: 5,
        note: null,
        tags: [],
        appearance: [],
        guess: null,
        ...noClocks,
      },
    };
    expect(summarize(plainWine, [own])).toBe(
      `Höstens Barolo
Mitt resultat från Blindprovat

Plats 1 · Vin 1: Husets vin
Årgångslöst
Mitt betyg: 5 av 10
Gruppens snitt: 7,5 av 10`,
    );
  });

  it("visar att det egna betyget saknas", () => {
    // Betyget gäller ett annat vin och får inte hamna på det här.
    const summary = summarize(plainWine, [fullRating]);
    expect(summary).toContain("Mitt betyg: inget");
    expect(summary).not.toContain("Mörka körsbär");
  });

  it("visar viner som ingen har betygsatt", () => {
    const summary = summarize({ ...plainWine, rating: null }, []);
    expect(summary).toContain("Ingen placering · Vin 1: Husets vin");
    expect(summary).toContain("Gruppens snitt: inga betyg");
  });

  it("behåller vinernas ordning", () => {
    const summary = buildResultSummary({
      tastingName: "Höstens Barolo",
      wines: [barolo, plainWine],
      ownRatings: [],
    });
    expect(summary.indexOf("Vin 2")).toBeLessThan(summary.indexOf("Vin 1"));
  });
});
