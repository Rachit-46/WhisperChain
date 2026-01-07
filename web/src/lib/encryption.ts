export class EncryptionUtils {
    // Generate a new ECDH Key Pair (P-256)
    static async generateKeyPair(): Promise<CryptoKeyPair> {
        return window.crypto.subtle.generateKey(
            {
                name: "ECDH",
                namedCurve: "P-256",
            },
            true, // extractable
            ["deriveKey", "deriveBits"]
        );
    }

    // Export Key to JWK (JSON Web Key) for storage/transport
    static async exportKey(key: CryptoKey): Promise<JsonWebKey> {
        return window.crypto.subtle.exportKey("jwk", key);
    }

    // Import Key from JWK
    static async importPublicKey(jwk: JsonWebKey): Promise<CryptoKey> {
        return window.crypto.subtle.importKey(
            "jwk",
            jwk,
            {
                name: "ECDH",
                namedCurve: "P-256",
            },
            true,
            [] // Public keys don't strictly need usages for import, but deriveKey is implicit? No, must specify.
        );
    }

    static async importPrivateKey(jwk: JsonWebKey): Promise<CryptoKey> {
        return window.crypto.subtle.importKey(
            "jwk",
            jwk,
            {
                name: "ECDH",
                namedCurve: "P-256",
            },
            true,
            ["deriveKey", "deriveBits"]
        );
    }

    // Derive Shared Secret (AES-GCM Key)
    static async deriveSharedKey(
        privateKey: CryptoKey,
        publicKey: CryptoKey
    ): Promise<CryptoKey> {
        return window.crypto.subtle.deriveKey(
            {
                name: "ECDH",
                public: publicKey,
            },
            privateKey,
            {
                name: "AES-GCM",
                length: 256,
            },
            true,
            ["encrypt", "decrypt"]
        );
    }

    // Encrypt Message
    static async encryptMessage(
        sharedKey: CryptoKey,
        text: string
    ): Promise<{ iv: string; ciphertext: string }> {
        const encoder = new TextEncoder();
        const data = encoder.encode(text);
        const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for AES-GCM

        const encryptedBuffer = await window.crypto.subtle.encrypt(
            {
                name: "AES-GCM",
                iv: iv,
            },
            sharedKey,
            data
        );

        return {
            iv: EncryptionUtils.arrayBufferToBase64(iv.buffer as ArrayBuffer),
            ciphertext: EncryptionUtils.arrayBufferToBase64(encryptedBuffer),
        };
    }

    // Decrypt Message
    static async decryptMessage(
        sharedKey: CryptoKey,
        ivBase64: string,
        ciphertextBase64: string
    ): Promise<string> {
        try {
            const iv = EncryptionUtils.base64ToArrayBuffer(ivBase64);
            const data = EncryptionUtils.base64ToArrayBuffer(ciphertextBase64);

            const decryptedBuffer = await window.crypto.subtle.decrypt(
                {
                    name: "AES-GCM",
                    iv: new Uint8Array(iv),
                },
                sharedKey,
                data
            );

            const decoder = new TextDecoder();
            return decoder.decode(decryptedBuffer);
        } catch (e) {
            console.error("Decryption failed:", e);
            return "[Decryption Error]";
        }
    }

    // Helpers
    static arrayBufferToBase64(buffer: ArrayBuffer): string {
        let binary = "";
        const bytes = new Uint8Array(buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    }

    static base64ToArrayBuffer(base64: string): ArrayBuffer {
        const binary_string = window.atob(base64);
        const len = binary_string.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binary_string.charCodeAt(i);
        }
        return bytes.buffer;
    }
}
