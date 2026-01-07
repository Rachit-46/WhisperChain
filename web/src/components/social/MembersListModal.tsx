"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Users, Loader2 } from "lucide-react";
import { useContractRead } from "@/hooks/useContract";
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';
import { useGetUsername } from "@/hooks/useSocialContract";

interface MembersListModalProps {
    groupId: bigint;
    groupName: string;
}

const CONTRACT_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

function MemberItem({ address }: { address: string }) {
    const { data: username } = useGetUsername(address);
    // Safe cast or fallback
    const displayName = typeof username === 'string' ? username : `${address.slice(0, 6)}...${address.slice(-4)}`;

    return (
        <div className="flex items-center justify-between py-2 border-b last:border-0">
            <span className="text-sm font-medium">{displayName}</span>
            <span className="text-xs text-muted-foreground">{address.slice(0, 6)}...{address.slice(-4)}</span>
        </div>
    );
}

export function MembersListModal({ groupId, groupName }: MembersListModalProps) {
    const [isOpen, setIsOpen] = useState(false);

    // We need to fetch members. We added getGroupMembers to contract.
    const { data: members, isLoading, refetch } = useContractRead(
        CONTRACT_ADDRESS,
        socialPlatformAbi.abi,
        'getGroupMembers',
        [groupId]
    );

    useEffect(() => {
        if (isOpen) {
            refetch();
        }
    }, [isOpen, refetch]);

    const memberList = Array.isArray(members) ? members : [];

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Users className="mr-2 h-4 w-4" />
                    Members
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Community Members</DialogTitle>
                    <DialogDescription>
                        Members of <b>{groupName}</b> ({memberList.length})
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[300px] w-full rounded-md border p-4">
                    {isLoading ? (
                        <div className="flex justify-center py-4">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : memberList.length > 0 ? (
                        memberList.map((addr: string) => (
                            <MemberItem key={addr} address={addr} />
                        ))
                    ) : (
                        <p className="text-center text-sm text-muted-foreground py-4">No members yet.</p>
                    )}
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}
