export type Caution = { level: "caution" | "toxic"; note: string };

export const PLANT_CAUTIONS: Record<string, Caution> = {
  "Catharanthus roseus": {
    level: "toxic",
    note: "Contains vinca alkaloids. Used in chemotherapy under medical supervision; self-medication is dangerous.",
  },
  "Calotropis gigantea": {
    level: "toxic",
    note: "All parts contain cardiac glycosides. The milky sap is a severe skin and eye irritant.",
  },
  "Quisqualis indica": {
    level: "toxic",
    note: "Seed kernels are toxic in excess and can cause nausea, tremors, and convulsions. Traditional anthelmintic use only.",
  },
  "Clerodendrum inerme": {
    level: "caution",
    note: "Some Clerodendrum species contain hepatotoxic compounds; use only under guidance.",
  },
  "Piper betle": {
    level: "caution",
    note: "Betel quid chewing is linked to oral cancer risk; leaf alone is not the same as the prepared quid.",
  },
};

export const SAFETY_NOTE =
  "Traditional herbal uses described here are documented for cultural and educational purposes. They are not medical advice, have not been evaluated by the FDA or DOH for treatment claims, and must not replace professional medical care. Many plants have dosage limits, contraindications, or toxic compounds — consult a physician or licensed herbal practitioner (e.g., a DOH-recognized manghihilot) before use, especially during pregnancy, for children, or alongside prescription medication.";
