"use strict";
const {current, tokenize, findForms} = require("./catalog.js");

// Extra descriptions of workplace situations, indexed alongside the catalog.
const situations = {
  "AC-001": "A faulty or unserviceable unit was taken off the aircraft for workshop assessment. Send it to the bench for evaluation.",
  "ST-002": "We didn't use the replacement. Leftover material still sealed, put it back into inventory.",
  "QA-003": "Record corrosion, cracks or visible defects observed on aircraft structure with pictures for QA.",
  "TC-004": "I can't locate a wrench, socket or other equipment after the shift. Empty space on the shadow board, kit incomplete. A tool has disappeared from my toolbox.",
  "TC-005": "Sign out a borrowed item from the tool crib and log it back in.",
  "TC-006": "Defective hand tools, a chipped ratchet, cracked spanner or broken wrench in the toolkit.",
  "TC-007": "Check the validity or expiry of a measuring instrument's calibration sticker.",
  "ST-008": "Unknown loose hardware with an unreadable tag or no label. Identify stamped markings on an item.",
  "ST-009": "The quantity delivered was less than we ordered. We only received some of the items. Half the order is missing from the pallet. Not enough stock to fill the order.",
  "ST-010": "The carton arrived torn, crushed, wet or dented when the courier delivered it.",
  "QA-011": "Correct a mistake in the master copy of a checklist, template or procedure. Wrong page numbering.",
  "PL-016": "The previous shift didn't finish the job. Leave outstanding work for the next crew.",
  "PL-017": "A job sheet is missing from the work package for this check.",
  "TR-019": "Proof that I attended and completed a course, recurrent class or refresher.",
  "EN-021": "Ask technical services about a proposed alternative or material substitution. Need engineering advice.",
  "RC-026": "A typo in the aircraft logbook or component history needs a correction to the recorded serial number or date.",
  "RC-027": "Missing years in the history of a serialized asset, incomplete traceability since new.",
  "PR-029": "We need permission to buy an item which isn't stocked in our warehouse.",
  "PR-030": "First purchase from a company that isn't on our approved supplier list.",
  "PR-031": "Compare prices, costs and lead times from several suppliers to choose the best offer.",
  "LG-033": "Book a courier to collect and deliver a crate to another repair station or overseas workshop.",
  "LG-034": "An incoming parcel hasn't arrived. Ask the carrier for its whereabouts.",
  "SF-037": "I spotted an unsafe condition at work that could harm someone. Slip or trip risk in a walkway, spilled oil or fluid puddle on the floor, blocked emergency exit.",
  "SF-038": "Someone almost got injured but nobody was hurt. A close call, narrowly avoided an accident.",
  "SF-040": "I need protective boots, ear defenders, earmuffs, goggles or gloves.",
  "CM-042": "Our customer is unhappy with the service and wants a response.",
  "CM-043": "An airline wants additional work outside the original commercial agreement. The customer requested extra tasks beyond the agreed scope.",
  "PC-046": "Time charged to the wrong job, fix timesheet or labour booking.",
  "PC-048": "Absent staff, people on sick leave, insufficient mechanics or engineers to cover the shift or complete the planned work.",
  "FC-049": "Building maintenance for a leaking roof, water leak, broken lights or faulty air conditioning in the hangar. The bay door is stuck open or the heating has failed.",
  "FC-051": "A guest needs a temporary pass at the security gate.",
  "IT-054": "I have been locked out, forgot my login password, can't sign in.",
  "AG-057": "The aircraft is grounded away from base waiting for a spare part. Urgent supply to an outstation. Tail stuck, part needed ASAP.",
  "AG-058": "Track the ETA of a shipment for a grounded aircraft.",
  "LG-063": "Send the old unit back to the pool vendor after receiving an exchange replacement, core due."
};
const generic = new Set("request report record query log document form new send ask item work make use need company internal fictional also someone yesterday today we they our us you there has have was had been were from this that don t didn s just only".split(" "));
const terms = text => tokenize(text).filter(word => !generic.has(word));
const frequency = new Map();
const entries = current.map(record => {
  const extra = situations[record.id.slice(3)] || "";
  const description = [record.title, record.purpose, extra, ...record.aliases].join(". ");
  const words = terms([description, record.title, record.owner, ...record.fields].join(" "));
  const counts = new Map();
  for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
  for (const word of counts.keys()) frequency.set(word, (frequency.get(word) || 0) + 1);
  return {record, description, extra, counts, length: words.length};
});
const average = entries.reduce((sum, entry) => sum + entry.length, 0) / entries.length;

function bm25(entry, words) {
  let score = 0;
  for (const word of words) {
    const count = entry.counts.get(word);
    if (!count) continue;
    const idf = Math.log(1 + (entries.length - frequency.get(word) + .5) / (frequency.get(word) + .5));
    score += idf * count * 2.2 / (count + 1.2 * (.25 + .75 * entry.length / average));
  }
  return score;
}

// Correct only unique one-edit matches, including adjacent transpositions.
function correct(word) {
  if (word.length < 5 || frequency.has(word) || !/^[a-z]+$/.test(word) || tokenize(word)[0] !== word) return word;
  let match;
  for (const candidate of frequency.keys()) {
    if (Math.abs(candidate.length - word.length) > 1) continue;
    let i = 0;
    while (i < word.length && word[i] === candidate[i]) i++;
    const a = word.slice(i), b = candidate.slice(i);
    if (a.slice(1) === b || b.slice(1) === a || a.slice(1) === b.slice(1) ||
        (a.length >= 2 && a[0] === b[1] && a[1] === b[0] && a.slice(2) === b.slice(2))) {
      if (match) return word;
      match = candidate;
    }
  }
  return match || word;
}

let index;
async function buildIndex() {
  const encode = await require("./offline/encoder.cjs").createEncoder();
  const vectors = new Map();
  for (const entry of entries) {
    const views = [await encode(entry.description)];
    if (entry.extra) views.push(await encode(entry.extra));
    vectors.set(entry, views);
  }
  return {encode, vectors};
}
function getIndex() {
  return index ??= buildIndex().catch(error => {
    console.warn("Offline encoder unavailable. Using keyword search.", error.message);
    return null;
  });
}

const returnChoices = findForms("return a part").choices;
function followUp(question, context, pool) {
  const previous = pool.find(item => item.id === context.id);
  const ordinal = question.toLowerCase().match(/^(?:the )?(first|second|third|fourth|[1-4])(?: one| option)?[.!]?$/);
  if (ordinal && Array.isArray(context.options)) {
    const position = /^\d$/.test(ordinal[1]) ? Number(ordinal[1]) - 1 : ["first","second","third","fourth"].indexOf(ordinal[1]);
    const selected = pool.find(item => item.id === context.options[position]);
    if (selected) return {records: [selected]};
  }
  if (previous && /^(?:and |so )?(?:what (?:fields|information|details|do i (?:fill|enter|include|need to (?:fill|enter|include|provide)))|which fields|who (?:owns|handles)|(?:what|which) (?:department|revision)|tell me more|show (?:me )?(?:it|that form)|its fields|what(?:'s| is) (?:its|the) (?:current )?(?:revision|number|owner))\b/i.test(question)) {
    return {records: [previous], note: previous.owner + " owns " + previous.id + " (Rev " + previous.revision + "). Fields include " + previous.fields.join(", ") + "."};
  }
  if (context.topic !== "return" && !(previous && returnChoices.includes(previous.title) &&
      /^(?:and |but |what if |what about |actually |instead )/i.test(question))) return;
  const options = [
    /\b(unused|unopened|stock|stores|sealed|leftover|never (used|installed)|didn['’]?t use|did not use|wasn['’]?t used|not used)\b/i,
    /\b(removed|faulty|unserviceable|evaluation|workshop|shop|bench|taken off)\b/i,
    /\b(core|exchange|pool|vendor|supplier)\b/i,
    /\b(warranty|claim)\b/i
  ];
  const selected = options.map((pattern, i) => pattern.test(question) ? i : -1).filter(i => i >= 0);
  if (selected.includes(3)) return {records: pool.filter(item => item.id === "HD-CM-062")};
  if (selected.includes(2) && /\b(core|exchange|pool|back to (?:the )?(supplier|vendor))\b/i.test(question)) {
    return {records: pool.filter(item => item.id === "HD-LG-063")};
  }
  if (selected.length === 1) return {records: pool.filter(item => item.title === returnChoices[selected[0]])};
}

async function search(question, department = "", context = {}, semantic = true) {
  const pool = department ? current.filter(item => item.owner === department) : current;
  const direct = findForms(question, department);
  const lower = question.toLowerCase().trim();
  if (direct.choices) {
    const resolved = followUp(question, {topic:"return"}, pool);
    return resolved?.records.length ? resolved : {...direct, topic: "return"};
  }
  if (/\bhd[\s-]*[a-z]{2}[\s-]*\d{3}\b/i.test(question) || direct.note?.includes("controlled source") ||
      direct.records.some(r => [r.title, r.owner, ...r.aliases].some(t => t.toLowerCase() === lower))) return direct;
  const follow = followUp(question, context, pool);
  if (follow?.records.length) return follow;
  const normalized = lower.replace(/\bu\/s\b/g, "unserviceable").replace(/\bp\/n\b/g, "part number")
    .replace(/\bwo\b/g, "work order").replace(/\bpo\b/g, "purchase order")
    .replace(/\bawb\b/g, "air waybill").replace(/\bqty\b/g, "quantity")
    .replace(/\b[a-z]{5,}\b/g, correct);
  const words = new Set(terms(normalized));
  const engine = semantic && await getIndex();
  let vector;
  if (engine) {
    try { vector = await engine.encode(normalized); }
    catch (error) { console.warn("Using keyword search.", error.message); }
  }
  const mode = vector ? "hybrid" : "keyword";
  const ranked = entries.filter(entry => pool.includes(entry.record)).map(entry => {
    const lexical = bm25(entry, words);
    const similarity = vector ? Math.max(...engine.vectors.get(entry).map(doc =>
      vector.reduce((sum, v, i) => sum + v * doc[i], 0))) : 0;
    const score = similarity + Math.min(lexical, 15) * (vector ? .024 : .08);
    return {record: entry.record, lexical, similarity, score};
  }).sort((a,b) => b.score - a.score);
  const top = ranked[0];
  if (!top || !words.size || (vector ? top.score < .36 || (!top.lexical && top.similarity < .44) : top.lexical < 2)) {
    return {records: [], mode, note: "I couldn’t identify a form. Describe what happened, mention the department, or enter a form number."};
  }
  const matches = ranked.filter(item => item.score >= top.score * .78).slice(0, 3);
  if (matches.length > 1 && top.score - matches[1].score < .055) {
    return {records: [], mode, choices: matches.map(item => item.record.title), note: "Several forms could fit. Which task did you mean?"};
  }
  return {records: matches.map(item => item.record), mode};
}
module.exports = {search, getIndex};
