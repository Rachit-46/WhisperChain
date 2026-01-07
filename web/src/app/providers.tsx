'use client';

import * as React from 'react';
import { WalletProvider } from '@/contexts/WalletContext';
import { WebSocketProvider } from '@/contexts/WebSocketContext';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <WalletProvider>
            <WebSocketProvider>
                {children}
            </WebSocketProvider>
        </WalletProvider>
    );
}
