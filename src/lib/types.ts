export type MushroomImage = {
  id: string;
  filename: string;
  genus: string;
  width: number;
  height: number;
  fileSize: number;
  brightness: number;
  thumb: string;
  source: string;
  license: string;
  obsId: number;
  attribution?: string;
  observedOn?: string;
};
