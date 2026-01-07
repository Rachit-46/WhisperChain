"use client";

import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useContractWrite, useContractRead } from "@/hooks/useContract";
import { ethers } from "ethers";
import socialPlatformAbi from "@/lib/abis/SocialPlatform.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Coins, ArrowRight } from "lucide-react";
import { LoginModal } from "@/components/auth/LoginModal";

const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";
const SOC_PER_ETH = 250;

interface BuySOCModalProps {
    /** External control for modal open state */
    isOpen?: boolean;
    /** Callback when modal open state changes */
    onOpenChange?: (open: boolean) => void;
    /** Optional: Show as button trigger (default: true) */
    showTrigger?: boolean;
}

export function BuySOCModal({ isOpen: externalIsOpen, onOpenChange, showTrigger = true }: BuySOCModalProps) {
    const { address } = useWallet();
    const [ethAmount, setEthAmount] = useState("");
    const [internalIsOpen, setInternalIsOpen] = useState(false);

    // Use external control if provided, otherwise use internal state
    const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen;
    const setIsOpen = (open: boolean) => {
        if (onOpenChange) {
            onOpenChange(open);
        } else {
            setInternalIsOpen(open);
        }
    };
    const { writeContract, isPending, isSuccess, reset } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'buySOC'
    );

    // Get user's current SOC balance
    const { data: userStats, refetch: refetchUserStats } = useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'getUserStats',
        address ? [address] : undefined
    );

    const socBalance = userStats ? Number(ethers.formatEther((userStats as any)[5] || BigInt(0))) : 0;
    const socToBuy = ethAmount ? parseFloat(ethAmount) * SOC_PER_ETH : 0;

    const handleBuy = async () => {
        if (!ethAmount || parseFloat(ethAmount) <= 0) return;

        await writeContract([], { value: ethers.parseEther(ethAmount) });
    };

    const handleClose = () => {
        setIsOpen(false);
        setEthAmount("");
        reset(); // Reset the contract write state
    };

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            reset();
        }
    }, [isOpen]);

    // Handle success state
    useEffect(() => {
        if (isSuccess) {
            // Refresh the user stats to show updated SOC balance
            refetchUserStats();

            // Close modal after showing success for 2 seconds
            const timer = setTimeout(() => {
                handleClose();
            }, 2000);

            return () => clearTimeout(timer);
        }
    }, [isSuccess]);

    return (
        <Dialog open={isOpen} onOpenChange={(open) => {
            if (!open) {
                handleClose();
            } else {
                setIsOpen(open);
            }
        }}>
            {showTrigger && (
                <DialogTrigger asChild>
                    <Button className="gap-2">
                        <Coins className="h-4 w-4" />
                        Buy SOC
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-md bg-card text-card-foreground">
                <DialogHeader>
                    <DialogTitle className="text-foreground">Buy SOC Tokens</DialogTitle>
                    <DialogDescription>
                        Purchase SOC tokens with ETH. Current rate: 1 ETH = {SOC_PER_ETH} SOC
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Current Balance */}
                    <div className="rounded-lg bg-muted p-3">
                        <p className="text-sm text-muted-foreground">Your SOC Balance</p>
                        <p className="text-2xl font-bold text-foreground">{socBalance.toFixed(2)} SOC</p>
                    </div>

                    {/* ETH Input */}
                    <div className="space-y-2">
                        <Label htmlFor="eth-amount" className="text-foreground">ETH Amount</Label>
                        <Input
                            id="eth-amount"
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={ethAmount}
                            onChange={(e) => setEthAmount(e.target.value)}
                        />
                    </div>

                    {/* Conversion Display */}
                    {ethAmount && parseFloat(ethAmount) > 0 && (
                        <div className="flex items-center justify-between rounded-lg border p-3">
                            <div className="text-center flex-1">
                                <p className="text-sm text-muted-foreground">You Pay</p>
                                <p className="text-lg font-semibold text-foreground">{parseFloat(ethAmount).toFixed(4)} ETH</p>
                            </div>
                            <ArrowRight className="h-5 w-5 text-muted-foreground" />
                            <div className="text-center flex-1">
                                <p className="text-sm text-muted-foreground">You Get</p>
                                <p className="text-lg font-semibold text-primary">{socToBuy.toFixed(2)} SOC</p>
                            </div>
                        </div>
                    )}

                    {/* Info */}
                    <div className="text-xs text-muted-foreground space-y-1">
                        <p>• Minimum purchase: 0.01 ETH (2.5 SOC)</p>
                        <p>• Tokens are minted instantly to your wallet</p>
                        <p>• Use SOC to join token-gated communities</p>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button
                        variant="outline"
                        onClick={handleClose}
                        disabled={isPending}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleBuy}
                        disabled={!ethAmount || parseFloat(ethAmount) <= 0 || isPending}
                        className="flex-1 sm:flex-initial"
                    >
                        {isPending ? "Processing..." : isSuccess ? "✓ Success!" : `Buy ${socToBuy.toFixed(2)} SOC`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
