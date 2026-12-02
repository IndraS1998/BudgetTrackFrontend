"use client";

import Link from "next/link";
import { useState } from "react";
import { FiAlertTriangle, FiChevronDown, FiChevronRight, FiPlus } from "react-icons/fi";
import DeleteItemButton from "@/components/DeleteItemButton";
import { formatPercent, formatXAF } from "@/lib/format";
import type { Row } from "@/lib/work";

const BADGE: Record<number, string> = { 1: "PH", 2: "ACT", 3: "ACN" };
const CHILD: Record<number, string> = { 1: "Activity", 2: "Action" };
const TYPE: Record<string, string> = { acquisition: "Acquisition", workmanship: "Workmanship" };

export default function WorkTree({ base, rows, selectedId }: { base: string; rows: Row[]; selectedId?: number }) {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const parentOf = new Map(rows.map((r) => [r.id, r.parentId]));

  const hidden = (r: Row) => {
    let p = r.parentId;
    while (p != null) {
      if (collapsed.has(p)) return true;
      p = parentOf.get(p) ?? null;
    }
    return false;
  };

  const toggle = (id: number) =>
    setCollapsed((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <div className="tree-tools">
        <button type="button" className="btn small" onClick={() => setCollapsed(new Set())}>Expand all</button>
        <button type="button" className="btn small" onClick={() => setCollapsed(new Set(rows.filter((r) => r.hasChildren).map((r) => r.id)))}>
          Collapse all
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th className="num">Budget</th>
              <th className="num">Allocated</th>
              <th className="num">Unallocated</th>
              <th className="num">Spent</th>
              <th className="num">%</th>
              <th style={{ width: 70 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="empty">No phases yet. Use “+ Phase” to start the breakdown.</td>
              </tr>
            )}
            {rows.filter((r) => !hidden(r)).map((r) => {
              const bad = r.percent === null || r.percent > 100;
              return (
                <tr key={r.id} className={r.id === selectedId ? "sel" : ""}>
                  <td style={{ paddingLeft: 10 + (r.level - 1) * 22 }}>
                    {r.hasChildren ? (
                      <button type="button" className="tog" aria-label={collapsed.has(r.id) ? "Expand" : "Collapse"} aria-expanded={!collapsed.has(r.id)} onClick={() => toggle(r.id)}>
                        {collapsed.has(r.id) ? <FiChevronRight /> : <FiChevronDown />}
                      </button>
                    ) : (
                      <span className="tog-spacer" />
                    )}
                    <span className="lv">{BADGE[r.level]}</span>
                    <Link href={`${base}?item=${r.id}`} scroll={false} style={{ fontWeight: r.level === 1 ? 600 : 400 }}>
                      {r.name}
                    </Link>
                    {r.over && <FiAlertTriangle className="bad-text" aria-label="Children exceed this estimate" style={{ marginLeft: 6 }} />}
                  </td>
                  <td>{r.type ? TYPE[r.type] : ""}</td>
                  <td className="num">{formatXAF(r.budget)}</td>
                  <td className="num">{r.hasChildren ? formatXAF(r.allocated) : "–"}</td>
                  <td className={`num ${r.over ? "bad-text" : ""}`}>{r.hasChildren ? formatXAF(r.budget - r.allocated) : "–"}</td>
                  <td className="num">{formatXAF(r.spent)}</td>
                  <td className={`num ${bad ? "bad-text" : ""}`}>{formatPercent(r.percent)}</td>
                  <td>
                    <div className="row-actions">
                      {r.level < 3 && (
                        <Link className="icon-btn" href={`${base}?add=${r.level + 1}&parent=${r.id}`} aria-label={`Add ${CHILD[r.level]} to ${r.name}`} title={`Add ${CHILD[r.level]}`}>
                          <FiPlus />
                        </Link>
                      )}
                      <DeleteItemButton id={r.id} name={r.name} base={base} redirect={r.id === selectedId} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
