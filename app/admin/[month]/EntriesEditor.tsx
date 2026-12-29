"use client";

import { useState, useTransition } from "react";
import { assignCustomerAction, saveEntryAction } from "../actions";
import type { Entry } from "../../lib/types";

export interface EditorRow {
  entry: Entry;
  resolved: boolean;
  suggestion?: string;
  amount: number;
}

export default function EntriesEditor({
  month,
  rows,
  customers,
}: {
  month: string;
  rows: EditorRow[];
  customers: string[];
}) {
  const [to, setTo] = useState("");
  const [billNo, setBillNo] = useState("");
  const [date, setDate] = useState("");

  const billHref =
    `/admin/${month}/bill?` +
    new URLSearchParams({ to, billNo, date }).toString();

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="toolbar" style={{ margin: 0 }}>
          <div className="field grow">
            <label htmlFor="to">Bill to (client)</label>
            <input id="to" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Vikas Transport" />
          </div>
          <div className="field">
            <label htmlFor="billno">Bill No.</label>
            <input id="billno" value={billNo} onChange={(e) => setBillNo(e.target.value)} placeholder="1101" />
          </div>
          <div className="field">
            <label htmlFor="billdate">Bill date</label>
            <input id="billdate" value={date} onChange={(e) => setDate(e.target.value)} placeholder="31-08-2026" />
          </div>
          <a className="btn" href={billHref} target="_blank" rel="noreferrer">Generate bill &rarr;</a>
        </div>
      </div>

      <div className="tablewrap">
        <table className="entries">
          <thead>
            <tr>
              <th>Date</th>
              <th>L.R. No.</th>
              <th>Truck No.</th>
              <th>From</th>
              <th>To</th>
              <th>Customer (consignee)</th>
              <th className="num">Qty</th>
              <th className="num">Freight</th>
              <th className="num">Unld.</th>
              <th className="num">Toll</th>
              <th className="num">Amount</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Row key={r.entry.id} month={month} row={r} customers={customers} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Row({
  month,
  row,
  customers,
}: {
  month: string;
  row: EditorRow;
  customers: string[];
}) {
  const [e, setE] = useState<Entry>(row.entry);
  const [resolved, setResolved] = useState(row.resolved);
  const [pending, start] = useTransition();

  const amount = e.freight + e.other + e.unloading + e.toll;
  const flag = !e.reviewed && (!resolved || /review/i.test(e.remarks));

  const save = (patch: Partial<Entry>) => {
    setE((prev) => ({ ...prev, ...patch }));
    start(() => saveEntryAction(month, e.id, patch));
  };
  const saveNum = (key: "freight" | "unloading" | "toll" | "other", v: string) =>
    save({ [key]: Number(v.replace(/[^0-9.\-]/g, "")) || 0 } as Partial<Entry>);

  const onPickCustomer = (name: string) => {
    if (!name) return;
    setE((prev) => ({ ...prev, customer: name, reviewed: true }));
    setResolved(true);
    start(() => assignCustomerAction(month, e.id, row.entry.customer, name));
  };

  return (
    <tr className={flag ? "flag" : e.reviewed ? "done" : undefined}>
      <td><input value={e.date} onChange={(ev) => setE({ ...e, date: ev.target.value })} onBlur={() => save({ date: e.date })} style={{ width: 92 }} /></td>
      <td><input value={e.lrNo} onChange={(ev) => setE({ ...e, lrNo: ev.target.value })} onBlur={() => save({ lrNo: e.lrNo })} style={{ width: 78 }} /></td>
      <td><input value={e.truckNo} onChange={(ev) => setE({ ...e, truckNo: ev.target.value })} onBlur={() => save({ truckNo: e.truckNo })} style={{ width: 110 }} /></td>
      <td><input value={e.origin} onChange={(ev) => setE({ ...e, origin: ev.target.value })} onBlur={() => save({ origin: e.origin })} style={{ width: 96 }} /></td>
      <td><input value={e.destination} onChange={(ev) => setE({ ...e, destination: ev.target.value })} onBlur={() => save({ destination: e.destination })} style={{ width: 110 }} /></td>
      <td>
        <div className="cust-cell">
          {!resolved && <span className="warnmark" title="Unrecognised — pick the real customer">&#9888;</span>}
          <select value={resolved && customers.includes(e.customer) ? e.customer : ""} onChange={(ev) => onPickCustomer(ev.target.value)}>
            <option value="">{resolved ? e.customer : `raw: ${e.customer.slice(0, 22)}`}</option>
            {customers.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </td>
      <td className="num"><input className="num" value={e.quantity} onChange={(ev) => setE({ ...e, quantity: ev.target.value })} onBlur={() => save({ quantity: e.quantity })} style={{ width: 56 }} /></td>
      <td className="num"><input className="num" defaultValue={e.freight || ""} onBlur={(ev) => saveNum("freight", ev.target.value)} style={{ width: 70 }} /></td>
      <td className="num"><input className="num" defaultValue={e.unloading || ""} onBlur={(ev) => saveNum("unloading", ev.target.value)} style={{ width: 60 }} /></td>
      <td className="num"><input className="num" defaultValue={e.toll || ""} onBlur={(ev) => saveNum("toll", ev.target.value)} style={{ width: 56 }} /></td>
      <td className="num amount">{amount ? amount.toLocaleString("en-IN") : ""}</td>
      <td>
        <button
          className="btn sm ghost"
          disabled={pending}
          title={e.reviewed ? "Reviewed" : "Mark reviewed"}
          onClick={() => save({ reviewed: !e.reviewed })}
        >
          {e.reviewed ? "\u2713" : "Mark"}
        </button>
      </td>
    </tr>
  );
}
