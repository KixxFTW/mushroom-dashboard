import type { PlantImage } from "./types";

export type Match = { species: string; localName: string; confidence: number };

type Classifier = { labels: string[]; dim: number; W: number[]; b: number[] };

let embedModelPromise: Promise<import("@tensorflow/tfjs").LayersModel> | null = null;
let classifierPromise: Promise<Classifier> | null = null;

async function getEmbedModel() {
  if (!embedModelPromise) {
    embedModelPromise = (async () => {
      const tf = await import("@tensorflow/tfjs");
      const ok = await tf.setBackend("webgl");
      if (!ok) await tf.setBackend("cpu");
      await tf.ready();
      const model = await tf.loadLayersModel("/models/mobilenet/model.json");
      const target = model.getLayer("reshape_1") ?? model.getLayer("global_average_pooling2d_1");
      return tf.model({ inputs: model.inputs, outputs: target.output });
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

export async function identifyPlant(
  img: HTMLImageElement | HTMLCanvasElement,
  speciesMeta: Map<string, PlantImage>
): Promise<Match[]> {
  const tf = await import("@tensorflow/tfjs");
  const embedModel = await getEmbedModel();
  const clf = await getClassifier();

  return tf.tidy(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 224;
    canvas.height = 224;
    const ctx = canvas.getContext("2d")!;
    const w = (img as HTMLImageElement).naturalWidth || img.width;
    const h = (img as HTMLImageElement).naturalHeight || img.height;
    const size = Math.min(w, h);
    const sx = (w - size) / 2;
    const sy = (h - size) / 2;
    ctx.drawImage(img, sx, sy, size, size, 0, 0, 224, 224);
    const pixels = ctx.getImageData(0, 0, 224, 224).data;
    const input = tf.tensor3d(new Uint8Array(pixels), [224, 224, 4]).slice([0, 0, 0], [224, 224, 3]);
    const norm = input.toFloat().div(127.5).sub(1).expandDims(0);
    const emb = (embedModel.predict(norm) as import("@tensorflow/tfjs").Tensor).reshape([-1]);
    const unit = emb.div(emb.norm());
    const embArr = unit.dataSync();

    const C = clf.labels.length;
    const logits = new Array(C).fill(0);
    for (let c = 0; c < C; c++) {
      let s = clf.b[c];
      for (let d = 0; d < clf.dim; d++) s += embArr[d] * clf.W[d * C + c];
      logits[c] = s;
    }
    const maxL = Math.max(...logits);
    const exps = logits.map((l) => Math.exp(l - maxL));
    const sum = exps.reduce((a, v) => a + v, 0);
    return logits
      .map((l, i) => ({ i, p: exps[i] / sum }))
      .sort((a, b) => b.p - a.p)
      .slice(0, 3)
      .map(({ i, p }) => {
        const sp = clf.labels[i];
        return { species: sp, localName: speciesMeta.get(sp)?.localName ?? sp, confidence: p };
      });
  });
}
