import { notFound } from "next/navigation";
import ProjectNav from "@/components/ProjectNav";
import { prisma } from "@/lib/db";

export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await prisma.project.findUnique({
    where: { id: Number(id) },
    select: { id: true, name: true },
  });
  if (!project) notFound();

  return (
    <div className="wrap">
      <ProjectNav id={project.id} name={project.name} />
      <main className="main">{children}</main>
    </div>
  );
}
