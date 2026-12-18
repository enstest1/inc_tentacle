// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {Test} from "forge-std/Test.sol";
import {TentacleAbyss} from "../src/TentacleAbyss.sol";
import {AbyssArt} from "../src/AbyssArt.sol";

contract TentacleAbyssTest is Test {
    TentacleAbyss private nft;
    address private alice = address(0xA11CE);
    address private bob = address(0xB0B);
    address payable private treasury = payable(address(0xBEEF));
    bytes32 private constant SEED = keccak256("tentacle-abyss-preview-v1");
    uint256 private constant PRICE = 0.001 ether;

    function setUp() public {
        nft = new TentacleAbyss(address(this), treasury, 3, PRICE, 2, SEED);
        vm.deal(alice, 1 ether);
        vm.deal(bob, 1 ether);
    }

    function testStartsClosed() public {
        vm.prank(alice);
        vm.expectRevert(TentacleAbyss.MintClosed.selector);
        nft.mint{value: PRICE}(1);
    }

    function testExactPaymentAndPerWalletCap() public {
        nft.setMintOpen(true);
        vm.startPrank(alice);
        vm.expectRevert(TentacleAbyss.WrongPayment.selector);
        nft.mint{value: PRICE + 1}(1);
        nft.mint{value: PRICE * 2}(2);
        assertEq(nft.ownerOf(1), alice);
        assertEq(nft.totalSupply(), 2);
        nft.transferFrom(alice, bob, 1);
        vm.expectRevert(TentacleAbyss.WalletLimit.selector);
        nft.mint{value: PRICE}(1);
        vm.stopPrank();
        vm.prank(bob);
        nft.mint{value: PRICE}(1);
        vm.prank(bob);
        vm.expectRevert(TentacleAbyss.SupplyExceeded.selector);
        nft.mint{value: PRICE}(1);
    }

    function testOnlyOwnerOpensAndFundsGoToTreasury() public {
        vm.prank(alice);
        vm.expectRevert();
        nft.setMintOpen(true);
        nft.setMintOpen(true);
        vm.prank(alice);
        nft.mint{value: PRICE}(1);
        uint256 beforeBalance = treasury.balance;
        vm.prank(bob);
        nft.withdraw();
        assertEq(treasury.balance, beforeBalance + PRICE);
        assertEq(address(nft).balance, 0);
    }

    function testMetadataIsOnchainAndDeterministic() public {
        nft.setMintOpen(true);
        vm.prank(alice);
        nft.mint{value: PRICE}(1);
        string memory uri = nft.tokenURI(1);
        assertGt(bytes(uri).length, 500);
        assertEq(uri, nft.tokenURI(1));
        assertTrue(
            keccak256(bytes(AbyssArt.render(SEED, 1))) != keccak256(bytes(AbyssArt.render(SEED, 2)))
        );
        vm.expectRevert();
        nft.tokenURI(2);
    }

    function testFuzzMintBounds(uint8 quantity) public {
        nft.setMintOpen(true);
        vm.prank(alice);
        if (quantity == 0 || quantity > 5) vm.expectRevert(TentacleAbyss.InvalidQuantity.selector);
        else if (quantity > 3) vm.expectRevert(TentacleAbyss.SupplyExceeded.selector);
        else if (quantity > 2) vm.expectRevert(TentacleAbyss.WalletLimit.selector);
        nft.mint{value: PRICE * quantity}(quantity);
        assertLe(nft.totalSupply(), 3);
    }
}
