"use client";

import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useWebSocket } from "@/contexts/WebSocketContext";
import { formatEther } from "viem";
import { useCreateGroup, useGetGroups, useGetGroup, useGetUserStats } from "@/hooks/useSocialContract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Users, Plus, Lock } from "lucide-react";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

function GroupCard({ id }: { id: number }) {
    const { data: group } = useGetGroup(id); // Returns [id, name, members[]] ? No, struct return might vary by version.
    // Mapping return: id, name. Members array is not returned by mapping getter usually in older solidity, 
    // but in newer it might return tuple if public.
    // Actually mapping(uint => Group) public groups;
    // Auto-getter returns (id, name). Arrays inside structs are omitted in auto-getters.

    // group is result array/object.
    // If undefined, loading.

    if (!group) return (
        <Card className="opacity-50">
            <CardHeader><CardTitle className="h-5 w-24 bg-muted animate-pulse rounded" /></CardHeader>
            <CardFooter><div className="h-9 w-full bg-muted animate-pulse rounded" /></CardFooter>
        </Card>
    );

    // Parsing wagmi return. Assuming [id, name, owner, members[], isTokenGated, minScore...]
    const groupName = (group as any)[1];
    if (!groupName) return null;

    // Public mapping getter skips arrays (members), so order is: id, name, owner, isTokenGated...
    const isTokenGated = (group as any)[3];

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    {groupName}
                    {isTokenGated && (
                        <Lock className="h-4 w-4 text-primary" />
                    )}
                </CardTitle>
                {isTokenGated && (
                    <CardDescription className="flex items-center gap-1 text-primary">
                        <Lock className="h-3 w-3" />
                        Requires 499 SOC to join
                    </CardDescription>
                )}
            </CardHeader>
            <CardFooter>
                <Button variant="outline" className="w-full" asChild>
                    <Link href={`/communities/${id}`}>View Group</Link>
                </Button>
            </CardFooter>
        </Card>
    );
}

export default function CommunitiesPage() {
    const { address } = useWallet();
    const { emit, on } = useWebSocket();
    const { count } = useGetGroups();
    const { createGroup, isPending } = useCreateGroup();
    const [newGroupName, setNewGroupName] = useState("");
    const [isTokenGated, setIsTokenGated] = useState(false);
    const [minViolationScore, setMinViolationScore] = useState(50);
    const [maxMembers, setMaxMembers] = useState(100);
    const [autoJoin, setAutoJoin] = useState(true);
    const [isOpen, setIsOpen] = useState(false);
    const [localCount, setLocalCount] = useState(count);

    // Get user's SOC balance
    const { data: userStats } = useGetUserStats(address ?? undefined);
    const socBalance = userStats ? Number(formatEther((userStats as any)[5] || BigInt(0))) : 0;
    const canCreateTokenGated = socBalance >= 1000;

    // Update local count when contract count changes
    useEffect(() => {
        setLocalCount(count);
    }, [count]);

    const handleCreate = async () => {
        if (!newGroupName) return;
        await createGroup(newGroupName, isTokenGated, minViolationScore, maxMembers, autoJoin);

        // Emit WebSocket event
        emit('community_created', {
            groupId: localCount + 1,
            name: newGroupName,
            owner: address
        });

        setIsOpen(false);
        setNewGroupName("");
        setIsTokenGated(false);
        setMinViolationScore(50);
        setMaxMembers(100);
        setAutoJoin(true);
        // Optimistically update the count
        setLocalCount((prev) => prev + 1);
    };

    // Listen for WebSocket events
    useEffect(() => {
        const unsubscribe = on('community_created', () => {
            // Refetch count when a new community is created
            setLocalCount((prev) => prev + 1);
        });

        return () => unsubscribe();
    }, [on]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Communities</h1>
                    <p className="text-muted-foreground">Discover and join decentralized groups.</p>
                </div>

                <Dialog open={isOpen} onOpenChange={setIsOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Create Community
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Create a Community</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">Name</Label>
                                <Input
                                    id="name"
                                    value={newGroupName}
                                    onChange={(e) => setNewGroupName(e.target.value)}
                                    className="col-span-3"
                                />
                            </div>

                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="min-score" className="text-right">Min Score</Label>
                                <Input
                                    id="min-score"
                                    type="number"
                                    value={minViolationScore}
                                    onChange={(e) => setMinViolationScore(Number(e.target.value))}
                                    className="col-span-3"
                                    placeholder="0-100 (Default: 50)"
                                />
                            </div>

                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="max-members" className="text-right">Max Members</Label>
                                <Input
                                    id="max-members"
                                    type="number"
                                    value={maxMembers}
                                    onChange={(e) => setMaxMembers(Number(e.target.value))}
                                    className="col-span-3"
                                    placeholder="e.g. 100"
                                />
                            </div>

                            <div className="flex items-center space-x-2 pl-[25%] pt-2">
                                <Checkbox
                                    id="auto-join"
                                    checked={autoJoin}
                                    onCheckedChange={(checked) => setAutoJoin(checked as boolean)}
                                />
                                <Label htmlFor="auto-join">Auto-Join Enabled</Label>
                            </div>

                            {/* Token-Gating Option */}
                            <div className="flex items-center space-x-2 pl-[25%] pt-2">
                                <Checkbox
                                    id="token-gated"
                                    checked={isTokenGated}
                                    onCheckedChange={(checked) => setIsTokenGated(checked as boolean)}
                                    disabled={!canCreateTokenGated}
                                />
                                <div className="grid gap-1.5 leading-none">
                                    <label
                                        htmlFor="token-gated"
                                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2"
                                    >
                                        <Lock className="h-3 w-3" />
                                        Token-Gated Community
                                    </label>
                                    <p className="text-xs text-muted-foreground">
                                        {canCreateTokenGated
                                            ? "Requires 499 SOC to join"
                                            : `Need 1000 SOC (you have ${socBalance.toFixed(2)})`
                                        }
                                    </p>
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleCreate} disabled={isPending || !newGroupName}>
                                {isPending ? "Creating..." : "Create"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: localCount }).map((_, i) => (
                    <GroupCard key={i + 1} id={i + 1} />
                ))}
            </div>

            {localCount === 0 && (
                <div className="text-center py-10 text-muted-foreground">
                    No communities found. Be the first to create one!
                </div>
            )}
        </div>
    );
}
