import type { Metadata } from "next";
import Link from "next/link";
import "./admin.css";
import { isAuthed } from "../lib/auth";
import { logoutAction } from "./actions";

export const metadata: Metadata = {
  title: "Suyog Transport — Operations",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const authed = await isAuthed();
  return (
    <div className="admin">
      <div className="ops-bar">
        <Link href="/admin" className="brand">
          SUYOG <span>OPS</span>
        </Link>
        <div className="spacer" />
        {authed && (
          <>
            <span className="who">Operations console</span>
            <form action={logoutAction}>
              <button className="link" type="submit">Sign out</button>
            </form>
          </>
        )}
      </div>
      {children}
    </div>
  );
}
