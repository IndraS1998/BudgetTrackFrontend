"use client";

import { useRef, useState } from "react";
import { FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import { deleteExpense, saveExpense } from "@/app/projects/[id]/work/actions";
import { formatXAF } from "@/lib/format";

type Expense = { id: number; amount: number; date: string; note: string | null };

export default function ExpensePanel(props: {
  actionId: number;
  expenses: Expense[];
  budget: number;
  spent: number;
  today: string;
}) {
  const { actionId, expenses, budget, spent, today } = props;
  const form = useRef<HTMLFormElement>(null);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(fd: FormData) {
    const res = await saveExpense(fd);
    if (res.error) return setError(res.error);
    setError(null);
    setEditing(null);
    form.current?.reset();
  }

  async function remove(e: Expense) {
    if (!confirm(`Delete the expense of ${formatXAF(e.amount)} XAF?`)) return;
    const res = await deleteExpense(e.id);
    if (res.error) alert(res.error);
    if (editing?.id === e.id) setEditing(null);
  }

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <h3>
        Expenses: <span className={spent > budget ? "bad-text" : ""}>{formatXAF(spent)}</span> of {formatXAF(budget)} XAF
      </h3>
      <table>
        <thead>
          <tr><th>Date</th><th>Note</th><th className="num">Amount</th><th style={{ width: 64 }} /></tr>
        </thead>
        <tbody>
          {expenses.length === 0 && <tr><td colSpan={4} className="empty">No expenses recorded yet.</td></tr>}
          {expenses.map((e) => (
            <tr key={e.id}>
              <td>{e.date}</td>
              <td>{e.note}</td>
              <td className="num">{formatXAF(e.amount)}</td>
              <td>
                <div className="row-actions">
                  <button type="button" className="icon-btn" aria-label="Edit expense" onClick={() => setEditing(e)}><FiEdit2 /></button>
                  <button type="button" className="icon-btn" aria-label="Delete expense" onClick={() => remove(e)}><FiTrash2 /></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form key={editing?.id ?? "new"} ref={form} action={submit} className="exp-form">
        <input type="hidden" name="actionId" value={actionId} />
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <input className="input" name="amount" inputMode="numeric" placeholder="Amount (XAF)" aria-label="Amount in XAF" defaultValue={editing?.amount} required />
        <input className="input" name="date" type="date" aria-label="Date" defaultValue={editing?.date ?? today} required />
        <input className="input wide" name="note" placeholder="Note (optional)" aria-label="Note" defaultValue={editing?.note ?? ""} />
        {error && <p className="form-error wide" role="alert">{error}</p>}
        <button type="submit" className="btn primary wide"><FiPlus /> {editing ? "Save expense" : "Add expense"}</button>
        {editing && <button type="button" className="btn wide" onClick={() => setEditing(null)}>Cancel edit</button>}
      </form>
    </div>
  );
}
