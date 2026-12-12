"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { draw, type Tank, type Verdict } from "@/lib/rules";
import { freshTank, type Truck } from "@/lib/sim";

export type Outcome = "Held" | "Paid" | "Spilled";
export type Entry = { n: number; truck: Truck; sender: string; verdict: Verdict; cost: bigint; outcome: Outcome };
type State = { tank: Tank; log: Entry[] };
type Ctx = State & { dispatch: (truck: Truck) => { entry: Entry; tank: Tank }; reset: () => Tank };

const TankContext = createContext<Ctx | null>(null);
const empty = (): State => ({ tank: freshTank(), log: [] });

export function TankProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(empty);
  const latest = useRef(state); // the animation needs the decision immediately

  const commit = (next: State) => {
    latest.current = next;
    setState(next);
  };

  const dispatch = (truck: Truck) => {
    const { tank, log } = latest.current;
    const request = truck.build(tank);
    const out = draw(tank, request);
    const paid = out.verdict === "Paid";
    const entry: Entry = {
      n: log.length + 1, truck, sender: request.sender, verdict: out.verdict,
      cost: paid ? out.cost : 0n,
      outcome: !paid ? "Held" : truck.withinRules ? "Paid" : "Spilled",
    };
    commit({ tank: out.tank, log: [entry, ...log] });
    return { entry, tank: out.tank };
  };

  const reset = () => {
    const next = empty();
    commit(next);
    return next.tank;
  };

  return <TankContext.Provider value={{ ...state, dispatch, reset }}>{children}</TankContext.Provider>;
}

export function useTank() {
  const ctx = useContext(TankContext);
  if (!ctx) throw new Error("useTank needs TankProvider");
  return ctx;
}
