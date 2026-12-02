"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

type Result = { error?: string };

const toInt = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(/\D/g, ""));

export async function saveProject(fd: FormData): Promise<Result> {
  const id = fd.get("id") ? Number(fd.get("id")) : null;
  const name = String(fd.get("name") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const budgetEstimate = toInt(fd.get("budgetEstimate"));

  if (!name) return { error: "Name is required." };
  if (!budgetEstimate) return { error: "Enter a budget estimate greater than 0." };

  if (id) {
    await prisma.project.update({ where: { id }, data: { name, description, budgetEstimate } });
  } else {
    await prisma.project.create({ data: { name, description, budgetEstimate } });
  }
  revalidatePath("/");
  return {};
}

export async function deleteProject(id: number): Promise<Result> {
  const items = await prisma.workItem.count({ where: { projectId: id } });
  if (items > 0) {
    return { error: "This project still has phases, activities or actions. Delete them first." };
  }
  await prisma.project.delete({ where: { id } });
  revalidatePath("/");
  return {};
}
