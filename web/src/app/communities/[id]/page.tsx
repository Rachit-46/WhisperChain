"use client";

import {
    useGetGroup,
    useJoinGroup,
    useIsGroupMember,
    useGetPendingRequests,
    useApproveJoinRequest,
    useRejectJoinRequest
} from "@/hooks/useSocialContract";
import { LoginModal } from "@/components/auth/LoginModal";
import { BuySOCModal } from "@/components/BuySOCModal";
import { CreatePost } from "@/components/social/CreatePost";
import { Feed } from "@/components/social/Feed";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { ArrowLeft, Lock, Wallet } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { EditCommunityModal } from "@/components/social/EditCommunityModal";
import { MembersListModal } from "@/components/social/MembersListModal";
import { useWebSocket } from "@/contexts/WebSocketContext";
import { toast } from "sonner";

export default function GroupPage() {
    const params = useParams();
    const id = Number(params.id);
    const { address } = useWallet();
    const { emit, on } = useWebSocket();

    const { data: group } = useGetGroup(id);
    const { data: isMember, refetch: refetchMembership } = useIsGroupMember(id, address ?? undefined);

    // Only fetch pending requests if user might be owner (we'll check after group loads)
    // Pass undefined args to prevent the call if not owner
    const owner = group ? (group as any)[2] : undefined;
    const isOwner = address && owner && address.toLowerCase() === owner.toLowerCase();

    const { data: pendingRequests, refetch: refetchPendingRequests } = useGetPendingRequests(
        isOwner ? id : undefined
    );

    const { joinGroup, isPending: isJoining } = useJoinGroup();
    const { approveJoin, isPending: isApproving } = useApproveJoinRequest();
    const { rejectJoin, isPending: isRejecting } = useRejectJoinRequest();

    const [requestStatus, setRequestStatus] = useState<"none" | "pending">("none");
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
    const [isBuySOCModalOpen, setIsBuySOCModalOpen] = useState(false);

    // Listen for WebSocket events - MUST be before conditional return
    useEffect(() => {
        const unsubscribeApproved = on('join_approved', (data: any) => {
            if (data.groupId === id) {
                if (isOwner) refetchPendingRequests();
                refetchMembership();
            }
        });

        const unsubscribeRejected = on('join_rejected', (data: any) => {
            if (data.groupId === id) {
                if (isOwner) refetchPendingRequests();
            }
        });

        return () => {
            unsubscribeApproved();
            unsubscribeRejected();
        };
    }, [id, on, refetchPendingRequests, refetchMembership, isOwner]);

    if (!group) return <div>Loading...</div>;

    const groupName = (group as any)[1];
    const isTokenGated = (group as any)[3];
    const minViolationScore = (group as any)[4];
    const maxMembers = (group as any)[5];
    const autoJoin = (group as any)[6];

    // Check if current user has a pending request
    const isPendingRequest = pendingRequests && (pendingRequests as string[]).includes(address as string);

    const handleJoin = async () => {
        if (!address) {
            setIsLoginModalOpen(true);
            return;
        }

        try {
            await joinGroup(BigInt(id));
            // Emit WebSocket event
            emit('join_request', { groupId: id, user: address });
            // Refetch to update UI immediately
            await refetchPendingRequests();
            await refetchMembership();
            toast.success("Successfully joined the community!");
        } catch (error: any) {
            console.error('Join error:', error);

            // Check if it's an insufficient SOC token error
            const errorMessage = error?.message || error?.reason || String(error);
            const socTokenMatch = errorMessage.match(/Need (\d+) SOC/i);

            if (socTokenMatch) {
                const requiredSOC = socTokenMatch[1];
                toast.error(`Insufficient SOC Tokens`, {
                    description: `You need ${requiredSOC} SOC tokens to join this community. Click the button below to purchase SOC.`,
                    duration: 6000,
                    action: {
                        label: "Buy SOC",
                        onClick: () => setIsBuySOCModalOpen(true),
                    },
                });
                // Also open the modal automatically
                setIsBuySOCModalOpen(true);
            } else if (errorMessage.includes('user rejected') || errorMessage.includes('User denied')) {
                // User cancelled the transaction
                toast.info("Transaction cancelled");
            } else {
                // Generic error
                toast.error("Failed to join community", {
                    description: "Please try again or contact support if the issue persists.",
                });
            }
        }
    };

    return (
        <div className="space-y-6">
            <LoginModal
                isOpen={isLoginModalOpen}
                onClose={() => setIsLoginModalOpen(false)}
                onLoginSuccess={() => {
                    setIsLoginModalOpen(false);
                    // Optionally auto-trigger join, but safer to let user click again
                }}
            />
            <BuySOCModal
                isOpen={isBuySOCModalOpen}
                onOpenChange={setIsBuySOCModalOpen}
                showTrigger={false}
            />
            <Button variant="ghost" asChild className="pl-0">
                <Link href="/communities">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Communities
                </Link>
            </Button>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-2xl flex items-center gap-2">
                                {groupName}
                                {isTokenGated && <Lock className="h-5 w-5 text-primary" />}
                            </CardTitle>
                            <CardDescription>
                                Community #{id} • {autoJoin ? "Public Join" : "Approval Required"} • Min Score: {Number(minViolationScore)}
                            </CardDescription>
                        </div>

                        {!isMember && (
                            <Button
                                onClick={handleJoin}
                                disabled={isJoining || isPendingRequest}
                                variant={isPendingRequest ? "secondary" : "default"}
                            >
                                {isJoining ? "Processing..." :
                                    isPendingRequest ? "Request Pending" :
                                        autoJoin ? "Join Community" : "Request to Join"}
                            </Button>
                        )}
                        {isMember && (
                            <Button variant="outline" disabled>Joined</Button>
                        )}
                    </div>
                </CardHeader>
            </Card>

            <div className="flex items-center gap-4">
                {isOwner && group && (
                    <>
                        <EditCommunityModal
                            groupId={id}
                            currentName={groupName}
                            currentMinScore={(group as any)[4]}
                            currentMaxMembers={(group as any)[5]}
                            currentAutoJoin={(group as any)[6]}
                            currentIsTokenGated={(group as any)[3]}
                            onUpdate={() => window.location.reload()} // Simple reload for now
                        />
                        <MembersListModal groupId={id} groupName={groupName} />
                    </>
                )}
            </div>

            {/* Owner Pending Requests */}
            {isOwner && pendingRequests && (pendingRequests as string[]).length > 0 && (
                <Card className="mb-6 border-orange-200 bg-orange-50 dark:bg-orange-950/20">
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2 text-orange-700">
                            <UserPlus className="h-5 w-5" />
                            Pending Join Requests
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4">
                            {(pendingRequests as string[]).map((applicant) => (
                                <div key={applicant} className="flex items-center justify-between bg-background p-3 rounded-lg border">
                                    <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                            <span className="text-xs font-bold">{applicant.slice(2, 4)}</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-medium text-sm">{applicant}</span>
                                            <span className="text-xs text-muted-foreground font-mono">{applicant}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                            onClick={async () => {
                                                await approveJoin(BigInt(id), applicant);
                                                // Emit WebSocket event
                                                emit('join_approved', { groupId: id, user: applicant });
                                                await refetchPendingRequests();
                                                await refetchMembership();
                                            }}
                                            disabled={isApproving}
                                        >
                                            Accept
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                            onClick={async () => {
                                                await rejectJoin(BigInt(id), applicant, "Rejected by owner");
                                                // Emit WebSocket event for rejection if needed, or just notification logic
                                                // Current logic just updates chain
                                                await refetchPendingRequests();
                                            }}
                                            disabled={isRejecting}
                                        >
                                            Reject
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {
                isMember ? (
                    <>
                        <CreatePost groupId={BigInt(id)} />
                        <div className="mt-8">
                            <h2 className="text-xl font-semibold mb-4">Latest Discussions</h2>
                            <Feed groupId={BigInt(id)} />
                        </div>
                    </>
                ) : (
                    <div className="text-center py-12 bg-muted/30 rounded-lg">
                        <Lock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="text-lg font-semibold">Members Only</h3>
                        <p className="text-muted-foreground">Join this community to view and participate in discussions.</p>
                    </div>
                )
            }
        </div >
    );
}
