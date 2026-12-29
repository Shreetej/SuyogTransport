import Link from "next/link";
import { requireAuth } from "../lib/auth";
import { listMonths } from "../lib/store";
import { indianFmt } from "../lib/billing";
import { importAction } from "./actions";

export default async function AdminHome() {
  await requireAuth();
  const months = await listMonths();

  return (
    <div className="wrap">
      <h1 className="h1">Operations</h1>
      <p className="sub">Review extracted trips, fix mistakes, and generate monthly bills.</p>

      <form action={importAction} className="card" style={{ marginBottom: 22 }}>
        <div className="toolbar" style={{ margin: 0 }}>
          <div className="field grow">
            <label htmlFor="file">Import a month&rsquo;s CSV (from the extractor)</label>
            <input id="file" name="file" type="file" accept=".csv" required />
          </div>
          <div className="field">
            <label htmlFor="month">Force month (optional)</label>
            <input id="month" name="month" placeholder="2026-08" pattern="\d{4}-\d{2}" />
          </div>
          <button className="btn" type="submit">Import</button>
        </div>
      </form>

      {months.length === 0 ? (
        <div className="notice">No months imported yet. Upload a storage CSV above to begin.</div>
      ) : (
        <div className="cards">
          {months.map((m) => (
            <Link key={m.month} href={`/admin/${m.month}`} className="card month-card">
              <div className="m">{m.label}</div>
              <div className="row">
                <div><b>{m.trips}</b> trips</div>
                <div><b>&#8377;{indianFmt(m.total)}</b> billed</div>
              </div>
              <div style={{ marginTop: 10 }}>
                {m.flagged > 0 ? (
                  <span className="pill">{m.flagged} need review</span>
                ) : (
                  <span className="pill ok">All reviewed</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
