const hre = require("hardhat");

async function main() {
    const SocialPlatform = await hre.ethers.getContractAt(
        "SocialPlatform",
        "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
    );

    const SocialToken = await hre.ethers.getContractAt(
        "SocialToken",
        "0x5FbDB2315678afecb367f032d93F642f64180aa3"
    );

    const AchievementNFT = await hre.ethers.getContractAt(
        "AchievementNFT",
        "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"
    );

    console.log("\n" + "=".repeat(80));
    console.log("                    BLOCKCHAIN DATA EXPLORER");
    console.log("                   (Like MongoDB, but Immutable)");
    console.log("=".repeat(80) + "\n");

    // Get all accounts
    const accounts = await hre.ethers.getSigners();

    console.log("📊 REGISTERED USERS (On-Chain Data):");
    console.log("─".repeat(80));

    let registeredCount = 0;
    for (let i = 0; i < 10; i++) { // Check first 10 accounts
        const address = accounts[i].address;
        const user = await SocialPlatform.users(address);

        if (user.isRegistered) {
            registeredCount++;
            const stats = await SocialPlatform.getUserStats(address);
            const socBalance = await SocialToken.balanceOf(address);
            const badges = await AchievementNFT.getUserBadges(address);

            console.log(`\n👤 User #${registeredCount}: ${stats[0]}`);
            console.log(`   Address: ${address}`);
            console.log(`   Reputation: ${stats[1].toString()} (${stats[1] >= 0 ? '✅' : '⚠️'})`);
            console.log(`   Violation Score: ${stats[2].toString()}/100 ${stats[2] >= 50 ? '✅' : '❌ (Cannot post)'}`);
            console.log(`   Total Upvotes Received: ${stats[3].toString()}`);
            console.log(`   Total Downvotes Received: ${stats[4].toString()}`);
            console.log(`   SOC Token Balance: ${hre.ethers.formatEther(socBalance)} SOC`);
            console.log(`   Created Community: ${stats[7] ? 'Yes ✅' : 'No'}`);

            if (badges.length > 0) {
                const badgeNames = {
                    1: " First Post",
                    2: " 100 Upvotes",
                    3: "  Community Creator",
                    4: " Top Contributor",
                    5: " Trusted User",
                    6: " Token Holder"
                };
                console.log(`   NFT Badges: ${badges.map(b => badgeNames[Number(b)]).join(', ')}`);
            } else {
                console.log(`   NFT Badges: None yet`);
            }
        }
    }

    if (registeredCount === 0) {
        console.log("\n     No users registered yet. Register users in the app first!");
    }

    console.log("\n\n COMMUNITIES (On-Chain Data):");
    console.log("─".repeat(80));

    const groupCount = await SocialPlatform.groupCount();

    if (groupCount > 0) {
        for (let i = 1; i <= groupCount; i++) {
            const group = await SocialPlatform.groups(i);
            const members = await SocialPlatform.getGroupMembers(i);
            const ownerUsername = await SocialPlatform.getUsername(group.owner);

            console.log(`\n  Community #${i}: "${group.name}"`);
            console.log(`   Owner: ${ownerUsername} (${group.owner})`);
            console.log(`   Token Gated: ${group.isTokenGated ? '🔒 Yes - Requires 499 SOC to join' : '🔓 No - Free to join'}`);
            console.log(`   Min Violation Score Required: ${group.minViolationScore.toString()}/100`);
            console.log(`   Max Members: ${group.maxMembers.toString()}`);
            console.log(`   Current Members: ${members.length}/${group.maxMembers.toString()}`);
            console.log(`   Join Type: ${group.autoJoin ? '⚡ Auto-join (instant)' : '✋ Requires owner approval'}`);

            if (members.length > 0) {
                console.log(`   Members:`);
                for (let j = 0; j < members.length && j < 5; j++) {
                    const memberUsername = await SocialPlatform.getUsername(members[j]);
                    console.log(`     - ${memberUsername} (${members[j]})`);
                }
                if (members.length > 5) {
                    console.log(`     ... and ${members.length - 5} more`);
                }
            }
        }
    } else {
        console.log("\n     No communities created yet. Create one in the app!");
    }

    console.log("\n\n TOKEN ECONOMICS (On-Chain Data):");
    console.log("─".repeat(80));

    const totalSupply = await SocialToken.totalSupply();
    console.log(`\n   Total SOC Supply: ${hre.ethers.formatEther(totalSupply)} SOC`);
    console.log(`   Initial Supply: 1,000,000 SOC`);
    console.log(`   Additional Minted: ${hre.ethers.formatEther(totalSupply - BigInt("1000000000000000000000000"))} SOC (from upvote rewards)`);

    // Calculate total distributed
    let totalDistributed = BigInt(0);
    for (let i = 0; i < 10; i++) {
        const balance = await SocialToken.balanceOf(accounts[i].address);
        totalDistributed += balance;
    }
    console.log(`   Total in User Wallets: ${hre.ethers.formatEther(totalDistributed)} SOC`);

    console.log("\n\n NFT BADGE STATISTICS (On-Chain Data):");
    console.log("─".repeat(80));

    const badgeInfo = [
        { id: 1, name: " First Post", desc: "Created first post" },
        { id: 2, name: " 100 Upvotes", desc: "Received 100 total upvotes" },
        { id: 3, name: "  Community Creator", desc: "Created first community" },
        { id: 4, name: " Top Contributor", desc: "Future milestone" },
        { id: 5, name: " Trusted User", desc: "Future milestone" },
        { id: 6, name: " Token Holder", desc: "Future milestone" }
    ];

    console.log("");
    for (const badge of badgeInfo) {
        const count = await AchievementNFT.badgeCount(badge.id);
        console.log(`   ${badge.name}: ${count.toString()} users earned (${badge.desc})`);
    }

    console.log("\n\n BLOCKCHAIN PROPERTIES:");
    console.log("─".repeat(80));
    console.log(`\n    Immutable: All data above CANNOT be changed or deleted`);
    console.log(`    Transparent: Anyone can verify this data`);
    console.log(`    Decentralized: No single point of failure`);
    console.log(`    Trustless: No central authority needed`);
    console.log(`    Permanent: Data exists forever on blockchain`);

    console.log("\n\n COMPARISON WITH TRADITIONAL DATABASE:");
    console.log("─".repeat(80));
    console.log(`\n   MongoDB Query          →  Blockchain Query`);
    console.log(`   ─────────────────────────────────────────────────────────────`);
    console.log(`   db.users.find()        →  SocialPlatform.users(address)`);
    console.log(`   db.users.updateOne()   →   IMPOSSIBLE (immutable)`);
    console.log(`   db.users.deleteOne()   →   IMPOSSIBLE (permanent)`);
    console.log(`   db.posts.find()        →  SocialPlatform.posts(postId)`);
    console.log(`   db.groups.find()       →  SocialPlatform.groups(groupId)`);

    console.log("\n" + "=".repeat(80));
    console.log("                    END OF BLOCKCHAIN DATA");
    console.log("=".repeat(80) + "\n");

    console.log(" TIP: This data is stored across all blockchain nodes.");
    console.log("   Even if one node is hacked, the data remains safe and unchanged.\n");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
