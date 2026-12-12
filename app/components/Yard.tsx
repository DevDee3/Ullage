"use client";
import { useEffect, useRef, useState } from "react";
import { box, gate, GATE, ground, hut, INK, P, pipe, tankArt, tree, truck, type V } from "@/lib/art";
import { remaining, type Tank } from "@/lib/rules";
import { phrs, refusalOf, TRUCKS, type Truck } from "@/lib/sim";
import { useTank } from "./TankProvider";

const STOP = GATE - 2.75; // where a truck waits at the barrier
const BAY = 2.2; // where it fills
const IDLE_LAMP = "#8d88a8";
const levelOf = (t: Tank) => Number((remaining(t) * 1000n) / t.limits.tankCapacity) / 1000;
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

type Scene = { x: number | null; truck: Truck; gate: number; lamp: string; load: number; hose: number; level: number; shown: number; focus: number };
type Card = { tone: "" | "held" | "paid" | "spilled"; title: string; text: string; note?: string };

function markup(s: Scene, now: number) {
  const t = s.x;
  const rig = t === null ? "" : truck(t, s.truck.cab, s.load, !!s.truck.cargo);
  const barrier = gate(s.gate, s.lamp);
  let out = ground() + hut(-4, -2.4, "#ff8a65") + tree(-4, 0.6) + tree(-3, 2) + tree(-1.4, -2.4) + hut(4.6, -2.4, "#7a6ff0") + tankArt(s.shown) + tree(4.6, 1) + tree(6, 2.2) + tree(6.2, -0.4);
  out += pipe([[2.4, 2.1, 0.7], [2.4, 3.2, 0.7], [2.4, 3.2, 0]], 11, "#ffd84d") + box(2.2, 3.05, 0, 0.4, 0.35, 0.5, "#ff5a36", "#ff5a36", "#d6431f");
  out += t !== null && t < GATE - 1 ? rig + barrier : barrier + rig; // nearer things are drawn last
  if (s.hose > 0 && t !== null) {
    const end: V = [2.4 + (t + 0.8 - 2.4) * s.hose, 3.2 + 1.45 * s.hose, 0.7 + 0.6 * s.hose];
    const d = `M${P(2.4, 3.2, 0.5)} Q${P(2.6, 3.8, 2.2)} ${P(...end)}`;
    out += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`;
    if (s.load > 0 && s.load < 1) out += `<path d="${d}" fill="none" stroke="#ff5a36" stroke-width="5" stroke-dasharray="8 10" stroke-dashoffset="${-now / 12}"/>`;
  }
  if (t !== null && s.hose === 0) {
    const [a, b] = P(t + 0.9, 4.6, 2.05), width = s.truck.label.length * 8.6 + 24;
    out += `<g transform="translate(${a},${b})"><path d="M-8,13 L0,25 L8,13Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><rect x="${-width / 2}" y="-17" width="${width}" height="31" rx="7" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text text-anchor="middle" y="4" class="truck-tag">${s.truck.label}</text></g>`;
  }
  return out;
}

export function Yard() {
  const { tank, dispatch, reset } = useTank();
  const svg = useRef<SVGSVGElement>(null);
  const scene = useRef<Scene>({ x: null, truck: TRUCKS[0], gate: 0, lamp: IDLE_LAMP, load: 0, hose: 0, level: levelOf(tank), shown: levelOf(tank), focus: -150 });
  const alive = useRef(true);
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState<Card>({ tone: "", title: "Gate closed", text: "This depot pays the gas. Send a truck and see who gets through." });

  useEffect(() => {
    alive.current = true;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const loop = (now: number) => {
      const el = svg.current, s = scene.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      const ratio = width / Math.max(1, height), narrow = width < 700; // phones get a closer camera
      // Keep the mobile camera stable and wide enough to show the gate,
      // tank, road and surrounding depot together. The close-up camera from
      // the original slice cropped the environment on narrow screens.
      const aim = narrow ? -45 : -20;
      s.focus += (aim - s.focus) * (calm ? 1 : 0.08);
      s.shown += (s.level - s.shown) * (calm ? 1 : 0.07);
      const w = narrow ? Math.max(980, 760 * ratio) : Math.max(1040, 600 * ratio), h = w / ratio;
      el.setAttribute("viewBox", `${s.focus - w / 2} ${(narrow ? 55 : 85) - h / 2} ${w} ${h}`);
      el.innerHTML = markup(s, now);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      alive.current = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  const tween = (ms: number, apply: (k: number) => void) =>
    new Promise<void>((done) => {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const start = performance.now(), duration = calm ? 1 : ms;
      const step = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - start) / duration));
        apply(ease(k));
        if (k < 1 && alive.current) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function send(kind: Truck) {
    if (busy) return;
    setBusy(true);
    const s = scene.current;
    const { entry, tank: after } = dispatch(kind); // decided and logged now, then acted out
    Object.assign(s, { truck: kind, load: 0, lamp: "#ffd84d" });
    setCard({ tone: "", title: "Arriving", text: kind.how });
    await tween(1600, (p) => (s.x = -6.2 + (STOP + 6.2) * p));
    await pause(450);

    if (entry.outcome === "Held") {
      s.lamp = "#ff3b5c";
      setCard({ tone: "held", title: "Held", text: refusalOf(entry.verdict), note: `Rule ${entry.verdict}. Sponsor spent 0.` });
      await pause(1300);
      await tween(1400, (p) => (s.x = STOP - (STOP + 6.2) * p));
    } else {
      const tone = entry.outcome === "Paid" ? "paid" : "spilled";
      const text = entry.outcome === "Paid" ? "Within the rules, so the sponsor pays this truck's gas." : "A rule-breaking truck was paid. That is a bug.";
      s.lamp = "#35d07f";
      setCard({ tone, title: entry.outcome, text });
      await tween(550, (p) => (s.gate = p));
      await tween(1000, (p) => (s.x = STOP + (BAY - STOP) * p));
      await tween(400, (p) => (s.hose = p));
      s.level = levelOf(after);
      await tween(1200, (p) => (s.load = Math.max(0.001, p)));
      setCard({ tone, title: entry.outcome, text, note: `Cost ${phrs(entry.cost)} PHRS` });
      await tween(300, (p) => (s.hose = 1 - p));
      await tween(1200, (p) => (s.x = BAY + 6 * p));
      await tween(400, (p) => (s.gate = 1 - p));
    }
    Object.assign(s, { x: null, lamp: IDLE_LAMP, gate: 0, hose: 0 });
    setBusy(false);
  }

  const refill = () => {
    scene.current.level = levelOf(reset());
    setCard({ tone: "", title: "Tank refilled", text: "Send a truck to the barrier." });
  };

  return (
    <div className="yard">
      <div className="yard-view">
        <svg ref={svg} role="img" aria-label="A fuel depot with a barrier between the road and the tank" />
        <p className="meter"><strong>{phrs(remaining(tank), 4)}</strong>PHRS left in the tank</p>
      </div>
      <div className="dock">
        <div className={`card ${card.tone}`} aria-live="polite">
          <h2>{card.title}</h2>
          <p>{card.text}</p>
          {card.note && <small>{card.note}</small>}
        </div>
        <div className="dispatch" role="group" aria-label="Send a truck">
          {TRUCKS.map((t) => (
            <button key={t.id} type="button" disabled={busy} title={t.how} onClick={() => send(t)}>
              <i style={{ background: t.cab }} aria-hidden="true" />{t.button}
            </button>
          ))}
          <button type="button" className="refill" disabled={busy} onClick={refill}>Refill the tank</button>
        </div>
      </div>
    </div>
  );
}
