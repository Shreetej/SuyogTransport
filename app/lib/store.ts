// JSON-file data layer for the /admin area. One file per month under data/entries.
// Swap this module for a DB if the app is ever hosted; nothing else changes.
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { AMOUNT, type Entry, type MonthSummary } from "./types";

const ENTRIES_DIR =
  process.env.ENTRIES_DIR || path.resolve(process.cwd(), "data", "entries");

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function monthLabel(month: string): string {
  const [y, m] = month.split("-");
  const idx = Number(m) - 1;
  return idx >= 0 && idx < 12 ? `${MONTH_NAMES[idx]} ${y}` : month;
}

function num(v: string | undefined): number {
  if (!v) return 0;
  const s = v.replace(/[^0-9.\-]/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

// Minimal CSV parser (handles quoted fields with embedded commas/quotes).
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length) { row.push(field); if (row.some((c) => c !== "")) rows.push(row); }
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const o: Record<string, string> = {};
    header.forEach((h, i) => (o[h] = (r[i] ?? "").trim()));
    return o;
  });
}

function monthFromDate(date: string): string {
  // dd-mm-yyyy or dd/mm/yyyy
  const m = date.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (!m) return "unknown";
  const mm = m[2].padStart(2, "0");
  const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${yyyy}-${mm}`;
}

async function ensureDir(): Promise<void> {
  await fs.mkdir(ENTRIES_DIR, { recursive: true });
}

function filePath(month: string): string {
  return path.join(ENTRIES_DIR, `${month}.json`);
}

export async function getEntries(month: string): Promise<Entry[]> {
  try {
    return JSON.parse(await fs.readFile(filePath(month), "utf-8")) as Entry[];
  } catch {
    return [];
  }
}

export async function saveEntries(month: string, entries: Entry[]): Promise<void> {
  await ensureDir();
  await fs.writeFile(filePath(month), JSON.stringify(entries, null, 2), "utf-8");
}

export async function updateEntry(
  month: string,
  id: string,
  patch: Partial<Entry>,
): Promise<void> {
  const entries = await getEntries(month);
  const i = entries.findIndex((e) => e.id === id);
  if (i >= 0) {
    entries[i] = { ...entries[i], ...patch, id, month };
    await saveEntries(month, entries);
  }
}

export async function listMonths(): Promise<MonthSummary[]> {
  await ensureDir();
  const files = (await fs.readdir(ENTRIES_DIR)).filter((f) => f.endsWith(".json"));
  const out: MonthSummary[] = [];
  for (const f of files) {
    const month = f.replace(/\.json$/, "");
    const entries = await getEntries(month);
    out.push({
      month,
      label: monthLabel(month),
      trips: entries.length,
      flagged: entries.filter((e) => !e.reviewed && /review/i.test(e.remarks)).length,
      total: entries.reduce((s, e) => s + AMOUNT(e), 0),
    });
  }
  return out.sort((a, b) => b.month.localeCompare(a.month));
}

// Import a harness storage/sharing CSV. If monthOverride is given, all rows go
// to that month (robust to misread dates); otherwise month is derived per row.
export async function importCsv(csvText: string, monthOverride?: string): Promise<number> {
  const records = parseCsv(csvText);
  const byMonth = new Map<string, Entry[]>();
  for (const r of records) {
    const month = monthOverride || monthFromDate(r["Date"] || "");
    const entry: Entry = {
      id: randomUUID(),
      month,
      date: r["Date"] || "",
      lrNo: r["LR. No."] || r["LR No."] || "",
      invoiceNo: r["Invoice No."] || "",
      origin: r["Origin"] || "",
      destination: r["Destination"] || "",
      customer: r["Customer Name"] || "",
      quantity: r["Quantity"] || "",
      vehicleType: r["Vehicle Type"] || "",
      truckNo: r["Truck No."] || "",
      consignor: r["Consignor Name"] || "",
      totalWeight: r["Total Weight"] || "",
      freight: num(r["Freight"]),
      unloading: num(r["Unloading Charges"]),
      toll: num(r["Toll"]),
      other: num(r["Other"]),
      remarks: r["Remarks"] || "",
      reviewed: false,
    };
    const list = byMonth.get(month) || [];
    list.push(entry);
    byMonth.set(month, list);
  }
  let count = 0;
  for (const [month, list] of byMonth) {
    const existing = await getEntries(month);
    const seen = new Set(existing.map((e) => `${e.lrNo}|${e.date}`));
    const fresh = list.filter((e) => !seen.has(`${e.lrNo}|${e.date}`));
    await saveEntries(month, [...existing, ...fresh]);
    count += fresh.length;
  }
  return count;
}
