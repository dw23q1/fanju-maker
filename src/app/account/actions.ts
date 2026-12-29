"use server";

import { redirect } from "next/navigation";
import { destroySession, requireUser } from "@/lib/auth";
import { deleteAccount } from "@/lib/deleteAccount";

const fail = (msg: string): never => redirect(`/account?error=${encodeURIComponent(msg)}`);

export async function deleteMyAccount(formData: FormData) {
  const user = await requireUser("/account");
  if (formData.get("sure") !== "on") fail("请先勾选确认");
  await deleteAccount(user.id);
  await destroySession();
  redirect("/meetups?deleted=1");
}
