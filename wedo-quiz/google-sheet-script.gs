/**
 * WeDo Transformation: quiz lead tracker + mini CRM
 * ------------------------------------------------------------------
 * Paste this into Google Sheets > Extensions > Apps Script, save,
 * then deploy as a Web app (see README step 4).
 *
 * Tabs it creates:
 *   Leads       - every quiz lead lands here automatically. Your CRM columns
 *                 (Status, Next follow-up, Last contact, Notes) sit right after
 *                 Name and WhatsApp. You can also type in leads by hand.
 *   Follow-ups  - who to message today (follow-up date is today or overdue)
 *   Dashboard   - pipeline counts, hot leads and where leads come from
 *   Funnel      - every quiz step (start, halfway, lead, book_click, booked)
 *
 * After pasting, reload the Sheet. A "WeDo CRM" menu appears.
 * Click WeDo CRM > Set up / refresh CRM once.
 */

const STATUSES = ["New lead", "Contacted", "Scan booked", "Scan done", "Consult done", "Joined", "Not now", "Not interested"];
const STATUS_COLOURS = {
  "New lead": "#fff2cc", "Contacted": "#cfe2f3", "Scan booked": "#d9d2e9", "Scan done": "#b4a7d6",
  "Consult done": "#f9cb9c", "Joined": "#b6d7a8", "Not now": "#eeeeee", "Not interested": "#cccccc"
};
const FOLLOW_UP_DAYS = 0; // new leads are due for a message the same day

const LEAD_COLS = ["Time", "Name", "WhatsApp", "Status", "Next follow-up", "Last contact", "Notes",
  "Hot lead", "Weakest pillar", "Overall %", "Nutrition %", "Movement %", "Sleep & Stress %", "Mindset %",
  "Goal", "Tried before", "Location", "Start", "Commitment", "Invest", "Email", "Consent", "Source", "Booked?",
  "Meals", "Protein", "Drinks", "Night snacking", "Strength", "Steps", "Sleep", "Stress", "How attempts end", "Belief"];

const C = {}; LEAD_COLS.forEach((h, i) => C[h] = i + 1);          // header -> column number
const L = h => colLetter_(C[h]);                                    // header -> column letter

/* ---------------- receives data from the quiz ---------------- */
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const funnel = sheet_(ss, "Funnel", ["Time", "Step", "Source", "Name", "WhatsApp"]);
  funnel.appendRow([new Date(), d.type, d.source || "", d.name || "", d.whatsapp ? "'" + d.whatsapp : ""]);

  const leads = sheet_(ss, "Leads", LEAD_COLS);
  if (d.type === "lead") {
    const due = new Date(); due.setHours(0, 0, 0, 0); due.setDate(due.getDate() + FOLLOW_UP_DAYS);
    const row = {
      "Time": new Date(), "Name": d.name, "WhatsApp": "'" + d.whatsapp, "Status": "New lead", "Next follow-up": due,
      "Hot lead": d.hot, "Weakest pillar": d.weakest, "Overall %": d.overall, "Nutrition %": d.foodPct,
      "Movement %": d.movePct, "Sleep & Stress %": d.recoveryPct, "Mindset %": d.mindsetPct,
      "Goal": d.goal, "Tried before": d.past, "Location": d.location, "Start": d.start, "Commitment": d.commit,
      "Invest": d.invest, "Email": d.email || "", "Consent": d.consent ? "YES " + new Date().toLocaleDateString() : "", "Source": d.source || "",
      "Meals": d.meals, "Protein": d.protein, "Drinks": d.drinks, "Night snacking": d.night, "Strength": d.strength,
      "Steps": d.steps, "Sleep": d.sleep, "Stress": d.stress, "How attempts end": d.falloff, "Belief": d.belief
    };
    leads.appendRow(LEAD_COLS.map(h => row[h] === undefined ? "" : row[h]));
  }
  if (d.type === "booked" && d.whatsapp) {
    const data = leads.getDataRange().getValues();
    const target = String(d.whatsapp).replace(/\D/g, "");
    for (let r = data.length - 1; r >= 1; r--) {
      if (String(data[r][C["WhatsApp"] - 1]).replace(/\D/g, "") === target) {
        leads.getRange(r + 1, C["Booked?"]).setValue("YES " + new Date().toLocaleDateString());
        leads.getRange(r + 1, C["Status"]).setValue("Scan booked");
        break;
      }
    }
  }
  return ContentService.createTextOutput("ok");
}

/* ---------------- menu ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu("WeDo CRM")
    .addItem("Set up / refresh CRM", "setupCRM")
    .addItem("Mark selected lead as contacted today", "markContacted")
    .addToUi();
}

/* Builds the dropdowns, colours, Follow-ups and Dashboard tabs. Safe to run again. */
function setupCRM() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const leads = sheet_(ss, "Leads", LEAD_COLS);
  sheet_(ss, "Funnel", ["Time", "Step", "Source", "Name", "WhatsApp"]);
  const rows = 2000;

  // Status dropdown + date pickers
  leads.getRange(2, C["Status"], rows).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  const dateRule = SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(true).build();
  leads.getRange(2, C["Next follow-up"], rows).setDataValidation(dateRule).setNumberFormat("d mmm yyyy");
  leads.getRange(2, C["Last contact"], rows).setDataValidation(dateRule).setNumberFormat("d mmm yyyy");
  leads.getRange(2, C["Time"], rows).setNumberFormat("d mmm yyyy, h:mm am/pm");

  // Colours
  const rules = [];
  STATUSES.forEach(s => rules.push(SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo(s).setBackground(STATUS_COLOURS[s]).setRanges([leads.getRange(2, C["Status"], rows)]).build()));
  const S = L("Status"), F = L("Next follow-up");
  rules.push(SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied(`=AND($${F}2<>"",$${F}2<=TODAY(),$${S}2<>"Joined",$${S}2<>"Not interested")`)
    .setBackground("#f4cccc").setFontColor("#990000").setBold(true)
    .setRanges([leads.getRange(2, C["Next follow-up"], rows)]).build());
  rules.push(SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo("YES").setBackground("#ffd21f").setBold(true)
    .setRanges([leads.getRange(2, C["Hot lead"], rows)]).build());
  leads.setConditionalFormatRules(rules);

  // Layout
  leads.setFrozenColumns(3);
  leads.setColumnWidth(C["Notes"], 260);
  leads.getRange(1, C["Status"], 1, 4).setBackground("#e3121b").setFontColor("#ffffff"); // CRM columns stand out

  buildFollowUps_(ss);
  buildDashboard_(ss);
  ss.setActiveSheet(ss.getSheetByName("Follow-ups"));
  SpreadsheetApp.getUi().alert("WeDo CRM is ready ✅\n\nCheck the Follow-ups tab each day. Update Status and Next follow-up in the Leads tab after every message.");
}

/* Select any cell in a lead's row, then use the menu: sets Last contact = today, follow-up in 2 days. */
function markContacted() {
  const sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== "Leads") { SpreadsheetApp.getUi().alert("Go to the Leads tab and click on the person's row first."); return; }
  const r = sh.getActiveCell().getRow(); if (r < 2) return;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const next = new Date(today); next.setDate(next.getDate() + 2);
  sh.getRange(r, C["Last contact"]).setValue(today);
  sh.getRange(r, C["Next follow-up"]).setValue(next);
  if (sh.getRange(r, C["Status"]).getValue() === "New lead") sh.getRange(r, C["Status"]).setValue("Contacted");
}

function buildFollowUps_(ss) {
  const sh = ss.getSheetByName("Follow-ups") || ss.insertSheet("Follow-ups", 0);
  sh.clear();
  sh.getRange("A1").setValue("📲 Message these people today").setFontSize(14).setFontWeight("bold");
  const head = ["Name", "WhatsApp", "Status", "Next follow-up", "Notes", "Hot lead", "Weakest pillar", "Location"];
  sh.getRange(2, 1, 1, head.length).setValues([head]).setFontWeight("bold").setBackground("#0a0a0a").setFontColor("#ffd21f");
  const cols = head.map(h => `Leads!${L(h)}2:${L(h)}`).join(",");
  const S = `Leads!${L("Status")}2:${L("Status")}`, F = `Leads!${L("Next follow-up")}2:${L("Next follow-up")}`;
  sh.getRange("A3").setFormula(
    `=IFERROR(SORT(FILTER({${cols}}, ${F}<>"", ${F}<=TODAY(), ${S}<>"Joined", ${S}<>"Not interested"), 4, TRUE), "🎉 No follow-ups due today")`);
  sh.getRange("D3:D").setNumberFormat("d mmm yyyy");
  sh.setColumnWidth(5, 260); sh.setFrozenRows(2);
}

function buildDashboard_(ss) {
  const sh = ss.getSheetByName("Dashboard") || ss.insertSheet("Dashboard", 1);
  sh.clear();
  const S = `Leads!${L("Status")}:${L("Status")}`, N = `Leads!${L("Name")}2:${L("Name")}`;
  sh.getRange("A1").setValue("WeDo CRM Dashboard").setFontSize(14).setFontWeight("bold");

  sh.getRange("A3:B3").setValues([["Pipeline", "Leads"]]);
  STATUSES.forEach((s, i) => { sh.getRange(4 + i, 1).setValue(s).setBackground(STATUS_COLOURS[s]);
    sh.getRange(4 + i, 2).setFormula(`=COUNTIF(${S},"${s}")`); });
  const t = 4 + STATUSES.length;
  sh.getRange(t, 1).setValue("Total leads").setFontWeight("bold");
  sh.getRange(t, 2).setFormula(`=COUNTA(${N})`).setFontWeight("bold");
  sh.getRange(t + 1, 1).setValue("Hot leads");
  sh.getRange(t + 1, 2).setFormula(`=COUNTIF(Leads!${L("Hot lead")}:${L("Hot lead")},"YES")`);
  sh.getRange(t + 2, 1).setValue("Joined rate");
  sh.getRange(t + 2, 2).setFormula(`=IFERROR(COUNTIF(${S},"Joined")/COUNTA(${N}),0)`).setNumberFormat("0%");
  sh.getRange(t + 3, 1).setValue("New leads this week");
  sh.getRange(t + 3, 2).setFormula(`=COUNTIFS(Leads!A2:A,">="&(TODAY()-WEEKDAY(TODAY(),3)))`);

  sh.getRange("D3:E3").setValues([["Lead source", "Leads"]]);
  sh.getRange("D4").setFormula(`=IFERROR(QUERY({Leads!${L("Source")}2:${L("Source")}, Leads!${L("Name")}2:${L("Name")}}, "select Col1, count(Col2) where Col2 is not null group by Col1 order by count(Col2) desc label count(Col2) ''", 0), "")`);

  sh.getRange("G3:H3").setValues([["Weakest pillar", "Leads"]]);
  sh.getRange("G4").setFormula(`=IFERROR(QUERY({Leads!${L("Weakest pillar")}2:${L("Weakest pillar")}, Leads!${L("Name")}2:${L("Name")}}, "select Col1, count(Col2) where Col1 is not null group by Col1 order by count(Col2) desc label count(Col2) ''", 0), "")`);

  ["A3:B3", "D3:E3", "G3:H3"].forEach(r => sh.getRange(r).setFontWeight("bold").setBackground("#0a0a0a").setFontColor("#ffd21f"));
  sh.setColumnWidth(1, 170); sh.setColumnWidth(4, 130); sh.setColumnWidth(7, 150);
}

/* ---------------- helpers ---------------- */
function sheet_(ss, name, header) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header);
    sh.getRange(1, 1, 1, header.length).setFontWeight("bold").setBackground("#0a0a0a").setFontColor("#ffd21f");
    sh.setFrozenRows(1);
  }
  return sh;
}

function colLetter_(n) {
  let s = "";
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
