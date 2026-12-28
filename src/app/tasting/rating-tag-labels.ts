import type { AppearanceTag, RatingTag, RatingTagGroup } from "@/domain/rating";

export const ratingTagGroupLabels: Record<RatingTagGroup, string> = {
  fruit: "Frukt",
  floralSpiceMineral: "Blommor, kryddor och mineral",
  oakYeast: "Fat och jäst",
  maturity: "Mognad",
};

export const ratingTagLabels: Record<RatingTag, string> = {
  fruity: "Fruktigt",
  citrus: "Citrus",
  orchard_fruit: "Äpple och päron",
  stone_fruit: "Persika och aprikos",
  tropical_fruit: "Tropisk frukt",
  red_berries: "Röda bär",
  dark_berries: "Mörka bär",
  floral: "Blommigt",
  herbal: "Örtigt",
  spicy: "Kryddigt",
  pepper: "Peppar",
  mineral: "Mineraliskt",
  oaky: "Ekfat",
  vanilla: "Vanilj",
  toasted: "Rostat",
  smoky: "Rökigt",
  bready: "Brödigt",
  dried_fruit: "Torkad frukt",
  nutty: "Nötter",
  honey: "Honung",
  leather: "Läder",
  earthy: "Jordigt",
};

export const appearanceTagLabels: Record<AppearanceTag, string> = {
  pale: "Blekt",
  medium: "Medeldjupt",
  deep: "Djupt",
  clear: "Klart",
  cloudy: "Grumligt",
  youthful: "Ung färgton",
  mature: "Mogen färgton",
};
