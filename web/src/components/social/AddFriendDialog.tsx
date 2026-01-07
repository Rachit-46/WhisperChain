"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus } from "lucide-react";
import { MockStorage } from "@/lib/mockStorage";
import { useWallet } from "@/contexts/WalletContext";
import { ethers } from "ethers";
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';

export function AddFriendDialog({ onFriendAdded }: { onFriendAdded: () => void }) {
    const { address, provider } = useWallet();
    const [friendAddress, setFriendAddress] = useState("");
    const [open, setOpen] = useState(false);

    const handleAdd = async () => {
        if (address && friendAddress) {
            let targetAddress = friendAddress;

            // Resolve username if input is not an address
            if (!friendAddress.startsWith("0x")) {
                if (!provider) return;
                try {
                    const contract = new ethers.Contract(
                        process.env.NEXT_PUBLIC_CONTRACT_SOCIAL_PLATFORM as string,
                        socialPlatformAbi.abi,
                        provider
                    );
                    const resolved = await contract.resolveUsername(friendAddress);
                    if (resolved === ethers.ZeroAddress) {
                        alert("Username not found!");
                        return;
                    }
                    targetAddress = resolved;
                } catch (e) {
                    console.error("Failed to resolve username", e);
                    alert("Error resolving username.");
                    return;
                }
            }

            await MockStorage.sendFriendRequest(address, targetAddress);
            setFriendAddress("");
            setOpen(false);
            alert("Friend request sent!");
            onFriendAdded();
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                    <UserPlus className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add Friend</DialogTitle>
                    <DialogDescription>
                        Enter the wallet address OR username of the user you want to add.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="address" className="text-right">
                            Identity
                        </Label>
                        <Input
                            id="address"
                            value={friendAddress}
                            onChange={(e) => setFriendAddress(e.target.value)}
                            className="col-span-3"
                            placeholder="0x... or username"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleAdd}>Add Friend</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
