// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract AchievementNFT is ERC721, Ownable {
    
    // Badge Types
    uint256 public constant FIRST_POST = 1;
    uint256 public constant HUNDRED_UPVOTES = 2;
    uint256 public constant COMMUNITY_CREATOR = 3;
    uint256 public constant TOP_CONTRIBUTOR = 4;
    uint256 public constant TRUSTED_USER = 5;
    uint256 public constant TOKEN_HOLDER = 6;

    // Track which badges each user has earned
    mapping(address => mapping(uint256 => bool)) public hasBadge;
    
    // Track total minted per badge type
    mapping(uint256 => uint256) public badgeCount;
    
    // Token ID counter
    uint256 private _tokenIdCounter;

    // Events
    event BadgeMinted(address indexed user, uint256 indexed badgeType, uint256 tokenId);

    constructor(address initialOwner) ERC721("SocialAchievement", "BADGE") Ownable(initialOwner) {}

    /**
     * @dev Mint a badge to a user. Only callable by owner (SocialPlatform contract)
     * @param user Address to mint badge to
     * @param badgeType Type of badge (1-6)
     */
    function mintBadge(address user, uint256 badgeType) external onlyOwner {
        require(badgeType >= FIRST_POST && badgeType <= TOKEN_HOLDER, "Invalid badge type");
        require(!hasBadge[user][badgeType], "User already has this badge");
        
        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;
        
        _safeMint(user, tokenId);
        hasBadge[user][badgeType] = true;
        badgeCount[badgeType]++;
        
        emit BadgeMinted(user, badgeType, tokenId);
    }

    /**
     * @dev Check if user has a specific badge
     */
    function userHasBadge(address user, uint256 badgeType) external view returns (bool) {
        return hasBadge[user][badgeType];
    }

    /**
     * @dev Get all badges for a user
     */
    function getUserBadges(address user) external view returns (uint256[] memory) {
        uint256[] memory badges = new uint256[](6);
        uint256 count = 0;
        
        for (uint256 i = FIRST_POST; i <= TOKEN_HOLDER; i++) {
            if (hasBadge[user][i]) {
                badges[count] = i;
                count++;
            }
        }
        
        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = badges[i];
        }
        
        return result;
    }

    /**
     * @dev Get badge metadata
     */
    function getBadgeName(uint256 badgeType) external pure returns (string memory) {
        if (badgeType == FIRST_POST) return "First Post";
        if (badgeType == HUNDRED_UPVOTES) return "100 Upvotes";
        if (badgeType == COMMUNITY_CREATOR) return "Community Creator";
        if (badgeType == TOP_CONTRIBUTOR) return "Top Contributor";
        if (badgeType == TRUSTED_USER) return "Trusted User";
        if (badgeType == TOKEN_HOLDER) return "Token Holder";
        return "Unknown";
    }

    /**
     * @dev Override transfer functions to make badges soulbound (non-transferable)
     */
    function _update(address to, uint256 tokenId, address auth) internal virtual override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert("Soulbound: Badges are non-transferable");
        }
        return super._update(to, tokenId, auth);
    }
}
