// Safe to import from client components (no database access here).
export const formatXAF = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

export const formatPercent = (n: number | null, digits = 0) =>
  n === null
    ? "No budget"
    : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits }).format(n)} %`;
