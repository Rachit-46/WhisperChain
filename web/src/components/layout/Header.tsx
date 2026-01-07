"use client";

import { useEffect, useState } from "react";
import { Bell, Search, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConnectButton } from "@/components/ConnectButton";
import { BuySOCModal } from "@/components/BuySOCModal";
import { useWallet } from "@/contexts/WalletContext";
import { MockStorage } from "@/lib/mockStorage";
import { useWebSocket } from "@/contexts/WebSocketContext";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface RejectionNotification {
    groupId: string;
    reason: string;
    timestamp: number;
}

export function Header() {
    const { address } = useWallet();
    const { on } = useWebSocket();
    const [requests, setRequests] = useState<string[]>([]);
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [rejectionNotifications, setRejectionNotifications] = useState<RejectionNotification[]>([]);

    useEffect(() => {
        const fetchRequests = async () => {
            if (address) {
                const r = await MockStorage.getFriendRequests(address);
                setRequests(r);
                // Load rejection notifications from localStorage
                const stored = localStorage.getItem(`rejection_notifications_${address}`);
                if (stored) {
                    setRejectionNotifications(JSON.parse(stored));
                }
            } else {
                setRequests([]);
                setRejectionNotifications([]);
            }
        };
        fetchRequests();
        const interval = setInterval(fetchRequests, 1000); // Poll every 1s for notifications

        // Listen for storage changes from other tabs
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === `rejection_notifications_${address}` && e.newValue) {
                setRejectionNotifications(JSON.parse(e.newValue));
            }
        };
        window.addEventListener('storage', handleStorageChange);

        return () => {
            clearInterval(interval);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [address, refreshTrigger]);

    // Listen for WebSocket rejection events
    useEffect(() => {
        const unsubscribe = on('join_rejected', (data: any) => {
            if (address && data.user.toLowerCase() === address.toLowerCase()) {
                const notification: RejectionNotification = {
                    groupId: data.groupId.toString(),
                    reason: data.reason || "No reason provided",
                    timestamp: Date.now()
                };
                const stored = localStorage.getItem(`rejection_notifications_${address}`);
                const existing = stored ? JSON.parse(stored) : [];
                const updated = [notification, ...existing].slice(0, 10);
                localStorage.setItem(`rejection_notifications_${address}`, JSON.stringify(updated));
                setRejectionNotifications(updated);
            }
        });

        return () => unsubscribe();
    }, [address, on]);

    const handleAccept = async (from: string) => {
        if (address) {
            await MockStorage.acceptFriendRequest(address, from);
            setRefreshTrigger(prev => prev + 1);
        }
    };

    const handleReject = async (from: string) => {
        if (address) {
            await MockStorage.rejectFriendRequest(address, from);
            setRefreshTrigger(prev => prev + 1);
        }
    };

    const handleDismissRejection = (index: number) => {
        if (!address) return;
        const updated = rejectionNotifications.filter((_, i) => i !== index);
        localStorage.setItem(`rejection_notifications_${address}`, JSON.stringify(updated));
        setRejectionNotifications(updated);
    };

    const totalNotifications = requests.length + rejectionNotifications.length;

    return (
        <header className="border-b">
            <div className="flex h-16 items-center px-4 gap-4">
                <div className="w-64 font-bold text-2xl hidden md:block">
                    SocialDApp
                </div>
                <div className="flex-1 flex justify-center">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search..."
                            className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px]"
                        />
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {/* Notification Bell */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="relative">
                                <Bell className="h-5 w-5" />
                                {totalNotifications > 0 && (
                                    <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-red-600" />
                                )}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-80">
                            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {totalNotifications === 0 ? (
                                <div className="p-4 text-sm text-center text-muted-foreground">
                                    No new notifications
                                </div>
                            ) : (
                                <div className="max-h-[300px] overflow-y-auto">
                                    {/* Rejection Notifications */}
                                    {rejectionNotifications.map((notif, index) => (
                                        <div key={`reject-${index}`} className="flex items-center justify-between p-2 hover:bg-muted/50 border-b">
                                            <div className="flex flex-col flex-1">
                                                <span className="text-sm font-medium text-red-600">Request Rejected</span>
                                                <span className="text-xs text-muted-foreground">Community #{notif.groupId}</span>
                                                <span className="text-xs text-muted-foreground italic">{notif.reason}</span>
                                            </div>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDismissRejection(index)}>
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                    {/* Friend Requests */}
                                    {requests.map((req) => (
                                        <div key={req} className="flex items-center justify-between p-2 hover:bg-muted/50">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium">Friend Request</span>
                                                <span className="text-xs text-muted-foreground">{req.slice(0, 6)}...{req.slice(-4)}</span>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-green-600" onClick={() => handleAccept(req)}>
                                                    <Check className="h-4 w-4" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => handleReject(req)}>
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <BuySOCModal />
                    <ConnectButton />
                </div>
            </div>
        </header>
    );
}
