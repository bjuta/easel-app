import { useEffect, useState, useCallback } from "react";
import { easelClient } from "@/lib/easel-api";
import { supabase } from "@/lib/supabase";

export interface Profile {
  id: string;
  full_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);

    const currentUser = await easelClient.getCurrentUser();
    const userId = currentUser?.id;

    if (!userId) {
      setProfile(null);
      setLoading(false);
      return;
    }

    const { data: profileData } = await easelClient.list<Profile>(
      "profiles",
      { eq: { id: userId }, limit: 1 }
    );

    setProfile(profileData[0] || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProfile();

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setProfile(null);
        setLoading(false);
      }
      if (event === "SIGNED_IN") {
        fetchProfile();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  async function updateProfile(updates: Partial<Profile>) {
    const currentUser = await easelClient.getCurrentUser();
    const userId = currentUser?.id;
    if (!userId) return { error: "Not authenticated" };

    // Check if profile exists
    const { data: existingData } = await easelClient.list<{ id: string }>(
      "profiles",
      { eq: { id: userId }, limit: 1 }
    );

    let result;
    if (existingData[0]) {
      result = await easelClient.update<Profile>("profiles", userId, {
        ...updates,
        updated_at: new Date().toISOString(),
      });
    } else {
      result = await easelClient.create<Profile>("profiles", {
        id: userId,
        ...updates,
        updated_at: new Date().toISOString(),
      });
    }

    if (result.data) {
      setProfile(result.data);
    }

    return { error: result.error };
  }

  async function uploadAvatar(file: File): Promise<{ url: string | null; error: string | null }> {
    const currentUser = await easelClient.getCurrentUser();
    const userId = currentUser?.id;
    if (!userId) return { url: null, error: "Not authenticated" };

    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${userId}/${Date.now()}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (uploadErr) {
      return { url: null, error: uploadErr.message };
    }

    const { data: publicUrlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(path);

    const url = publicUrlData?.publicUrl || null;

    if (url) {
      await updateProfile({ avatar_url: url } as Partial<Profile>);
    }

    return { url, error: null };
  }

  return {
    profile,
    loading,
    error,
    refresh: fetchProfile,
    updateProfile,
    uploadAvatar,
  };
}