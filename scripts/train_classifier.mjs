import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as tf from "@tensorflow/tfjs";
import sharp from "sharp";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const MODEL_DIR = path.join(ROOT, "public", "models", "mobilenetv2");
const META = JSON.parse(fs.readFileSync(path.join(ROOT, "public", "data", "metadata.json"), "utf8"));

await tf.setBackend("cpu");
await tf.ready();

function localIoHandler() {
  return {
    load: async () => {
      const mj = JSON.parse(fs.readFileSync(path.join(MODEL_DIR, "model.json"), "utf8"));
      const modelTopology = mj.modelTopology;
      const weightSpecs = [];
      const chunks = [];
      let total = 0;
      for (const group of mj.weightsManifest) {
        for (const p of group.paths) {
          const buf = fs.readFileSync(path.join(MODEL_DIR, p));
          chunks.push(buf);
          total += buf.length;
        }
        weightSpecs.push(...group.weights);
      }
      const combined = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) {
        combined.set(c, off);
        off += c.length;
      }
      return { modelTopology, weightSpecs, weightData: [combined] };
    },
  };
}

const model = await tf.loadGraphModel(localIoHandler());
const embedModel = model;

const species = [...new Set(META.map((m) => m.species))].sort();
const labelIndex = new Map(species.map((s, i) => [s, i]));
const C = species.length;

async function embedFile(file) {
  const { data, info } = await sharp(file)
    .resize(224, 224, { fit: "cover", position: "centre" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const img = tf.tensor3d(new Uint8Array(data), [info.height, info.width, info.channels]);
  const resized = tf.image.resizeBilinear(img, [224, 224]);
  const norm = resized.toFloat().div(255).expandDims(0);
  const out = embedModel.predict(norm);
  const flat = out.reshape([-1]);
  const n = flat.norm();
  const emb = flat.div(n);
  const arr = await emb.data();
  tf.dispose([img, resized, norm, out, flat, n, emb]);
  return Array.from(arr);
}

const CACHE = path.join(ROOT, "scripts", ".embeddings-cache-v2.json");
let X, Y;
if (fs.existsSync(CACHE)) {
  const c = JSON.parse(fs.readFileSync(CACHE, "utf8"));
  X = c.X;
  Y = c.Y;
  console.log(`loaded ${X.length} cached embeddings`);
} else {
  X = [];
  Y = [];
  let done = 0;
  const CONCURRENCY = 8;
  const queue = [...META];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length) {
        const m = queue.shift();
        try {
          const emb = await embedFile(path.join(ROOT, "public", "images", m.filename));
          X.push(emb);
          Y.push(labelIndex.get(m.species));
        } catch (e) {
          console.error("fail", m.filename, e.message);
        }
        done++;
        if (done % 100 === 0) console.log(`${done}/${META.length}`);
      }
    })
  );
  fs.writeFileSync(CACHE, JSON.stringify({ X, Y }));
  console.log(`embedded ${X.length} images, dim ${X[0].length}, classes ${C}`);
}

const xs = tf.tensor2d(X);
const ys = tf.oneHot(tf.tensor1d(Y, "int32"), C);

const HIDDEN = 128;
let W1 = tf.variable(tf.randomNormal([X[0].length, HIDDEN], 0, 0.02));
let b1 = tf.variable(tf.zeros([HIDDEN]));
let W2 = tf.variable(tf.randomNormal([HIDDEN, C], 0, 0.02));
let b2 = tf.variable(tf.zeros([C]));
const opt = tf.train.adam(0.005);

const forward = (x) => x.matMul(W1).add(b1).relu().matMul(W2).add(b2);

for (let epoch = 0; epoch < 400; epoch++) {
  opt.minimize(() => {
    const logits = forward(xs);
    const logProbs = logits.logSoftmax();
    const nll = logProbs.mul(ys).sum().neg().div(xs.shape[0]);
    const reg = W1.square().sum().add(W2.square().sum()).mul(1e-4);
    return nll.add(reg);
  });
  if (epoch % 50 === 0 || epoch === 399) {
    const logits = forward(xs);
    const lossVal = logits.logSoftmax().mul(ys).sum().neg().div(xs.shape[0]).dataSync()[0]
      + (W1.square().sum().add(W2.square().sum()).dataSync()[0]) * 1e-4;
    const pred = logits.argMax(1);
    const acc = pred.equal(tf.tensor1d(Y, "int32")).dataSync().reduce((a, v) => a + v, 0) / Y.length;
    console.log(`epoch ${epoch} loss ${lossVal.toFixed(4)} train acc ${(acc * 100).toFixed(1)}%`);
    logits.dispose(); pred.dispose();
  }
}

const pred = forward(xs).argMax(1).dataSync();
const acc = pred.reduce((a, v, i) => a + (v === Y[i] ? 1 : 0), 0) / Y.length;
console.log(`final train accuracy ${(acc * 100).toFixed(1)}%`);

const [W1v, b1v, W2v, b2v] = await Promise.all([W1.data(), b1.data(), W2.data(), b2.data()]);
const out = {
  labels: species,
  dim: X[0].length,
  hidden: HIDDEN,
  W1: Array.from(W1v),
  b1: Array.from(b1v),
  W2: Array.from(W2v),
  b2: Array.from(b2v),
};
fs.writeFileSync(path.join(ROOT, "public", "data", "classifier.json"), JSON.stringify(out));
console.log("wrote public/data/classifier.json", (fs.statSync(path.join(ROOT, "public", "data", "classifier.json")).size / 1024).toFixed(0), "KB");
