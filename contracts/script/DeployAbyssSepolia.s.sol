// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {Script} from "forge-std/Script.sol";
import {TentacleAbyss} from "../src/TentacleAbyss.sol";

contract DeployAbyssSepolia is Script {
    function run() external returns (TentacleAbyss nft) {
        require(block.chainid == 763373, "Ink Sepolia only");
        address owner = vm.envAddress("ABYSS_OWNER");
        address payable treasury = payable(vm.envAddress("ABYSS_TREASURY"));
        uint256 supply = vm.envUint("ABYSS_SUPPLY");
        uint256 price = vm.envUint("ABYSS_PRICE_WEI");
        uint256 limit = vm.envUint("ABYSS_WALLET_LIMIT");
        bytes32 seed = vm.envBytes32("ABYSS_SEED");
        require(supply == 1024 && price == 0, "Expected 1024 free signals");
        require(owner == treasury, "Expected same owner and treasury");
        require(limit == 3, "Expected three per wallet");
        vm.startBroadcast();
        nft = new TentacleAbyss(owner, treasury, supply, price, limit, seed);
        vm.stopBroadcast();
        // Mint remains closed; owner may open after verification.
    }
}
