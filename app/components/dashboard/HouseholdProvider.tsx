"use client";
import { useSyncActiveLocation } from "@/hooks/utils/useSyncActiveLocation";
import { supabase } from "@/lib/supabase";
import { useHouseholdStore } from "@/store/householdStore";
import { useLocationStore } from "@/store/locationStore";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Wraps the dashboard. On load it works out who's signed in and which
// household they're in, then fills the stores the rest of the app reads.
// TODO: this is a few raw reads in an effect. Would be tidier as one
// useQuery, so the user gets fetched once and cached.
export const HouseholdProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  // Keeps the stored location from going stale (e.g. after the address
  // gets added or removed)
  useSyncActiveLocation();

  // The stores are persisted, so screens render straight away on refresh.
  // They're only a cache though. Supabase is what we trust.
  const { setHousehold } = useHouseholdStore();
  const { setActiveLocation, activeLocation } = useLocationStore();
  const router = useRouter();

  useEffect(() => {
    const fetchHousehold = async () => {
      // Who's signed in? Have to ask Supabase. The stores can't tell us,
      // they belong to the browser, not the user.
      const { data: { user }, } = await supabase.auth.getUser();

      if (!user) return;

      // Which household are they in?
      const { data: membership } = await supabase
        .from("household_members")
        .select("household_id")
        .eq("user_id", user.id)
        .maybeSingle();

      // Nothing yet means a brand new user, so off to onboarding
      if (!membership) {
        router.replace("/onboarding");
        return;
      }

      // Plain Supabase reads here, not GraphQL. Every GraphQL hook needs
      // the household id, and this is where we get it from.
      const { data: household } = await supabase
        .from("households")
        .select("*")
        .eq("id", membership.household_id)
        .single();

      // One address per household, so the default one is the only one
      const { data: locations } = await supabase
        .from("locations")
        .select("*")
        .eq("household_id", membership.household_id)
        .eq("is_default", true)
        .maybeSingle();

      // Seed the active location now, alongside the household, so it's in the
      // store straight away without waiting for useSyncActiveLocation's query.
      // Only if nothing's stored already, so we don't overwrite what's there.
      if (locations && !activeLocation) {
        setActiveLocation({
          id: locations.id,
          nickname: locations.nickname ?? null,
          addressLine1: locations.address_line_1,
          addressLine2: locations.address_line_2 ?? null,
          city: locations.city,
          postcode: locations.postcode,
          councilId: locations.council_id,
          householdId: locations.household_id,
          isDefault: locations.is_default,
          activePassCount: 0,
        });
      }

      // Refresh the store with what the database says
      if (household) {
        setHousehold({
          id: household.id,
          name: household.name,
          members: household.members,
          hoursBalance: household.hours_balance,
          monthlyQuota: household.monthly_quota,
          quotaUsedThisMonth: household.quota_used_this_month,
        });
      }
    };

    fetchHousehold();
    // activeLocation is a dependency, so this also runs when it changes
  }, [activeLocation, setActiveLocation, setHousehold, router]);

  return <>{children}</>;
};