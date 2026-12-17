"use strict";
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const ort = require("onnxruntime-node");
const vocab = new Map(readFileSync(join(__dirname, "vocab.txt"), "utf8")
  .split(/\r?\n/).map((word, i) => [word, i]));

// English uncased WordPiece. Reserve space for both special tokens.
function encode(text) {
  const ids = [vocab.get("[CLS]")];
  const plain = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  for (const word of plain.match(/[a-z0-9]+|[^\sa-z0-9]/g) || []) {
    const pieces = [];
    for (let start = 0; start < word.length;) {
      let end = word.length, id;
      while (end > start) {
        id = vocab.get((start ? "##" : "") + word.slice(start, end));
        if (id !== undefined) break;
        end--;
      }
      if (id === undefined) {
        pieces.splice(0, pieces.length, vocab.get("[UNK]"));
        break;
      }
      pieces.push(id);
      start = end;
    }
    ids.push(...pieces);
    if (ids.length >= 255) break;
  }
  return [...ids.slice(0, 255), vocab.get("[SEP]")];
}

async function createEncoder() {
  const session = await ort.InferenceSession.create(join(__dirname, "encoder.onnx"), {
    executionProviders: ["cpu"], intraOpNumThreads: 2, interOpNumThreads: 1
  });
  return async text => {
    const ids = encode(text);
    const tensor = values => new ort.Tensor("int64", BigInt64Array.from(values, BigInt), [1, ids.length]);
    const {last_hidden_state: output} = await session.run({
      input_ids: tensor(ids), attention_mask: tensor(ids.map(() => 1)), token_type_ids: tensor(ids.map(() => 0))
    });
    // No padding in a single input. L2 normalization cancels the mean divisor.
    const vector = new Float32Array(output.dims[2]);
    const data = output.data;
    for (let i = 0; i < data.length; i++) vector[i % vector.length] += data[i];
    const norm = Math.hypot(...vector) || 1;
    return vector.map(value => value / norm);
  };
}
module.exports = {createEncoder};
