import { prisma } from "./db";

export const LEVEL_LABEL: Record<number, string> = { 1: "Phase", 2: "Activity", 3: "Action" };

export type Node = {
  id: number;
  name: string;
  level: number;
  budget: number;
  spent: number;
  allocated: number;
  percent: number;
};

export type TypeTotal = { key: string; label: string; amount: number };

export type Dashboard = {
  project: { id: number; name: string; description: string };
  budget: number;
  spent: number;
  percent: number;
  unallocated: number;
  phases: Node[];
  byType: TypeTotal[];
  watch: Node[];
  timeline: { month: string; total: number }[]; // cumulative spending per month
};

const pct = (spent: number, budget: number) =>
  budget > 0 ? (spent / budget) * 100 : spent > 0 ? Infinity : 0;

export const formatXAF = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
export const formatPercent = (n: number, digits = 0) =>
  Number.isFinite(n) ? `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits }).format(n)} %` : "No budget";

export function formatMonth(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

export async function getDashboard(id: number): Promise<Dashboard | null> {
  const project = await prisma.project.findUnique({
    where: { id },
    include: { workItems: { include: { expenses: { select: { amount: true, date: true } } } } },
  });
  if (!project) return null;

  // Everything below is derived on read; nothing computed is stored.
  const byId = new Map(project.workItems.map((w) => [w.id, { ...w, spent: 0, allocated: 0 }]));
  const typeTotals = new Map<string, number>();
  const monthly = new Map<string, number>();

  for (const w of byId.values()) {
    if (w.parentId) {
      const parent = byId.get(w.parentId);
      if (parent) parent.allocated += w.budgetEstimate;
    }
  }

  for (const action of byId.values()) {
    if (action.level !== 3) continue;
    const spent = action.expenses.reduce((s, e) => s + e.amount, 0);
    typeTotals.set(action.type ?? "untyped", (typeTotals.get(action.type ?? "untyped") ?? 0) + spent);
    for (const e of action.expenses) {
      const key = e.date.toISOString().slice(0, 7);
      monthly.set(key, (monthly.get(key) ?? 0) + e.amount);
    }
    // add this action's spending to itself and every ancestor
    let cur: typeof action | undefined = action;
    while (cur) {
      cur.spent += spent;
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
  }

  const nodes: Node[] = [...byId.values()].map((w) => ({
    id: w.id,
    name: w.name,
    level: w.level,
    budget: w.budgetEstimate,
    spent: w.spent,
    allocated: w.allocated,
    percent: pct(w.spent, w.budgetEstimate),
  }));

  const phases = nodes.filter((n) => n.level === 1).sort((a, b) => a.id - b.id);
  const spent = phases.reduce((s, p) => s + p.spent, 0);
  const allocated = phases.reduce((s, p) => s + p.budget, 0);

  const watch = nodes
    .filter((n) => n.spent > 0 && n.percent >= 80)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 6);

  const labels: Record<string, string> = { acquisition: "Acquisition", workmanship: "Workmanship", untyped: "No type" };
  const byType = [...typeTotals.entries()]
    .filter(([, amount]) => amount > 0)
    .map(([key, amount]) => ({ key, label: labels[key] ?? key, amount }));

  // cumulative timeline with no gaps between the first and last month
  const months = [...monthly.keys()].sort();
  const timeline: Dashboard["timeline"] = [];
  if (months.length) {
    let [y, m] = months[0].split("-").map(Number);
    const last = months[months.length - 1];
    let total = 0;
    for (;;) {
      const key = `${y}-${String(m).padStart(2, "0")}`;
      total += monthly.get(key) ?? 0;
      timeline.push({ month: key, total });
      if (key === last) break;
      if (m === 12) {
        m = 1;
        y++;
      } else {
        m++;
      }
    }
  }

  return {
    project: { id: project.id, name: project.name, description: project.description },
    budget: project.budgetEstimate,
    spent,
    percent: pct(spent, project.budgetEstimate),
    unallocated: project.budgetEstimate - allocated,
    phases,
    byType,
    watch,
    timeline,
  };
}
