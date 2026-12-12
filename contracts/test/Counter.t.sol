// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Counter} from "../src/examples/Counter.sol";

contract CounterTest is Test {
    function test_pressCountsPerCaller() public {
        Counter c = new Counter();
        address a = address(0xA);
        vm.expectEmit(true, false, false, true);
        emit Counter.Pressed(a, 1);
        vm.prank(a);
        c.press();
        vm.prank(a);
        c.press();
        assertEq(c.count(a), 2);
        assertEq(c.count(address(0xB)), 0);
    }
}
