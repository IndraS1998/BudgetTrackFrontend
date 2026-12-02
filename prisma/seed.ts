import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// name, description, budget, spent, unallocated
const samples: [string, string, number, number, number][] = [
  ["Rural Health Centre – Mbalmayo", "Construction and equipping of a 12-bed centre", 48_000_000, 21_360_000, 1_200_000],
  ["Primary School Extension – Obala", "Three classrooms and latrines", 22_500_000, 18_900_000, 0],
  ["Community Water Supply – Bafia", "Borehole, tank and standpipes", 15_000_000, 4_050_000, 2_000_000],
  ["Market Shed Renovation – Ebolowa", "Roof, drainage and stalls", 9_800_000, 9_940_000, 0],
];

async function main() {
  await prisma.expense.deleteMany();
  await prisma.workItem.deleteMany();
  await prisma.project.deleteMany();

  for (const [name, description, budget, spent, unallocated] of samples) {
    const project = await prisma.project.create({
      data: { name, description, budgetEstimate: budget },
    });
    const allocated = budget - unallocated;
    const make = (level: number, parentId: number | null, label: string) =>
      prisma.workItem.create({
        data: {
          projectId: project.id,
          parentId,
          level,
          name: label,
          budgetEstimate: allocated,
          type: level === 3 ? "workmanship" : null,
        },
      });
    const phase = await make(1, null, "Phase 1");
    const activity = await make(2, phase.id, "Activity 1");
    const action = await make(3, activity.id, "Action 1");
    await prisma.expense.create({
      data: { actionId: action.id, amount: spent, date: new Date(), note: "Sample expense" },
    });
  }
}

main().finally(() => prisma.$disconnect());
