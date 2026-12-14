import type { PlantImage } from "./types";

export type Match = { species: string; localName: string; confidence: number };
export type SpeciesProb = { species: string; prob: number };

type Classifier = { labels: string[]; dim: number; hidden: number; W1: number[]; b1: number[]; W2: number[]; b2: number[] };

let embedModelPromise: Promise<import("@tensorflow/tfjs").GraphModel> | null = null;
let classifierPromise: Promise<Classifier> | null = null;

async function getEmbedModel() {
  if (!embedModelPromise) {
    embedModelPromise = (async () => {
      const tf = await import("@tensorflow/tfjs");
      const ok = await tf.setBackend("webgl");
      if (!ok) await tf.setBackend("cpu");
      await tf.ready();
      return tf.loadGraphModel("/models/mobilenetv2/model.json");
    })();
  }
  return embedModelPromise;
}

async function getClassifier() {
  if (!classifierPromise) {
    classifierPromise = fetch("/data/classifier.json").then((r) => {
      if (!r.ok) throw new Error("classifier missing");
      return r.json() as Promise<Classifier>;
    });
  }
  return classifierPromise;
}

function embeddingFor(
  tf: typeof import("@tensorflow/tfjs"),
  embedModel: import("@tensorflow/tfjs").GraphModel,
  img: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  flip: boolean
): Float32Array {
  return tf.tidy(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 224;
    canvas.height = 224;
    const ctx = canvas.getContext("2d")!;
    const vid = img as HTMLVideoElement;
    const w = vid.videoWidth || (img as HTMLImageElement).naturalWidth || img.width;
    const h = vid.videoHeight || (img as HTMLImageElement).naturalHeight || img.height;
    const size = Math.min(w, h);
    const sx = (w - size) / 2;
    const sy = (h - size) / 2;
    if (flip) {
      ctx.translate(224, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img, sx, sy, size, size, 0, 0, 224, 224);
    const pixels = ctx.getImageData(0, 0, 224, 224).data;
    const input = tf.tensor3d(new Uint8Array(pixels), [224, 224, 4]).slice([0, 0, 0], [224, 224, 3]);
    const norm = input.toFloat().div(255).expandDims(0);
    const emb = (embedModel.predict(norm) as import("@tensorflow/tfjs").Tensor).reshape([-1]);
    const unit = emb.div(emb.norm());
    return unit.dataSync() as Float32Array;
  });
}

function headProbs(emb: Float32Array, clf: Classifier): number[] {
  const C = clf.labels.length;
  const H = clf.hidden;
  const hidden = new Array(H);
  for (let h = 0; h < H; h++) {
    let s = clf.b1[h];
    for (let d = 0; d < clf.dim; d++) s += emb[d] * clf.W1[d * H + h];
    hidden[h] = Math.max(0, s);
  }
  const logits = new Array(C).fill(0);
  for (let c = 0; c < C; c++) {
    let s = clf.b2[c];
    for (let h = 0; h < H; h++) s += hidden[h] * clf.W2[h * C + c];
    logits[c] = s;
  }
  const maxL = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - maxL));
  const sum = exps.reduce((a, v) => a + v, 0);
  return exps.map((e) => e / sum);
}

async function probVector(
  img: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
): Promise<{ clf: Classifier; probs: number[] }> {
  const tf = await import("@tensorflow/tfjs");
  const [embedModel, clf] = await Promise.all([getEmbedModel(), getClassifier()]);
  const C = clf.labels.length;

  const avg = new Array(C).fill(0);
  for (const flip of [false, true]) {
    const emb = embeddingFor(tf, embedModel, img, flip);
    const p = headProbs(emb, clf);
    for (let c = 0; c < C; c++) avg[c] += p[c] / 2;
  }
  return { clf, probs: avg };
}

export async function identifyAll(
  img: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement
): Promise<SpeciesProb[]> {
  const { clf, probs } = await probVector(img);
  return probs
    .map((p, i) => ({ species: clf.labels[i], prob: p }))
    .sort((a, b) => b.prob - a.prob);
}

export async function identifyPlant(
  img: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  speciesMeta: Map<string, PlantImage>
): Promise<Match[]> {
  const all = await identifyAll(img);
  return all.slice(0, 3).map(({ species, prob }) => ({
    species,
    localName: speciesMeta.get(species)?.localName ?? species,
    confidence: prob,
  }));
}
