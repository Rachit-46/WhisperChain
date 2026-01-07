"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Home, Users, MessageSquare, Settings, User, Smile } from "lucide-react";
import { cn } from "@/lib/utils";
import { ConnectButton } from "@/components/ConnectButton";
import { MockStorage } from "@/lib/mockStorage";
import { AddFriendDialog } from "@/components/social/AddFriendDialog";
import { EncryptionUtils } from "@/lib/encryption";
import { useGetUsername } from "@/hooks/useSocialContract";

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> { }

export function Sidebar({ className }: SidebarProps) {
    const pathname = usePathname();
    const { address } = useWallet();
    const [friends, setFriends] = useState<string[]>([]);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    useEffect(() => {
        const initKeys = async () => {
            if (!address) return;

            // Check if we already have keys
            const storedPrivate = localStorage.getItem(`enc_priv_${address}`);
            if (!storedPrivate) {
                console.log("Generating new E2EE keys...");
                const keyPair = await EncryptionUtils.generateKeyPair();
                const pubJWK = await EncryptionUtils.exportKey(keyPair.publicKey);
                const privJWK = await EncryptionUtils.exportKey(keyPair.privateKey);

                localStorage.setItem(`enc_priv_${address}`, JSON.stringify(privJWK));
                localStorage.setItem(`enc_pub_${address}`, JSON.stringify(pubJWK));

                // Register public key
                await MockStorage.registerPublicKey(address, pubJWK);
                console.log("Keys generated and registered.");
            }
        };

        const fetchData = async () => {
            if (address) {
                await initKeys(); // Init keys on load
                const f = await MockStorage.getFriends(address);
                setFriends(f);
            } else {
                setFriends([]);
            }
        };
        fetchData();
        const interval = setInterval(fetchData, 3000); // Poll every 3s
        return () => clearInterval(interval);
    }, [address, refreshTrigger]);

    // ... Links ...
    const links = [
        { name: "Home", href: "/", icon: Home },
        { name: "Profile", href: "/profile", icon: User },
        { name: "Communities", href: "/communities", icon: Users },
        { name: "Messages", href: "/messages", icon: MessageSquare },
        { name: "Settings", href: "/settings", icon: Settings },
    ];

    return (
        <div className={cn("pb-12 w-64 border-r min-h-screen", className)}>
            <div className="space-y-4 py-4">
                <div className="px-3 py-2">
                    <div className="flex items-center justify-between px-4 mb-2">
                        <h2 className="text-lg font-semibold tracking-tight text-primary">
                            WhisperChain
                        </h2>
                        {/* Bell icon removed */}
                    </div>
                    <div className="space-y-1">
                        {links.map((link) => (
                            <Button
                                key={link.name}
                                variant={pathname === link.href ? "secondary" : "ghost"}
                                className="w-full justify-start"
                                asChild
                            >
                                <Link href={link.href}>
                                    <link.icon className="mr-2 h-4 w-4" />
                                    {link.name}
                                </Link>
                            </Button>
                        ))}
                    </div>
                </div>
                <div className="px-3 py-2">
                    <div className="flex items-center justify-between px-4 mb-2">
                        <h2 className="text-lg font-semibold tracking-tight">
                            Friends
                        </h2>
                        <AddFriendDialog onFriendAdded={() => setRefreshTrigger(prev => prev + 1)} />
                    </div>
                    <ScrollArea className="h-[300px] px-1">
                        <div className="space-y-1">
                            {friends.length === 0 && <p className="text-sm text-muted-foreground px-4">No friends yet.</p>}
                            {friends.map((friend) => (
                                <SidebarFriendItem key={friend} address={friend} />
                            ))}
                        </div>
                    </ScrollArea>
                </div>

                <div className="px-3 py-2 mt-auto">
                    <div className="px-4">
                        <ConnectButton />
                    </div>
                </div>
            </div>
        </div>
    );
}

function SidebarFriendItem({ address }: { address: string }) {
    const { data: username } = useGetUsername(address);
    // Use username or truncated address
    const displayName = typeof username === 'string' && username ? username : `${address.slice(0, 6)}...${address.slice(-4)}`;

    return (
        <Button
            variant="ghost"
            className="w-full justify-start font-normal"
            asChild
        >
            <Link href={`/profile/${address}`}>
                <Smile className="mr-2 h-4 w-4" />
                <span className="truncate">{displayName}</span>
            </Link>
        </Button>
    );
}
