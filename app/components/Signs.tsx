"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [["/", "Yard"], ["/log", "Gate log"], ["/rules", "Rulebook"], ["/tour", "Depot tour"], ["/fit", "Fit your own"]];

export function Signs() {
  const path = usePathname();
  return (
    <header className="top">
      <div>
        <Link href="/" className="brand">Ullage</Link>
      </div>
      <nav aria-label="Main">
        {PAGES.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
    </header>
  );
}
