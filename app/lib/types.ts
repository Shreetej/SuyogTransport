// Shared types for the Suyog Transport operations (/admin) area.

export interface Entry {
  id: string;
  month: string; // "2026-08"
  date: string;
  lrNo: string;
  invoiceNo: string;
  origin: string;
  destination: string;
  customer: string; // canonical where resolved, else raw driver text
  quantity: string;
  vehicleType: string;
  truckNo: string;
  consignor: string;
  totalWeight: string;
  freight: number;
  unloading: number;
  toll: number;
  other: number;
  remarks: string;
  reviewed: boolean; // a human has confirmed this row
}

export interface Customer {
  id: string;
  name: string;
  address: string;
  gstin: string;
  aliases: string[];
}

export interface MonthSummary {
  month: string; // "2026-08"
  label: string; // "August 2026"
  trips: number;
  flagged: number; // rows needing review
  total: number; // sum of amounts
}

export const AMOUNT = (e: Pick<Entry, "freight" | "other" | "unloading" | "toll">): number =>
  e.freight + e.other + e.unloading + e.toll;
