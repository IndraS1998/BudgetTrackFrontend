"use client";

import { useRef, useState } from "react";
import { FiEdit2, FiPlus } from "react-icons/fi";
import { saveProject } from "@/app/actions";

type Props = {
  project?: { id: number; name: string; description: string; budget: number };
};

export default function ProjectDialog({ project }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const editing = !!project;

  async function submit(fd: FormData) {
    const res = await saveProject(fd);
    if (res.error) return setError(res.error);
    setError(null);
    if (!editing) form.current?.reset();
    dialog.current?.close();
  }

  return (
    <>
      {editing ? (
        <button className="icon-btn" aria-label={`Edit ${project.name}`} onClick={() => dialog.current?.showModal()}>
          <FiEdit2 />
        </button>
      ) : (
        <button className="btn primary" onClick={() => dialog.current?.showModal()}>
          <FiPlus /> Project
        </button>
      )}

      <dialog ref={dialog} className="dlg" onClose={() => setError(null)}>
        <form ref={form} action={submit}>
          <h2>{editing ? "Edit project" : "New project"}</h2>
          {editing && <input type="hidden" name="id" value={project.id} />}
          <label>
            Name
            <input className="input" name="name" defaultValue={project?.name} required />
          </label>
          <label>
            Description
            <textarea className="input" name="description" rows={3} defaultValue={project?.description} />
          </label>
          <label>
            Budget estimate (XAF)
            <input
              className="input"
              name="budgetEstimate"
              inputMode="numeric"
              defaultValue={project?.budget}
              required
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dlg-actions">
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button type="submit" className="btn primary">
              {editing ? "Save changes" : "Create project"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
