// User preferences for content moderation
export interface UserPreferences {
    showSensitiveContent: boolean;
    showAbusiveContent: boolean;
}

const PREFERENCES_KEY = 'social-dapp-preferences';

const DEFAULT_PREFERENCES: UserPreferences = {
    showSensitiveContent: false, // Blur by default
    showAbusiveContent: false,   // Block by default
};

export class PreferencesStorage {
    static getPreferences(): UserPreferences {
        if (typeof window === 'undefined') return DEFAULT_PREFERENCES;

        const stored = localStorage.getItem(PREFERENCES_KEY);
        if (!stored) return DEFAULT_PREFERENCES;

        try {
            return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
        } catch {
            return DEFAULT_PREFERENCES;
        }
    }

    static setPreferences(prefs: Partial<UserPreferences>): void {
        if (typeof window === 'undefined') return;

        const current = this.getPreferences();
        const updated = { ...current, ...prefs };
        localStorage.setItem(PREFERENCES_KEY, JSON.stringify(updated));
    }

    static resetPreferences(): void {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(PREFERENCES_KEY);
    }
}
