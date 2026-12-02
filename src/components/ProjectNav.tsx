"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiArrowLeft, FiBarChart2, FiList } from "react-icons/fi";

export default function ProjectNav({ id, name }: { id: number; name: string }) {
  const pathname = usePathname();
  const base = `/projects/${id}`;
  const links = [
    { href: base, label: "Overview", icon: <FiBarChart2 /> },
    { href: `${base}/work`, label: "Work breakdown", icon: <FiList /> },
  ];

  return (
    <nav className="side" aria-label="Project">
      <p className="side-title">{name}</p>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className={pathname === l.href ? "on" : ""}>
          {l.icon} {l.label}
        </Link>
      ))}
      <p className="side-group">Navigation</p>
      <Link href="/"><FiArrowLeft /> All projects</Link>
    </nav>
  );
}
