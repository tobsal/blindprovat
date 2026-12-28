import { describe, expect, it } from "vitest";
import {
  averageTasteClocksByWine,
  calculateResults,
  type ClockRating,
  type ScoredRating,
} from "./results";

function rating(
  participantId: string,
  wineId: string,
  score: number,
): ScoredRating {
  return { participantId, wineId, score };
}

describe("calculateResults", () => {
  it("ger tomma listor utan viner och betyg", () => {
    expect(calculateResults([], [])).toEqual([]);
  });

  it("tar med viner utan betyg med tomma värden", () => {
    expect(calculateResults(["w1"], [])).toEqual([
      { wineId: "w1", rating: null },
    ]);
  });

  it("räknar snitt, lägsta och högsta per vin", () => {
    const wines = calculateResults(
      ["w1"],
      [rating("a", "w1", 6), rating("b", "w1", 9), rating("c", "w1", 7)],
    );
    expect(wines).toEqual([
      {
        wineId: "w1",
        rating: { rank: 1, average: 22 / 3, lowest: 6, highest: 9, count: 3 },
      },
    ]);
  });

  it("rankar viner efter snitt och låter lika snitt dela plats", () => {
    const wines = calculateResults(
      ["w1", "w2", "w3"],
      [rating("a", "w1", 6), rating("a", "w2", 8), rating("a", "w3", 8)],
    );
    expect(wines.map((wine) => [wine.wineId, wine.rating?.rank])).toEqual([
      ["w2", 1],
      ["w3", 1],
      ["w1", 3],
    ]);
  });

  it("lägger viner utan betyg sist i ursprunglig ordning", () => {
    const wines = calculateResults(
      ["w1", "w2", "w3", "w4"],
      [rating("a", "w3", 5)],
    );
    expect(wines.map((wine) => wine.wineId)).toEqual(["w3", "w1", "w2", "w4"]);
  });

  it("ignorerar betyg på viner som inte ingår i provningen", () => {
    const wines = calculateResults(
      ["w1"],
      [rating("a", "w1", 8), rating("a", "okänt", 1)],
    );
    expect(wines.map((wine) => [wine.wineId, wine.rating?.count])).toEqual([
      ["w1", 1],
    ]);
  });
});

describe("averageTasteClocksByWine", () => {
  const empty = {
    sweetness: null,
    body: null,
    astringency: null,
    acidity: null,
  };

  function clocks(
    wineId: string,
    values: Partial<Omit<ClockRating, "wineId">>,
  ): ClockRating {
    return { wineId, ...empty, ...values };
  }

  it("räknar snitt per klocka och vin", () => {
    const averages = averageTasteClocksByWine(
      ["w1", "w2"],
      [
        clocks("w1", { body: 8, acidity: 6 }),
        clocks("w1", { body: 11, acidity: 7 }),
        clocks("w2", { sweetness: 3 }),
      ],
    );
    expect(averages.get("w1")).toEqual({ ...empty, body: 9.5, acidity: 6.5 });
    expect(averages.get("w2")).toEqual({ ...empty, sweetness: 3 });
  });

  it("räknar bara betyg där klockan är angiven", () => {
    const averages = averageTasteClocksByWine(
      ["w1"],
      [clocks("w1", { body: 4 }), clocks("w1", {}), clocks("w1", { body: 8 })],
    );
    expect(averages.get("w1")?.body).toBe(6);
  });

  it("ger null för vin utan betyg och ignorerar okända viner", () => {
    const averages = averageTasteClocksByWine(
      ["w1"],
      [clocks("other", { body: 10 })],
    );
    expect([...averages]).toEqual([["w1", empty]]);
  });
});
