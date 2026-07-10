"use client";

import { useAuth } from "@clerk/nextjs";
import { createClient } from "@supabase/supabase-js";
import { useEffect } from "react";

export function ProfileTest() {
  const { getToken, userId } = useAuth();

  useEffect(() => {
    if (!userId) return;

    const run = async () => {
      const token = await getToken({ template: "supabase" });

      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        }
      );

      const { data, error } = await supabase.from("profiles").select("*");

      console.log("Profile test result:", { data, error });
    };

    run();
  }, [userId, getToken]);

  return null;
}
