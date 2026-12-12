export type Limits = { maxGasLimit: bigint; maxGasPrice: bigint; maxValue: bigint; userAllowance: bigint; tankCapacity: bigint };
export type Request = { sender: string; target: string; selector: string; value: bigint; gasLimit: bigint; gasPrice: bigint };
export const VERDICTS = ["Paid", "Paused", "NotActivated", "TargetNotAllowed", "ValueTooHigh", "GasLimitInvalid", "GasPriceInvalid", "AllowanceExceeded", "TankDry"] as const;
export type Verdict = (typeof VERDICTS)[number];
export type Tank = { limits: Limits; paused: boolean; ullage: bigint; activated: string[]; drawn: Record<string, bigint>; allowed: string[] };
export const remaining = (tank: Tank) => tank.limits.tankCapacity > tank.ullage ? tank.limits.tankCapacity - tank.ullage : 0n;
const allowed = (tank: Tank, r: Request) => tank.allowed.includes(`${r.target}:${r.selector}`);
export function inspect(tank: Tank, r: Request): { verdict: Verdict; cost: bigint } {
  const l = tank.limits;
  if (tank.paused) return { verdict: "Paused", cost: 0n };
  if (!tank.activated.includes(r.sender)) return { verdict: "NotActivated", cost: 0n };
  if (!allowed(tank, r)) return { verdict: "TargetNotAllowed", cost: 0n };
  if (r.value > l.maxValue) return { verdict: "ValueTooHigh", cost: 0n };
  if (r.gasLimit === 0n || r.gasLimit > l.maxGasLimit) return { verdict: "GasLimitInvalid", cost: 0n };
  if (r.gasPrice === 0n || r.gasPrice > l.maxGasPrice) return { verdict: "GasPriceInvalid", cost: 0n };
  const cost = r.gasLimit * r.gasPrice, used = tank.drawn[r.sender] ?? 0n;
  if (used >= l.userAllowance || cost > l.userAllowance - used) return { verdict: "AllowanceExceeded", cost };
  if (cost > remaining(tank)) return { verdict: "TankDry", cost };
  return { verdict: "Paid", cost };
}
export function draw(tank: Tank, r: Request): { verdict: Verdict; cost: bigint; tank: Tank } {
  const out = inspect(tank, r);
  if (out.verdict !== "Paid") return { ...out, tank };
  return { ...out, tank: { ...tank, ullage: tank.ullage + out.cost, drawn: { ...tank.drawn, [r.sender]: (tank.drawn[r.sender] ?? 0n) + out.cost } } };
}
