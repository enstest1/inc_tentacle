// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {AbyssArt} from "./AbyssArt.sol";

/// @notice Capped, immutable-parameter ERC721. No owner mint or proxy upgrades.
/// Artwork and metadata are fully deterministic and readable from the chain.
contract TentacleAbyss is ERC721, Ownable, ReentrancyGuard {
    using Strings for uint256;

    error InvalidConfig();
    error MintClosed();
    error InvalidQuantity();
    error SupplyExceeded();
    error WalletLimit();
    error WrongPayment();
    error WithdrawalFailed();

    uint256 public immutable maxSupply;
    uint256 public immutable mintPrice;
    uint256 public immutable walletLimit;
    address payable public immutable treasury;
    bytes32 public immutable collectionSeed;
    uint256 public totalSupply;
    bool public mintOpen;
    mapping(address => uint256) public mintedBy;

    event MintStatusChanged(bool open);
    event Minted(address indexed minter, uint256 firstId, uint256 quantity);
    event Withdrawal(address indexed treasury, uint256 amount);

    constructor(
        address initialOwner,
        address payable treasury_,
        uint256 supply_,
        uint256 price_,
        uint256 walletLimit_,
        bytes32 seed_
    ) ERC721("Tentacle Abyss", "ABYSS") Ownable(initialOwner) {
        if (
            treasury_ == address(0) || supply_ == 0 || supply_ > 10000 || walletLimit_ == 0
                || walletLimit_ > supply_ || seed_ == bytes32(0) || price_ > type(uint128).max
        ) revert InvalidConfig();
        treasury = treasury_;
        maxSupply = supply_;
        mintPrice = price_;
        walletLimit = walletLimit_;
        collectionSeed = seed_;
    }

    function setMintOpen(bool open) external onlyOwner {
        mintOpen = open;
        emit MintStatusChanged(open);
    }

    function mint(uint256 quantity) external payable nonReentrant {
        if (!mintOpen) revert MintClosed();
        if (quantity == 0 || quantity > 5) revert InvalidQuantity();
        if (totalSupply + quantity > maxSupply) revert SupplyExceeded();
        if (mintedBy[msg.sender] + quantity > walletLimit) revert WalletLimit();
        if (msg.value != mintPrice * quantity) revert WrongPayment();

        uint256 first = totalSupply + 1;
        totalSupply += quantity;
        mintedBy[msg.sender] += quantity;
        for (uint256 i; i < quantity; ++i) _safeMint(msg.sender, first + i);
        emit Minted(msg.sender, first, quantity);
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        return string.concat(
            "data:application/json;base64,",
            Base64.encode(
                bytes(
                    string.concat(
                        '{"name":"Tentacle Abyss #',
                        id.toString(),
                        '","description":"Original deterministic Ink-inspired onchain generative artwork.",',
                        '"image":"data:image/svg+xml;base64,',
                        Base64.encode(bytes(AbyssArt.render(collectionSeed, id))),
                        '","attributes":',
                        AbyssArt.attributes(collectionSeed, id),
                        "}"
                    )
                )
            )
        );
    }

    function withdraw() external nonReentrant {
        // Anyone may settle to the immutable treasury; no arbitrary withdrawal destination.
        uint256 amount = address(this).balance;
        if (amount == 0) return;
        (bool ok,) = treasury.call{value: amount}("");
        if (!ok) revert WithdrawalFailed();
        emit Withdrawal(treasury, amount);
    }
}
