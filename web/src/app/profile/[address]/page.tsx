"use client";

import { useParams, useRouter } from "next/navigation";
import { useWallet } from "@/contexts/WalletContext";
import { formatEther } from "viem";
import { useGetUserStats, useGetUsername, useGetUserBadges } from "@/hooks/useSocialContract";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { User, TrendingUp, Shield, Coins, Users, FileText, AlertTriangle, Trophy, Star, ShieldCheck, Zap, Heart, Award, Edit, Loader2 } from "lucide-react";
import { MockStorage } from "@/lib/mockStorage";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useRegisterUser, useUpdateUsername } from "@/hooks/useSocialContract";
import { useContractRead } from "@/hooks/useContract";
import socialPlatformAbi from '@/lib/abis/SocialPlatform.json';

const BADGE_META: Record<number, { name: string; icon: any; color: string; desc: string }> = {
    1: { name: "First Post", icon: FileText, color: "text-blue-500", desc: "Successfully created your first post on the platform!" },
    2: { name: "100 Upvotes", icon: Star, color: "text-yellow-500", desc: "Received over 100 upvotes from the community!" },
    3: { name: "Community Creator", icon: Users, color: "text-purple-500", desc: "Founded a community for others to join!" },
    4: { name: "Top Contributor", icon: Trophy, color: "text-orange-500", desc: "Reached 50 reputation for consistent quality content!" },
    5: { name: "Trusted User", icon: ShieldCheck, color: "text-green-500", desc: "Maintained a high violation score with consistent engagement!" },
    6: { name: "Token Holder", icon: Zap, color: "text-cyan-500", desc: "Holding over 500 SOC tokens in your wallet!" },
};

export default function ProfilePage() {
    const params = useParams();
    const router = useRouter();
    const { address: currentUserAddress } = useWallet();

    // Get address from params or use current user
    const profileAddress = (params?.address as string) || currentUserAddress;

    // Hooks must be called unconditionally at the top level
    const { data: userStats, refetch: refetchUserStats } = useGetUserStats(profileAddress as `0x${string}`);
    const { data: username, refetch: refetchUsername } = useGetUsername(profileAddress as `0x${string}`);
    const { data: userBadges } = useGetUserBadges(profileAddress as `0x${string}`);

    // ----- New Edit/Register Logic Hooks -----
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [usernameInput, setUsernameInput] = useState("");
    const { registerUser, isPending: isRegistering } = useRegisterUser();
    const { updateUsername, isPending: isUpdating } = useUpdateUsername();

    const [friends, setFriends] = useState<string[]>([]);
    useEffect(() => {
        if (profileAddress) {
            MockStorage.getFriends(profileAddress).then(setFriends);
        }
    }, [profileAddress]);

    // Fetch last username change
    const { data: lastUsernameChangeData } = useContractRead(
        process.env.NEXT_PUBLIC_CONTRACT_SOCIAL_PLATFORM as string,
        socialPlatformAbi.abi,
        'getLastUsernameChange',
        [profileAddress]
    );

    if (!userStats || !profileAddress) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <p className="text-muted-foreground">Loading profile...</p>
            </div>
        );
    }

    // Parse user stats
    const displayUsername = (username as string) || "Anonymous";
    const reputation = Number((userStats as any)[1]);
    const violationScore = Number((userStats as any)[2]);
    const totalUpvotes = Number((userStats as any)[3]);
    const totalDownvotes = Number((userStats as any)[4]);
    const socBalance = Number(formatEther((userStats as any)[5] || BigInt(0)));

    // Calculate violation score color
    const getViolationColor = (score: number) => {
        if (score >= 80) return "text-green-600";
        if (score >= 50) return "text-yellow-600";
        return "text-red-600";
    };

    const getViolationBadge = (score: number) => {
        if (score >= 80) return "Good Standing";
        if (score >= 50) return "Warning";
        return "Restricted";
    };

    // ----- New Edit/Register Logic -----

    const isOwner = currentUserAddress && profileAddress.toLowerCase() === currentUserAddress.toLowerCase();

    // Safely access userStats indices with length checks to prevent RangeError if contract is outdated
    const hasRegisteredStat = userStats && (userStats as any).length > 6;
    const hasCommunityStat = userStats && (userStats as any).length > 7;
    const hasUsernameChangeStat = userStats && (userStats as any).length > 8;

    const isRegistered = hasRegisteredStat ? (userStats as any)[6] : (userStats ? !!(userStats as any)[0] : false);
    // Fallback to username check (index 0) if isRegistered (index 6) not available

    const lastUsernameChange = lastUsernameChangeData ? Number(lastUsernameChangeData) : 0;

    const canUpdateUsername = Date.now() / 1000 >= lastUsernameChange + (60 * 24 * 60 * 60); // 60 days

    // For Demo: Use 60 seconds if you changed contract logic or want to fake it visually, 
    // but contract enforces 60 days.
    // Let's rely on contract error if failing.

    const handleRegister = async () => {
        if (!usernameInput) return;
        await registerUser(usernameInput);
        setUsernameInput("");
        // Refetch user data to update UI immediately
        await refetchUserStats();
        await refetchUsername();
    };

    const handleUpdate = async () => {
        if (!usernameInput) return;
        try {
            await updateUsername(usernameInput);
            setIsEditOpen(false);
            setUsernameInput("");
        } catch (e) {
            console.error(e);
            alert("Failed to update username. 60-day cooldown might be active.");
        }
    };

    if (isOwner && !isRegistered) {
        return (
            <div className="max-w-md mx-auto mt-10">
                <Card>
                    <CardHeader>
                        <CardTitle>Register Profile</CardTitle>
                        <CardDescription>Choose a username to start using the platform.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="username">Username</Label>
                            <Input
                                id="username"
                                placeholder="Enter username..."
                                value={usernameInput}
                                onChange={(e) => setUsernameInput(e.target.value)}
                            />
                        </div>
                        <Button className="w-full" onClick={handleRegister} disabled={isRegistering || !usernameInput}>
                            {isRegistering ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Register
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }


    return (
        <div className="space-y-6 max-w-4xl">
            {/* Profile Header */}
            <Card>
                <CardHeader>
                    <div className="flex items-start gap-4">
                        <Avatar className="h-20 w-20">
                            <AvatarFallback className="text-2xl">
                                {displayUsername.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-3xl font-bold">{displayUsername}</CardTitle>
                                {isOwner && isRegistered && (
                                    <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" size="sm">
                                                <Edit className="mr-2 h-4 w-4" />
                                                Edit Profile
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Edit Profile</DialogTitle>
                                                <DialogDescription>
                                                    Update your username. Note: This can only be done once every 60 days.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <div className="space-y-4 py-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="edit-username">New Username</Label>
                                                    <Input
                                                        id="edit-username"
                                                        value={usernameInput}
                                                        onChange={(e) => setUsernameInput(e.target.value)}
                                                        placeholder="Enter new username"
                                                    />
                                                </div>
                                            </div>
                                            <DialogFooter>
                                                <Button onClick={handleUpdate} disabled={isUpdating || !usernameInput}>
                                                    {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                                    Update Username
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                )}
                            </div>
                            <CardDescription className="text-sm font-mono mt-1">
                                {profileAddress.slice(0, 6)}...{profileAddress.slice(-4)}
                            </CardDescription>
                            <div className="flex gap-2 mt-3">
                                <Badge variant={violationScore >= 50 ? "default" : "destructive"}>
                                    {getViolationBadge(violationScore)}
                                </Badge>
                                {reputation > 50 && <Badge variant="secondary" className="bg-orange-100 text-orange-700">Top Contributor</Badge>}
                                {socBalance > 1000 && <Badge variant="secondary" className="bg-cyan-100 text-cyan-700">Whale</Badge>}
                            </div>
                        </div>
                    </div>
                </CardHeader>
            </Card>

            {/* Stats Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {/* Reputation */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Reputation</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{reputation}</div>
                        <p className="text-xs text-muted-foreground">
                            {totalUpvotes} upvotes received
                        </p>
                    </CardContent>
                </Card>

                {/* Violation Score */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Violation Score</CardTitle>
                        <Shield className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-2xl font-bold ${getViolationColor(violationScore)}`}>
                            {violationScore}/100
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {violationScore < 50 ? "Restricted state" : "Trusted member"}
                        </p>
                    </CardContent>
                </Card>

                {/* SOC Balance - PRIVATE */}
                {isOwner && (
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">SOC Tokens</CardTitle>
                            <Coins className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{socBalance.toFixed(2)}</div>
                            <div className="flex items-center gap-1 mt-1">
                                <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-primary"
                                        style={{ width: `${Math.min((socBalance / 1000) * 100, 100)}%` }}
                                    />
                                </div>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">
                                {socBalance >= 1000 ? "Ready to lead communities" : `${(1000 - socBalance).toFixed(0)} more for Community privileges`}
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Achievement Badges Section */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Award className="h-5 w-5 text-primary" />
                        NFT Achievement Badges
                    </CardTitle>
                    <CardDescription>Badges earned for platform milestones</CardDescription>
                </CardHeader>
                <CardContent>
                    <TooltipProvider>
                        <div className="flex flex-wrap gap-6 justify-start py-2">
                            {userBadges && (userBadges as any).length > 0 ? (
                                (userBadges as any).map((badgeId: bigint) => {
                                    const id = Number(badgeId);
                                    const meta = BADGE_META[id];
                                    if (!meta) return null;
                                    const Icon = meta.icon;
                                    return (
                                        <Tooltip key={id}>
                                            <TooltipTrigger asChild>
                                                <div className="flex flex-col items-center gap-2 group cursor-help">
                                                    <div className={`h-16 w-16 rounded-full bg-muted flex items-center justify-center border-2 border-transparent group-hover:border-primary transition-all duration-300 shadow-sm`}>
                                                        <Icon className={`h-8 w-8 ${meta.color}`} />
                                                    </div>
                                                    <span className="text-[10px] font-semibold text-center leading-tight max-w-[64px]">
                                                        {meta.name}
                                                    </span>
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent className="max-w-xs">
                                                <p className="font-bold">{meta.name}</p>
                                                <p className="text-xs mt-1">{meta.desc}</p>
                                                <p className="text-[10px] text-muted-foreground mt-2 font-mono">NFT Achievement ID #{id}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    );
                                })
                            ) : (
                                <div className="text-center py-4 w-full text-muted-foreground text-sm italic">
                                    No achievement badges earned yet. Keep engaging to unlock!
                                </div>
                            )}
                        </div>
                    </TooltipProvider>
                </CardContent>
            </Card>

            {/* Restrictions Warning */}
            {violationScore < 50 && (
                <Card className="border-destructive">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-destructive">
                            <AlertTriangle className="h-5 w-5" />
                            Account Restrictions Active
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-2">
                        <p>Your violation score is below 50. The following restrictions apply:</p>
                        <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                            <li>Cannot create new posts</li>
                            <li>Cannot create communities</li>
                            <li>Cannot send messages</li>
                        </ul>
                        <p className="text-xs mt-3">
                            Improve your violation score by avoiding downvotes and posting quality content.
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Activity Summary */}
            <Card>
                <CardHeader>
                    <CardTitle>Activity Summary</CardTitle>
                    <CardDescription>Your engagement on the platform</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Upvote Rate</span>
                        <span className="text-sm text-muted-foreground">
                            {totalUpvotes + totalDownvotes > 0
                                ? `${((totalUpvotes / (totalUpvotes + totalDownvotes)) * 100).toFixed(1)}%`
                                : "N/A"
                            }
                        </span>
                    </div>
                    {isOwner && (
                        <>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">SOC Earned from Upvotes</span>
                                <span className="text-sm text-muted-foreground">
                                    {Math.floor(totalUpvotes / 50)} SOC
                                </span>
                            </div>
                            <Separator />
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">SOC Lost from Downvotes</span>
                                <span className="text-sm text-muted-foreground">
                                    {Math.floor(totalDownvotes / 50)} SOC
                                </span>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
