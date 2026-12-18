// SPDX-License-Identifier: MIT
pragma solidity 0.8.36;

import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @notice Original deterministic Ink-inspired generative art. All geometry is calculated onchain.
library AbyssArt {
    using Strings for uint256;

    function fingerprint(bytes32 seed, uint256 id) internal pure returns (uint256) {
        return uint256(keccak256(abi.encode(seed, id)));
    }

    function palette(uint256 h)
        internal
        pure
        returns (string memory bright, string memory dark, string memory name)
    {
        uint256 p = h % 5;
        if (p == 0) return ("#a798ff", "#6024dd", "Ultraviolet");
        if (p == 1) return ("#6fffe9", "#087c8a", "Abyssal Teal");
        if (p == 2) return ("#ffb7e1", "#ad397f", "Rose Plasma");
        if (p == 3) return ("#ffe29b", "#bd5b29", "Amber Current");
        return ("#a9d7ff", "#2458c8", "Glacier");
    }

    function arm(uint256 h, uint256 i, uint256 count) internal pure returns (string memory) {
        uint256 a = uint256(keccak256(abi.encode(h, i)));
        string memory rot = ((i * 360 / count + (h >> 8) % 360) % 360).toString();
        string memory bend = (55 + a % 90).toString();
        string memory tip = (138 + (a >> 16) % 52).toString();
        string memory width = (3 + (a >> 32) % 6).toString();
        string memory d = string.concat("M 0 0 C 14 -30 -", bend, " -60 0 -", tip);
        string memory primary = string.concat(
            '<g transform="rotate(',
            rot,
            ')"><path d="',
            d,
            '" stroke="url(#ink)" stroke-width="',
            width,
            '" stroke-linecap="round" fill="none"/>'
        );
        return string.concat(
            primary,
            '<path d="',
            d,
            '" stroke="#f5f2ff" stroke-opacity=".44" stroke-width="1" fill="none"/>',
            '<circle cy="-',
            tip,
            '" r="2.6" fill="url(#ink)"/></g>'
        );
    }

    function stars(uint256 h) internal pure returns (string memory out) {
        for (uint256 i; i < 16; i++) {
            uint256 a = uint256(keccak256(abi.encode(h, i + 100)));
            out = string.concat(
                out,
                '<circle cx="',
                (18 + a % 364).toString(),
                '" cy="',
                (18 + (a >> 16) % 364).toString(),
                '" r="',
                (1 + (a >> 40) % 2).toString(),
                '" fill="#b7b2db" opacity=".25"/>'
            );
        }
    }

    function render(bytes32 seed, uint256 id) internal pure returns (string memory) {
        uint256 h = fingerprint(seed, id);
        (string memory bright, string memory dark,) = palette(h);
        uint256 count = 5 + (h >> 16) % 5;
        string memory arms;
        for (uint256 i; i < count; i++) arms = string.concat(arms, arm(h, i, count));
        string memory defs = string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">',
            '<defs><radialGradient id="bg"><stop stop-color="',
            dark,
            '" stop-opacity=".23"/><stop offset="1" stop-color="#080911"/></radialGradient>',
            '<linearGradient id="ink"><stop stop-color="',
            bright,
            '"/><stop offset="1" stop-color="',
            dark,
            '" stop-opacity=".5"/></linearGradient></defs>'
        );
        string memory backdrop = string.concat(
            '<rect width="400" height="400" fill="#080911"/><rect width="400" height="400" fill="url(#bg)"/>',
            stars(h),
            '<g fill="none" stroke="#b7b2db" stroke-opacity=".15"><circle cx="200" cy="200" r="182"/>',
            '<circle cx="200" cy="200" r="148" stroke-dasharray="2 7"/><circle cx="200" cy="200" r="38"/></g>'
        );
        string memory signal = string.concat(
            '<g transform="translate(200 200)">',
            arms,
            '<circle r="19" fill="#080911" stroke="',
            bright,
            '" stroke-width="3"/>',
            '<circle r="8" fill="',
            bright,
            '"/><circle r="3" fill="#f5f2ff"/></g>'
        );
        string memory label = string.concat(
            '<text x="18" y="26" font-family="monospace" font-size="9" fill="#b7b2db">TENTACLE // ABYSS</text>',
            '<text x="18" y="383" font-family="monospace" font-size="9" fill="#b7b2db">SIGNAL ',
            id.toString(),
            "</text></svg>"
        );
        return string.concat(defs, backdrop, signal, label);
    }

    function attributes(bytes32 seed, uint256 id) internal pure returns (string memory) {
        uint256 h = fingerprint(seed, id);
        (,, string memory name) = palette(h);
        return string.concat(
            '[{"trait_type":"Spectrum","value":"',
            name,
            '"},{"trait_type":"Tendrils","value":',
            (5 + (h >> 16) % 5).toString(),
            '},{"trait_type":"Rotation","value":',
            ((h >> 8) % 360).toString(),
            "}]"
        );
    }
}
