// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {TankRules} from "../src/TankRules.sol";

/// @dev Test only. Exposes the internal hooks with no authentication. Never deploy.
contract TankHarness is TankRules {
    constructor(address owner_, Limits memory limits_) TankRules(owner_, limits_) {}

    function draw(Request calldata r) external returns (uint256) {
        return _draw(r);
    }

    function activate(address sender) external {
        _activate(sender);
    }
}
