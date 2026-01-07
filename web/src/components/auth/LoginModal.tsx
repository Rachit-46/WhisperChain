"use client";

import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { HARDHAT_ACCOUNTS } from "@/lib/hardhatAccounts";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LoginModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLoginSuccess?: () => void;
}

export function LoginModal({ isOpen, onClose, onLoginSuccess }: LoginModalProps) {
    const { login, error } = useWallet();
    const [selectedAccount, setSelectedAccount] = useState<string>("");
    const [manualAddress, setManualAddress] = useState("");
    const [manualPrivateKey, setManualPrivateKey] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleQuickLogin = async (accountIndex: string) => {
        if (!accountIndex) return;

        const account = HARDHAT_ACCOUNTS[parseInt(accountIndex)];
        setIsLoading(true);

        try {
            await login(account.address, account.privateKey);
            onClose();
            setSelectedAccount("");
            if (onLoginSuccess) onLoginSuccess();
        } catch (err) {
            console.error("Login failed:", err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleManualLogin = async () => {
        if (!manualAddress || !manualPrivateKey) return;

        setIsLoading(true);
        try {
            await login(manualAddress, manualPrivateKey);
            onClose();
            setManualAddress("");
            setManualPrivateKey("");
            if (onLoginSuccess) onLoginSuccess();
        } catch (err) {
            console.error("Login failed:", err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Connect Wallet</DialogTitle>
                    <DialogDescription>
                        Login with your Hardhat account or enter credentials manually
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {/* Quick Login */}
                    <div className="space-y-3">
                        <Label>Quick Login (Hardhat Accounts)</Label>
                        <div className="flex gap-2">
                            <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select an account..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {HARDHAT_ACCOUNTS.map((account, index) => (
                                        <SelectItem key={index} value={index.toString()}>
                                            {account.name} ({account.address.slice(0, 6)}...{account.address.slice(-4)})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button
                                onClick={() => handleQuickLogin(selectedAccount)}
                                disabled={!selectedAccount || isLoading}
                            >
                                {isLoading ? "Connecting..." : "Connect"}
                            </Button>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-background px-2 text-muted-foreground">
                                Or enter manually
                            </span>
                        </div>
                    </div>

                    {/* Manual Login */}
                    <div className="space-y-3">
                        <div className="space-y-2">
                            <Label htmlFor="address">Wallet Address</Label>
                            <Input
                                id="address"
                                placeholder="0x..."
                                value={manualAddress}
                                onChange={(e) => setManualAddress(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="privateKey">Private Key</Label>
                            <Input
                                id="privateKey"
                                type="password"
                                placeholder="0x..."
                                value={manualPrivateKey}
                                onChange={(e) => setManualPrivateKey(e.target.value)}
                            />
                        </div>
                        <Button
                            className="w-full"
                            onClick={handleManualLogin}
                            disabled={!manualAddress || !manualPrivateKey || isLoading}
                        >
                            {isLoading ? "Connecting..." : "Connect with Private Key"}
                        </Button>
                    </div>


                </div>
            </DialogContent>
        </Dialog>
    );
}
