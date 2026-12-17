# Hangar Desk v0.3

<img src="docs/search.png" width="840" alt="Hangar Desk: a plain-language question matched to the Material Shortage Record form by offline semantic and keyword search">

An independent personal project. All forms are fictional training samples written for this demo; none come from any employer or operator.

Hangar Desk searches 64 fictional training forms across 16 MRO departments. Use your organisation's controlled documents for operational work.

## Start on Windows

1. Download the ZIP from the [latest release](https://github.com/clisdan/hangar-desk/releases/latest) and extract the whole ZIP to a local folder. Keep the offline folder with the application.
2. Use Windows x64 with 64-bit Node.js 22 or later. The launcher opens the Node.js download page if Node is missing.
3. Double-click **Start Hangar Desk.bat**. Leave the console window open. Close it to stop the app.

The default settings run search locally without Ollama, an API key, a GPU or a network connection. The server listens on this computer only. The first sentence search builds an in-memory index. The app shows **Semantic and keyword search** for hybrid matches and **Catalog lookup** for direct results. If the encoder cannot load, keyword search remains available. Check the console for the cause and confirm you extracted the offline folder and are running x64 Node on Windows.

## Try a conversation

- Enter “I need to return a part”. Choose one of the four options or type “It's the replacement we didn't use” in the follow-up box. Ask “Who owns it?” or “What fields do I need?”
- Try “We ordered five units but only received three” or “Someone almost got injured in the hangar today”.
- Search **HD-AC-001 Rev 1** to see the current revision and superseded notice. Try **RFQ**, **PPE** or **AOG** for abbreviations.
- Select a department with the search empty to browse. A selection limits searches to that department. Example buttons search all departments.

The main search starts a new topic. Use **Send** for follow-ups. The app remembers the last result, the choices and a pending return question. You can say “the second one”. It shows recent messages in this tab. **New search** resets the conversation. The assistant uses limited conversation rules and can misunderstand a description. Check the title, purpose, owner and revision before choosing a form.

**Yes** and **No** save counts by top form ID or unmatched result in this browser's local storage. **Export local feedback** downloads those counts as JSON. No questions, conversations or field values are included. Clear site data to remove the counters. Feedback does not automatically change ranking.

## Practice forms

Open a form and use fictional data. Switch between related forms without losing entries in the tab. **Clear entries** clears the open form. Reloading or closing the page clears the drafts. **Print / Save PDF** prints the current form. No form entries are sent to the answer service. The app has no approval workflow, employee authentication or access controls. Department filters are for browsing. Company document ingestion and permissions integration are future work.

## Optional AI explanations

Edit settings.txt with Notepad, save it and restart. Keep **ai = off** for offline retrieval alone. With AI enabled, the optional answer button appears below matches. Ordinary searches always run on this PC.

- **ai = local** uses Ollama. Run Ollama and download a chat model first. Set local_model to its name or leave it blank for automatic selection.
- **ai = online** uses an OpenAI-compatible service. Fill in api_url, api_key and api_model. Startup checks the configured service. Clicking the online answer button sends the current question, selected source excerpts and any revision or context note to that service. Use only a provider authorised for the data. The key is stored in plain text in settings.txt. Never share a configured settings file.

The server checks cited IDs against the retrieved records. Review the text against the original form yourself. To start without the launcher, use `node server.cjs`. This reads HANGAR_MODEL, HANGAR_API_URL and HANGAR_API_KEY from the environment instead of settings.txt.

## Search and evaluation

Direct identifiers, current revisions, titles and aliases take priority. Other queries combine BM25 keyword scores with cosine similarity from a local quantized MiniLM encoder. Search also uses terminology expansion, conservative spelling correction and additional workplace descriptions. Near ties can produce a clarification. The index is rebuilt from the local catalog after a restart.

- `node --test server.test.cjs` runs API, conversation, retrieval and citation tests. The semantic tests require the bundled Windows x64 runtime. Generative AI transports are simulated.
- `node evaluate.cjs` checks 28 development examples.
- `node evaluate.cjs --validation` checks 15 additional examples. Both sets informed the final tuning. The first count measures the top recommendation. The offered count also includes alternatives and clarification choices.

## Bundled components

- [Xenova/all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9) supplies vocab.txt and onnx/model_quantized.onnx, renamed encoder.onnx. Apache 2.0 terms are in offline/LICENSE-Apache.txt. Model SHA-256 is afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1.
- [Microsoft ONNX Runtime 1.22.0](https://github.com/microsoft/onnxruntime/tree/v1.22.0) supplies the Windows x64 CPU runtime, Node binding and CommonJS components from onnxruntime-node and onnxruntime-common. See offline/LICENSE-ORT.txt and offline/ThirdPartyNotices.txt.
