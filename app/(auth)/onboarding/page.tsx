"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, Loader2, Ticket } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useQuery } from "@tanstack/react-query";
import { type Mode } from "@/types/general";
import { useHouseholdStore } from "@/store/householdStore";
import { useLocationStore } from "@/store/locationStore";

const authShell =
  "flex min-h-dvh items-center justify-center bg-surface-primary px-5 py-12";

const authCard =
  "w-full max-w-sm sm:rounded-card sm:border sm:border-border-default sm:bg-surface-secondary sm:p-8 sm:shadow-card";

const labelClass = "block text-sm font-medium text-content-secondary";

const inputClass =
  "h-11 w-full rounded-control border border-border-strong bg-surface-primary px-3.5 text-base text-content-primary placeholder:text-content-muted transition-colors focus-visible:outline-none focus:border-accent focus:ring-3 focus:ring-accent/25 aria-invalid:border-danger aria-invalid:focus:ring-danger/25 sm:text-sm";

const buttonPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent-solid px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-solid-hover disabled:cursor-not-allowed disabled:opacity-60";

const linkButton =
  "cursor-pointer text-sm font-medium text-accent transition-colors hover:text-accent-hover hover:underline";

const POLL_MS = 5000;

export default function OnboardingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("create");
  const [householdName, setHouseholdName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSwitching, setIsSwitching] = useState(false);
  const { clearHousehold } = useHouseholdStore();
  const { clearLocation } = useLocationStore();

  const { data: membership, isPending: isChecking } = useQuery({
    queryKey: ["onboarding-membership"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return { email: "", isMember: false };

      const { data } = await supabase
        .from("household_members")
        .select("household_id")
        .eq("user_id", user.id)
        .maybeSingle();

      return { email: user.email ?? "", isMember: !!data };
    },
    // Keep checking while waiting to be added; stop otherwise
    refetchInterval: mode === "join" ? POLL_MS : false,
    gcTime: 0, // don't reuse a previous user's answer
  });

  const userEmail = membership?.email ?? "";

  useEffect(() => {
    if (membership?.isMember) router.replace("/dashboard");
  }, [membership?.isMember, router]);

  if (isChecking)
    return (
      <main className={authShell}>
        <Loader2
          className="size-6 animate-spin text-content-muted"
          aria-label="Loading"
        />
      </main>
    );

  const handleCreateHousehold = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!householdName.trim()) return;
    setIsLoading(true);
    setError("");

    const { error } = await supabase.rpc("create_household", {
      household_name: householdName.trim(),
    });

    if (error) {
      setError(error.message);
      setIsLoading(false);
      return;
    }

    router.replace("/dashboard");
  };

  // Signed-in people get bounced away from /login, so sign out first. Same
  // cleanup as the avatar menu's log out, then hand the email to the login page.
  const handleSwitchAccount = async () => {
    if (isSwitching) return;
    setIsSwitching(true);
    await supabase.auth.signOut();
    clearHousehold();
    clearLocation();
    router.replace(
      userEmail ? `/login?email=${encodeURIComponent(userEmail)}` : "/login",
    );
  };

  return (
    <main className={authShell}>
      <div className={authCard}>
        <div className="mb-8">
          <div className="mb-6 flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-control bg-sign-blue text-white">
              <Ticket className="size-5" aria-hidden />
            </span>
            <span className="text-base font-semibold text-content-primary">
              ParkPass
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-content-primary">
            {mode === "create" ? "Set up your household" : "Join a household"}
          </h1>
          <p className="mt-1 text-sm text-content-secondary">
            {mode === "create"
              ? "Everyone in your household shares one pool of visitor hours. You can add members later."
              : "Your household owner can add you with the email address below."}
          </p>
        </div>

        {mode === "create" ? (
          <>
            <form onSubmit={handleCreateHousehold} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="household_name" className={labelClass}>
                  Household name
                </label>
                <input
                  id="household_name"
                  type="text"
                  required
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  placeholder="e.g. The Williams Family or Flat 4B"
                  aria-invalid={!!error || undefined}
                  aria-describedby={error ? "onboarding-error" : undefined}
                  className={inputClass}
                />
              </div>

              {error && (
                <div
                  id="onboarding-error"
                  role="alert"
                  className="flex gap-2.5 rounded-control bg-danger-subtle px-3.5 py-3 text-sm text-danger"
                >
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className={`${buttonPrimary} w-full`}
              >
                {isLoading && (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                )}
                {isLoading ? "Setting up…" : "Set up household"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-content-secondary">
              Someone in your household already set one up?{" "}
              <button
                type="button"
                onClick={() => setMode("join")}
                className={linkButton}
              >
                Join their household
              </button>
            </p>
          </>
        ) : (
          <div className="space-y-5">
            <div className="rounded-control bg-surface-primary px-4 py-3.5">
              <p className="text-sm text-content-secondary">
                Ask the household owner to add this email on their Household
                page:
              </p>
              <p className="mt-1 break-all text-base font-semibold text-content-primary">
                {userEmail}
              </p>
            </div>

            <p
              className="flex items-center gap-2 text-sm text-content-muted"
              aria-live="polite"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Waiting to be added. This page updates automatically.
            </p>

            <button
              type="button"
              onClick={() => setMode("create")}
              className={linkButton}
            >
              Set up my own household instead
            </button>
          </div>
        )}

        <div className="mt-6 border-t border-border-subtle pt-5 text-center text-sm text-content-secondary">
          {userEmail && (
            <p className="mb-1 break-all">
              Signed in as{" "}
              <span className="font-medium text-content-primary">
                {userEmail}
              </span>
            </p>
          )}
          <button
            type="button"
            onClick={handleSwitchAccount}
            disabled={isSwitching}
            className={`${linkButton} disabled:cursor-not-allowed disabled:opacity-60`}
          >
            {isSwitching ? "Signing out…" : "Sign in with a different account"}
          </button>
        </div>
      </div>
    </main>
  );
}