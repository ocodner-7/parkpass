"use client";
import { useHousehold } from "@/hooks/queries/useHousehold";
import { useHouseholdStore } from "@/store/householdStore";
import { useUser } from "@/hooks/utils/useUser";

// Who is in my household, and am I its owner?
export const useHouseholdRole = () => {
  const { household } = useHouseholdStore();
  const { data, isLoading } = useHousehold(household?.id ?? "");
  const { user, isLoading: isUserLoading } = useUser();

  const members = data?.household?.members ?? [];
  const isOwner = members.find((m) => m.id === user?.id)?.role === "OWNER";
  const others = members.filter((m) => m.id !== user?.id);

  return { members, others, isOwner, userId: user?.id, isLoading: isLoading || isUserLoading };
};