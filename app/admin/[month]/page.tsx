import Link from "next/link";
import { requireAuth } from "../../lib/auth";
import { getEntries, monthLabel } from "../../lib/store";
import { listCustomers, matchCustomer } from "../../lib/customers";
import { AMOUNT } from "../../lib/types";
import { indianFmt } from "../../lib/billing";
import EntriesEditor, { type EditorRow } from "./EntriesEditor";

export default async function MonthPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  await requireAuth();
  const { month } = await params;
  const [entries, customers] = await Promise.all([getEntries(month), listCustomers()]);

  const rows: EditorRow[] = entries.map((e) => {
    const res = matchCustomer(customers, e.customer);
    return {
      entry: e,
      resolved: res.resolved,
      suggestion: res.resolved ? undefined : res.suggestion,
      amount: AMOUNT(e),
    };
  });

  const total = rows.reduce((s, r) => s + r.amount, 0);
  const flagged = rows.filter((r) => !r.entry.reviewed && (!r.resolved || /review/i.test(r.entry.remarks))).length;
  const customerNames = customers.map((c) => c.name);

  return (
    <div className="wrap">
      <p className="sub" style={{ marginBottom: 6 }}>
        <Link href="/admin">&larr; All months</Link>
      </p>
      <h1 className="h1">{monthLabel(month)}</h1>
      <p className="sub">
        {rows.length} trips &middot; &#8377;{indianFmt(total)} billed &middot;{" "}
        {flagged > 0 ? <span className="warnmark">{flagged} need review</span> : "all reviewed"}
      </p>

      {rows.length === 0 ? (
        <div className="notice">No entries for this month.</div>
      ) : (
        <EntriesEditor month={month} rows={rows} customers={customerNames} />
      )}
    </div>
  );
}
