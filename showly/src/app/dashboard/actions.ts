"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { getDb } from "@/lib/supabase";

export async function createProfile() {
  const { userId } = auth();
  if (!userId) throw new Error("Unauthorized");

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const email = user.primaryEmailAddress?.emailAddress ?? "";
  const fullName = user.fullName;

  const supabase = getDb();
  const { error } = await supabase.from("profiles").upsert(
    { id: userId, email, full_name: fullName },
    { onConflict: "id" }
  );

  if (error) throw new Error("Failed to create profile");
}

export async function sendText(
  _prevState: { error?: string; success?: boolean } | null,
  formData: FormData,
) {
  const { userId } = auth();
  if (!userId) {
    return { error: "Unauthorized" };
  }

  const textContent = formData.get("textContent") as string;
  const targetNumber = formData.get("targetNumber") as string;

  if (!textContent || !targetNumber) {
    return { error: "Text content and target number are required" };
  }

  const supabase = getDb();
  const { error } = await supabase.from("calendars").insert({
    user_id: userId,
    name: textContent,
    text_content: textContent,
    target_number: targetNumber,
  });

  if (error) {
    return { error: "Failed to save" };
  }

  return { success: true };
}
