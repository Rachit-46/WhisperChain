
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'src', 'lib', 'db.json');

// Ensure DB exists
if (!fs.existsSync(DB_PATH)) {
    const initialData = {
        posts: {},
        friends: {}, // { "userAddress": ["friendAddress"] }
        requests: {}, // { "toAddress": ["fromAddress"] }
        messages: [] // { sender, receiver, content, timestamp, read }
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
}

function getDB() {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
}

function saveDB(data: any) {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const db = getDB();

    if (type === 'posts') {
        const hash = searchParams.get('hash');
        if (hash) return NextResponse.json(db.posts[hash] || null);
        return NextResponse.json(db.posts);
    }

    if (type === 'friends') {
        const user = searchParams.get('user');
        if (user) return NextResponse.json(db.friends[user.toLowerCase()] || []);
        return NextResponse.json(db.friends);
    }

    if (type === 'requests') {
        const user = searchParams.get('user');
        if (user) return NextResponse.json(db.requests[user.toLowerCase()] || []);
        return NextResponse.json(db.requests);
    }

    if (type === 'messages') {
        const user1 = searchParams.get('user1')?.toLowerCase();
        const user2 = searchParams.get('user2')?.toLowerCase();

        if (user1 && user2) {
            // Get conversation between two users
            const messages = Array.isArray(db.messages) ? db.messages : [];
            const conversation = messages.filter((m: any) =>
                (m.sender.toLowerCase() === user1 && m.receiver.toLowerCase() === user2) ||
                (m.sender.toLowerCase() === user2 && m.receiver.toLowerCase() === user1)
            ).sort((a: any, b: any) => a.timestamp - b.timestamp);
            return NextResponse.json(conversation);
        }
        return NextResponse.json(db.messages);
    }

    if (type === 'publicKey') {
        const user = searchParams.get('user')?.toLowerCase();
        if (user && db.publicKeys) {
            return NextResponse.json(db.publicKeys[user] || null);
        }
        return NextResponse.json(null);
    }

    return NextResponse.json(db);
}

export async function POST(request: Request) {
    const body = await request.json();
    const { action, payload } = body;
    const db = getDB();

    if (action === 'uploadPost') {
        const { hash, content, label } = payload;
        db.posts[hash] = { content, label, timestamp: Date.now() };
    }

    if (action === 'sendFriendRequest') {
        const { from, to } = payload;
        const fromL = from.toLowerCase();
        const toL = to.toLowerCase();

        // Init arrays if needed
        if (!db.requests[toL]) db.requests[toL] = [];

        // Add if not already requested or already friends
        const isFriended = db.friends[toL]?.includes(fromL);
        const isRequested = db.requests[toL].includes(fromL);

        if (!isFriended && !isRequested) {
            db.requests[toL].push(fromL);
        }
    }

    if (action === 'acceptFriendRequest') {
        const { user, from } = payload; // user is accepting from 'from'
        const userL = user.toLowerCase();
        const fromL = from.toLowerCase();

        // Add to friends
        if (!db.friends[userL]) db.friends[userL] = [];
        if (!db.friends[fromL]) db.friends[fromL] = [];

        if (!db.friends[userL].includes(fromL)) db.friends[userL].push(fromL);
        if (!db.friends[fromL].includes(userL)) db.friends[fromL].push(userL);

        // Remove from requests
        if (db.requests[userL]) {
            db.requests[userL] = db.requests[userL].filter((r: string) => r !== fromL);
        }
    }

    if (action === 'rejectFriendRequest') {
        const { user, from } = payload;
        const userL = user.toLowerCase();
        const fromL = from.toLowerCase();

        if (db.requests[userL]) {
            db.requests[userL] = db.requests[userL].filter((r: string) => r !== fromL);
        }
    }

    if (action === 'sendMessage') {
        const { sender, receiver, content } = payload;
        if (!Array.isArray(db.messages)) db.messages = [];
        db.messages.push({
            sender,
            receiver,
            content,
            timestamp: Date.now(),
            read: false
        });
    }

    if (action === 'registerPublicKey') {
        const { user, publicKey } = payload;
        if (!db.publicKeys) db.publicKeys = {};
        db.publicKeys[user.toLowerCase()] = publicKey;
    }

    saveDB(db);
    return NextResponse.json({ success: true });
}
