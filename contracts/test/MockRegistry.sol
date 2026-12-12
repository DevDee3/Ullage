// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @dev Test only. Stands in for the SponsorRegistry on a local chain.
contract MockRegistry {
    mapping(address sponsor => uint256 amount) public lockedBalanceOf;

    function lockFor(address sponsor) external payable {
        lockedBalanceOf[sponsor] += msg.value;
    }
}
