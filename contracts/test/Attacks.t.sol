// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {TankRules} from "../src/TankRules.sol";
import {TankHarness} from "./TankHarness.sol";

contract AttacksTest is Test {
    TankHarness internal tank;

    address internal constant APP = address(0xA99);
    bytes4 internal constant PING = bytes4(keccak256("ping()"));
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");
    address internal carol = makeAddr("carol");

    uint256 internal constant GAS = 100_000;
    uint256 internal constant PRICE = 10 gwei;
    uint256 internal constant COST = GAS * PRICE;

    function setUp() public {
        // Each user can afford 3 calls; the whole tank affords 5.
        tank = new TankHarness(address(this), _limits(uint128(3 * COST), uint128(5 * COST)));
        tank.setAllowed(APP, PING, true);
        tank.activate(alice);
        tank.activate(bob);
    }

    function _limits(uint128 allowance, uint128 capacity) internal pure returns (TankRules.Limits memory) {
        return TankRules.Limits(200_000, uint128(PRICE), 0, allowance, capacity);
    }

    function _req(address sender) internal pure returns (TankRules.Request memory) {
        return TankRules.Request(sender, APP, PING, 0, GAS, PRICE);
    }

    function _expect(TankRules.Request memory r, TankRules.Verdict want) internal {
        (TankRules.Verdict got,) = tank.inspect(r);
        assertEq(uint8(got), uint8(want));
        if (want != TankRules.Verdict.Paid) {
            uint256 before = tank.ullage();
            vm.expectRevert(abi.encodeWithSelector(TankRules.Refused.selector, want));
            tank.draw(r);
            assertEq(tank.ullage(), before);
        }
    }

    function test_honestCallIsPaid() public {
        assertEq(tank.draw(_req(alice)), COST);
        assertEq(tank.ullage(), COST);
        assertEq(tank.drawn(alice), COST);
        assertEq(tank.remaining(), 4 * COST);
    }

    function test_attack_notActivated() public {
        _expect(_req(carol), TankRules.Verdict.NotActivated);
    }

    function test_attack_otherTarget() public {
        TankRules.Request memory r = _req(alice);
        r.target = address(0xBAD);
        _expect(r, TankRules.Verdict.TargetNotAllowed);
    }

    function test_attack_otherFunction() public {
        TankRules.Request memory r = _req(alice);
        r.selector = bytes4(0xdeadbeef);
        _expect(r, TankRules.Verdict.TargetNotAllowed);
    }

    function test_attack_carriesValue() public {
        TankRules.Request memory r = _req(alice);
        r.value = 1;
        _expect(r, TankRules.Verdict.ValueTooHigh);
    }

    function test_attack_inflatedGasLimit() public {
        TankRules.Request memory r = _req(alice);
        r.gasLimit = type(uint256).max;
        _expect(r, TankRules.Verdict.GasLimitInvalid);
        r.gasLimit = 0;
        _expect(r, TankRules.Verdict.GasLimitInvalid);
    }

    function test_attack_inflatedGasPrice() public {
        TankRules.Request memory r = _req(alice);
        r.gasPrice = PRICE + 1;
        _expect(r, TankRules.Verdict.GasPriceInvalid);
        r.gasPrice = 0;
        _expect(r, TankRules.Verdict.GasPriceInvalid);
    }

    function test_attack_overAllowance() public {
        for (uint256 i; i < 3; ++i) {
            tank.draw(_req(alice));
        }
        _expect(_req(alice), TankRules.Verdict.AllowanceExceeded);
        _expect(_req(bob), TankRules.Verdict.Paid);
    }

    function test_attack_manyAccountsDrainTank() public {
        for (uint256 i; i < 3; ++i) {
            tank.draw(_req(alice));
        }
        for (uint256 i; i < 2; ++i) {
            tank.draw(_req(bob));
        }
        assertEq(tank.remaining(), 0);
        _expect(_req(bob), TankRules.Verdict.TankDry);
    }

    function test_attack_reactivateToReset() public {
        for (uint256 i; i < 3; ++i) {
            tank.draw(_req(alice));
        }
        vm.expectRevert(abi.encodeWithSelector(TankRules.AlreadyActivated.selector, alice));
        tank.activate(alice);
        tank.deactivate(alice);
        _expect(_req(alice), TankRules.Verdict.NotActivated);
        tank.activate(alice);
        _expect(_req(alice), TankRules.Verdict.AllowanceExceeded);
    }

    function test_pauseStopsEverything() public {
        tank.setPaused(true);
        _expect(_req(alice), TankRules.Verdict.Paused);
        tank.setPaused(false);
        _expect(_req(alice), TankRules.Verdict.Paid);
    }

    function test_removedCallIsRefused() public {
        tank.setAllowed(APP, PING, false);
        _expect(_req(alice), TankRules.Verdict.TargetNotAllowed);
    }

    function test_loweringLimitsBelowSpendDoesNotUnderflow() public {
        tank.draw(_req(alice));
        tank.setLimits(_limits(1, 1));
        assertEq(tank.remaining(), 0);
        _expect(_req(alice), TankRules.Verdict.AllowanceExceeded);
    }

    function test_adminIsOwnerOnly() public {
        bytes memory err = abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, carol);
        vm.startPrank(carol);
        vm.expectRevert(err);
        tank.setPaused(true);
        vm.expectRevert(err);
        tank.setLimits(_limits(1, 1));
        vm.expectRevert(err);
        tank.setAllowed(APP, PING, false);
        vm.expectRevert(err);
        tank.deactivate(alice);
        vm.stopPrank();
    }

    function test_badAdminInput() public {
        vm.expectRevert(TankRules.ZeroAddress.selector);
        tank.setAllowed(address(0), PING, true);
        vm.expectRevert(TankRules.EmptySelector.selector);
        tank.setAllowed(APP, bytes4(0), true);
        vm.expectRevert(TankRules.ZeroAddress.selector);
        tank.activate(address(0));
        vm.expectRevert(abi.encodeWithSelector(TankRules.NotYetActivated.selector, carol));
        tank.deactivate(carol);
    }

    /// Any input must produce a verdict, never an arithmetic panic.
    function testFuzz_inspectNeverReverts(TankRules.Request calldata r) public view {
        tank.inspect(r);
    }

    function testFuzz_heldMeansWithinEveryLimit(uint256 gasLimit, uint256 gasPrice) public view {
        TankRules.Request memory r = _req(alice);
        r.gasLimit = gasLimit;
        r.gasPrice = gasPrice;
        (TankRules.Verdict v, uint256 cost) = tank.inspect(r);
        if (v == TankRules.Verdict.Paid) {
            assertLe(gasLimit, 200_000);
            assertLe(gasPrice, PRICE);
            assertLe(cost, 3 * COST);
        }
    }
}
