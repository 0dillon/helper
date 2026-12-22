/** Formats whole kobo as naira, showing kobo only when there are some. */
export function formatNaira(kobo: number) {
  const digits = kobo % 100 === 0 ? 0 : 2;
  return `₦${(kobo / 100).toLocaleString("en-NG", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** Reads "12,500", "₦12500" or "12500.50" as kobo. Returns null when it is not a clean amount. */
export function parseNaira(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(cleaned)) return null;
  const [naira, kobo = ""] = cleaned.split(".");
  return Number(naira) * 100 + Number(kobo.padEnd(2, "0"));
}
