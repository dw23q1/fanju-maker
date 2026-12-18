"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { AREAS, CUISINES } from "@/lib/constants";
import { db } from "@/lib/db";

export async function resolveReport(reportId: string, status: "UPHELD" | "DISMISSED") {
  await requireAdmin();
  await db.report.update({ where: { id: reportId }, data: { status, resolvedAt: new Date() } });
  redirect("/admin?saved=1#reports");
}

export async function addRestaurant(formData: FormData) {
  await requireAdmin();
  const s = (k: string) => String(formData.get(k) ?? "").trim();
  const n = (k: string) => Math.max(0, Math.round(Number(formData.get(k)) || 0));
  const area = s("area");
  const cuisine = s("cuisine");
  if (!s("name") || !s("address") || !(AREAS as readonly string[]).includes(area) || !(CUISINES as readonly string[]).includes(cuisine)) {
    redirect("/admin?error=" + encodeURIComponent("餐厅信息不完整") + "#restaurants");
  }
  await db.restaurant.create({
    data: { name: s("name").slice(0, 60), address: s("address").slice(0, 120), area, cuisine, budgetMin: n("budgetMin"), budgetMax: n("budgetMax") },
  });
  redirect("/admin?saved=1#restaurants");
}

export async function toggleRestaurant(id: string) {
  await requireAdmin();
  const r = await db.restaurant.findUnique({ where: { id } });
  if (r) await db.restaurant.update({ where: { id }, data: { active: !r.active } });
  redirect("/admin#restaurants");
}
