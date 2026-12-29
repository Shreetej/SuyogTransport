// Customer master shared with the Python extractor's customer_master.json.
// Reassigning a consignee here appends an alias to the SAME file the harness
// reads, so the next extraction auto-resolves that variant (the learning loop).
import { promises as fs } from "fs";
import path from "path";
import type { Customer } from "./types";

// Default to the extractor's master; override with CUSTOMER_MASTER_PATH.
const MASTER_PATH =
  process.env.CUSTOMER_MASTER_PATH ||
  path.resolve(
    process.cwd(),
    "../SuyogInvoiceExtractor/invoice_extractor/data/customer_master.json",
  );

interface MasterFile {
  _comment?: string;
  customers: Customer[];
}

export function norm(t: string): string {
  return t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

async function readMaster(): Promise<MasterFile> {
  try {
    const raw = await fs.readFile(MASTER_PATH, "utf-8");
    const data = JSON.parse(raw) as MasterFile;
    if (!Array.isArray(data.customers)) data.customers = [];
    return data;
  } catch {
    return { customers: [] };
  }
}

async function writeMaster(data: MasterFile): Promise<void> {
  await fs.writeFile(MASTER_PATH, JSON.stringify(data, null, 2) + "\n", "utf-8");
}

export async function listCustomers(): Promise<Customer[]> {
  const { customers } = await readMaster();
  return [...customers].sort((a, b) => a.name.localeCompare(b.name));
}

// Levenshtein-ratio similarity (0..100) — no external deps.
function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 100;
  const m = a.length;
  const n = b.length;
  const d: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = d[j];
      d[j] = Math.min(
        d[j] + 1,
        d[j - 1] + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = tmp;
    }
  }
  return (1 - d[n] / Math.max(m, n)) * 100;
}

export interface Resolution {
  name: string;
  resolved: boolean;
  suggestion?: string; // closest customer when unresolved
  score: number;
}

// Pure: resolve a consignee string against an in-memory customer list.
export function matchCustomer(customers: Customer[], text: string): Resolution {
  const key = norm(text);
  if (!key) return { name: text, resolved: false, score: 0 };

  for (const c of customers) {
    if (norm(c.name) === key || c.aliases.some((a) => norm(a) === key)) {
      return { name: c.name, resolved: true, score: 100 };
    }
  }
  let best = "";
  let bestScore = 0;
  for (const c of customers) {
    for (const cand of [c.name, ...c.aliases]) {
      const s = similarity(key, norm(cand));
      if (s > bestScore) {
        bestScore = s;
        best = c.name;
      }
    }
  }
  if (bestScore >= 93) return { name: best, resolved: true, score: bestScore };
  return { name: text, resolved: false, suggestion: best || undefined, score: bestScore };
}

// Resolve a consignee string to a canonical customer, or suggest the closest.
export async function resolveCustomer(text: string): Promise<Resolution> {
  const { customers } = await readMaster();
  return matchCustomer(customers, text);
}

export async function assignAlias(variant: string, customerName: string): Promise<boolean> {
  const key = norm(variant);
  if (!key) return false;
  const data = await readMaster();
  const c = data.customers.find((x) => x.name === customerName);
  if (!c) return false;
  if (!c.aliases.some((a) => norm(a) === key)) {
    c.aliases.push(key);
    c.aliases.sort();
  }
  await writeMaster(data);
  return true;
}

export async function addCustomer(
  name: string,
  address = "",
  gstin = "",
): Promise<boolean> {
  name = name.trim();
  if (!name) return false;
  const data = await readMaster();
  const existing = data.customers.find((x) => norm(x.name) === norm(name));
  if (existing) {
    existing.address = address || existing.address;
    existing.gstin = gstin || existing.gstin;
  } else {
    data.customers.push({
      id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40),
      name,
      address,
      gstin,
      aliases: [],
    });
  }
  await writeMaster(data);
  return true;
}
