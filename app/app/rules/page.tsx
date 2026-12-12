import { RULES } from "@/lib/sim";

export default function Rulebook() {
  return (
    <div className="page">
      <h1>Rulebook</h1>
      <p className="lede">The barrier checks these in order and stops at the first one that fails. The sponsor pays only when all of them pass.</p>
      <div className="board">
        <ol>
          {RULES.map((r) => (
            <li key={r.verdict}>
              <h2>{r.rule}</h2>
              <p>Stops: {r.stops}</p>
              <code>{r.verdict}</code>
            </li>
          ))}
        </ol>
      </div>
      <h2 className="sub">Know the limits</h2>
      <ul className="plain">
        <li>Cost is reserved at the worst case, gas limit times gas price, with no refund.</li>
        <li>Allowance and tank capacity are lifetime totals with no daily reset.</li>
        <li>Each activated address gets its own allowance, so who may activate matters. That flow is not built yet.</li>
      </ul>
    </div>
  );
}
