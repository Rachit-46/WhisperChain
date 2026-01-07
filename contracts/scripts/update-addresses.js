const fs = require('fs');
const path = require('path');

/**
 * Auto-update frontend contract addresses after deployment
 * Run this after: npx hardhat run scripts/deploy.js --network localhost
 */

const DEPLOYED_ADDRESSES_PATH = path.join(__dirname, '../deployed_addresses.json');
const FRONTEND_CONTRACT_FILE = path.join(__dirname, '../../web/src/hooks/useSocialContract.ts');

function updateFrontendAddresses() {
    try {
        // Read deployed addresses
        if (!fs.existsSync(DEPLOYED_ADDRESSES_PATH)) {
            console.error('❌ deployed_addresses.json not found. Run deployment first.');
            process.exit(1);
        }

        const addresses = JSON.parse(fs.readFileSync(DEPLOYED_ADDRESSES_PATH, 'utf8'));
        console.log('📄 Read deployed addresses:', addresses);

        // Read frontend file
        let frontendCode = fs.readFileSync(FRONTEND_CONTRACT_FILE, 'utf8');

        // Update CONTRACT_ADDRESS (SocialPlatform)
        frontendCode = frontendCode.replace(
            /const CONTRACT_ADDRESS = "0x[a-fA-F0-9]{40}";/,
            `const CONTRACT_ADDRESS = "${addresses.socialPlatform}";`
        );

        // Update NFT_ADDRESS (AchievementNFT)
        frontendCode = frontendCode.replace(
            /const NFT_ADDRESS = "0x[a-fA-F0-9]{40}";/,
            `const NFT_ADDRESS = "${addresses.achievementNFT}";`
        );

        // Update TOKEN_ADDRESS (SocialToken)
        frontendCode = frontendCode.replace(
            /const TOKEN_ADDRESS = "0x[a-fA-F0-9]{40}";/,
            `const TOKEN_ADDRESS = "${addresses.socialToken}";`
        );

        // Write updated file
        fs.writeFileSync(FRONTEND_CONTRACT_FILE, frontendCode, 'utf8');

        console.log('✅ Frontend contract addresses updated successfully!');
        console.log('   SocialPlatform:', addresses.socialPlatform);
        console.log('   AchievementNFT:', addresses.achievementNFT);
        console.log('   SocialToken:', addresses.socialToken);

    } catch (error) {
        console.error('❌ Error updating frontend addresses:', error.message);
        process.exit(1);
    }
}

updateFrontendAddresses();
