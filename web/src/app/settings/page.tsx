"use client";

import { useState, useEffect } from "react";
import { PreferencesStorage } from "@/lib/preferences";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Shield, Eye, EyeOff, AlertTriangle } from "lucide-react";

export default function SettingsPage() {
    const [showSensitive, setShowSensitive] = useState(false);
    const [showAbusive, setShowAbusive] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const prefs = PreferencesStorage.getPreferences();
        setShowSensitive(prefs.showSensitiveContent);
        setShowAbusive(prefs.showAbusiveContent);
    }, []);

    const handleSave = () => {
        PreferencesStorage.setPreferences({
            showSensitiveContent: showSensitive,
            showAbusiveContent: showAbusive,
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const handleReset = () => {
        PreferencesStorage.resetPreferences();
        setShowSensitive(false);
        setShowAbusive(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    return (
        <div className="space-y-6 max-w-2xl">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">Manage your content moderation preferences.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5" />
                        AI Content Moderation
                    </CardTitle>
                    <CardDescription>
                        Control how AI-moderated content is displayed in your feed.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Sensitive Content */}
                    <div className="flex items-start justify-between space-x-4">
                        <div className="flex-1 space-y-1">
                            <Label className="text-base font-medium flex items-center gap-2">
                                <Eye className="h-4 w-4" />
                                Sensitive Content
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                Content flagged as potentially sensitive (e.g., profanity, controversial topics).
                                By default, this content is blurred.
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant={showSensitive ? "default" : "outline"}
                                size="sm"
                                onClick={() => setShowSensitive(!showSensitive)}
                            >
                                {showSensitive ? "Always Show" : "Blur"}
                            </Button>
                        </div>
                    </div>

                    <Separator />

                    {/* Abusive Content */}
                    <div className="flex items-start justify-between space-x-4">
                        <div className="flex-1 space-y-1">
                            <Label className="text-base font-medium flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-destructive" />
                                Abusive Content
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                Content flagged as abusive, hateful, or harmful. By default, this content is blocked
                                from being posted.
                            </p>
                            <p className="text-xs text-muted-foreground italic">
                                Note: This setting only affects viewing. Posting abusive content is always blocked.
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                variant={showAbusive ? "destructive" : "outline"}
                                size="sm"
                                onClick={() => setShowAbusive(!showAbusive)}
                            >
                                {showAbusive ? "Show" : "Hide"}
                            </Button>
                        </div>
                    </div>

                    <Separator />

                    {/* Save Buttons */}
                    <div className="flex items-center gap-3 pt-4">
                        <Button onClick={handleSave}>
                            {saved ? "✓ Saved!" : "Save Preferences"}
                        </Button>
                        <Button variant="outline" onClick={handleReset}>
                            Reset to Default
                        </Button>
                    </div>

                    {/* Info Box */}
                    <div className="rounded-lg bg-muted p-4 text-sm">
                        <p className="font-medium mb-2">How AI Moderation Works:</p>
                        <ul className="space-y-1 text-muted-foreground">
                            <li>• <strong>Safe:</strong> Content passes all checks and displays normally</li>
                            <li>• <strong>Sensitive:</strong> Content may contain profanity or controversial topics</li>
                            <li>• <strong>Abusive:</strong> Content contains hate speech, threats, or harmful language</li>
                        </ul>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
