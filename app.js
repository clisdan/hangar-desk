"use strict";
const query = document.querySelector("#query");
const heading = document.querySelector("#heading");
const status = document.querySelector("#status");
const actions = document.querySelector("#actions");
const results = document.querySelector("#results");
const preview = document.querySelector("#preview");
const department = document.querySelector("#department");
const clearFilters = document.querySelector("#clear");
const drafts = new Map();
const relatedGroups = [
  ["AC-001","AC-014","AC-015","LG-033"],
  ["ST-009","PR-029","PR-059","PR-031","LG-034"],
  ["AG-057","ST-009","AG-058","LG-034"],
  ["QA-003","QA-060","QA-061"],
  ["AC-001","CM-062","LG-063"],
  ["PL-018","RC-064","RC-028"],
  ["ST-010","QA-003","QA-013"],
  ["PL-017","EN-021","EN-024","RC-025"],
  ["PL-018","RC-026","RC-027","RC-028"],
  ["PL-016","PC-045","PC-048"],
  ["PC-047","FC-050","CM-043"],
  ["CM-044","FC-051"],
  ["LG-033","LG-035","LG-036"],
  ["SF-037","SF-038","SF-039"],
  ["FC-052","IT-053","IT-056"]
];
for (const owner of departments) {
  department.add(new Option(`${owner} (${current.filter(item => item.owner === owner).length})`, owner));
}

function element(tag, value, className) {
  const item = document.createElement(tag);
  item.textContent = value;
  if (className) item.className = className;
  return item;
}

function details(record) {
  document.querySelector("#document-title").textContent = record.title;
  document.querySelector("#document-meta").textContent = metadata(record);
  document.querySelector("#document-purpose").textContent = record.purpose;
  const values = drafts.get(record.id) || [];
  document.querySelector("#document-fields").replaceChildren(...record.fields.map((field, index) => {
    const label = element("label", field);
    const input = element("textarea", "");
    input.rows = 2;
    input.autocomplete = "off";
    input.value = values[index] || "";
    const printed = element("span", input.value, "printed");
    input.addEventListener("input", () => {
      printed.textContent = values[index] = input.value;
      drafts.set(record.id, values);
    });
    label.append(input, printed);
    return label;
  }));
  document.querySelector("#discard").onclick = () => {
    if (values.some(Boolean) && !confirm("Clear all entries on this form?")) return;
    drafts.delete(record.id);
    details(record);
  };
  const related = document.querySelector("#related");
  related.replaceChildren();
  const ids = relatedGroups.filter(group => group.includes(record.id.slice(3))).flat();
  for (const item of current.filter(item => item !== record && ids.includes(item.id.slice(3)))) {
    if (!related.childElementCount) related.append(element("strong", "Related forms"));
    const button = element("button", item.title + " · " + item.owner, "chip");
    button.onclick = () => details(item);
    related.append(button);
  }
  if (!preview.open) preview.showModal();
  preview.scrollTop = 0;
  preview.querySelector(".close").focus({preventScroll:true});
}
document.querySelector("#print").onclick = () => window.print();

function metadata(record) {
  return `${record.id} · Rev ${record.revision} · ${record.owner}`;
}

function render(title, note, records, choices = []) {
  clearFilters.hidden = !department.value && !query.value;
  heading.textContent = title;
  status.textContent = note;
  actions.replaceChildren(...choices.map(choice => {
    const button = element("button", choice, "chip");
    button.addEventListener("click", () => {
      runSearch(choice, true);

    });
    return button;
  }));
  results.replaceChildren(...records.map(record => {
    const card = element("article", "", "card");
    card.id = "form-" + record.id;
    const open = element("button", "Open form →", "result-button");
    open.setAttribute("aria-label", "Open sample form: " + record.title);
    open.addEventListener("click", () => details(record));
    const meta = element("div", `${record.id} · Rev ${record.revision}`, "meta");
    meta.append(element("span", record.owner, "owner"));
    card.append(meta, element("h3", record.title), element("p", record.purpose), open);
    return card;
  }));
}

const conversation = document.querySelector("#conversation");
const reply = document.querySelector("#reply");
const followUp = reply.querySelector("input");
const feedback = document.querySelector("#feedback");
const modeText = document.querySelector("#search-mode");
let pendingSearch, activeContext = {}, context = {};
let lastMessage = "";

function readFeedback() {
  try { return JSON.parse(localStorage.getItem("hangar-feedback-v1")) || {}; }
  catch { return {}; }
}

function showFeedback(id) {
  feedback.replaceChildren(element("span", "Was this helpful?"));
  for (const label of ["Yes", "No"]) {
    const vote = element("button", label, "chip");
    vote.onclick = () => {
      const data = readFeedback();
      const key = id || "unmatched";
      const counts = data[key] ||= {Yes: 0, No: 0};
      counts[label]++;
      try {
        localStorage.setItem("hangar-feedback-v1", JSON.stringify(data));
        feedback.textContent = "Feedback saved on this device.";
      } catch { feedback.textContent = "Browser storage unavailable. Feedback was not saved."; }
      if (label === "No") followUp.focus();
    };
    feedback.append(vote);
  }
}

document.querySelector("#feedback-export").onclick = () => {
  const link = element("a", "");
  link.download = "hangar-feedback.json";
  link.href = URL.createObjectURL(new Blob([JSON.stringify(readFeedback(), null, 2)], {type:"application/json"}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

async function runSearch(question, continuing = false) {
  const cleanQuestion = question.trim();
  pendingSearch?.abort();
  resetAnswer();
  modeText.textContent = "";
  feedback.replaceChildren();
  if (!continuing) {
    conversation.replaceChildren();
    context = {};
    lastMessage = "";
    query.value = cleanQuestion;
  }
  reply.hidden = true;
  followUp.value = "";
  if (!cleanQuestion) {
    const forms = department.value ? current.filter(item => item.owner === department.value) : current;
    const count = department.value ? "" : ` across ${departments.length} departments`;
    render(department.value || "All documents", `${forms.length} current training forms${count}`, forms);
    return;
  }
  if (lastMessage) conversation.append(element("p", lastMessage));
  conversation.append(element("p", cleanQuestion, "question"));
  while (conversation.childElementCount > 11) conversation.firstChild.remove();
  conversation.scrollTop = conversation.scrollHeight;
  render("Searching on this PC…", "", []);
  const request = pendingSearch = new AbortController();
  activeContext = context;
  const payload = {question: cleanQuestion, department: department.value, context};
  let result;
  try {
    const response = await fetch("/api/search", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify(payload), signal:request.signal
    });
    if (!response.ok) throw new Error("Search failed");
    result = await response.json();
    result.records = result.ids.map(id => current.find(r => r.id === id)).filter(Boolean);
  } catch {
    if (request.signal.aborted) return;
    result = {...findForms(cleanQuestion, department.value), mode:"browser"};
  }
  if (request.signal.aborted) return;
  const {records, note, choices, mode, topic, answerMode} = result;
  const first = records[0];
  const options = choices ? choices.map(title => current.find(r => r.title === title)?.id) : records.map(r => r.id);
  context = {id:first?.id, topic, options};
  const title = choices ? "One detail first" : first ? (records.length === 1 ? "Suggested form" : "Matching forms") : "No matching form";
  lastMessage = note || (first ? `I found ${first.title} · ${metadata(first)}.` : "Try adding more details.");
  render(title, lastMessage, records, choices);
  modeText.textContent = ({hybrid:"Offline · Semantic and keyword search", keyword:"Offline · Keyword search only",
    browser:"Server unavailable · Basic browser search only"})[mode] || "Offline · Catalog lookup";
  reply.hidden = false;
  followUp.placeholder = choices ? "Describe it in your own words" : first ? "Ask about fields or owner" : "Describe the task in more detail";
  if (reply.getBoundingClientRect().bottom > window.innerHeight) {
    conversation.scrollIntoView({block:"start"});
  }
  if (continuing) followUp.focus({preventScroll:true});
  if (first && answerMode && answerMode !== "off") {
    activeQuestion = cleanQuestion;
    answerPanel.hidden = false;
    generateButton.textContent = answerMode === "online" ? "Send question and sources to online AI" : "Generate answer with local AI";
  }
  showFeedback(first?.id);
}

reply.onsubmit = event => {
  event.preventDefault();
  if (followUp.value.trim()) runSearch(followUp.value, true);
};

document.querySelector("#search-form").addEventListener("submit", event => {
  event.preventDefault();
  runSearch(query.value);
});
document.querySelectorAll("[data-query]").forEach(button => {
  button.addEventListener("click", () => {
    department.value = "";
    runSearch(button.dataset.query);
  });
});
function browseAll() {
  department.value = "";
  runSearch("");
}
department.addEventListener("change", () => runSearch(query.value));
query.addEventListener("input", () => {
  resetAnswer();
  if (!query.value) runSearch("");
});
clearFilters.onclick = browseAll;
document.querySelector("#browse").onclick = () => {
  browseAll();
  department.focus();
};

const answerPanel = document.querySelector("#answer");
const generateButton = document.querySelector("#generate");
const answerText = document.querySelector("#answer-text");
const sourceList = document.querySelector("#sources");
let activeQuestion = "";
let pendingAnswer;

function resetAnswer() {
  pendingAnswer?.abort();
  pendingAnswer = undefined;
  activeQuestion = "";
  answerPanel.hidden = true;
  generateButton.disabled = false;
  answerText.textContent = "";
  sourceList.replaceChildren();
}

generateButton.addEventListener("click", async () => {
  if (!activeQuestion || pendingAnswer) return;
  const request = new AbortController();
  pendingAnswer = request;
  generateButton.disabled = true;
  answerText.textContent = "Reading the matching sample documents…";
  sourceList.replaceChildren();
  try {
    const response = await fetch("/api/answer", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({question: activeQuestion, department: department.value, context: activeContext}),
      signal: request.signal
    });
    const result = await response.json();
    if (pendingAnswer !== request) return;
    answerText.textContent = result.answer || result.message || "Unable to generate an answer.";
    sourceList.replaceChildren(...(result.sources || []).map(source => {
      const row = element("li", "");
      const link = element("a", `${source.title} · ${source.id} · Rev ${source.revision}`);
      link.href = "#form-" + source.id;
      row.append(link, document.createTextNode(" — " + source.passage));
      return row;
    }));
  } catch {
    if (pendingAnswer === request) answerText.textContent = "The local server could not generate an answer. You can still open the matching forms below.";
  } finally {
    if (pendingAnswer === request) {
      pendingAnswer = undefined;
      generateButton.disabled = false;
    }
  }
});
browseAll();

