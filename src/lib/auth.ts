import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { StaffProfile } from "@/types/pos";

export interface AuthenticatedStaff {
  userId: string;
  email: string;
  profile: StaffProfile;
}

export async function getAuthenticatedStaff(): Promise<AuthenticatedStaff | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("staff_profiles")
    .select("id, nama, role, aktif, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.aktif) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: profile as StaffProfile,
  };
}

export async function requireAuthenticatedStaff(): Promise<AuthenticatedStaff> {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    redirect("/login?error=unauthorized");
  }
  return staff;
}
