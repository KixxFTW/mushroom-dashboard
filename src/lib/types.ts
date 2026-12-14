export type PlantImage = {
  id: string;
  filename: string;
  species: string;
  localName: string;
  uses: string;
  prep: string;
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
