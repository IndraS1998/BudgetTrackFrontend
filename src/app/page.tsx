import Link from "next/link";
import { FiFolder, FiSearch } from "react-icons/fi";
import DeleteProjectButton from "@/components/DeleteProjectButton";
import ProjectDialog from "@/components/ProjectDialog";
import { formatXAF, getProjects } from "@/lib/projects";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const projects = await getProjects(q);

  return (
    <main className="page">
      <nav className="crumb">Home › Projects</nav>
      <div className="title-row">
        <h1>Projects</h1>
        <ProjectDialog />
      </div>

      <form className="toolbar" method="get">
        <input className="input" name="q" defaultValue={q} placeholder="Filter by name…" aria-label="Filter by name" />
        <button className="btn" type="submit"><FiSearch /> Search</button>
        <span className="spacer" />
        <span className="muted">{projects.length} {projects.length === 1 ? "project" : "projects"}</span>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: "34%" }}>Name</th>
              <th className="num">Budget estimate (XAF)</th>
              <th className="num">Spent (XAF)</th>
              <th style={{ width: "12%" }}>Consumption</th>
              <th className="num">% consumed</th>
              <th className="num">Unallocated (XAF)</th>
              <th style={{ width: 90 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.length === 0 && (
              <tr>
                <td colSpan={7} className="empty">
                  {q ? `No project matches “${q}”.` : "No projects yet. Use “+ Project” to create the first one."}
                </td>
              </tr>
            )}
            {projects.map((p) => {
              const over = p.percent > 100;
              return (
                <tr key={p.id}>
                  <td>
                    <Link href={`/projects/${p.id}`}><FiFolder /> {p.name}</Link>
                    {p.description && <div className="sub">{p.description}</div>}
                  </td>
                  <td className="num">{formatXAF(p.budget)}</td>
                  <td className="num">{formatXAF(p.spent)}</td>
                  <td>
                    <div className="bar" role="img" aria-label={`${Math.round(p.percent)}% consumed`}>
                      <i className={over ? "bad" : ""} style={{ width: `${Math.min(p.percent, 100)}%` }} />
                    </div>
                  </td>
                  <td className={`num ${over ? "bad-text" : ""}`}>{Math.round(p.percent)}%</td>
                  <td className="num">{formatXAF(p.unallocated)}</td>
                  <td>
                    <div className="row-actions">
                      <ProjectDialog project={p} />
                      <DeleteProjectButton id={p.id} name={p.name} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted foot">Amounts in whole XAF. Over-budget projects are shown in red.</p>
    </main>
  );
}
