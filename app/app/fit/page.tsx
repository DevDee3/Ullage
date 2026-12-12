export default function FitYourOwn() {
  return (
    <div className="page">
      <h1>Fit your own</h1>
      <p className="lede">The barrier is one abstract contract, <code>TankRules.sol</code>. You inherit it and connect it to your sponsor flow.</p>
      <div className="blueprint">
        <h2>1. Inherit the rules</h2>
        <p>Write an adapter that authenticates the real transaction, builds a <code>Request</code> from it, then calls <code>_draw</code>.</p>
        <pre>{`contract MySponsor is TankRules {
    constructor(address owner_, Limits memory limits_)
        TankRules(owner_, limits_) {}

    // your sponsor hook: authenticate first, then _draw(request)
    // your activation flow: decide who may call _activate
}`}</pre>
        <h2>2. Open the calls you will pay for</h2>
        <pre>{`setAllowed(target, selector, true);`}</pre>
        <h2>3. Set the caps</h2>
        <pre>{`setLimits(Limits({
    maxGasLimit: 200_000,
    maxGasPrice: 10 gwei,
    maxValue: 0,
    userAllowance: 0.003 ether,
    tankCapacity: 0.01 ether
}));`}</pre>
        <h2>4. Attack it for free</h2>
        <p>A read-only call returns the verdict and cost without spending gas.</p>
        <pre>{`(Verdict verdict, uint256 cost) = sponsor.inspect(request);`}</pre>
      </div>
    </div>
  );
}
