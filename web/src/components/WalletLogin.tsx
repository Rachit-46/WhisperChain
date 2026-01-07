"use client";

import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut, Copy, Check } from "lucide-react";
import { LoginModal } from "@/components/auth/LoginModal";

export function WalletLogin() {
    const { address, balance, isConnected, logout } = useWallet();
    const [isOpen, setIsOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    const copyAddress = () => {
        if (address) {
            navigator.clipboard.writeText(address);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (isConnected && address) {
        return (
            <div className="flex items-center gap-3">
                <div className="hidden md:flex flex-col items-end">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                            {address.slice(0, 6)}...{address.slice(-4)}
                        </span>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={copyAddress}
                        >
                            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        </Button>
                    </div>
                    <span className="text-xs text-muted-foreground">
                        {parseFloat(balance).toFixed(4)} ETH
                    </span>
                </div>
                <Button variant="outline" size="sm" onClick={logout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                </Button>
            </div>
        );
    }

    return (
        <>
            <Button onClick={() => setIsOpen(true)}>
                <Wallet className="h-4 w-4 mr-2" />
                Connect Wallet
            </Button>

            <LoginModal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
            />
        </>
    );
}
