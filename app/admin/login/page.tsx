import { redirect } from "next/navigation";
import { isAuthed } from "../../lib/auth";
import { loginAction } from "../actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string }>;
}) {
  if (await isAuthed()) redirect("/admin");
  const { e } = await searchParams;
  return (
    <div className="wrap" style={{ maxWidth: 420 }}>
      <h1 className="h1">Sign in</h1>
      <p className="sub">Operations console for Suyog Transport.</p>
      {e && <div className="notice err">Incorrect password.</div>}
      <form action={loginAction} className="card" style={{ display: "grid", gap: 14 }}>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoFocus required />
        </div>
        <button className="btn" type="submit">Sign in</button>
      </form>
    </div>
  );
}
