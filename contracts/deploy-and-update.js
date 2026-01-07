#!/usr/bin/env node

/**
 * Unified deployment script for WhisperChain
 * This script:
 * 1. Deploys contracts to localhost
 * 2. Auto-updates frontend addresses
 * 3. Provides clear feedback
 */

const { execSync } = require('child_process');
const path = require('path');

console.log('🚀 Starting WhisperChain deployment...\n');

try {
    // Step 1: Deploy contracts
    console.log('📝 Step 1: Deploying smart contracts...');
    execSync('npx hardhat run scripts/deploy.js --network localhost', {
        cwd: __dirname,
        stdio: 'inherit'
    });
    console.log('✅ Contracts deployed!\n');

    // Step 2: Update frontend addresses
    console.log('📝 Step 2: Updating frontend contract addresses...');
    execSync('node scripts/update-addresses.js', {
        cwd: __dirname,
        stdio: 'inherit'
    });
    console.log('✅ Frontend updated!\n');

    console.log('🎉 Deployment complete! Your app is ready to use.');
    console.log('💡 Tip: Blockchain state will now persist between restarts.\n');

} catch (error) {
    console.error('❌ Deployment failed:', error.message);
    process.exit(1);
}
