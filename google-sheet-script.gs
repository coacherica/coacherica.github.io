/**
 * WeDo Transformation quiz: lead tracker.
 * Paste this into Google Sheets > Extensions > Apps Script, then deploy as a Web app.
 * It creates two tabs by itself:
 *   Leads  - one row per person who finished the quiz ("Booked?" fills in when they book on Calendly)
 *   Funnel - every step (start, halfway, lead, book_click, booked) so you can see where people drop off
 */

const LEAD_COLS = ["Time","Name","WhatsApp","Email","Hot lead","Weakest pillar","Overall %",
  "Nutrition %","Movement %","Sleep & Stress %","Mindset %",
  "Goal","Tried before","Meals","Protein","Drinks","Night snacking","Strength","Steps","Sleep","Stress",
  "How attempts end","Belief","Location","Start","Commitment","Invest","Source","Booked?"];

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const funnel = sheet_(ss, "Funnel", ["Time","Step","Source","Name","WhatsApp"]);
  funnel.appendRow([new Date(), d.type, d.source || "", d.name || "", d.whatsapp ? "'" + d.whatsapp : ""]);

  const leads = sheet_(ss, "Leads", LEAD_COLS);
  if (d.type === "lead") {
    leads.appendRow([new Date(), d.name, "'" + d.whatsapp, d.email || "", d.hot, d.weakest, d.overall,
      d.foodPct, d.movePct, d.recoveryPct, d.mindsetPct,
      d.goal, d.past, d.meals, d.protein, d.drinks, d.night, d.strength, d.steps, d.sleep, d.stress,
      d.falloff, d.belief, d.location, d.start, d.commit, d.invest, d.source, ""]);
  }
  if (d.type === "booked" && d.whatsapp) {
    // mark the most recent row for this WhatsApp number as booked
    const data = leads.getDataRange().getValues();
    const target = String(d.whatsapp).replace(/\D/g, "");
    for (let r = data.length - 1; r >= 1; r--) {
      if (String(data[r][2]).replace(/\D/g, "") === target) {
        leads.getRange(r + 1, LEAD_COLS.length).setValue("YES " + new Date().toLocaleDateString());
        break;
      }
    }
  }
  return ContentService.createTextOutput("ok");
}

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
