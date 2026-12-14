export type GenusRisk = {
  level: "deadly" | "caution";
  note: string;
};

export const GENUS_RISKS: Record<string, GenusRisk> = {
  Amanita: {
    level: "deadly",
    note: "Includes some of the most poisonous fungi known — amatoxins cause fatal liver failure. Never eat any Amanita.",
  },
  Cortinarius: {
    level: "deadly",
    note: "Some species contain orellanine, which destroys kidneys. Identification requires microscopic spore features.",
  },
  Entoloma: {
    level: "caution",
    note: "Mostly inedible; some species cause severe gastrointestinal poisoning.",
  },
  Clitocybe: {
    level: "caution",
    note: "Some species contain muscarine and other toxins.",
  },
  Paxillus: {
    level: "caution",
    note: "Some species trigger autoimmune reactions (Paxillus syndrome).",
  },
  Pholiota: {
    level: "caution",
    note: "Some species are toxic; others are eaten after proper preparation — never assume.",
  },
  Stropharia: {
    level: "caution",
    note: "Some species cause gastrointestinal distress; edibility varies by species.",
  },
  Mycena: {
    level: "caution",
    note: "Some species are toxic; many are simply inedible.",
  },
  Russula: {
    level: "caution",
    note: "Mostly inedible or mildly toxic; some cause GI upset.",
  },
  Lactarius: {
    level: "caution",
    note: "Some species cause GI distress; several are valued edibles — species-level ID required.",
  },
  Boletus: {
    level: "caution",
    note: "Mostly edible genera, but some species are toxic or cause reactions.",
  },
  Suillus: {
    level: "caution",
    note: "Mostly edible after proper cooking; some cause reactions.",
  },
};

export const SAFETY_NOTE =
  "No photograph — and no genus label — can tell you whether a mushroom is edible or poisonous. Deadly species routinely resemble edible ones, and lookalikes cause most foraging poisonings. This dashboard cannot and does not identify edibility. If you are interested in wild mushrooms, learn from a certified mycologist and never consume anything based on photos or apps.";
