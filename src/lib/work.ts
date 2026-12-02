import { prisma } from "./db";

export const LEVEL_LABEL: Record<number, string> = { 1: "Phase", 2: "Activity", 3: "Action" };
export const TYPE_LABEL: Record<string, string> = { acquisition: "Acquisition", workmanship: "Workmanship" };

export type Row = {
  id: number;
  parentId: number | null;
  level: number; // 1 = Phase, 2 = Activity, 3 = Action
  name: string;
  description: string;
  type: string | null;
  budget: number;
  allocated: number; // sum of direct children's estimates
  spent: number; // sum of Expense.amount of all descendant Actions
  percent: number | null; // null = spent with no budget
  hasChildren: boolean;
  expenseCount: number;
  over: boolean; // children exceed this item's estimate
};

export type WorkTree = {
  project: { id: number; name: string; budget: number };
  rows: Row[]; // depth-first order
  allocated: number;
};

export async function getWorkTree(projectId: number): Promise<WorkTree | null> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { workItems: { include: { expenses: { select: { amount: true } } } } },
  });
  if (!project) return null;

  // Totals are derived on read; nothing computed is stored.
  const info = new Map(
    project.workItems.map((w) => [
      w.id,
      { w, allocated: 0, spent: 0, children: [] as number[], own: w.expenses.reduce((s, e) => s + e.amount, 0) },
    ]),
  );

  for (const n of info.values()) {
    if (n.w.parentId == null) continue;
    const parent = info.get(n.w.parentId);
    if (parent) {
      parent.allocated += n.w.budgetEstimate;
      parent.children.push(n.w.id);
    }
  }

  for (const action of info.values()) {
    if (action.w.level !== 3) continue;
    let cur: typeof action | undefined = action;
    while (cur) {
      cur.spent += action.own;
      cur = cur.w.parentId != null ? info.get(cur.w.parentId) : undefined;
    }
  }

  const rows: Row[] = [];
  const visit = (id: number) => {
    const n = info.get(id)!;
    const budget = n.w.budgetEstimate;
    rows.push({
      id,
      parentId: n.w.parentId,
      level: n.w.level,
      name: n.w.name,
      description: n.w.description,
      type: n.w.type,
      budget,
      allocated: n.allocated,
      spent: n.spent,
      percent: budget > 0 ? (n.spent / budget) * 100 : n.spent > 0 ? null : 0,
      hasChildren: n.children.length > 0,
      expenseCount: n.w.expenses.length,
      over: n.children.length > 0 && n.allocated > budget,
    });
    n.children.sort((a, b) => a - b).forEach(visit);
  };
  project.workItems
    .filter((w) => w.parentId == null)
    .map((w) => w.id)
    .sort((a, b) => a - b)
    .forEach(visit);

  return {
    project: { id: project.id, name: project.name, budget: project.budgetEstimate },
    rows,
    allocated: rows.filter((r) => r.level === 1).reduce((s, r) => s + r.budget, 0),
  };
}

export async function getExpenses(actionId: number) {
  const list = await prisma.expense.findMany({ where: { actionId }, orderBy: [{ date: "desc" }, { id: "desc" }] });
  return list.map((e) => ({ id: e.id, amount: e.amount, date: e.date.toISOString().slice(0, 10), note: e.note }));
}
