"use client";

import { CreatePost } from "@/components/social/CreatePost";
import { Feed } from "@/components/social/Feed";

export default function Home() {
  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold">Your Feed</h1>
      <CreatePost />
      <Feed />
    </div>
  );
}
