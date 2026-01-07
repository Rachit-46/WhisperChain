const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();

    console.log("Deploying contracts with the account:", deployer.address);

    // 1. Deploy SocialToken
    const socialToken = await hre.ethers.deployContract("SocialToken", [deployer.address]);
    await socialToken.waitForDeployment();
    const tokenAddress = await socialToken.getAddress();
    console.log("SocialToken deployed to:", tokenAddress);

    // 2. Deploy AchievementNFT
    const achievementNFT = await hre.ethers.deployContract("AchievementNFT", [deployer.address]);
    await achievementNFT.waitForDeployment();
    const nftAddress = await achievementNFT.getAddress();
    console.log("AchievementNFT deployed to:", nftAddress);

    // 3. Deploy SocialPlatform
    const socialPlatform = await hre.ethers.deployContract("SocialPlatform", [tokenAddress, nftAddress]);
    await socialPlatform.waitForDeployment();
    const platformAddress = await socialPlatform.getAddress();
    console.log("SocialPlatform deployed to:", platformAddress);

    // 4. Transfer Ownership of Token and NFT to Platform
    // This allows the Platform contract to mint rewards and badges
    const tx1 = await socialToken.transferOwnership(platformAddress);
    await tx1.wait();
    console.log("SocialToken ownership transferred to SocialPlatform");

    const tx2 = await achievementNFT.transferOwnership(platformAddress);
    await tx2.wait();
    console.log("AchievementNFT ownership transferred to SocialPlatform");

    // Save address for frontend use
    const fs = require("fs");
    const addresses = {
        socialToken: tokenAddress,
        achievementNFT: nftAddress,
        socialPlatform: platformAddress
    };

    fs.writeFileSync("deployed_addresses.json", JSON.stringify(addresses, null, 2));
    console.log("Deployment addresses saved to deployed_addresses.json");

    console.log("Deployment Complete!");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
