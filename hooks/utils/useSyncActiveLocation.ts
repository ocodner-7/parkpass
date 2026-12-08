"use client";
import { useEffect } from "react";
import { useLocations } from "@/hooks/queries/useLocations";
import { useHouseholdStore } from "@/store/householdStore";
import { useLocationStore } from "@/store/locationStore";

// Keeps the stored active location matching what's in the database. It's
// what sends the dashboard back to its empty state when the address is
// deleted, and picks up a new one once it's added.
// The provider seeds it on first load. This keeps it in step afterwards.
export const useSyncActiveLocation = () => {
  const { household } = useHouseholdStore();
  const { data, isLoading } = useLocations(household?.id ?? "");
  const { activeLocation, setActiveLocation } = useLocationStore();

  // One address per household, so the first (only) one is the one we want
  const address = data?.locations?.[0] ?? null;

  useEffect(() => {
    if (!household || isLoading) return;
    // Only touch the store if it's actually out of step, so we don't
    // update it (and re-render) for no reason
    if ((address?.id ?? null) !== (activeLocation?.id ?? null)) {
      setActiveLocation(address);
    }
  }, [household, isLoading, address, activeLocation, setActiveLocation]);
};