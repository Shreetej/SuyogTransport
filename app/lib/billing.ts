// Monthly bill: one client, all of a month's trips, in the Suyog Transport
// printed format. Mirrors invoice_extractor/billing.py so the printed bill
// matches the harness output.
import { AMOUNT, type Entry } from "./types";

export const FIRM = {
  name: "SUYOG TRANSPORT",
  tagline: "Fleet Owners & Transport Contractors",
  address: "A-33/5, M.G. Complex, Sector-14, Vashi, Navi Mumbai - 400 704",
  mobiles: "9820467270, 9594773939",
};

export interface BillMeta {
  toParty: string;
  billNo: string;
  billDate: string;
  period: string; // "August 2026"
}

export function indianFmt(n: number): string {
  if (!n) return "";
  const neg = n < 0;
  const s = String(Math.abs(Math.round(n)));
  let out = s;
  if (s.length > 3) {
    const head = s.slice(0, -3).replace(/\B(?=(\d\d)+(?!\d))/g, ",");
    out = `${head},${s.slice(-3)}`;
  }
  return (neg ? "-" : "") + out;
}

export function billTotal(entries: Entry[]): number {
  return entries.reduce((sum, e) => sum + AMOUNT(e), 0);
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 12345 -> "Twelve Thousand Three Hundred Forty Five" (Indian system). */
export function rupeesInWords(value: number): string {
  let n = Math.round(Math.abs(value));
  if (n === 0) return "Zero";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
    "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x: number): string =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? " " + ones[x % 10] : ""}`;
  const three = (x: number): string => {
    const h = Math.floor(x / 100);
    const rest = x % 100;
    return [h ? `${ones[h]} Hundred` : "", rest ? two(rest) : ""].filter(Boolean).join(" ");
  };
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000); n %= 10_000_000;
  const lakh = Math.floor(n / 100_000); n %= 100_000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(`${two(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (n) parts.push(three(n));
  return parts.join(" ");
}

const ROWS_PER_PAGE = 20;
const INK_RED = "#D0332B"; // the pad's vermilion

/**
 * The firm's printed bill pad (A4 landscape): truck + deity artwork lifted
 * from the pad (public/bill/), column rules only, "Total" in the From To
 * column, Rs. in words and "For SUYOG TRANSPORT". Same layout as
 * invoice_extractor/billing.py render_bill_html.
 */
export function renderBillHtml(entries: Entry[], meta: BillMeta): string {
  const total = billTotal(entries);
  const pages: Entry[][] = [];
  for (let i = 0; i < entries.length; i += ROWS_PER_PAGE) pages.push(entries.slice(i, i + ROWS_PER_PAGE));
  if (pages.length === 0) pages.push([]);

  const mobiles = FIRM.mobiles.split(",").map((m) => esc(m.trim())).filter(Boolean).join("<br>");
  const head = `<div class="head">
    <div class="l"><img class="logo-l" src="/bill/truck.png" alt=""></div>
    <div class="firm">
      <div class="name"><span class="s">SUYOG</span> <span class="t">TRANSPORT</span></div>
      <div class="tag">${esc(FIRM.tagline).toUpperCase()}</div>
      <div class="addr">${esc(FIRM.address)}.</div>
    </div>
    <div class="r">
      <div class="mob"><span class="k">Mobile :</span><span>${mobiles}</span></div>
      <img class="logo-r" src="/bill/deity.png" alt="">
    </div>
  </div>
  <div class="meta">
    <div class="row">
      <div><b>Bill No.</b> <span class="fill bn">${esc(meta.billNo)}</span></div>
      <div><b>Date :</b> <span class="fill dt">${esc(meta.billDate)}</span></div>
    </div>
    <div class="row to"><b>To</b> <span class="fill grow">${esc(meta.toParty)}</span></div>
  </div>`;

  const colgroup =
    "<colgroup><col style='width:8%'><col style='width:6%'><col style='width:11%'>" +
    "<col style='width:24%'><col style='width:7%'><col style='width:8.5%'><col style='width:8%'>" +
    "<col style='width:7%'><col style='width:7%'><col style='width:9.5%'></colgroup>";
  const thead =
    "<thead><tr><th>Date</th><th>LR</th><th>Truck No.</th><th>From To</th><th>Qty</th>" +
    "<th>Freight</th><th>Unloading</th><th>Toll</th><th>Other</th><th>Total Amount</th></tr></thead>";
  const stretch = "<tr class='stretch'>" + "<td></td>".repeat(10) + "</tr>";
  const totalRow = (label: string, value: number, cls: string): string =>
    `<tr class='${cls}'><td></td><td></td><td></td><td class='lbl'>${label}</td>` +
    `<td></td><td></td><td></td><td></td><td></td><td class='n'>${indianFmt(value)}</td></tr>`;

  let running = 0;
  const sheets = pages.map((page, pi) => {
    const isLast = pi === pages.length - 1;
    const body: string[] = [];
    if (pi > 0) body.push(totalRow("Brought Forward", running, "carry"));
    for (const e of page) {
      const route = [e.origin, e.destination].filter(Boolean).join(" to ");
      const amount = AMOUNT(e);
      body.push(
        "<tr class='trip'>" +
          `<td class='c'>${esc(e.date)}</td>` +
          `<td class='c'>${esc(e.lrNo)}</td><td class='c'>${esc(e.truckNo)}</td>` +
          `<td>${esc(route)}</td><td class='c'>${esc(e.quantity)}</td>` +
          `<td class='n'>${indianFmt(e.freight)}</td><td class='n'>${indianFmt(e.unloading)}</td>` +
          `<td class='n'>${indianFmt(e.toll)}</td><td class='n'>${indianFmt(e.other)}</td>` +
          `<td class='n'>${indianFmt(amount)}</td></tr>`,
      );
      running += amount;
    }
    body.push(stretch);
    const footRow = isLast ? totalRow("Total", total, "grand") : totalRow("Carried Forward", running, "carry");
    const footBlock = isLast
      ? `<div class="foot">
    <div class="words">
      <div class="ln"><b>Rs.</b> <span class="fill grow">${esc(rupeesInWords(total))} Only</span></div>
      <div class="ln"><span class="fill grow"></span></div>
    </div>
    <div class="sign"><div class="for">For SUYOG TRANSPORT</div><div class="prop">Proprietor</div></div>
  </div>`
      : `<div class="foot cont"><div>Continued on page ${pi + 2} …</div><div>Page ${pi + 1} of ${pages.length}</div></div>`;
    return `<div class="sheet${isLast ? " last" : ""}">${head}
<table>${colgroup}${thead}<tbody>${body.join("\n")}</tbody><tfoot>${footRow}</tfoot></table>
${footBlock}</div>`;
  });

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(FIRM.name)} — Bill ${esc(meta.billNo)} · ${esc(meta.period)}</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;background:#e9e9ee;font-family:Arial,Helvetica,sans-serif;color:#151515}
  .sheet{width:297mm;height:210mm;margin:12px auto;background:#fff;padding:8mm 10mm 7mm;box-shadow:0 6px 30px rgba(0,0,0,.18);display:flex;flex-direction:column;page-break-after:always}
  .sheet.last{page-break-after:auto}
  .head{display:grid;grid-template-columns:150px 1fr 150px;align-items:start}
  .head .l{padding-top:4px}
  .logo-l{width:112px;height:auto;display:block}
  .head .r{text-align:right}
  .logo-r{width:84px;height:auto;display:block;margin:4px 14px 0 auto}
  .mob{display:inline-flex;gap:5px;font-size:13px;font-weight:700;text-align:left;line-height:1.2}
  .mob .k{white-space:nowrap}
  .firm{text-align:center;padding-top:6px}
  .firm .name{line-height:.95;white-space:nowrap}
  .firm .s{font-family:"Times New Roman",Times,Georgia,serif;font-weight:700;font-size:52px;color:${INK_RED};letter-spacing:1px}
  .firm .t{font-family:"Arial Black",Arial,Helvetica,sans-serif;font-weight:900;font-size:37px;color:#222;letter-spacing:.5px;margin-left:8px}
  .firm .tag{font-family:"Arial Black",Arial,Helvetica,sans-serif;font-weight:900;font-size:17px;color:#222;margin-top:4px;letter-spacing:.3px}
  .firm .addr{font-size:14px;color:#222;margin-top:7px}
  .meta{font-size:14px;margin:4px 0 6px}
  .meta .row{display:flex;justify-content:space-between;align-items:baseline;padding:0 10px 0 60px}
  .meta .row.to{justify-content:flex-start;gap:6px;margin-top:8px;padding-right:0}
  .fill{display:inline-block;border-bottom:1px solid #222;min-height:17px;padding:0 6px;font-style:italic}
  .fill.bn{min-width:180px}
  .fill.dt{min-width:220px;text-align:center}
  .fill.grow{flex:1}
  table{width:100%;border-collapse:collapse;font-size:12px;flex:1}
  th{border:1.3px solid #222;font-size:14px;font-weight:700;padding:6px 3px;line-height:1.05}
  th.sm{font-size:11px}
  td{border-left:1.3px solid #222;border-right:1.3px solid #222;padding:3px 5px}
  td.c{text-align:center}
  td.n{text-align:right;font-variant-numeric:tabular-nums}
  tr.trip td{height:21px}
  tr.stretch td{height:100%}
  tfoot td{border:1.3px solid #222;padding:5px;font-weight:700}
  tfoot td.lbl{text-align:center;font-size:14px}
  tr.carry td{font-style:italic}
  tbody tr.carry td{border-bottom:1.3px solid #222}
  .foot{display:flex;justify-content:space-between;align-items:flex-start;margin-top:8px;font-size:14px}
  .foot .words{width:64%}
  .foot .ln{display:flex;align-items:baseline;gap:6px}
  .foot .ln+.ln{margin:10px 0 0 28px}
  .sign{text-align:center;min-width:210px}
  .sign .for{color:${INK_RED};font-weight:800;font-size:15px}
  .sign .prop{font-weight:700;border-top:1px solid #222;margin-top:34px;padding-top:3px;font-size:13px}
  .foot.cont{color:#555;font-size:12px}
  .bar{position:fixed;top:0;left:0;right:0;background:#0A1C2B;color:#fff;padding:8px 14px;font:600 13px/1.4 system-ui;display:flex;gap:10px;justify-content:center;z-index:2}
  .bar button{background:#FF6A2B;color:#0A1C2B;border:0;border-radius:6px;padding:6px 14px;font-weight:800;cursor:pointer}
  body{padding-top:40px}
  @media print{
    html,body{background:#fff;padding-top:0}
    .bar{display:none}
    .sheet{margin:0;box-shadow:none;width:auto;height:193mm;min-height:0;padding:4mm 6mm;overflow:hidden}
    tr.trip td{height:18px;padding:2px 5px}
    .sign .prop{margin-top:22px}
    @page{size:A4 landscape;margin:8mm}
  }
</style></head>
<body>
<div class="bar">${esc(meta.period)} · review this bill, then <button onclick="window.print()">Print / Save as PDF</button></div>
${sheets.join("\n")}
</body></html>`;
}
