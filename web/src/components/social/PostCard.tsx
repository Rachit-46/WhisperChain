"use client";

import { useEffect, useState } from "react";
import { useContractWrite } from "@/hooks/useContract";
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThumbsUp, ThumbsDown, MessageSquare, Eye, Heart, Trash2 } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useWebSocket } from "@/contexts/WebSocketContext";
import { MockStorage } from "@/lib/mockStorage";
import { TipModal } from "./TipModal";
import { PreferencesStorage } from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface PostProps {
    id: string; // The bytes32 hash ID from contract event
    author: string;
    contentHash: string;
    blockTimestamp: bigint;
    upvotes: bigint; // Pass initial values or fetch them
    downvotes: bigint;
}

export function PostCard({ id, author, contentHash, blockTimestamp, upvotes: initUpvotes, downvotes: initDownvotes }: PostProps) {
    const { address } = useWallet();
    const { writeContract } = useContractWrite(
        "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
        socialPlatformAbi.abi,
        'votePost'
    );
    const { writeContract: writeContractDelete } = useContractWrite(
        "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
        socialPlatformAbi.abi,
        'deletePost'
    );
    const { emit, on } = useWebSocket();
    const [content, setContent] = useState<string | null>(null);
    const [label, setLabel] = useState<string>("Safe");
    const [upvotes, setUpvotes] = useState(initUpvotes);
    const [downvotes, setDownvotes] = useState(initDownvotes);

    // Check user preferences for auto-showing sensitive content
    const [showSensitive, setShowSensitive] = useState(() => {
        const prefs = PreferencesStorage.getPreferences();
        return prefs.showSensitiveContent;
    });

    // Listen for real-time vote updates
    useEffect(() => {
        const unsubscribe = on('vote_update', (data: any) => {
            if (data.postId === id) {
                if (data.isUpvote) {
                    setUpvotes(BigInt(data.newCount));
                } else {
                    setDownvotes(BigInt(data.newCount));
                }
            }
        });
        return unsubscribe;
    }, [id, on]);

    // Fetch content off-chain
    useEffect(() => {
        const fetchContent = async () => {
            try {
                const data = await MockStorage.getContent(contentHash);
                if (data) {
                    setContent(data.content);
                    setLabel(data.label || "Safe");
                } else {
                    setContent("Content unavailable (not found in storage)");
                }
            } catch (err) {
                console.error("Error fetching content:", err);
                setContent("Error loading content");
            }
        };
        fetchContent();
    }, [contentHash]);

    const handleVote = async (isUpvote: boolean) => {
        try {
            await writeContract([id, isUpvote]);
            toast.success("Vote submitted!");

            // Optimistic update difficult with toggle without knowing previous state.
            // For now, let's wait for WebSocket update or refetch. 
            // Or we can guess:
            // If I upvote and I already upvoted -> it will remove (count - 1)
            // If I upvote and I haven't -> it will add (count + 1)
            // But tracking local "myVote" state is needed for perfect optimistic UI.
            // Since we don't have it easily from `PostProps` (it just gives counts), 
            // relying on WebSocket/Refetch is safer to avoid UI glitches.
            // The `vote_update` event will handle the numbers.

        } catch (e: any) {
            console.error("Failed to vote:", e);

            // Better error parsing
            let errorMessage = e.reason || e.message || JSON.stringify(e);
            if (e.data && e.data.message) errorMessage = e.data.message;

            if (errorMessage.includes("Cannot vote on own post")) {
                toast.error("You cannot vote on your own post!");
            } else if (errorMessage.includes("user rejected")) {
                toast.error("Transaction rejected by user");
            } else {
                toast.error("Failed to vote. Please try again.");
            }
        }
    };

    const isSensitive = label === "Sensitive";
    const isBlurred = isSensitive && !showSensitive;

    return (
        <Card className="mb-4 border-2">
            <CardHeader className="flex flex-row items-center gap-4 py-3">
                <Avatar className="h-8 w-8">
                    <AvatarFallback>{author[2].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                    <p className="text-sm font-semibold">{author.slice(0, 6)}...{author.slice(-4)}</p>
                    <p className="text-xs text-muted-foreground">
                        {new Date(Number(blockTimestamp) * 1000).toLocaleDateString()}
                    </p>
                </div>
                {isSensitive && (
                    <div className="ml-auto px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full font-bold">
                        Sensitive Content
                    </div>
                )}
            </CardHeader>
            <CardContent className="py-2 relative">
                <p className={cn("whitespace-pre-wrap transition-all", isBlurred ? "blur-md select-none" : "")}>
                    {content}
                </p>
                {isBlurred && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Button variant="secondary" size="sm" onClick={() => setShowSensitive(true)}>
                            <Eye className="mr-2 h-4 w-4" />
                            Show Content
                        </Button>
                    </div>
                )}
            </CardContent>
            <CardFooter className="py-2 gap-2">
                <Button variant="ghost" size="sm" onClick={() => handleVote(true)}>
                    <ThumbsUp className="mr-2 h-4 w-4" />
                    {upvotes.toString()}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleVote(false)}>
                    <ThumbsDown className="mr-2 h-4 w-4" />
                    {downvotes.toString()}
                </Button>
                <Button variant="ghost" size="sm">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Comments
                </Button>
                <TipModal postId={id as `0x${string}`} author={author} />
                {address && author && address.toLowerCase() === author.toLowerCase() && (
                    <Button
                        variant="destructive"
                        size="sm"
                        className="ml-auto"
                        onClick={async () => {
                            if (confirm("Are you sure you want to delete this post?")) {
                                try {
                                    await writeContractDelete([id]);
                                    toast.success("Post deleted!");
                                    // Optionally hide the post locally or wait for refresh
                                } catch (e) {
                                    toast.error("Failed to delete post");
                                }
                            }
                        }}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
}
