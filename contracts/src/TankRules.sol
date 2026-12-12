// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

/// @title TankRules
/// @author Dev Dee
/// @notice The sponsorship policy behind Ullage, independent of the Pharos `willPay` ABI.
/// An adapter maps the protocol's payment context to a {Request} and calls {_draw}.
/// @dev Costs are reserved at worst case (gasLimit * gasPrice) and never refunded, so the
/// accounting can overstate real spend but cannot understate it.
abstract contract TankRules is Ownable2Step {
    /// @notice The first rule a request fails, or `Paid` when every rule passes.
    /// @dev `Paid` means every limit passes and the sponsor agrees to pay.
    enum Verdict {
        Paid,
        Paused,
        NotActivated,
        TargetNotAllowed,
        ValueTooHigh,
        GasLimitInvalid,
        GasPriceInvalid,
        AllowanceExceeded,
        TankDry
    }

    /// @notice The facts the rules judge.
    struct Request {
        address sender;
        address target;
        bytes4 selector;
        uint256 value;
        uint256 gasLimit;
        uint256 gasPrice;
    }

    /// @notice Sponsor-set bounds.
    struct Limits {
        uint64 maxGasLimit;
        uint128 maxGasPrice;
        uint128 maxValue;
        uint128 userAllowance;
        uint128 tankCapacity;
    }

    /// @notice Current bounds.
    Limits public limits;
    /// @notice True while sponsorship is stopped.
    bool public paused;
    /// @notice Total reserved across all senders: the ullage.
    uint256 public ullage;

    /// @notice Who may be sponsored.
    mapping(address sender => bool) public activated;
    /// @notice Reserved per sender.
    mapping(address sender => uint256) public drawn;
    /// @notice Sponsorable calls.
    mapping(address target => mapping(bytes4 selector => bool)) public allowed;

    /// @notice Limits changed.
    /// @param limits New limits.
    event LimitsSet(Limits limits);

    /// @notice Sponsorship paused or resumed.
    /// @param paused New state.
    event PausedSet(bool paused);

    /// @notice A sender was activated.
    /// @param sender The sender.
    event Activated(address indexed sender);

    /// @notice A sender was revoked.
    /// @param sender The sender.
    event Deactivated(address indexed sender);

    /// @notice A call was allowed or removed.
    /// @param target Contract.
    /// @param selector Function.
    /// @param isAllowed New state.
    event CallAllowed(address indexed target, bytes4 indexed selector, bool isAllowed);

    /// @notice Gas was reserved.
    /// @param sender Who used it.
    /// @param cost Worst-case cost.
    /// @param ullage Total after this draw.
    event Drawn(address indexed sender, uint256 cost, uint256 ullage);

    /// @notice Refused.
    /// @param verdict The failed rule.
    error Refused(Verdict verdict);

    /// @notice ZeroAddress.
    error ZeroAddress();

    /// @notice EmptySelector.
    error EmptySelector();

    /// @notice AlreadyActivated.
    /// @param sender The sender.
    error AlreadyActivated(address sender);

    /// @notice NotYetActivated.
    /// @param sender The sender.
    error NotYetActivated(address sender);

    /// @notice Create the tank.
    /// @param owner_ Administrator.
    /// @param limits_ Starting limits.
    constructor(address owner_, Limits memory limits_) Ownable(owner_) {
        _setLimits(limits_);
    }

    /// @notice Replace all limits.
    /// @param limits_ New limits.
    function setLimits(Limits calldata limits_) external onlyOwner {
        _setLimits(limits_);
    }

    /// @notice Pause or resume sponsorship.
    /// @param paused_ New state.
    function setPaused(bool paused_) external onlyOwner {
        paused = paused_;
        emit PausedSet(paused_);
    }

    /// @notice Allow or remove one function on one contract.
    /// @param target Contract.
    /// @param selector Function.
    /// @param isAllowed New state.
    function setAllowed(address target, bytes4 selector, bool isAllowed) external onlyOwner {
        if (target == address(0)) revert ZeroAddress();
        if (selector == bytes4(0)) revert EmptySelector();
        allowed[target][selector] = isAllowed;
        emit CallAllowed(target, selector, isAllowed);
    }

    /// @notice Revoke a sender. What they already drew stays counted.
    /// @param sender The sender.
    function deactivate(address sender) external onlyOwner {
        if (!activated[sender]) revert NotYetActivated(sender);
        activated[sender] = false;
        emit Deactivated(sender);
    }

    /// @notice Ask the sponsor what it would do. Read-only.
    /// @param request The request to judge.
    /// @return verdict First failed rule, or Paid.
    /// @return cost Worst-case cost, zero if refused before pricing.
    function inspect(Request calldata request) external view returns (Verdict verdict, uint256 cost) {
        return _check(request);
    }

    /// @notice What is left before the tank is dry.
    /// @return The unreserved capacity.
    function remaining() public view returns (uint256) {
        uint256 capacity = limits.tankCapacity;
        return capacity > ullage ? capacity - ullage : 0;
    }

    function _check(Request memory r) internal view returns (Verdict, uint256) {
        Limits memory current = limits;
        if (paused) return (Verdict.Paused, 0);
        if (!activated[r.sender]) return (Verdict.NotActivated, 0);
        if (!allowed[r.target][r.selector]) return (Verdict.TargetNotAllowed, 0);
        if (r.value > current.maxValue) return (Verdict.ValueTooHigh, 0);
        if (r.gasLimit == 0 || r.gasLimit > current.maxGasLimit) return (Verdict.GasLimitInvalid, 0);
        if (r.gasPrice == 0 || r.gasPrice > current.maxGasPrice) return (Verdict.GasPriceInvalid, 0);

        // Both factors are bounded above, so this cannot overflow.
        uint256 cost = r.gasLimit * r.gasPrice;
        uint256 used = drawn[r.sender];
        if (used >= current.userAllowance || cost > current.userAllowance - used) {
            return (Verdict.AllowanceExceeded, cost);
        }
        if (cost > remaining()) return (Verdict.TankDry, cost);
        return (Verdict.Paid, cost);
    }

    /// @dev The adapter MUST authenticate that `r` describes the real transaction before calling.
    function _draw(Request memory r) internal returns (uint256) {
        (Verdict verdict, uint256 cost) = _check(r);
        if (verdict != Verdict.Paid) revert Refused(verdict);
        drawn[r.sender] += cost;
        ullage += cost;
        emit Drawn(r.sender, cost, ullage);
        return cost;
    }

    /// @dev Who may activate is the adapter's decision; it depends on the Pharos flow.
    function _activate(address sender) internal {
        if (sender == address(0)) revert ZeroAddress();
        if (activated[sender]) revert AlreadyActivated(sender);
        activated[sender] = true;
        emit Activated(sender);
    }

    function _setLimits(Limits memory limits_) private {
        limits = limits_;
        emit LimitsSet(limits_);
    }
}
