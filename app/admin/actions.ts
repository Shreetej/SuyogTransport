"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { login, logout } from "../lib/auth";
import { importCsv, updateEntry } from "../lib/store";
import { addCustomer, assignAlias } from "../lib/customers";
import type { Entry } from "../lib/types";

export async function loginAction(formData: FormData): Promise<void> {
  const ok = await login(String(formData.get("password") || ""));
  if (ok) redirect("/admin");
  redirect("/admin/login?e=1");
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/admin/login");
}

export async function importAction(formData: FormData): Promise<void> {
  const file = formData.get("file");
  const month = String(formData.get("month") || "").trim() || undefined;
  if (file instanceof File && file.size > 0) {
    await importCsv(await file.text(), month);
  }
  revalidatePath("/admin");
}

export async function saveEntryAction(
  month: string,
  id: string,
  patch: Partial<Entry>,
): Promise<void> {
  await updateEntry(month, id, patch);
  revalidatePath(`/admin/${month}`);
}

export async function assignCustomerAction(
  month: string,
  id: string,
  variant: string,
  customerName: string,
): Promise<void> {
  // remember the variant on the shared master (learning loop) + fix this row
  if (variant && customerName && variant.trim() !== customerName.trim()) {
    await assignAlias(variant, customerName);
  }
  await updateEntry(month, id, { customer: customerName, reviewed: true });
  revalidatePath(`/admin/${month}`);
}

export async function addCustomerAction(formData: FormData): Promise<void> {
  const name = String(formData.get("name") || "").trim();
  const address = String(formData.get("address") || "").trim();
  if (name) await addCustomer(name, address);
  const month = String(formData.get("month") || "");
  revalidatePath(month ? `/admin/${month}` : "/admin");
}
