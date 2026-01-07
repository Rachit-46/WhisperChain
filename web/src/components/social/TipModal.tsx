"use client";

import { useState, useEffect } from "react";
import { parseEther, formatEther } from "viem";
import { useWallet } from "@/contexts/WalletContext";
import { useTipPost, useApproveTokens, useGetAllowance } from "@/hooks/useSocialContract";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Coins, Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface TipModalProps {
    postId: `0x${string}`;
    author: string;
}

export function TipModal({ postId, author }: TipModalProps) {
    const { address } = useWallet();
    const [amount, setAmount] = useState("");
    const [isOpen, setIsOpen] = useState(false);

    const { tipPost, isPending: isTipping, isSuccess: tipSuccess } = useTipPost();
    const { approve, isPending: isApproving, isSuccess: approveSuccess } = useApproveTokens();
    const { data: allowance, refetch: refetchAllowance } = useGetAllowance(address ?? undefined);

    const neededAmount = amount ? parseEther(amount) : BigInt(0);
    const hasAllowance = (allowance as bigint) >= neededAmount;

    useEffect(() => {
        if (tipSuccess || approveSuccess) {
            refetchAllowance();
            if (tipSuccess) {
                setTimeout(() => setIsOpen(false), 2000);
            }
        }
    }, [tipSuccess, approveSuccess, refetchAllowance]);

    const handleAction = () => {
        if (!amount || parseFloat(amount) <= 0) return;

        if (!hasAllowance) {
            // Approve a large amount just for the demo convenience, or exactly amount
            approve(parseEther("1000000"));
        } else {
            tipPost(postId, neededAmount);
        }
    };

    const isOwnPost = address && author && address.toLowerCase() === author.toLowerCase();

    if (isOwnPost) {
        return (
            <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground cursor-not-allowed opacity-50"
                title="Cannot tip own post"
                onClick={(e) => {
                    e.preventDefault();
                    toast.error("You cannot tip your own post!");
                }}
            >
                <Heart className="mr-2 h-4 w-4" />
                Tip
            </Button>
        );
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="text-secondary-foreground hover:text-primary hover:bg-primary/10">
                    <Heart className="mr-2 h-4 w-4" />
                    Tip
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Coins className="h-5 w-5 text-yellow-500" />
                        Tip SOC Tokens
                    </DialogTitle>
                    <DialogDescription>
                        Support the author of this post. Tokens will be transferred directly to their wallet.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Amount (SOC)</label>
                        <Input
                            type="number"
                            placeholder="0.0"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            min="0"
                        />
                    </div>
                    {allowance !== undefined && (
                        <p className="text-xs text-muted-foreground">
                            Current Allowance: {formatEther(allowance as bigint)} SOC
                        </p>
                    )}
                </div>
                <DialogFooter className="flex-col sm:flex-row gap-2">
                    <Button
                        variant="default"
                        className="w-full"
                        onClick={handleAction}
                        disabled={isTipping || isApproving || !amount}
                    >
                        {(isTipping || isApproving) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {!hasAllowance ? "Approve SOC" : tipSuccess ? "Tipped!" : "Send Tip"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
