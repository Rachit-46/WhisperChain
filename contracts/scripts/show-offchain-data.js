const fs = require('fs');
const path = require('path');

async function main() {
    // Read the mock database file
    const dbPath = path.join(__dirname, '../../web/src/lib/db.json');

    let db;
    try {
        const dbContent = fs.readFileSync(dbPath, 'utf8');
        db = JSON.parse(dbContent);
    } catch (error) {
        console.log("\n  No off-chain data found yet.");
        console.log("   Please use the app to create posts, send messages, and add friends first!\n");
        return;
    }

    console.log("\n" + "=".repeat(80));
    console.log("                    OFF-CHAIN DATA EXPLORER");
    console.log("              (Stored in Mock Storage - Like IPFS/Supabase)");
    console.log("=".repeat(80) + "\n");

    // Posts (Full Content)
    console.log(" POST CONTENT (Off-Chain - Full Text):");
    console.log("─".repeat(80));

    if (db.posts && db.posts.length > 0) {
        console.log(`\nTotal Posts: ${db.posts.length}\n`);

        db.posts.slice(0, 10).forEach((post, index) => {
            console.log(` Post #${index + 1}:`);
            console.log(`   ID: ${post.id}`);
            console.log(`   Author: ${post.author}`);
            console.log(`   Content: "${post.content}"`);
            console.log(`   Community ID: ${post.communityId || 'General Feed'}`);
            console.log(`   Timestamp: ${new Date(post.timestamp).toLocaleString()}`);
            console.log(`   Toxicity Score: ${post.toxicityScore || 'N/A'}`);
            console.log(`   Status: ${post.status || 'active'}`);
            console.log("");
        });

        if (db.posts.length > 10) {
            console.log(`   ... and ${db.posts.length - 10} more posts\n`);
        }
    } else {
        console.log("\n     No posts created yet. Create posts in the app!\n");
    }

    // Messages (Encrypted)
    console.log("\n MESSAGES (Off-Chain - End-to-End Encrypted):");
    console.log("─".repeat(80));

    if (db.messages && Object.keys(db.messages).length > 0) {
        let totalMessages = 0;
        const conversations = [];

        Object.keys(db.messages).forEach(key => {
            const msgs = db.messages[key];
            if (msgs && msgs.length > 0) {
                totalMessages += msgs.length;
                const [user1, user2] = key.split('_');
                conversations.push({ key, user1, user2, count: msgs.length, messages: msgs });
            }
        });

        console.log(`\nTotal Conversations: ${conversations.length}`);
        console.log(`Total Messages: ${totalMessages}\n`);

        conversations.slice(0, 5).forEach((conv, index) => {
            console.log(` Conversation #${index + 1}:`);
            console.log(`   Between: ${conv.user1.slice(0, 10)}... ↔  ${conv.user2.slice(0, 10)}...`);
            console.log(`   Messages: ${conv.count}`);
            console.log(`   Latest Messages:`);

            conv.messages.slice(-3).forEach((msg, i) => {
                const isEncrypted = msg.content.startsWith('{') && msg.content.includes('ciphertext');
                console.log(`     ${i + 1}. From: ${msg.sender.slice(0, 10)}...`);

                if (isEncrypted) {
                    try {
                        const encrypted = JSON.parse(msg.content);
                        console.log(`        Content:  [ENCRYPTED] (${encrypted.ciphertext.substring(0, 20)}...)`);
                        console.log(`        IV: ${encrypted.iv.substring(0, 20)}...`);
                        console.log(`         Only sender and recipient can decrypt this!`);
                    } catch (e) {
                        console.log(`        Content:  [ENCRYPTED]`);
                    }
                } else {
                    console.log(`        Content: "${msg.content}"`);
                }

                console.log(`        Time: ${new Date(msg.timestamp).toLocaleString()}`);
            });
            console.log("");
        });

        if (conversations.length > 5) {
            console.log(`   ... and ${conversations.length - 5} more conversations\n`);
        }
    } else {
        console.log("\n     No messages sent yet. Send messages in the app!\n");
    }

    // Friend Relationships
    console.log("\n FRIEND RELATIONSHIPS (Off-Chain):");
    console.log("─".repeat(80));

    if (db.friends && Object.keys(db.friends).length > 0) {
        console.log("");
        let totalFriendships = 0;

        Object.keys(db.friends).slice(0, 10).forEach((address, index) => {
            const friendList = db.friends[address];
            if (friendList && friendList.length > 0) {
                totalFriendships += friendList.length;
                console.log(` User: ${address}`);
                console.log(`   Friends (${friendList.length}):`);
                friendList.forEach(friend => {
                    console.log(`     - ${friend}`);
                });
                console.log("");
            }
        });

        console.log(`Total Friendships: ${totalFriendships}\n`);
    } else {
        console.log("\n     No friend relationships yet. Add friends in the app!\n");
    }

    // Friend Requests
    console.log("\n FRIEND REQUESTS (Off-Chain - Pending):");
    console.log("─".repeat(80));

    if (db.friendRequests && Object.keys(db.friendRequests).length > 0) {
        console.log("");
        let totalRequests = 0;

        Object.keys(db.friendRequests).forEach((address, index) => {
            const requests = db.friendRequests[address];
            if (requests && requests.length > 0) {
                totalRequests += requests.length;
                console.log(` User: ${address}`);
                console.log(`   Pending Requests (${requests.length}):`);
                requests.forEach(req => {
                    console.log(`     From: ${req.from}`);
                    console.log(`     Status: ${req.status || 'pending'}`);
                    console.log(`     Time: ${new Date(req.timestamp).toLocaleString()}`);
                    console.log("");
                });
            }
        });

        console.log(`Total Pending Requests: ${totalRequests}\n`);
    } else {
        console.log("\n     No friend requests yet.\n");
    }

    // Encryption Keys (Public Keys)
    console.log("\n ENCRYPTION PUBLIC KEYS (Off-Chain - For E2EE):");
    console.log("─".repeat(80));

    if (db.publicKeys && Object.keys(db.publicKeys).length > 0) {
        console.log(`\nTotal Users with Encryption Keys: ${Object.keys(db.publicKeys).length}\n`);

        Object.keys(db.publicKeys).slice(0, 5).forEach((address, index) => {
            const publicKey = db.publicKeys[address];
            console.log(` User #${index + 1}: ${address}`);
            console.log(`   Public Key (JWK):`);
            console.log(`     - Key Type: ${publicKey.kty || 'EC'}`);
            console.log(`     - Curve: ${publicKey.crv || 'P-256'}`);
            console.log(`     - X Coordinate: ${publicKey.x ? publicKey.x.substring(0, 30) + '...' : 'N/A'}`);
            console.log(`     - Y Coordinate: ${publicKey.y ? publicKey.y.substring(0, 30) + '...' : 'N/A'}`);
            console.log(`    Used for: Deriving shared secrets for E2EE messaging`);
            console.log("");
        });

        if (Object.keys(db.publicKeys).length > 5) {
            console.log(`   ... and ${Object.keys(db.publicKeys).length - 5} more users\n`);
        }
    } else {
        console.log("\n     No encryption keys generated yet.\n");
    }

    // User Preferences
    console.log("\n  USER PREFERENCES (Off-Chain - UI Settings):");
    console.log("─".repeat(80));

    if (db.preferences && Object.keys(db.preferences).length > 0) {
        console.log("");
        Object.keys(db.preferences).slice(0, 5).forEach((address, index) => {
            const prefs = db.preferences[address];
            console.log(`  User: ${address}`);
            console.log(`   Theme: ${prefs.theme || 'system'}`);
            console.log(`   Notifications: ${prefs.notifications !== false ? 'Enabled ✅' : 'Disabled ❌'}`);
            console.log(`   Language: ${prefs.language || 'en'}`);
            console.log("");
        });
    } else {
        console.log("\n     No user preferences set yet.\n");
    }

    // Comments
    console.log("\n COMMENTS (Off-Chain - Post Discussions):");
    console.log("─".repeat(80));

    if (db.comments && Object.keys(db.comments).length > 0) {
        console.log("");
        let totalComments = 0;

        Object.keys(db.comments).slice(0, 5).forEach((postId, index) => {
            const comments = db.comments[postId];
            if (comments && comments.length > 0) {
                totalComments += comments.length;
                console.log(` Post ID: ${postId}`);
                console.log(`   Comments (${comments.length}):`);
                comments.slice(0, 3).forEach((comment, i) => {
                    console.log(`     ${i + 1}. Author: ${comment.author.slice(0, 10)}...`);
                    console.log(`        Text: "${comment.text}"`);
                    console.log(`        Time: ${new Date(comment.timestamp).toLocaleString()}`);
                });
                if (comments.length > 3) {
                    console.log(`     ... and ${comments.length - 3} more comments`);
                }
                console.log("");
            }
        });

        console.log(`Total Comments: ${totalComments}\n`);
    } else {
        console.log("\n     No comments yet.\n");
    }

    // Summary
    console.log("\n OFF-CHAIN DATA SUMMARY:");
    console.log("─".repeat(80));
    console.log("");
    console.log(`   Posts (Full Content): ${db.posts ? db.posts.length : 0}`);
    console.log(`   Messages (Encrypted): ${db.messages ? Object.values(db.messages).reduce((sum, msgs) => sum + msgs.length, 0) : 0}`);
    console.log(`   Friend Relationships: ${db.friends ? Object.values(db.friends).reduce((sum, friends) => sum + friends.length, 0) : 0}`);
    console.log(`   Friend Requests: ${db.friendRequests ? Object.values(db.friendRequests).reduce((sum, reqs) => sum + reqs.length, 0) : 0}`);
    console.log(`   Encryption Keys: ${db.publicKeys ? Object.keys(db.publicKeys).length : 0}`);
    console.log(`   User Preferences: ${db.preferences ? Object.keys(db.preferences).length : 0}`);
    console.log(`   Comments: ${db.comments ? Object.values(db.comments).reduce((sum, cmts) => sum + cmts.length, 0) : 0}`);

    console.log("\n\n WHY THIS DATA IS OFF-CHAIN:");
    console.log("─".repeat(80));
    console.log("");
    console.log("    Cost: Storing large text on blockchain is expensive (gas fees)");
    console.log("    Privacy: Messages should be private, not public on blockchain");
    console.log("    Speed: Reading from blockchain is slower than off-chain storage");
    console.log("    Size: Blockchain storage is limited and expensive");
    console.log("    Mutability: Some data (preferences) needs to be changeable");

    console.log("\n\n ON-CHAIN vs OFF-CHAIN:");
    console.log("─".repeat(80));
    console.log("");
    console.log("   ON-CHAIN (Blockchain - Immutable):");
    console.log("    Post metadata (author, upvotes, downvotes, timestamp)");
    console.log("    User reputation and violation scores");
    console.log("    Community membership and settings");
    console.log("    Token balances (SOC)");
    console.log("    NFT badge ownership");
    console.log("");
    console.log("   OFF-CHAIN (Mock Storage - Mutable):");
    console.log("    Post content (full text)");
    console.log("    Messages (encrypted)");
    console.log("    Friend relationships");
    console.log("    Encryption public keys");
    console.log("     User preferences");
    console.log("    Comments");

    console.log("\n\n STORAGE LOCATION:");
    console.log("─".repeat(80));
    console.log("");
    console.log(`   File: web/src/lib/db.json`);
    console.log(`   Type: JSON file (simulates IPFS/Supabase)`);
    console.log(`   In Production: Would use IPFS (decentralized) or Supabase (centralized)`);
    console.log(`   Current Size: ${(fs.statSync(dbPath).size / 1024).toFixed(2)} KB`);

    console.log("\n" + "=".repeat(80));
    console.log("                    END OF OFF-CHAIN DATA");
    console.log("=".repeat(80) + "\n");

    console.log(" TIP: This data is stored locally and can be modified.");
    console.log("   In production, post content would be on IPFS (immutable),");
    console.log("   and messages would be on a secure server (encrypted).\n");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
