"use strict";
const catalog = [
  ["HD-AC-001", 3, "Component Shop Evaluation Request", "Component Shop", "Request a shop evaluation for a removed component with a reported issue.", "send removed part to the shop;send a removed component to the shop;shop assessment;bench check;workshop;faulty component;shop evaluation", "Component reference;Reason for evaluation;Supporting evidence"],
  ["HD-ST-002", 2, "Unused Material Return", "Stores", "Record an unused item being returned to Stores.", "return an unused part;return unused component;stores return;return stock;unopened material;unused item", "Item reference;Quantity;Reason for return"],
  ["HD-QA-003", 1, "Maintenance Finding Record", "Quality", "Record an observed finding and the supporting evidence for review.", "report a finding;defect photo;record damage;observed defect;report dent;dent photo;discrepancy", "Location;Observed condition;Evidence reference"],
  ["HD-TC-004", 4, "Missing Tool Report", "Tool Control", "Record a tool that cannot be accounted for.", "lost tool;missing tool;cannot find my tool;unaccounted tool", "Tool reference;Last known location;Reporter"],
  ["HD-TC-005", 2, "Tool Loan Record", "Tool Control", "Record the issue and return of a shared or borrowed tool.", "borrow tool;tool checkout;tool issue;return a borrowed tool;tool loan", "Tool reference;Borrower;Return status"],
  ["HD-TC-006", 1, "Damaged Tool Report", "Tool Control", "Record damage found on a shop tool.", "broken tool;damaged tool;cracked tool", "Tool reference;Observed damage;Reporter"],
  ["HD-TC-007", 2, "Calibration Status Query", "Tool Control", "Send a calibration status question about an item of equipment.", "calibration due;expired calibration;calibration status;cal due date", "Equipment reference;Query;Contact"],
  ["HD-ST-008", 1, "Material Identification Query", "Stores", "Request help identifying a material item from the information available.", "unknown part number;unknown pn;identify stock;material identification;unidentified item", "Markings;Related order;Supporting photo"],
  ["HD-ST-009", 2, "Material Shortage Record", "Stores", "Record a shortage or missing quantity against a material request.", "part out of stock;material shortage;missing quantity;not enough stock;short shipment", "Request reference;Requested quantity;Received quantity"],
  ["HD-ST-010", 1, "Packaging Damage Report", "Stores", "Record packaging damage observed when receiving material.", "box arrived crushed;damaged package;packaging damage;shipping damage;wet packaging", "Delivery reference;Packaging condition;Photo reference"],
  ["HD-QA-011", 2, "Controlled Document Change Request", "Quality", "Request a correction or update to a controlled form or document.", "correct a form;typo in form;update a document;change request;wrong wording", "Document reference;Requested change;Reason"],
  ["HD-QA-012", 1, "Document Access Request", "Quality", "Ask the document owner for access to a controlled document.", "cannot open document;access denied form;request document access;permission for a form", "Document reference;Business reason;Requester"],
  ["HD-QA-013", 1, "Photo Evidence Index", "Quality", "List photographs and their references for a finding or work package.", "index photos;photo log;attach pictures;photos for a finding;photo evidence", "Photo reference;Related record;Caption"],
  ["HD-AC-014", 1, "Component Receipt Record", "Component Shop", "Record the receipt of a component into the shop.", "shop receiving;component received;receipt record;log incoming component", "Component reference;Received from;Receipt date"],
  ["HD-AC-015", 2, "Component Condition Photo Record", "Component Shop", "Record the visible condition of a component in a photo set.", "part condition photos;component pictures;component condition;before photos", "Component reference;Photo reference;Condition note"],
  ["HD-PL-016", 1, "Shift Handover Note", "Planning", "Capture open items and ownership for the incoming shift.", "handover to night shift;shift handover;pass to next shift;unfinished work handover", "Work reference;Open item;Incoming owner"],
  ["HD-PL-017", 2, "Work Package Document Query", "Planning", "Ask Planning about a document missing from a work package.", "missing task card;missing work package document;work pack query;find job card;missing job card", "Work package reference;Expected document;Contact"],
  ["HD-PL-018", 1, "Work Package Closure Query", "Planning", "Ask about outstanding documentation before a work package is closed.", "cannot close work pack;closure query;close job pack;open documentation closeout", "Work package reference;Outstanding item;Contact"],
  ["HD-TR-019", 1, "Training Record Request", "Training", "Request a copy of a fictional training attendance record.", "get my training record;training attendance;course record;training certificate copy", "Employee reference;Course;Training date"],
  ["HD-TR-020", 1, "Training Session Feedback", "Training", "Capture feedback following a training session.", "course feedback;training session feedback;feedback on class", "Course;Feedback;Date"],
  ["HD-EN-021", 2, "Engineering Technical Query", "Engineering", "Send a written technical question to Engineering and track the response.", "ask engineering a question;engineering query;technical question for engineering;need engineering input", "Asset reference;Question;Background information;Requested response date"],
  ["HD-EN-022", 1, "Engineering Drawing Copy Request", "Engineering", "Request a copy of a fictional engineering drawing sheet held by Engineering.", "need a drawing;drawing copy;drawing request;engineering drawing;blueprint copy", "Drawing reference;Sheet and revision wanted;Purpose of request;Requester"],
  ["HD-EN-023", 3, "Engineering Improvement Proposal", "Engineering", "Submit an improvement idea for Engineering to review and log.", "suggest an improvement;improvement idea;engineering proposal;propose a change to engineering", "Proposal title;Current situation;Proposed improvement;Expected benefit"],
  ["HD-EN-024", 1, "Engineering Data Pack Request", "Engineering", "Ask Engineering to compile reference data for an internal project or review.", "engineering data pack;technical data pack;request engineering data;data package for project", "Project reference;Data needed;Intended use;Needed by date"],
  ["HD-RC-025", 2, "Archived Records Retrieval Request", "Technical Records", "Ask Technical Records to retrieve archived records for review.", "pull archived records;retrieve old records;archive retrieval;get historical records;records from archive", "Record type;Asset reference;Date range;Delivery format"],
  ["HD-RC-026", 1, "Records Entry Correction Request", "Technical Records", "Request correction of a clerical error in a technical records entry.", "fix a records entry;wrong entry in records;records correction;data entry error;typo in records", "Record reference;Entry as recorded;Proposed correction;Supporting evidence"],
  ["HD-RC-027", 1, "Records Continuity Gap Query", "Technical Records", "Flag an apparent gap in an asset's record history for follow-up.", "gap in records;missing history;records continuity;back to birth gap;history gap", "Asset reference;Period affected;Records reviewed;Contact"],
  ["HD-RC-028", 2, "Scanned Records Batch Log", "Technical Records", "Log a batch of paper records that have been scanned into the records system.", "scan records;upload scans;digitize paperwork;scanned pages log;scanning batch", "Batch reference;Source record;Page count;Scanned by"],
  ["HD-PR-029", 3, "Purchase Requisition", "Procurement", "Raise an internal request to buy a non-stock item or service.", "buy something;purchase request;raise a requisition;need to purchase;order a new item", "Item description;Quantity;Estimated cost;Cost centre;Required by date"],
  ["HD-PR-030", 1, "New Supplier Setup Request", "Procurement", "Ask Procurement to set up a new supplier in the fictional vendor list.", "add a new vendor;new supplier;vendor onboarding;supplier setup;register a supplier", "Supplier name;Goods or services offered;Supplier contact;Business reason"],
  ["HD-PR-031", 1, "Quotation Comparison Summary", "Procurement", "Summarise competing supplier quotations side by side for a purchase.", "compare quotes;quotation comparison;three quotes;vendor quotes;best price comparison", "Requisition reference;Supplier quotations;Price and lead time;Recommended supplier"],
  ["HD-PR-032", 2, "Purchase Order Amendment Request", "Procurement", "Request a change to the quantity, date or details of a raised purchase order.", "change a purchase order;amend po;po amendment;update order quantity;change delivery date on order", "Purchase order reference;Field to change;New value;Reason"],
  ["HD-LG-033", 2, "Outbound Shipment Request", "Logistics", "Ask Logistics to arrange dispatch of an item to an external address.", "ship something out;send a parcel;outbound shipment;arrange courier;dispatch request", "Consignee;Item description;Weight and dimensions;Requested ship date"],
  ["HD-LG-034", 1, "Inbound Delivery Tracking Query", "Logistics", "Ask Logistics to chase or trace an expected inbound delivery.", "where is my delivery;track a shipment;delivery tracking;late delivery;overdue delivery", "Order reference;Expected delivery date;Carrier;Contact"],
  ["HD-LG-035", 1, "Customs Paperwork Request", "Logistics", "Request copies of shipping paperwork for an international consignment.", "customs paperwork;import paperwork;export paperwork;commercial invoice copy;shipping paperwork", "Shipment reference;Paperwork needed;Destination country;Contact"],
  ["HD-LG-036", 1, "Shipping Container Tracking Record", "Logistics", "Track the location of reusable transit cases and shipping containers.", "track reusable containers;container log;transit case tracking;reusable shipping case;where is the transit case", "Container reference;Current location;Sent to;Expected back date"],
  ["HD-SF-037", 2, "Hazard Observation Report", "Safety", "Record a hazard or unsafe condition observed in the workplace.", "report a hazard;unsafe condition;safety hazard;slip hazard;trip hazard;spill on floor", "Location;Hazard observed;Date and time;Reporter (optional)"],
  ["HD-SF-038", 1, "Near Miss Report", "Safety", "Record an event that could have caused harm but did not.", "near miss;almost had an accident;close call;nearly got hurt", "Location;What happened;Date and time;Reporter (optional)"],
  ["HD-SF-039", 1, "Safety Suggestion Submission", "Safety", "Submit an idea to improve workplace safety.", "safety idea;safety suggestion;improve safety;make the workplace safer", "Area;Suggestion;Expected benefit;Submitted by"],
  ["HD-SF-040", 3, "Personal Protective Equipment Request", "Safety", "Request issue or replacement of personal protective equipment.", "ppe;ppe request;need safety glasses;ear protection;new gloves;hi vis vest;safety boots", "Item;Size;Work area;Requester"],
  ["HD-CM-041", 2, "Customer Quotation Request", "Commercial", "Ask Commercial to prepare a price quotation for a customer enquiry.", "quote for a customer;customer quote;price a job;pricing request;customer enquiry", "Customer;Scope summary;Requested quote date;Account manager"],
  ["HD-CM-042", 1, "Customer Complaint Record", "Commercial", "Record a customer complaint and who owns the response.", "customer complaint;unhappy customer;client complaint;customer feedback negative", "Customer;Complaint summary;Date received;Response owner"],
  ["HD-CM-043", 1, "Contract Scope Variation Request", "Commercial", "Request a commercial review of additional or changed scope on a customer contract.", "contract variation;scope change;extra work for customer;additional customer work;change scope of contract", "Contract reference;Scope change summary;Estimated effort;Requested by"],
  ["HD-CM-044", 1, "Customer Visit Request", "Commercial", "Plan a customer visit to the site and the hosting arrangements.", "customer visit;client tour;customer coming to site;host a customer", "Customer;Visit date;Attendees;Host"],
  ["HD-PC-045", 2, "Daily Production Status Report", "Production Control", "Summarise daily progress and blockers for an active work input.", "daily status;production status;progress update;daily report;end of day status", "Input reference;Progress summary;Blockers;Reported by"],
  ["HD-PC-046", 1, "Labour Hours Booking Correction", "Production Control", "Correct labour hours booked against the wrong job or date.", "wrong hours booked;fix my hours;timesheet correction;labor hours;hours booked to wrong job", "Employee reference;Job booked;Correct job;Hours affected"],
  ["HD-PC-047", 1, "Hangar Slot Change Request", "Production Control", "Request a change to a planned hangar slot or input date.", "move a hangar slot;change input date;reschedule hangar slot;slot change;delay induction date", "Input reference;Current slot;Requested slot;Reason"],
  ["HD-PC-048", 1, "Resource Shortfall Notice", "Production Control", "Flag a staffing or skills shortfall against a planned shift or input.", "not enough people;manpower shortage;staff shortfall;resource gap;short staffed", "Shift or input reference;Skill needed;Shortfall;Raised by"],
  ["HD-FC-049", 2, "Facility Fault Report", "Facilities", "Report a building or site fault to Facilities.", "broken light;hangar door fault;leaking roof;building fault;heating not working", "Location;Fault description;Date noticed;Reporter"],
  ["HD-FC-050", 1, "Hangar Bay Booking", "Facilities", "Reserve hangar floor space or a bay for a planned period.", "book hangar space;reserve a bay;bay booking;floor space booking", "Bay or area;Start date;End date;Requested by"],
  ["HD-FC-051", 1, "Visitor Site Access Request", "Facilities", "Arrange temporary site access and a pass for a visitor or contractor.", "visitor pass;guest access;contractor badge;site visitor;temporary pass", "Visitor name;Company;Visit date;Host"],
  ["HD-FC-052", 1, "Workstation Equipment Request", "Facilities", "Request desk furniture or office equipment for a workstation.", "need a desk;office chair;workstation setup;desk move;new monitor stand", "Location;Item requested;Reason;Requester"],
  ["HD-IT-053", 2, "System Account Access Request", "IT Services", "Request a user account or role for an internal business system.", "new login;system access;account access;software access;new user account", "System name;Role needed;Employee reference;Line manager"],
  ["HD-IT-054", 1, "Password Reset Request", "IT Services", "Ask IT Services to reset a password or unlock an account.", "forgot password;locked out;reset password;account locked", "System name;Employee reference;Contact number"],
  ["HD-IT-055", 1, "IT Hardware Fault Report", "IT Services", "Report a faulty laptop, tablet, printer or scanner.", "laptop broken;printer not working;scanner fault;tablet broken;computer problem", "Device reference;Fault description;Location;Reporter"],
  ["HD-IT-056", 1, "Software Installation Request", "IT Services", "Request installation of approved business software on a company device.", "install software;new application;software request;need a program installed", "Software name;Device reference;Business reason;Requester"],
  ["HD-AG-057", 1, "AOG Material Request", "AOG Desk", "Flag an urgent material need for an aircraft on ground and nominate a contact for updates.", "aog;aircraft on ground;urgent spares;aog parts", "Aircraft registration;Station;Part number and quantity;Required by (UTC);Station contact"],
  ["HD-AG-058", 2, "AOG Shipment Status Log", "AOG Desk", "Track shipment updates for an open AOG case across shifts.", "aog tracking;aog eta;urgent shipment status;aog handover", "AOG case;Air waybill;Last update (UTC);Estimated arrival (UTC);Next update owner"],
  ["HD-PR-059", 1, "Supplier Request for Quotation", "Procurement", "Collect price and lead time offers from suppliers against a requisition.", "rfq;supplier quote;request for quotation;vendor pricing", "Requisition number;Part number and quantity;Supplier list;Delivery location;Quote deadline"],
  ["HD-QA-060", 2, "Nonconformity Report", "Quality", "Refer a documented discrepancy to Quality for review and assignment.", "ncr;non conformance;non conformity;audit finding;raise an ncr", "Audit or job reference;Requirement reference;Observed discrepancy;Evidence reference;Assigned reviewer"],
  ["HD-QA-061", 1, "Corrective Action Follow-up", "Quality", "Track an action owner, due date and review evidence against a finding.", "capa;corrective action;action tracking;follow up finding", "Finding number;Action summary;Owner;Due date;Review evidence"],
  ["HD-CM-062", 1, "Component Warranty Claim", "Commercial", "Send a component claim and supporting references to Commercial for eligibility review.", "warranty;claim under warranty;warranty paperwork", "Customer;Part and serial numbers;Original shop order;Claim summary;Evidence reference"],
  ["HD-LG-063", 1, "Exchange Core Return Log", "Logistics", "Track the return of an exchange core to the supplier against the agreed due date.", "core return;exchange return;return core to vendor;rotable exchange", "Exchange order;Core part and serial numbers;Supplier;Return due date;Shipment reference"],
  ["HD-RC-064", 1, "Work Pack Transfer Register", "Technical Records", "Log a completed work pack handed over by Planning for indexing and archive.", "archive work pack;work package transfer;handover to records;workpack archive", "Aircraft registration;Work package number;Attachment count;Transferred by and date;Archive reference"],
  ["HD-AC-001", 1, "Component Shop Evaluation Request", "Component Shop", "Example of an archived revision.", "shop assessment", "Component reference;Reason for evaluation", "superseded"]
].map(([id, revision, title, owner, purpose, aliases, fields, revisionStatus = "current"]) => ({
  id, revision, title, owner, purpose, aliases: aliases.split(";"),
  fields: fields.split(";"), revisionStatus
}));

const current = catalog.filter(record => record.revisionStatus === "current");
const departments = [...new Set(current.map(record => record.owner))].sort();
const stopWords = new Set("a an and are at can could do does for form get help how i in is it latest me my need of on please should the to use want what where which with would".split(" "));
const synonyms = new Map(Object.entries({
  comp: "component", pn: "part", parts: "part", components: "component",
  returns: "return", returning: "return", returned: "return",
  tools: "tool", photos: "photo", pictures: "photo", picture: "photo",
  missng: "missing", componant: "component", pakage: "package",
  hrs: "hours", wrkshop: "workshop", doc: "document", docs: "document",
  quotes: "quotation", quote: "quotation", quotations: "quotation", suppliers: "supplier",
  orders: "order", ordered: "order", deliveries: "delivery", drawings: "drawing",
  evaluate: "evaluation", assessing: "evaluation",
  vendor: "supplier", vendors: "supplier", rotable: "component", workpack: "package",
  received: "receive", receiving: "receive", damaged: "damage",
  spares: "part", spare: "part", paperwork: "document", documents: "document"
}));

function tokenize(value) {
  return (value.toLowerCase().match(/[a-z0-9]+/g) || [])
    .map(word => synonyms.get(word) || word)
    .filter(word => !stopWords.has(word));
}

function score(record, tokens) {
  const title = new Set(tokenize(record.title));
  const keywords = new Set(tokenize(record.purpose + " " + record.aliases.join(" ")));
  const normalized = tokens.join(" ");
  const aliasMatches = record.aliases
    .map(alias => tokenize(alias).join(" "))
    .filter(alias => alias && (alias === normalized ||
      (alias.includes(" ") && (" " + normalized + " ").includes(" " + alias + " "))));
  let weight = aliasMatches.length * 12;
  const owner = new Set(tokenize(record.owner));
  for (const token of new Set(tokens)) {
    if (title.has(token)) weight += ["request", "report", "log", "record", "query"].includes(token) ? 4 : 6;
    else if (keywords.has(token)) weight += 2;
    if (owner.has(token)) weight += 3;
  }
  return weight;
}

function findForms(question, department = "") {
  const pool = department ? current.filter(item => item.owner === department) : current;
  const lower = question.toLowerCase();
  const intent = lower.replace(/\btorque (wrench|driver|spanner)s?\b/g, "tool");
  const isProcedure = /\b(torque|airworthy|airworthiness|repair limit|repair procedure|release to service|installation procedure|removal procedure|how (?:do i|can i|to|should i|do we) (?:remove|install|repair|inspect|tighten)|tightening (?:setting|value)|what (?:setting|value) (?:do|should)|step.by.step)\b/.test(intent);
  if (/^how (do i|to) install (business )?software\??$/.test(lower.trim())) return findForms("install software", department);
  if (isProcedure) return {records: [], note: "For maintenance instructions or limits, consult the applicable controlled source. This demo holds example administrative forms."};
  const idMatch = lower.match(/\bhd[\s-]*([a-z]{2})[\s-]*(\d{3})\b/);
  const revMatch = lower.match(/\brev(?:ision)?\.?\s*(\d+)\b/);
  if (idMatch) {
    const id = `HD-${idMatch[1].toUpperCase()}-${idMatch[2]}`;
    const record = current.find(item => item.id === id);
    if (!record) return {records: [], note: "That form number is absent from the sample catalog."};
    if (!pool.includes(record)) return {records: [], note: `This form belongs to ${record.owner}. Select All departments to find it.`};
    if (!revMatch || Number(revMatch[1]) === record.revision) return {records: [record]};
    const older = catalog.find(item => item.id === id && item.revision === Number(revMatch[1]));
    const lead = older ? `Revision ${older.revision} is superseded.` : `Revision ${revMatch[1]} is absent from the sample catalog.`;
    return {records: [record], note: `${lead} Revision ${record.revision} is current in this demo.`};
  }

  const tokens = tokenize(question);

  const exact = pool.filter(record => record.title.toLowerCase() === lower.trim());
  if (exact.length) return {records: exact};
  const owned = pool.filter(record => record.owner.toLowerCase() === lower.trim());
  if (owned.length) return {records: owned};
  const alias = pool.find(record => record.aliases.some(term => term.toLowerCase() === lower.trim()));
  if (alias) return {records: [alias]};
  const relatedToComponent = tokens.includes("component") || tokens.includes("part");
  const returnContext = ["unused", "stock", "unopened", "store", "stores"].some(word => tokens.includes(word));
  const shopContext = ["removed", "faulty", "evaluation", "shop", "workshop", "bench", "repair"].some(word => tokens.includes(word));
  if (!department && relatedToComponent && tokens.includes("return") && !returnContext && !shopContext && !tokens.includes("core") && !tokens.includes("warranty")) {
    return {records: [], choices: ["Unused Material Return", "Component Shop Evaluation Request", "Exchange Core Return Log", "Component Warranty Claim"],
      note: "What kind of return is this? Choose a form or describe what happened to the part."};
  }
  const ranked = pool.map(record => ({record, weight: score(record, tokens)}))
    .filter(item => item.weight >= 6)
    .sort((first, second) => second.weight - first.weight);
  if (!ranked.length) return {records: [], note: "Try a form number, a department, or a few more words about the task."};
  const best = ranked[0].weight;
  return {records: ranked.filter(item => item.weight >= best * 0.65).slice(0, 4).map(item => item.record)};
}

if (typeof module !== "undefined") {
  module.exports = { findForms, current, departments, tokenize };
}

