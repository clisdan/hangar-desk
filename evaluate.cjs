"use strict";
const {search} = require("./search.cjs");
const scenarios = process.argv.includes("--validation") ? require("./validation.json") : require("./scenarios.json");
const {current} = require("./catalog.js");
async function evaluate() {
  let first = 0, offered = 0;
  for (const {question, id} of scenarios) {
    const result = await search(question);
    const ids = result.records.map(item => item.id);
    if (ids[0] === id) first++;
    else console.log(id, ids.join(), result.choices || "", question);
    if (ids.includes(id) || result.choices?.includes(current.find(r => r.id === id).title)) offered++;
  }
  console.log({questions: scenarios.length, first, offered});
}
evaluate();
