"use client";

import { useWallet } from "@/contexts/WalletContext";
import { redirect } from "next/navigation";
import { useEffect } from "react";

export default function ProfileRedirect() {
    const { address } = useWallet();

    useEffect(() => {
        if (address) {
            redirect(`/profile/${address}`);
        }
    }, [address]);

    return (
        <div className="flex items-center justify-center min-h-[400px]">
            <p className="text-muted-foreground">Please connect your wallet to view your profile.</p>
        </div>
    );
}
