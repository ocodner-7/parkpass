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

// A real user with no household, so signing in lands on /onboarding.
// Created and deleted per test so nothing is left behind in the dev project.
function getAdminClient() {
  const url = process.env.TEST_SUPABASE_URL;
  const serviceKey = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Needs TEST_SUPABASE_URL and TEST_SUPABASE_SERVICE_ROLE_KEY in .env.test",
    );
  }

  if (url.includes(PRD_PROJECT_REF)) {
    throw new Error("Refusing to run: TEST_SUPABASE_URL points at production");
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function createUserWithoutHousehold() {
  const admin = getAdminClient();
  const email = `pw-onboarding-${Date.now()}@example.com`;
  const password = `Pw-${crypto.randomUUID()}`;

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: "Playwright", last_name: "Onboarding" },
  });

  if (error || !data.user) throw error ?? new Error("Could not create user");
  return { id: data.user.id, email, password };
}

export async function deleteTestUser(userId: string) {
  const admin = getAdminClient();

  // The sign-up trigger creates a profile row, so remove it first in case
  // the foreign key doesn't cascade
  await admin.from("profiles").delete().eq("id", userId);

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;
}