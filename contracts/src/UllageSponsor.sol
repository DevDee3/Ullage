// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {TankRules} from "./TankRules.sol";
import {ISponsor, PaymentContext, Call} from "./interfaces/ISponsor.sol";

/// @title UllageSponsor
/// @notice The Pharos adapter: turns a PaymentContext into a Request and applies TankRules.
/// @author Dev Dee
contract UllageSponsor is TankRules, ISponsor, IERC165 {
    /// @notice The SponsorRegistry that funds this sponsor. Only it may send native tokens here.
    address public immutable REGISTRY;

    /// @notice When true, willPay only answers if the caller is the transaction sender.
    /// @dev Pharos reportedly calls willPay with the sender as msg.sender. This stops anyone
    ///      from spending another account's allowance by calling directly. Switch off only
    ///      if the first live test shows the node calls from somewhere else.
    bool public bindSender = true;

    /// @notice The transaction is not one this sponsor can judge.
    error Malformed();
    /// @notice The transaction is for another chain.
    error WrongChain();
    /// @notice The caller is not the account the transaction is for.
    error SenderMismatch(address caller, address sender);
    /// @notice Native tokens may only come from the registry.
    error OnlyRegistry(address who);

    /// @notice Emitted when sender binding is switched.
    event BindSenderSet(bool bound);

    /// @param owner_ Admin of the sponsor.
    /// @param limits_ Starting bounds.
    /// @param registry_ SponsorRegistry address.
    constructor(address owner_, Limits memory limits_, address registry_) TankRules(owner_, limits_) {
        if (registry_ == address(0)) revert ZeroAddress();
        REGISTRY = registry_;
    }

    /// @notice Accept funds from the registry only.
    receive() external payable {
        if (msg.sender != REGISTRY) revert OnlyRegistry(msg.sender);
    }

    /// @notice Turn the caller-is-sender check on or off.
    /// @param bound True to require msg.sender to equal the transaction sender.
    function setBindSender(bool bound) external onlyOwner {
        bindSender = bound;
        emit BindSenderSet(bound);
    }

    /// @notice Activate yourself once. After that your transactions can be sponsored.
    function activate() external {
        _activate(msg.sender);
    }

    /// @inheritdoc ISponsor
    function willPay(PaymentContext calldata ctx) external returns (bool) {
        if (bindSender && msg.sender != ctx.sender) revert SenderMismatch(msg.sender, ctx.sender);
        if (ctx.chainId != block.chainid) revert WrongChain();
        if (ctx.calls.length != 1) revert Malformed();

        Call calldata c = ctx.calls[0];
        bytes4 selector = c.data.length >= 4 ? bytes4(c.data[:4]) : bytes4(0);

        _draw(
            Request({
                sender: ctx.sender,
                target: c.to,
                selector: selector,
                value: c.value,
                gasLimit: ctx.gasLimit,
                gasPrice: ctx.maxFeePerGas
            })
        );
        return true;
    }

    /// @inheritdoc IERC165
    function supportsInterface(bytes4 id) external pure returns (bool) {
        return id == type(IERC165).interfaceId || id == ISponsor.willPay.selector;
    }
}
