"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Loader2 } from "lucide-react";
import { useContractWrite } from "@/hooks/useContract";
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';
import { toast } from "sonner";

interface EditCommunityModalProps {
    groupId: bigint;
    currentName: string;
    currentMinScore: bigint;
    currentMaxMembers: bigint;
    currentAutoJoin: boolean;
    currentIsTokenGated: boolean;
    onUpdate?: () => void;
}

const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

export function EditCommunityModal({
    groupId,
    currentName,
    currentMinScore,
    currentMaxMembers,
    currentAutoJoin,
    currentIsTokenGated,
    onUpdate
}: EditCommunityModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [minScore, setMinScore] = useState(currentMinScore.toString());
    const [maxMembers, setMaxMembers] = useState(currentMaxMembers.toString());
    const [autoJoin, setAutoJoin] = useState(currentAutoJoin);
    const [isTokenGated, setIsTokenGated] = useState(currentIsTokenGated);

    const { writeContract, isPending } = useContractWrite(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'updateGroup'
    );

    const handleUpdate = async () => {
        try {
            await writeContract([
                groupId,
                BigInt(minScore),
                BigInt(maxMembers),
                autoJoin,
                isTokenGated
            ]);
            toast.success("Community settings updated!");
            setIsOpen(false);
            if (onUpdate) onUpdate();
        } catch (e) {
            console.error(e);
            toast.error("Failed to update settings");
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit Community Settings</DialogTitle>
                    <DialogDescription>
                        Update settings for <b>{currentName}</b>.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="minScore" className="text-right">Min Violation Score</Label>
                        <Input
                            id="minScore"
                            type="number"
                            value={minScore}
                            onChange={(e) => setMinScore(e.target.value)}
                            className="col-span-3"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="maxMembers" className="text-right">Max Members</Label>
                        <Input
                            id="maxMembers"
                            type="number"
                            value={maxMembers}
                            onChange={(e) => setMaxMembers(e.target.value)}
                            className="col-span-3"
                        />
                    </div>
                    <div className="flex items-center justify-between">
                        <Label htmlFor="autoJoin">Auto-Join (No Approval)</Label>
                        <Switch id="autoJoin" checked={autoJoin} onCheckedChange={setAutoJoin} />
                    </div>
                    <div className="flex items-center justify-between">
                        <Label htmlFor="tokenGated">Token Gated (Requires SOC)</Label>
                        <Switch id="tokenGated" checked={isTokenGated} onCheckedChange={setIsTokenGated} />
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleUpdate} disabled={isPending}>
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
