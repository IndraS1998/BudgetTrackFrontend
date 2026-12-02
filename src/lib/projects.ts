import { prisma } from "./db";

export type ProjectRow = {
  id: number;
  name: string;
  description: string;
  budget: number;
  spent: number;
  unallocated: number;
  percent: number; // derived on read, never stored
};

export const formatXAF = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

export async function getProjects(q?: string): Promise<ProjectRow[]> {
  const projects = await prisma.project.findMany({
    where: q ? { name: { contains: q } } : undefined,
    orderBy: { name: "asc" },
    include: {
      workItems: {
        select: { level: true, budgetEstimate: true, expenses: { select: { amount: true } } },
      },
    },
  });

  return projects.map((p) => {
    const allocated = p.workItems
      .filter((w) => w.level === 1)
      .reduce((s, w) => s + w.budgetEstimate, 0);
    const spent = p.workItems.reduce(
      (s, w) => s + w.expenses.reduce((t, e) => t + e.amount, 0),
      0,
    );
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      budget: p.budgetEstimate,
      spent,
      unallocated: p.budgetEstimate - allocated,
      percent: p.budgetEstimate > 0 ? (spent / p.budgetEstimate) * 100 : 0,
    };
  });
}
