export type ModerationLabel = "Safe" | "Sensitive" | "Abusive";

export class MockAI {
    static async moderate(text: string): Promise<ModerationLabel> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 800));

        const lower = text.toLowerCase();

        if (lower.includes("hate") || lower.includes("abusive") || lower.includes("kill") || lower.includes("stupid") || lower.includes("idiot")) {
            return "Abusive"; // Block these
        }

        if (lower.includes("damn") || lower.includes("heck") || lower.includes("bad")) {
            return "Sensitive"; // Warn these
        }

        return "Safe";
    }
}
