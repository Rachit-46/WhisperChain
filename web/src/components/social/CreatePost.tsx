"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWallet } from "@/contexts/WalletContext";
import { useContractWrite } from "@/hooks/useContract";
import { useGetUserStats } from "@/hooks/useSocialContract";
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { MockStorage } from "@/lib/mockStorage";
import { MockAI } from "@/lib/mockAI";
import { Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

export function CreatePost({ groupId = BigInt(0) }: { groupId?: bigint }) {
    const { isConnected, address } = useWallet();
    const router = useRouter();
    const [content, setContent] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const { writeContract, isPending } = useContractWrite(
        "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
        socialPlatformAbi.abi,
        'createPost'
    );

    // Check if user is registered
    const { data: userStats } = useGetUserStats(address ?? undefined);
    // User is registered if they have a non-empty username (index 0)
    const isRegistered = userStats ? !!(userStats as any)[0] : false;

    // State for warning dialog
    const [showWarning, setShowWarning] = useState(false);
    const [pendingContent, setPendingContent] = useState<string | null>(null);

    const handlePostInit = async () => {
        if (!content) return;
        setIsUploading(true);
        try {
            const label = await MockAI.moderate(content);

            if (label === "Abusive") {
                toast.error("Post blocked: Content contains abusive language.");
                setIsUploading(false);
                return;
            }

            if (label === "Sensitive") {
                setPendingContent(content);
                setShowWarning(true);
                setIsUploading(false);
                return;
            }

            // Safe content, proceed directly
            await executePost(content, "Safe");
        } catch (e) {
            console.error(e);
            setIsUploading(false);
        }
    };

    const executePost = async (text: string, label: string) => {
        try {
            setIsUploading(true);
            const contentHash = await MockStorage.uploadContent(text, label);
            await writeContract([contentHash, groupId]);
            setContent("");
            setShowWarning(false);
            setPendingContent(null);

            if (label === "Sensitive") {
                toast.warning("Posted with Sensitive flag. Your violation score may increase.");
            } else {
                toast.success("Posted successfully!");
            }
        } catch (e: any) {
            console.error("Failed to post:", e);
            if (e.message?.includes("Must be registered")) {
                toast.error("You must be registered to create posts!");
            } else {
                toast.error("Failed to create post");
            }
        } finally {
            setIsUploading(false);
        }
    };

    // ... render details ...

    if (!isConnected) return null;

    if (!isRegistered && userStats) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Create Post</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
                        <p className="text-muted-foreground">You need to register a username first to create posts.</p>
                        <Button onClick={handlePostInit} disabled={!content || isUploading || isPending}>
                            Go to Profile & Register
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Create Post</CardTitle>
            </CardHeader>
            <CardContent>
                <Textarea
                    placeholder="What's on your mind?"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="resize-none"
                    disabled={!isRegistered}
                />
            </CardContent>
            <CardFooter className="flex justify-end">
                <Button onClick={handlePostInit} disabled={!content || isUploading || isPending}>
                    {isUploading || isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Post
                </Button>
            </CardFooter>

            <Dialog open={showWarning} onOpenChange={setShowWarning}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-amber-600">
                            <AlertTriangle className="h-5 w-5" />
                            Content Warning
                        </DialogTitle>
                        <DialogDescription>
                            Your post has been flagged as <b>Sensitive</b>.
                            <br /><br />
                            Please edit your post to remove offensive language. If you proceed, your <b>Violation Score</b> will increase. High violation scores may restrict your account access.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowWarning(false)}>
                            Edit Post
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => pendingContent && executePost(pendingContent, "Sensitive")}
                            disabled={isUploading}
                        >
                            Post Anyway (Risk Score)
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card >
    );
}
