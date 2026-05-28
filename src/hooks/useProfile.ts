import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/easel-api/http";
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

type MePayload = {
  userId: string;
  email: string | null;
};

function profileFromMe(me: MePayload): Profile {
  const now = new Date().toISOString();
  const emailName = me.email?.split("@")[0] || null;
  return {
    id: me.userId,
    full_name: emailName,
    display_name: emailName,
    avatar_url: null,
    bio: null,
    phone: null,
    created_at: now,
    updated_at: now,
  };
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await apiFetch<{ data: MePayload | null }>("/v1/me");
      setProfile(result.data ? profileFromMe(result.data) : null);
    } catch (err) {
      setProfile(null);
      setError(err instanceof Error ? err.message : "Could not load profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setProfile(null);
        setLoading(false);
      }
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        fetchProfile();
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  async function updateProfile(_updates: Partial<Profile>) {
    return {
      error:
        "Profile persistence is unavailable until a dedicated Easel API profile endpoint is ready.",
    };
  }

  async function uploadAvatar(_file: File): Promise<{ url: string | null; error: string | null }> {
    return {
      url: null,
      error:
        "Avatar uploads are unavailable until a dedicated Easel API profile endpoint is ready.",
    };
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
