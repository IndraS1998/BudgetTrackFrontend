import Link from "next/link";
import { notFound } from "next/navigation";
import { FiAlertTriangle, FiPlus } from "react-icons/fi";
import ExpensePanel from "@/components/ExpensePanel";
import ItemForm from "@/components/ItemForm";
import WorkTree from "@/components/WorkTree";
import { formatXAF } from "@/lib/format";
import { LEVEL_LABEL, getExpenses, getWorkTree } from "@/lib/work";

export default async function WorkPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ item?: string; add?: string; parent?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const data = await getWorkTree(Number(id));
  if (!data) notFound();

  const { project, rows } = data;
  const base = `/projects/${project.id}/work`;
  const selected = sp.item ? rows.find((r) => r.id === Number(sp.item)) : undefined;
  const addLevel = sp.add ? Number(sp.add) : 0;
  const addParent = sp.parent ? rows.find((r) => r.id === Number(sp.parent)) : undefined;
  const expenses = selected?.level === 3 ? await getExpenses(selected.id) : [];
  const today = new Date().toISOString().slice(0, 10);

  const overRows = rows.filter((r) => r.over);
  const projectOver = data.allocated > project.budget;
  const validAdd = addLevel === 1 || ((addLevel === 2 || addLevel === 3) && addParent?.level === addLevel - 1);

  return (
    <>
      <nav className="crumb">
        <Link href="/">Projects</Link> › <Link href={`/projects/${project.id}`}>{project.name}</Link> › Work breakdown
      </nav>
      <h1>Work breakdown</h1>
      <div className="tb">
        <Link className="btn primary" href={`${base}?add=1`}><FiPlus /> Phase</Link>
        <span className="spacer" />
        <span className="muted">Use + on a row to add an Activity or an Action. Select an Action to record expenses.</span>
      </div>

      {projectOver && (
        <div className="warnbox" role="status">
          <FiAlertTriangle /> The phases add up to {formatXAF(data.allocated)} XAF, which is {formatXAF(data.allocated - project.budget)} above the project budget. Saving is still allowed.
        </div>
      )}
      {overRows.map((r) => (
        <div className="warnbox" role="status" key={r.id}>
          <FiAlertTriangle /> {r.name}: its {r.level === 1 ? "Activities" : "Actions"} add up to {formatXAF(r.allocated)} XAF, which is {formatXAF(r.allocated - r.budget)} above its estimate. Saving is still allowed.
        </div>
      ))}

      <div className="work">
        <div>
          <WorkTree base={base} rows={rows} selectedId={selected?.id} />
          <p className="muted foot">
            Project budget {formatXAF(project.budget)} XAF, allocated {formatXAF(data.allocated)}, unallocated {formatXAF(project.budget - data.allocated)}.
          </p>
        </div>

        <aside className="panel" aria-label="Details">
          {addLevel ? (
            validAdd ? (
              <>
                <div className="crumb">{addParent ? `In ${LEVEL_LABEL[addParent.level]}: ${addParent.name}` : "In this project"}</div>
                <h2>New {LEVEL_LABEL[addLevel]}</h2>
                <ItemForm key={`new-${addLevel}-${addParent?.id ?? 0}`} projectId={project.id} base={base} create={{ level: addLevel, parentId: addParent?.id ?? null }} />
              </>
            ) : (
              <p className="muted">That parent no longer exists. Pick another row.</p>
            )
          ) : selected ? (
            <>
              <div className="crumb">{LEVEL_LABEL[selected.level]}</div>
              <h2>{selected.name}</h2>
              <ItemForm
                key={`item-${selected.id}`}
                projectId={project.id}
                base={base}
                item={{ id: selected.id, level: selected.level, name: selected.name, description: selected.description, type: selected.type, budget: selected.budget }}
              />
              {selected.level === 3 ? (
                <ExpensePanel key={`expenses-${selected.id}`} actionId={selected.id} expenses={expenses} budget={selected.budget} spent={selected.spent} today={today} />
              ) : (
                <p className="muted" style={{ marginTop: 12 }}>
                  Allocated {formatXAF(selected.allocated)} XAF, unallocated {formatXAF(selected.budget - selected.allocated)} XAF. Add {selected.level === 1 ? "Activities" : "Actions"} with the + on its row.
                </p>
              )}
            </>
          ) : (
            <p className="muted">Select an item to edit it. Select an Action to record its expenses.</p>
          )}
        </aside>
      </div>
    </>
  );
}
