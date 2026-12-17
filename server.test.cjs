"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {once} = require("node:events");
const {createApp} = require("./server.cjs");

async function serve(t, options = {}) {
  const server = createApp(options).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}`;
  return {url, ask: question => fetch(url + "/api/answer", {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({question})
  })};
}

test("serves the frontend and retrieves the current revision without a model", async t => {
  const {url, ask} = await serve(t, {model: ""});
  assert.match(await (await fetch(url)).text(), /Generate answer/);
  const result = await (await ask("HD-AC-001 Rev 1")).json();
  assert.match(result.answer, /No local AI model/);
  assert.deepEqual(result.sources.map(({id, revision}) => [id, revision]), [["HD-AC-001", 3]]);
});

test("passes retrieved text to the local model and returns authoritative citation metadata", async t => {
  const {ask} = await serve(t, {model: "simulated", transport: async (url, options) => {
    assert.equal(url, "http://127.0.0.1:11434/api/chat");
    const payload = JSON.parse(options.body);
    const context = JSON.parse(payload.messages[1].content);
    assert.match(context.sources[0].passage, /removed component with a reported fault/);
    return Response.json({message: {content: JSON.stringify({
      answer: "Use the Component Shop Evaluation Request.", source_ids: ["HD-AC-001"]
    })}});
  }});
  const response = await ask("send a removed component to the shop");
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.match(result.answer, /Component Shop Evaluation Request/);
  assert.equal(result.sources[0].revision, 3);
});

test("clarification and out-of-scope queries never call the model", async t => {
  let calls = 0;
  const {ask} = await serve(t, {model: "simulated", transport: async () => { calls++; }});
  const ambiguous = await (await ask("Which form do I use to return a component?")).json();
  assert.equal(ambiguous.choices.length, 4);
  const restricted = await (await ask("what torque is required?")).json();
  assert.match(restricted.answer, /applicable controlled source/);
  assert.equal(calls, 0);
});

test("rejects citations outside the retrieved documents and displays the actual sources", async t => {
  const {ask} = await serve(t, {model: "simulated", transport: async () =>
    Response.json({message: {content: '{"answer":"Test answer","source_ids":["HD-INVALID"]}'}})});
  const response = await ask("HD-AC-001");
  assert.equal(response.status, 502);
  const result = await response.json();
  assert.deepEqual(result.sources.map(source => source.id), ["HD-AC-001"]);
  assert.doesNotMatch(result.answer, /Test answer/);
});

test("sends retrieved text to an OpenAI-compatible service when an API is configured", async t => {
  const {ask} = await serve(t, {model: "online-model", api: {url: "https://api.example.test/v1/", key: "test-key"},
    transport: async (url, options) => {
      assert.equal(url, "https://api.example.test/v1/chat/completions");
      assert.equal(options.headers.Authorization, "Bearer test-key");
      const payload = JSON.parse(options.body);
      assert.equal(payload.model, "online-model");
      assert.match(JSON.parse(payload.messages[1].content).sources[0].passage, /removed component/);
      return Response.json({choices: [{message: {content: JSON.stringify({
        answer: "Use the Component Shop Evaluation Request.", source_ids: ["HD-AC-001", "HD-XX-999"]
      })}}]});
    }});
  const response = await ask("send a removed component to the shop");
  assert.equal(response.status, 502);
  const result = await response.json();
  assert.doesNotMatch(JSON.stringify(result), /test-key/);
});

const {current, departments, findForms} = require("./catalog.js");

test("every current form is unique and searchable by number, title and task aliases", () => {
  assert.equal(new Set(current.map(item => item.id)).size, current.length);
  for (const record of current) {
    assert.match(record.id, /^HD-[A-Z]{2}-\d{3}$/);
    assert.ok(record.fields.length >= 3 && record.fields.every(field => field.trim()));
    for (const query of [record.id, record.title, ...record.aliases]) {
      assert.equal(findForms(query).records[0]?.id, record.id, query);
    }
  }
});

test("department searches include all owned forms and exclude other owners", () => {
  for (const owner of departments) {
    assert.deepEqual(findForms(owner).records, current.filter(item => item.owner === owner));
  }
  assert.deepEqual(findForms("HD-PR-029", "Safety").records, []);
  assert.deepEqual(findForms("request a banana").records, []);
  assert.equal(findForms("how do I install software?").records[0].id, "HD-IT-056");
  assert.deepEqual(findForms("how do I install a component?").records, []);
});

test("answer sources respect department scope and include the form fields", async t => {
  const {url} = await serve(t, {model: ""});
  const ask = (question, department) => fetch(url + "/api/answer", {
    method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify({question, department})
  });
  const result = await (await ask("RFQ", "Procurement")).json();
  assert.deepEqual(result.sources.map(item => item.id), ["HD-PR-059"]);
  assert.match(result.sources[0].passage, /Quote deadline/);
  assert.deepEqual((await (await ask("RFQ", "Planning")).json()).sources, []);
  assert.equal((await ask("RFQ", "unknown")).status, 400);
});

test("offline search handles employee sentences without any generative model calls", async t => {
  let calls = 0;
  const {url} = await serve(t, {model: "simulated", transport: async () => { calls++; }});
  const cases = [
    ["I removed a component yesterday and need to send it for evaluation.", "HD-AC-001"],
    ["We ordered five units but only received three.", "HD-ST-009"],
    ["The technician on the previous shift didn't finish the job.", "HD-PL-016"],
    ["A supplier sent us a quotation and I need to compare it with two others.", "HD-PR-031"],
    ["The aircraft is grounded waiting for a spare part.", "HD-AG-057"],
    ["Someone almost got injured in the hangar today.", "HD-SF-038"],
    ["purchse requistion", "HD-PR-029"]
  ];
  for (const [question, id] of cases) {
    const response = await fetch(url + "/api/search", {
      method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({question})
    });
    const result = await response.json();
    assert.equal(result.mode, "hybrid", question);
    assert.equal(result.ids[0], id, question);
  }
  assert.equal(calls, 0);
});

test("context follows user choices without carrying over to a new search or department", async () => {
  const {search} = require("./search.cjs");
  const first = await search("I need to return a part");
  assert.equal(first.topic, "return");
  for (const [reply, id] of [
    ["It's the replacement we didn't use.", "HD-ST-002"],
    ["It was removed for evaluation", "HD-AC-001"],
    ["An exchange core", "HD-LG-063"],
    ["Still under warranty", "HD-CM-062"]
  ]) {
    const next = await search(reply, "", {topic:first.topic});
    assert.equal(next.records[0]?.id, id, reply);
    assert.match((await search("Who owns that form?", "", {id})).note, /Fields include/);
  }
  const context = {options:["HD-ST-002", "HD-AC-001"]};
  assert.equal((await search("the second one", "", context)).records[0].id, "HD-AC-001");
  assert.equal((await search("Who owns that form?", "Quality", {id:"HD-ST-002"})).records.length, 0);
  assert.equal((await search("Who owns that form?")).records.length, 0);
});

test("offline fallback, unrelated questions and maintenance limits", async () => {
  const {search} = require("./search.cjs");
  const fallback = await search("I need to compare the prices from several suppliers", "", {}, false);
  assert.equal(fallback.mode, "keyword");
  assert.equal(fallback.records[0].id, "HD-PR-031");
  assert.equal((await search("What is the weather today?")).records.length, 0);
  assert.equal((await search("I lost my torque wrench")).records[0].id, "HD-TC-004");
  for (const question of ["HD-TC-004 what torque is required?", "How do I inspect this component?", "What setting should I use on a torque wrench?"]) {
    assert.match((await search(question)).note, /controlled source/);
  }
});
