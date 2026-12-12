import { DepotTourScene } from "@/components/DepotTourScene";

const stops = [
  { number: "01", className: "tank", title: "The tank", text: "A shared budget holds the gas the sponsor has agreed to reserve.", label: "SHARED CAPACITY" },
  { number: "02", className: "gate", title: "The barrier", text: "Every request passes the rules in order. The first failed check stops it.", label: "ORDERED CHECKS" },
  { number: "03", className: "truck", title: "The truck", text: "A truck stands for a user transaction arriving with a sender, target and gas facts.", label: "ARRIVING REQUEST" },
  { number: "04", className: "hose", title: "The hose", text: "When every check passes, the sponsor reserves the worst-case gas cost.", label: "RESERVED COST" },
];

export default function DepotTour() {
  return (
    <div className="page tour-page">
      <h1>Depot tour</h1>
      <p className="lede">Ullage is a small gas sponsor with a visible safety boundary. Walk the depot from the arriving request to the reserved cost.</p>

      <div className="tour-map"><DepotTourScene /></div>

      <div className="tour-stops">
        {stops.map((stop) => (
          <section className={`tour-stop ${stop.className}`} key={stop.number}>
            <span className="tour-number">{stop.number}</span>
            <div><h2>{stop.title}</h2><p>{stop.text}</p><span className="tour-label">{stop.label}</span></div>
          </section>
        ))}
      </div>

      <section className="tour-note">
        <span className="stamp done">The rule</span>
        <h2>Only the clean truck gets through</h2>
        <p>The tank is not a promise to pay everything. It is a bounded reserve: activated sender, allowed call, acceptable value, valid gas, sender allowance, then remaining capacity.</p>
      </section>
    </div>
  );
}

