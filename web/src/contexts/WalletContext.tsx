"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';

interface WalletContextType {
    address: string | null;
    signer: ethers.Signer | null;
    provider: ethers.Provider | null;
    balance: string;
    isConnected: boolean;
    login: (address: string, privateKey: string) => Promise<void>;
    logout: () => void;
    error: string | null;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
    const [address, setAddress] = useState<string | null>(null);
    const [signer, setSigner] = useState<ethers.Signer | null>(null);
    const [provider, setProvider] = useState<ethers.Provider | null>(null);
    const [balance, setBalance] = useState<string>("0");
    const [error, setError] = useState<string | null>(null);

    // Initialize provider on mount
    useEffect(() => {
        const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545";
        const jsonRpcProvider = new ethers.JsonRpcProvider(rpcUrl);
        setProvider(jsonRpcProvider);
    }, []);

    // Update balance when address changes
    useEffect(() => {
        if (address && provider) {
            updateBalance();
            // Poll balance every 5 seconds
            const interval = setInterval(updateBalance, 5000);
            return () => clearInterval(interval);
        }
    }, [address, provider]);

    const updateBalance = async () => {
        if (!address || !provider) return;
        try {
            const bal = await provider.getBalance(address);
            setBalance(ethers.formatEther(bal));
        } catch (err) {
            console.error("Failed to fetch balance:", err);
        }
    };

    const login = async (walletAddress: string, privateKey: string) => {
        try {
            setError(null);

            if (!provider) {
                throw new Error("Provider not initialized");
            }

            // Validate private key format
            let formattedKey = privateKey.trim();
            if (!formattedKey.startsWith('0x')) {
                formattedKey = '0x' + formattedKey;
            }

            // Create wallet from private key
            const wallet = new ethers.Wallet(formattedKey, provider);

            // Verify the address matches
            if (wallet.address.toLowerCase() !== walletAddress.toLowerCase()) {
                throw new Error("Private key does not match the provided address");
            }

            setSigner(wallet);
            setAddress(wallet.address);

            // Store in localStorage for persistence
            localStorage.setItem('wallet_address', wallet.address);
            localStorage.setItem('wallet_privateKey', formattedKey);

        } catch (err: any) {
            console.error("Login failed:", err);
            setError(err.message || "Failed to login with provided credentials");
            throw err;
        }
    };

    const logout = () => {
        setSigner(null);
        setAddress(null);
        setBalance("0");
        setError(null);
        localStorage.removeItem('wallet_address');
        localStorage.removeItem('wallet_privateKey');
    };

    // Auto-login from localStorage
    useEffect(() => {
        const savedAddress = localStorage.getItem('wallet_address');
        const savedPrivateKey = localStorage.getItem('wallet_privateKey');

        if (savedAddress && savedPrivateKey && provider) {
            login(savedAddress, savedPrivateKey).catch(() => {
                // Silent fail, user will need to login again
                localStorage.removeItem('wallet_address');
                localStorage.removeItem('wallet_privateKey');
            });
        }
    }, [provider]);

    return (
        <WalletContext.Provider
            value={{
                address,
                signer,
                provider,
                balance,
                isConnected: !!address && !!signer,
                login,
                logout,
                error
            }}
        >
            {children}
        </WalletContext.Provider>
    );
}

export function useWallet() {
    const context = useContext(WalletContext);
    if (context === undefined) {
        throw new Error('useWallet must be used within a WalletProvider');
    }
    return context;
}
