"use strict";
// Launcher logic for Hangar Desk. "Start Hangar Desk.bat" runs this file.
// It reads settings.txt, checks the chosen AI, starts the server and opens the browser.
const {readFileSync, writeFileSync, existsSync} = require("node:fs");
const {join} = require("node:path");
const {spawn} = require("node:child_process");

const OLLAMA = "http://127.0.0.1:11434";
const PORT = Number(process.env.HANGAR_PORT || 8765);
const ADDRESS = `http://127.0.0.1:${PORT}`;
const SETTINGS_FILE = join(__dirname, "settings.txt");

const SETTINGS_TEMPLATE = `# Hangar Desk settings. Edit with Notepad, save, then start Hangar Desk again.
# Lines starting with # are notes and are ignored.

# Which AI writes the answers:
#   local  = Ollama on this computer (nothing leaves this PC)
#   online = an online AI service with an API key (your question and the
#            matching form excerpts are sent to that service)
#   off    = no AI answers, search only
ai = off

# --- Local (Ollama) ---
# Leave blank to use the first model downloaded in the Ollama app,
# or type a model name exactly as Ollama shows it.
local_model =

# --- Online (any OpenAI-compatible service) ---
# api_url examples:
#   OpenAI:      https://api.openai.com/v1
#   OpenRouter:  https://openrouter.ai/api/v1
#   Groq:        https://api.groq.com/openai/v1
#   Mistral:     https://api.mistral.ai/v1
# api_model is the model name from your provider's website.
# The key is stored in this file as plain text. Do not share this file.
api_url =
api_key =
api_model =
`;

function say(text = "") { console.log(text); }

function parseSettings(text) {
  const settings = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const at = line.indexOf("=");
    if (at < 1) continue;
    settings[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return settings;
}

function readSettings() {
  if (!existsSync(SETTINGS_FILE)) {
    try { writeFileSync(SETTINGS_FILE, SETTINGS_TEMPLATE.replace(/\n/g, "\r\n")); } catch {}
  }
  const settings = existsSync(SETTINGS_FILE) ? parseSettings(readFileSync(SETTINGS_FILE, "utf8")) : {};
  if (process.env.HANGAR_MODEL && !settings.local_model) settings.local_model = process.env.HANGAR_MODEL;
  return settings;
}

async function installedModels() {
  try {
    const response = await fetch(OLLAMA + "/api/tags", {signal: AbortSignal.timeout(3000)});
    if (!response.ok) return null;
    const body = await response.json();
    return (body.models || []).map(model => model.name).filter(Boolean);
  } catch {
    return null;
  }
}

// Embedding-only models cannot write answers, so they are never picked automatically.
function pickModel(wanted, installed) {
  if (wanted) {
    const match = installed.find(name => name === wanted || name === wanted + ":latest");
    return {model: match || wanted, found: Boolean(match)};
  }
  const chat = installed.find(name => !/embed/i.test(name));
  return {model: chat || "", found: Boolean(chat)};
}

async function setUpLocal(settings) {
  const wanted = settings.local_model || "";
  const installed = await installedModels();
  if (installed === null) {
    say("AI answers are OFF: the Ollama app is not running.");
    say("  To turn them on, open Ollama from the Start menu, wait until its llama");
    say("  icon appears near the clock, then close this window and double-click");
    say("  Start Hangar Desk again.");
    return "";
  }
  if (!installed.length) {
    say("AI answers are OFF: Ollama has no models downloaded yet.");
    say("  In the Ollama app, pick a model and send it any message to download it.");
    say("  When the download finishes, close this window and start Hangar Desk again.");
    return "";
  }
  const pick = pickModel(wanted, installed);
  if (wanted && !pick.found) {
    say(`AI answers are OFF: the model "${wanted}" in settings.txt is not downloaded in Ollama.`);
    say("  Downloaded models: " + installed.join(", "));
    say("  Fix local_model in settings.txt, or leave it blank to use the first chat model.");
    return "";
  }
  if (!pick.model) {
    say("AI answers are OFF: Ollama only has embedding models, which cannot write answers.");
    say("  In the Ollama app, download a chat model, then start Hangar Desk again.");
    return "";
  }
  say(`AI answers are ON, using the local model "${pick.model}".`);
  if (!wanted && installed.length > 1) say("  To use a different model, set local_model in settings.txt.");
  return pick.model;
}

async function setUpOnline(settings) {
  const url = settings.api_url || "", key = settings.api_key || "", model = settings.api_model || "";
  const missing = [!url && "api_url", !key && "api_key", !model && "api_model"].filter(Boolean);
  if (missing.length) {
    say("AI answers are OFF: settings.txt says ai = online but these are blank: " + missing.join(", ") + ".");
    say("  Fill them in with Notepad, save, then start Hangar Desk again.");
    return null;
  }
  if (!/^https:\/\//i.test(url)) {
    say("AI answers are OFF: api_url must start with https://");
    return null;
  }
  try {
    const response = await fetch(url.replace(/\/+$/, "") + "/models", {
      headers: {Authorization: "Bearer " + key}, signal: AbortSignal.timeout(8000)
    });
    if (response.status === 401 || response.status === 403) {
      say("AI answers are OFF: the online service rejected the API key in settings.txt.");
      say("  Check api_key and api_url, then start Hangar Desk again.");
      return null;
    }
  } catch {
    say("Note: the online service could not be reached just now. Check your internet");
    say("  connection and api_url if answers fail.");
  }
  say(`AI answers are ON, using the online model "${model}" at ${new URL(url).host}.`);
  say("  Your questions and matching form excerpts are sent to that service.");
  return {model, api: {url, key}};
}

function openBrowser() {
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", ADDRESS]]
    : process.platform === "darwin" ? ["open", [ADDRESS]] : ["xdg-open", [ADDRESS]];
  try {
    const child = spawn(cmd, args, {detached: true, stdio: "ignore"});
    child.on("error", () => say(`Open ${ADDRESS} in your browser.`));
    child.unref();
  } catch {
    say(`Open ${ADDRESS} in your browser.`);
  }
}

async function alreadyRunning() {
  try {
    const response = await fetch(ADDRESS, {signal: AbortSignal.timeout(2000)});
    return /Generate answer/.test(await response.text());
  } catch {
    return false;
  }
}

async function main() {
  say("Starting Hangar Desk...");
  say();
  if (await alreadyRunning()) {
    say("Hangar Desk is already running in another window. Opening your browser.");
    say("To apply changed settings, close that other window first and start again.");
    openBrowser();
    return;
  }

  const settings = readSettings();
  const mode = (settings.ai || "local").toLowerCase();
  let options = {model: "", api: {url: "", key: ""}};
  if (mode === "online") {
    options = (await setUpOnline(settings)) || options;
  } else if (mode === "off") {
    say("AI answers are OFF (ai = off in settings.txt).");
  } else {
    if (mode !== "local") say(`settings.txt has ai = ${settings.ai}, which is not local, online or off. Using local.`);
    options.model = await setUpLocal(settings);
  }
  say("Offline document search runs independently of AI answers. To change answers, edit settings.txt.");
  say();

  const {createApp} = require("./server.cjs");
  const server = createApp(options);
  server.on("error", error => {
    say(error.code === "EADDRINUSE"
      ? `Another program is already using port ${PORT}. Close it and try again.`
      : "Hangar Desk could not start: " + error.message);
    process.exitCode = 1;
  });
  server.listen(PORT, "127.0.0.1", () => {
    say(`Hangar Desk is open at ${ADDRESS}`);
    say("Keep this window open while you use it. Close the window to stop Hangar Desk.");
    openBrowser();
  });
}

if (require.main === module) {
  main().catch(error => { say("Hangar Desk could not start: " + error.message); process.exitCode = 1; });
}
module.exports = {parseSettings, pickModel, SETTINGS_TEMPLATE};
