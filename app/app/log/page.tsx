"use client";
import Link from "next/link";
import { useTank } from "@/components/TankProvider";
import { phrs } from "@/lib/sim";

export default function GateLog() {
  const { log, tank } = useTank();
  return (
    <div className="page">
      <h1>Gate log</h1>
      <p className="lede">One ticket for every truck you sent in this visit. Reloading the page clears them.</p>
      {log.length === 0 ? (
        <p className="blank">No tickets yet. <Link href="/">Send a truck from the yard.</Link></p>
      ) : (
        <>
          <p><b>{log.length}</b> sent, <b>{log.filter((e) => e.outcome === "Held").length}</b> held, <b>{phrs(tank.ullage)}</b> PHRS spent.</p>
          <ol className="tickets" reversed>
            {log.map((e) => (
              <li key={e.n} value={e.n} className={e.outcome.toLowerCase()}>
                <div>
                  <h2>{e.truck.button}</h2>
                  <p>Sender: {e.sender}</p>
                  <p>Rule: {e.verdict === "Paid" ? "all passed" : e.verdict}</p>
                </div>
                <div className="stub">
                  <strong>{e.outcome}</strong>
                  <span>{phrs(e.cost)} PHRS</span>
                  <small>No. {e.n}</small>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
