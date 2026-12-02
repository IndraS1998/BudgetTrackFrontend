"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

type Result = { error?: string; id?: number };

const hasDigits = (v: FormDataEntryValue | null) => /\d/.test(String(v ?? ""));
const toInt = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(/\D/g, ""));
const parseType = (v: FormDataEntryValue | null) => (v === "acquisition" || v === "workmanship" ? v : null);
const refresh = () => revalidatePath("/", "layout");

// ---------- Work items (Phase / Activity / Action) ----------

export async function saveWorkItem(fd: FormData): Promise<Result> {
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const name = String(fd.get("name") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();

  if (!name) return { error: "Name is required." };
  if (!hasDigits(fd.get("budgetEstimate"))) return { error: "Enter a budget estimate." };
  const budgetEstimate = toInt(fd.get("budgetEstimate"));

  if (id) {
    const existing = await prisma.workItem.findUnique({ where: { id } });
    if (!existing) return { error: "This item no longer exists." };
    const type = existing.level === 3 ? parseType(fd.get("type")) : null;
    if (existing.level === 3 && !type) return { error: "Choose a type: acquisition or workmanship." };
    await prisma.workItem.update({ where: { id }, data: { name, description, budgetEstimate, type } });
    refresh();
    return { id };
  }

  const projectId = Number(fd.get("projectId"));
  const level = Number(fd.get("level"));
  if (![1, 2, 3].includes(level)) return { error: "Invalid level." };

  let parentId: number | null = null;
  if (level > 1) {
    parentId = Number(fd.get("parentId"));
    const parent = await prisma.workItem.findUnique({ where: { id: parentId } });
    if (!parent || parent.level !== level - 1 || parent.projectId !== projectId) {
      return { error: "Invalid parent for this level." };
    }
  }

  const type = level === 3 ? parseType(fd.get("type")) : null;
  if (level === 3 && !type) return { error: "Choose a type: acquisition or workmanship." };

  // Over-allocation is only a warning on screen, so it is never blocked here.
  const created = await prisma.workItem.create({
    data: { projectId, parentId, level, name, description, budgetEstimate, type },
  });
  refresh();
  return { id: created.id };
}

export async function deleteWorkItem(id: number): Promise<Result> {
  const children = await prisma.workItem.count({ where: { parentId: id } });
  if (children > 0) return { error: "This item still has children. Delete them first." };
  const expenses = await prisma.expense.count({ where: { actionId: id } });
  if (expenses > 0) return { error: "This item still has expenses. Delete them first." };
  await prisma.workItem.delete({ where: { id } });
  refresh();
  return {};
}

// ---------- Expenses (Actions only) ----------

export async function saveExpense(fd: FormData): Promise<Result> {
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const actionId = Number(fd.get("actionId"));
  const amount = toInt(fd.get("amount"));
  const rawDate = String(fd.get("date") ?? "");
  const date = new Date(rawDate);
  const note = String(fd.get("note") ?? "").trim() || null;

  if (!amount) return { error: "Enter an amount greater than 0." };
  if (!rawDate || Number.isNaN(date.getTime())) return { error: "Choose a valid date." };

  const action = await prisma.workItem.findUnique({ where: { id: actionId } });
  if (!action || action.level !== 3) return { error: "Expenses can only be recorded on an Action." };

  if (id) await prisma.expense.update({ where: { id }, data: { amount, date, note } });
  else await prisma.expense.create({ data: { actionId, amount, date, note } });
  refresh();
  return {};
}

export async function deleteExpense(id: number): Promise<Result> {
  await prisma.expense.delete({ where: { id } });
  refresh();
  return {};
}
