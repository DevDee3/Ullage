// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title Counter
/// @notice The honest destination: a tiny contract the sponsor agrees to pay for.
/// @author Dev Dee
contract Counter {
    /// @notice How many times each account has pressed the button.
    mapping(address account => uint256 presses) public count;

    /// @notice Emitted on every press.
    event Pressed(address indexed account, uint256 presses);

    /// @notice Press the button once. The caller is the real sender, not the sponsor.
    function press() external {
        uint256 next = ++count[msg.sender];
        emit Pressed(msg.sender, next);
    }
}
