"use client";

import { FiTrash2 } from "react-icons/fi";
import { deleteProject } from "@/app/actions";

export default function DeleteProjectButton({ id, name }: { id: number; name: string }) {
  async function onClick() {
    if (!confirm(`Delete project “${name}”? This cannot be undone.`)) return;
    const res = await deleteProject(id);
    if (res.error) alert(res.error);
  }
  return (
    <button className="icon-btn" aria-label={`Delete ${name}`} onClick={onClick}>
      <FiTrash2 />
    </button>
  );
}
