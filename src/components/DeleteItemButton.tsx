"use client";

import { useRouter } from "next/navigation";
import { FiTrash2 } from "react-icons/fi";
import { deleteWorkItem } from "@/app/projects/[id]/work/actions";

type Props = { id: number; name: string; base: string; redirect?: boolean; label?: boolean };

export default function DeleteItemButton({ id, name, base, redirect, label }: Props) {
  const router = useRouter();

  async function onClick() {
    if (!confirm(`Delete “${name}”? This cannot be undone.`)) return;
    const res = await deleteWorkItem(id);
    if (res.error) return alert(res.error);
    if (redirect) router.replace(base);
  }

  return label ? (
    <button type="button" className="btn" onClick={onClick}><FiTrash2 /> Delete</button>
  ) : (
    <button type="button" className="icon-btn" aria-label={`Delete ${name}`} onClick={onClick}><FiTrash2 /></button>
  );
}
