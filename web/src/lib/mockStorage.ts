export class MockStorage {
    static async uploadContent(content: string, label: string = "Safe"): Promise<string> {
        // Pseudo-random hash
        const hash = "0x" + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);

        await fetch('/api/storage', {
            method: 'POST',
            body: JSON.stringify({
                action: 'uploadPost',
                payload: { hash, content, label }
            })
        });

        return hash;
    }

    static async getContent(hash: string): Promise<{ content: string, label: string } | null> {
        const res = await fetch(`/api/storage?type=posts&hash=${hash}`);
        const data = await res.json();
        return data;
    }

    // Friends System
    static async getFriends(user: string): Promise<string[]> {
        const res = await fetch(`/api/storage?type=friends&user=${user}`);
        return await res.json();
    }

    static async getFriendRequests(user: string): Promise<string[]> {
        const res = await fetch(`/api/storage?type=requests&user=${user}`);
        return await res.json();
    }

    static async sendFriendRequest(from: string, to: string) {
        await fetch('/api/storage', {
            method: 'POST',
            body: JSON.stringify({
                action: 'sendFriendRequest',
                payload: { from, to }
            })
        });
    }

    static async acceptFriendRequest(user: string, from: string) {
        await fetch('/api/storage', {
            method: 'POST',
            body: JSON.stringify({
                action: 'acceptFriendRequest',
                payload: { user, from }
            })
        });
    }

    static async rejectFriendRequest(user: string, from: string) {
        await fetch('/api/storage', {
            method: 'POST',
            body: JSON.stringify({
                action: 'rejectFriendRequest',
                payload: { user, from }
            })
        });
    }

    // Messaging
    static async getMessages(user1: string, user2: string) {
        try {
            const res = await fetch(`/api/storage?type=messages&user1=${user1}&user2=${user2}`);
            if (!res.ok) return [];
            return await res.json();
        } catch (e) {
            console.error("Failed to fetch messages:", e);
            return [];
        }
    }

    static async sendMessage(sender: string, receiver: string, content: string) {
        await fetch('/api/storage', {
            method: 'POST',
            body: JSON.stringify({
                action: 'sendMessage',
                payload: { sender, receiver, content }
            })
        });
    }

    // E2EE
    static async registerPublicKey(user: string, publicKey: JsonWebKey) {
        await fetch('/api/storage', {
            method: 'POST',
            body: JSON.stringify({
                action: 'registerPublicKey',
                payload: { user, publicKey }
            })
        });
    }

    static async getPublicKey(user: string): Promise<JsonWebKey | null> {
        const res = await fetch(`/api/storage?type=publicKey&user=${user}`);
        return await res.json();
    }
}
