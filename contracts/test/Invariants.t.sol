// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {TankRules} from "../src/TankRules.sol";
import {TankHarness} from "./TankHarness.sol";

contract Drainer is Test {
    TankHarness internal immutable TANK;
    address[4] public users = [address(1), address(2), address(3), address(4)];
    uint256 public paid;

    constructor(TankHarness tank_) {
        TANK = tank_;
    }

    function drain(uint256 who, uint256 gasLimit, uint256 gasPrice) external {
        TankRules.Request memory r = TankRules.Request(
            users[who % 4], address(0xA99), bytes4(0x11223344), 0, bound(gasLimit, 0, 300_000), bound(gasPrice, 0, 20)
        );
        (TankRules.Verdict v,) = TANK.inspect(r);
        if (v == TankRules.Verdict.Paid) paid += TANK.draw(r);
    }
}

contract InvariantsTest is Test {
    TankHarness internal tank;
    Drainer internal drainer;
    uint128 internal constant ALLOWANCE = 5_000_000;
    uint128 internal constant CAPACITY = 12_000_000;

    function setUp() public {
        tank = new TankHarness(address(this), TankRules.Limits(200_000, 10, 0, ALLOWANCE, CAPACITY));
        tank.setAllowed(address(0xA99), bytes4(0x11223344), true);
        drainer = new Drainer(tank);
        for (uint256 i; i < 4; ++i) {
            tank.activate(drainer.users(i));
        }
        targetContract(address(drainer));
    }

    function invariant_tankNeverOverdrawn() public view {
        assertLe(tank.ullage(), CAPACITY);
    }

    function invariant_noUserOverAllowance() public view {
        for (uint256 i; i < 4; ++i) {
            assertLe(tank.drawn(drainer.users(i)), ALLOWANCE);
        }
    }

    function invariant_booksBalance() public view {
        uint256 sum;
        for (uint256 i; i < 4; ++i) {
            sum += tank.drawn(drainer.users(i));
        }
        assertEq(sum, tank.ullage());
        assertEq(sum, drainer.paid());
    }
}
