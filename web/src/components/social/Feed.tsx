"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { ethers } from "ethers";
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';
import { PostCard } from "./PostCard";
import { MockStorage } from "@/lib/mockStorage";

const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

interface PostEvent {
    id: string; // Using string to handle both 0x and plain
    author: string;
    contentHash: string;
    blockTimestamp: bigint;
    upvotes: bigint;
    downvotes: bigint;
    groupId: bigint;
}

export function Feed({ groupId }: { groupId?: bigint }) {
    const { provider, address } = useWallet();
    const [posts, setPosts] = useState<PostEvent[]>([]);

    const fetchPosts = async () => {
        if (!provider || !address) return;

        try {
            // Get friends list for visibility filtering ONLY if we are not in a specific group
            let allowedAuthors: Set<string> | null = null;

            // IF groupId is 0 or undefined (General Feed), enforce friend privacy
            // IF groupId > 0 (Community), allow all posts (filtered by groupId later)
            const isCommunityFeed = groupId && groupId > BigInt(0);

            if (!isCommunityFeed && address) {
                const friends = await MockStorage.getFriends(address);
                allowedAuthors = new Set(friends.map((f: string) => f.toLowerCase()));
                allowedAuthors.add(address.toLowerCase()); // Allow own posts
            }

            const contract = new ethers.Contract(
                CONTRACT_ADDRESS,
                socialPlatformAbi.abi,
                provider
            );

            const filter = contract.filters.PostCreated();
            const logs = await contract.queryFilter(filter);

            const processedPosts = await Promise.all(logs.map(async (log: any) => {
                const postId = log.args[0];

                const data = await contract.posts(postId);
                // data: author, contentHash, upvotes, downvotes, timestamp, groupId
                const author = data[0];

                // Filter by groupId first
                const postGroupId = data[5];

                // If we are looking for a specific group
                if (groupId !== undefined) {
                    if (postGroupId !== groupId) return null;
                } else {
                    // General feed: only show posts with groupId 0
                    if (postGroupId !== BigInt(0)) return null;
                }

                // Privacy Check: Only show posts from friends or self IF NOT in a community
                // If allowedAuthors is null (Community Mode), we skip this check
                if (allowedAuthors && !allowedAuthors.has(author.toLowerCase())) return null;

                return {
                    id: postId,
                    author: author,
                    contentHash: data[1],
                    upvotes: data[2],
                    downvotes: data[3],
                    blockTimestamp: data[4],
                    groupId: postGroupId
                };
            }));

            // Filter out nulls and sort
            const validPosts = processedPosts.filter((p): p is PostEvent => p !== null);
            validPosts.sort((a, b) => Number(b.blockTimestamp - a.blockTimestamp));

            setPosts(validPosts);
        } catch (error) {
            console.error("Error fetching posts:", error);
        }
    };

    useEffect(() => {
        fetchPosts();

        // Polling / Real-time listener could be added here
        const interval = setInterval(fetchPosts, 5000);
        return () => clearInterval(interval);
    }, [provider, groupId]);

    return (
        <div className="space-y-4">
            {posts.length === 0 && <p className="text-center text-muted-foreground py-8">No posts yet.</p>}
            {posts.map((post) => (
                <PostCard
                    key={post.id}
                    id={post.id}
                    author={post.author}
                    contentHash={post.contentHash}
                    blockTimestamp={post.blockTimestamp}
                    upvotes={post.upvotes}
                    downvotes={post.downvotes}
                />
            ))}
        </div>
    );
}
