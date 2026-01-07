// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract SocialToken is ERC20, Ownable {
    constructor(address initialOwner) ERC20("SocialToken", "SOC") Ownable(initialOwner) {
        // Mint initial supply to the owner (platform contract or deployer)
        _mint(msg.sender, 1000000 * 10 ** decimals());
    }

    // Function to mint tokens as rewards, only callable by the owner (Platform contract)
    function mintReward(address _to, uint256 _amount) external onlyOwner {
        _mint(_to, _amount);
    }

    // Burn tokens from a user (for downvote penalties)
    function burnFrom(address _from, uint256 _amount) external onlyOwner {
        _burn(_from, _amount);
    }
}
