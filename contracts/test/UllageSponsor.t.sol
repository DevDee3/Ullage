// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {UllageSponsor} from "../src/UllageSponsor.sol";
import {TankRules} from "../src/TankRules.sol";
import {ISponsor, PaymentContext, Call} from "../src/interfaces/ISponsor.sol";

contract UllageSponsorTest is Test {
    UllageSponsor internal s;
    address internal owner = address(0xA11CE);
    address internal registry = address(0x6971878D08a820dCd2ac83a879752788aDE4F6C5);
    address internal user = address(0xA);
    address internal other = address(0xB);
    address internal target = address(0xC0FFEE);
    bytes4 internal sel = bytes4(0xdeadbeef);

    function setUp() public {
        TankRules.Limits memory l = TankRules.Limits(200_000, 10 gwei, 0, 3 * 0.001 ether, 10 * 0.001 ether);
        s = new UllageSponsor(owner, l, registry);
        vm.prank(owner);
        s.setAllowed(target, sel, true);
        vm.prank(user);
        s.activate();
    }

    function _ctx(address from, uint256 gasLimit, uint256 fee, uint256 value)
        internal
        view
        returns (PaymentContext memory c)
    {
        Call[] memory calls = new Call[](1);
        calls[0] = Call(target, value, abi.encodeWithSelector(sel));
        c = PaymentContext(block.chainid, from, 0, uint64(gasLimit), fee, 1 gwei, calls, "");
    }

    function test_selectorIsPharosId() public pure {
        assertEq(ISponsor.willPay.selector, bytes4(0x1e0cf379));
    }

    function test_honestPays() public {
        vm.prank(user);
        assertTrue(s.willPay(_ctx(user, 100_000, 5 gwei, 0)));
    }

    function test_strangerRefused() public {
        vm.expectRevert(abi.encodeWithSelector(TankRules.Refused.selector, TankRules.Verdict.NotActivated));
        vm.prank(other);
        s.willPay(_ctx(other, 100_000, 5 gwei, 0));
    }

    function test_valueRefused() public {
        vm.expectRevert(abi.encodeWithSelector(TankRules.Refused.selector, TankRules.Verdict.ValueTooHigh));
        vm.prank(user);
        s.willPay(_ctx(user, 100_000, 5 gwei, 1));
    }

    function test_wrongChainAndShape() public {
        PaymentContext memory c = _ctx(user, 100_000, 5 gwei, 0);
        c.chainId = 1;
        vm.expectRevert(UllageSponsor.WrongChain.selector);
        vm.prank(user);
        s.willPay(c);
        c = _ctx(user, 100_000, 5 gwei, 0);
        c.calls = new Call[](2);
        vm.expectRevert(UllageSponsor.Malformed.selector);
        vm.prank(user);
        s.willPay(c);
    }

    function test_cannotSpendSomeoneElsesAllowance() public {
        vm.expectRevert(abi.encodeWithSelector(UllageSponsor.SenderMismatch.selector, other, user));
        vm.prank(other);
        s.willPay(_ctx(user, 100_000, 5 gwei, 0));
    }

    function test_bindingCanBeSwitchedOff() public {
        vm.prank(owner);
        s.setBindSender(false);
        vm.prank(other);
        assertTrue(s.willPay(_ctx(user, 100_000, 5 gwei, 0)));
    }

    function test_onlyRegistryFunds() public {
        vm.deal(address(this), 1 ether);
        (bool ok,) = address(s).call{value: 1}("");
        assertFalse(ok);
        vm.deal(registry, 1 ether);
        vm.prank(registry);
        (ok,) = address(s).call{value: 1}("");
        assertTrue(ok);
    }

    function test_erc165() public view {
        assertTrue(s.supportsInterface(0x01ffc9a7));
        assertTrue(s.supportsInterface(0x1e0cf379));
        assertFalse(s.supportsInterface(0xffffffff));
    }
}
