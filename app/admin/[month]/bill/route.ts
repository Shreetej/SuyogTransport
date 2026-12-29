import { type NextRequest } from "next/server";
import { isAuthed } from "../../../lib/auth";
import { getEntries, monthLabel } from "../../../lib/store";
import { renderBillHtml } from "../../../lib/billing";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ month: string }> },
): Promise<Response> {
  if (!(await isAuthed())) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { month } = await params;
  const entries = await getEntries(month);
  const sp = req.nextUrl.searchParams;
  const html = renderBillHtml(entries, {
    toParty: sp.get("to") || "",
    billNo: sp.get("billNo") || "",
    billDate: sp.get("date") || "",
    period: monthLabel(month),
  });
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
