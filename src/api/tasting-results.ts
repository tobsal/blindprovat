import {
  averageTasteClocksByWine,
  calculateResults,
  type ClockRating,
  type ScoredRating,
  type TasteClockAverages,
  type WineRating,
} from "@/domain/results";
import type { ParticipantName } from "@/repositories/participants";
import type { WineDetails } from "@/repositories/wines";

export type ResultsWine = {
  blindNumber: number;
  details: WineDetails;
  // null när vinet saknar betyg.
  rating: WineRating | null;
  // Den som tittar på resultatet. Alltid null för admin.
  ownScore: number | null;
  tasteClocks: TasteClockAverages;
};

export type ResultsScore = {
  blindNumber: number;
  score: number;
};

export type ResultsParticipant = {
  displayName: string;
  isSelf: boolean;
  // Sorterade på blindnummer. Viner utan betyg saknas.
  scores: ResultsScore[];
};

// Bara det som får visas efter avslöjandet: vinernas uppgifter och
// sammanställning samt deltagarnas smeknamn och poäng. Anteckningar, taggar och
// gissningar lämnar aldrig den här vyn.
export type ResultsView = {
  wines: ResultsWine[];
  // null när tittaren inte får se andras poäng.
  participants: ResultsParticipant[] | null;
  // Falskt för admin, som inte har några egna betyg.
  showOwnScore: boolean;
};

type ResultsWineInput = {
  id: string;
  blindNumber: number;
  details: WineDetails;
};

export function buildResultsView({
  wines,
  participants,
  ratings,
  ownParticipantId,
}: {
  wines: readonly ResultsWineInput[];
  participants: readonly ParticipantName[] | null;
  ratings: readonly (ScoredRating & ClockRating)[];
  ownParticipantId?: string;
}): ResultsView {
  const wineIds = wines.map((wine) => wine.id);
  const wineResults = calculateResults(wineIds, ratings);
  const tasteClocksByWine = averageTasteClocksByWine(wineIds, ratings);
  const winesById = new Map(wines.map((wine) => [wine.id, wine]));
  const ownScoreByWine = new Map(
    ratings
      .filter((rating) => rating.participantId === ownParticipantId)
      .map((rating) => [rating.wineId, rating.score]),
  );

  const resultWines = wineResults.flatMap(({ wineId, rating }) => {
    const wine = winesById.get(wineId);
    const tasteClocks = tasteClocksByWine.get(wineId);
    if (!wine || !tasteClocks) return [];
    return [
      {
        blindNumber: wine.blindNumber,
        details: wine.details,
        rating,
        ownScore: ownScoreByWine.get(wineId) ?? null,
        tasteClocks,
      },
    ];
  });

  const resultParticipants = participants
    ?.map((participant): ResultsParticipant => ({
      displayName: participant.displayName,
      isSelf: participant.id === ownParticipantId,
      scores: ratings
        .filter((rating) => rating.participantId === participant.id)
        .flatMap(({ wineId, score }) => {
          const wine = winesById.get(wineId);
          return wine ? [{ blindNumber: wine.blindNumber, score }] : [];
        })
        .sort((a, b) => a.blindNumber - b.blindNumber),
    }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName, "sv"));

  return {
    wines: resultWines,
    participants: resultParticipants ?? null,
    showOwnScore: ownParticipantId !== undefined,
  };
}
