"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { MockStorage } from "@/lib/mockStorage";
import { EncryptionUtils } from "@/lib/encryption";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, User } from "lucide-react";
import { useWebSocket } from "@/contexts/WebSocketContext";

interface Message {
    sender: string;
    text: string;
    timestamp: number;
}

import { useGetUsername } from "@/hooks/useSocialContract";

function FriendItem({
    address,
    isSelected,
    onClick
}: {
    address: string;
    isSelected: boolean;
    onClick: () => void;
}) {
    const { data: username } = useGetUsername(address);
    const displayName = username ? (username as string) : `${address.slice(0, 6)}...${address.slice(-4)}`;

    return (
        <Button
            variant={isSelected ? "secondary" : "ghost"}
            className="w-full justify-start mb-2"
            onClick={onClick}
        >
            <User className="mr-2 h-4 w-4" />
            <span className="truncate">{displayName}</span>
        </Button>
    );
}

function ChatHeader({ address }: { address: string }) {
    const { data: username } = useGetUsername(address);
    const displayName = username ? (username as string) : `${address.slice(0, 6)}...${address.slice(-4)}`;
    return (
        <>
            <User className="h-5 w-5" />
            {displayName}
        </>
    );
}

export default function MessagesPage() {
    const { address } = useWallet();
    const [friends, setFriends] = useState<string[]>([]);
    const [selectedFriend, setSelectedFriend] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");

    const { emit, on } = useWebSocket();

    // Load friends
    useEffect(() => {
        const fetchFriends = async () => {
            if (address) {
                const f = await MockStorage.getFriends(address);
                setFriends(f);
            }
        };
        fetchFriends();
    }, [address]);

    // Fetch initial messages when friend selected
    useEffect(() => {
        const fetchMessages = async () => {
            if (address && selectedFriend) {
                const msgs = await MockStorage.getMessages(address, selectedFriend);
                const decrypted = await decryptMessages(msgs, address, selectedFriend);
                setMessages(decrypted);
            }
        };
        if (address && selectedFriend) {
            fetchMessages();
        }
    }, [address, selectedFriend]);

    // WebSocket Listener for new messages
    useEffect(() => {
        const unsubscribe = on('new_message', async (data: any) => {
            // Check if this message is for us or from us (if opened in another tab)
            // data structure expected: { sender, receiver, content, timestamp }
            if (!address || !selectedFriend) return;

            // Only update if it belongs to current conversation
            const isRelevant = (data.sender === selectedFriend && data.receiver === address) ||
                (data.sender === address && data.receiver === selectedFriend);

            if (isRelevant) {
                // Decrypt single message
                const decryptedMsgs = await decryptMessages([{
                    sender: data.sender,
                    content: data.content,
                    timestamp: data.timestamp
                }], address, selectedFriend);

                if (decryptedMsgs.length > 0) {
                    setMessages(prev => {
                        // Avoid duplicates if we optimistically added it
                        const exists = prev.some(m => m.timestamp === decryptedMsgs[0].timestamp && m.text === decryptedMsgs[0].text);
                        if (exists) return prev;
                        return [...prev, decryptedMsgs[0]];
                    });
                }
            }
        });
        return unsubscribe;
    }, [address, selectedFriend, on]);

    // Helper to decrypt batch
    const decryptMessages = async (rawMsgs: any[], myAddress: string, friendAddress: string) => {
        // Get my private key
        const privJWKStr = localStorage.getItem(`enc_priv_${myAddress}`);
        // Get friend public key
        const friendPubJWK = await MockStorage.getPublicKey(friendAddress);

        let sharedKey: CryptoKey | null = null;
        if (privJWKStr && friendPubJWK) {
            try {
                const privKey = await EncryptionUtils.importPrivateKey(JSON.parse(privJWKStr));
                const pubKey = await EncryptionUtils.importPublicKey(friendPubJWK);
                sharedKey = await EncryptionUtils.deriveSharedKey(privKey, pubKey);
            } catch (e) { console.error("Key derivation failed", e); }
        }

        const decryptedMsgs = await Promise.all(rawMsgs.map(async (m: any) => {
            let text = m.content;
            // Attempt decryption if encryptedJSON
            try {
                if (text.startsWith("{") && sharedKey) {
                    const parsed = JSON.parse(text);
                    if (parsed.iv && parsed.ciphertext) {
                        text = await EncryptionUtils.decryptMessage(sharedKey, parsed.iv, parsed.ciphertext);
                    }
                }
            } catch (e) { /* ignore, maybe plaintext */ }

            return {
                sender: m.sender,
                text: text,
                timestamp: m.timestamp
            };
        }));
        return decryptedMsgs;
    };

    const handleSendMessage = async () => {
        if (!selectedFriend || !newMessage || !address) return;

        let contentToSend = newMessage;

        // Encrypt
        try {
            const privJWKStr = localStorage.getItem(`enc_priv_${address}`);
            const friendPubJWK = await MockStorage.getPublicKey(selectedFriend);

            if (privJWKStr && friendPubJWK) {
                const privKey = await EncryptionUtils.importPrivateKey(JSON.parse(privJWKStr));
                const pubKey = await EncryptionUtils.importPublicKey(friendPubJWK);
                const sharedKey = await EncryptionUtils.deriveSharedKey(privKey, pubKey);

                const encrypted = await EncryptionUtils.encryptMessage(sharedKey, newMessage);
                contentToSend = JSON.stringify(encrypted);
            } else {
                console.warn("Keys missing, sending plaintext");
            }
        } catch (e) {
            console.error("Encryption failed:", e);
        }

        const timestamp = Date.now();

        await MockStorage.sendMessage(address, selectedFriend, contentToSend);
        setNewMessage("");

        // Broadcast to WebSocket for real-time update to recipient
        emit('new_message', {
            sender: address,
            receiver: selectedFriend,
            content: contentToSend, // Send encrypted content
            timestamp: timestamp
        });

        // Optimistic update
        setMessages(prev => [...prev, {
            sender: address,
            text: newMessage, // Show plaintext locally
            timestamp: timestamp
        }]);
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[80vh]">
            {/* Friends List */}
            <Card className="col-span-1">
                <CardHeader>
                    <CardTitle>Conversations</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <ScrollArea className="h-[60vh] px-4">
                        {friends.length === 0 ? <p className="text-sm text-muted-foreground p-4">Add friends to start chatting.</p> : null}
                        {friends.map(friend => (
                            <FriendItem
                                key={friend}
                                address={friend}
                                isSelected={selectedFriend === friend}
                                onClick={() => setSelectedFriend(friend)}
                            />
                        ))}
                    </ScrollArea>
                </CardContent>
            </Card>

            {/* Chat Area */}
            <Card className="col-span-1 md:col-span-2 flex flex-col">
                <CardHeader className="border-b">
                    <CardTitle className="flex items-center gap-2">
                        {selectedFriend ? (
                            <ChatHeader address={selectedFriend} />
                        ) : (
                            "Select a friend to chat"
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 p-4 overflow-hidden">
                    {selectedFriend ? (
                        <ScrollArea className="h-full pr-4">
                            <div className="space-y-4">
                                {messages.map((m, i) => (
                                    <div key={i} className={`flex ${m.sender === address ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[80%] p-3 rounded-lg ${m.sender === address
                                            ? 'bg-primary text-primary-foreground rounded-br-none'
                                            : 'bg-muted rounded-bl-none'
                                            }`}>
                                            <p className="text-sm">{m.text}</p>
                                            <p className="text-[10px] opacity-70 mt-1">
                                                {new Date(m.timestamp).toLocaleTimeString()}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                            <p>Select a conversation to start messaging</p>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="p-4 border-t gap-2">
                    <Input
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        disabled={!selectedFriend}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <Button size="icon" onClick={handleSendMessage} disabled={!selectedFriend || !newMessage}>
                        <Send className="h-4 w-4" />
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
