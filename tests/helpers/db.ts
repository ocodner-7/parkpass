import { createClient } from "@supabase/supabase-js";

// Use the prd ref explicitly to ensure this function never runs against prd
const PRD_PROJECT_REF = "hfgcyulokgrpdbdzzvgu";

export async function resetTestHours(hours = 10) {
  const url = process.env.TEST_SUPABASE_URL;
  const serviceKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.TEST_USER_EMAIL;

  if (!url || !serviceKey || !email) {
    throw new Error(
      "resetTestHours needs TEST_SUPABASE_URL, TEST_SUPABASE_SERVICE_ROLE_KEY and TEST_USER_EMAIL in .env.test",
    );
  }

  if (url.includes(PRD_PROJECT_REF)) {
    throw new Error("Refusing to reset hours: TEST_SUPABASE_URL points at production");
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Find the test user by email
  const { data: usersData, error: usersError } = await admin.auth.admin.listUsers({
    perPage: 1000,
  });

  if (usersError) throw usersError;

  const user = usersData.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase(),
  );

  if (!user) throw new Error(`Test user ${email} not found`);

  // Find their household 
  const { data: memberships, error: membersError } = await admin
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id);

  if (membersError) throw membersError;

  const householdIds = (memberships ?? []).map((m) => m.household_id);
  if (householdIds.length === 0) throw new Error("Test user has no household");

  // Reset
  const { error: updateError } = await admin
    .from("households")
    .update({ hours_balance: hours, quota_used_this_month: 0 })
    .in("id", householdIds);

  if (updateError) throw updateError;
}