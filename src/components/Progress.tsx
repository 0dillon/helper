import { formatNaira } from "@/lib/money";

export function Progress({ amountKobo, fundedKobo }: { amountKobo: number; fundedKobo: number }) {
  const funded = amountKobo > 0 && fundedKobo >= amountKobo;
  return (
    <div className="grid gap-1.5">
      <div className="meter" role="progressbar" aria-label="Funded so far" aria-valuemin={0} aria-valuemax={amountKobo / 100} aria-valuenow={fundedKobo / 100}>
        <span style={{ transform: `scaleX(${amountKobo ? Math.min(1, fundedKobo / amountKobo) : 0})` }} />
      </div>
      <p className="help">{funded ? `${formatNaira(amountKobo)} funded in full` : fundedKobo > 0 ? `${formatNaira(fundedKobo)} given of ${formatNaira(amountKobo)}` : "Nothing given yet"}</p>
    </div>
  );
}
