// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @notice One call inside a sponsored transaction.
struct Call {
    address to;
    uint256 value;
    bytes data;
}

/// @notice What the Pharos node hands a sponsor contract to approve.
/// @dev Field order and types are confirmed by hashing: with these types
///      `willPay(PaymentContext)` has selector 0x1e0cf379, the id published by Pharos.
struct PaymentContext {
    uint256 chainId;
    address sender;
    uint64 nonce;
    uint64 gasLimit;
    uint256 maxFeePerGas;
    uint256 maxPriorityFeePerGas;
    Call[] calls;
    bytes payerData;
}

/// @title ISponsor
/// @notice Interface of a contract that pays gas for other accounts on Pharos.
/// @author Dev Dee
interface ISponsor {
    /// @notice Approve or refuse to pay for one transaction. Refuse by reverting.
    /// @dev Not view: the node calls it with state changes allowed. The return type is
    ///      bool, taken from the public write-ups ("success plus canonical true").
    /// @param ctx The transaction the node wants paid for.
    /// @return True when the sponsor agrees to pay.
    function willPay(PaymentContext calldata ctx) external returns (bool);
}
