"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import DeleteItemButton from "@/components/DeleteItemButton";
import { saveWorkItem } from "@/app/projects/[id]/work/actions";

type Props = {
  projectId: number;
  base: string;
  item?: { id: number; level: number; name: string; description: string; type: string | null; budget: number };
  create?: { level: number; parentId: number | null };
};

export default function ItemForm({ projectId, base, item, create }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const level = item?.level ?? create?.level ?? 1;

  async function submit(fd: FormData) {
    const res = await saveWorkItem(fd);
    if (res.error) {
      setSaved(false);
      return setError(res.error);
    }
    setError(null);
    if (create && res.id) router.push(`${base}?item=${res.id}`);
    else setSaved(true);
  }

  return (
    <form action={submit} className="fform">
      {item ? (
        <input type="hidden" name="id" value={item.id} />
      ) : (
        <>
          <input type="hidden" name="projectId" value={projectId} />
          <input type="hidden" name="level" value={level} />
          {create?.parentId != null && <input type="hidden" name="parentId" value={create.parentId} />}
        </>
      )}
      <label>Name<input className="input" name="name" defaultValue={item?.name} required /></label>
      <label>Description<input className="input" name="description" defaultValue={item?.description} /></label>
      {level === 3 && (
        <label>
          Type
          <select className="input" name="type" defaultValue={item?.type ?? "workmanship"}>
            <option value="workmanship">Workmanship</option>
            <option value="acquisition">Acquisition</option>
          </select>
        </label>
      )}
      <label>Budget estimate (XAF)<input className="input" name="budgetEstimate" inputMode="numeric" defaultValue={item?.budget} required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="saved" role="status">Saved.</p>}
      <div className="form-actions">
        <button type="submit" className="btn primary">{item ? "Save changes" : "Create"}</button>
        {create && <Link className="btn" href={base}>Cancel</Link>}
        <span className="spacer" />
        {item && <DeleteItemButton id={item.id} name={item.name} base={base} redirect label />}
      </div>
    </form>
  );
}
