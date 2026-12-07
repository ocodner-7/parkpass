"use client";
import { useEffect } from "react";
import { useLocations } from "@/hooks/queries/useLocations";
import { useHouseholdStore } from "@/store/householdStore";
import { useLocationStore } from "@/store/locationStore";

export const useSyncActiveLocation = () => {
  const { household } = useHouseholdStore();
  const { data, isLoading } = useLocations(household?.id ?? "");
  const { activeLocation, setActiveLocation } = useLocationStore();

  const address = data?.locations?.[0] ?? null;

  useEffect(() => {
    if (!household || isLoading) return;
    if ((address?.id ?? null) !== (activeLocation?.id ?? null)) {
      setActiveLocation(address);
    }
  }, [household, isLoading, address, activeLocation, setActiveLocation]);
};