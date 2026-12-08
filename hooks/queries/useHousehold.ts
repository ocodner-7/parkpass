import { gqlClient } from "@/lib/graphql-client";
import { HouseholdResponse } from "@/types/graphql";
import { useQuery } from "@tanstack/react-query";
import { gql } from "graphql-tag";

// Ask for exactly the fields the screens need, nothing more. That's the
// main reason I went with GraphQL over a REST endpoint.
const GET_HOUSEHOLD = gql`
  query Household($householdId: ID!) {
    household(householdId: $householdId) {
      id
      name
      members {
        id
        firstName
        lastName
        email
        role
      }
      monthlyQuota
      quotaUsedThisMonth
      hoursBalance
    }
  }
`;

// graphql-request just sends the query. TanStack Query does the rest:
// caching, loading and error state, refetching. The id is in the key, so
// each household is cached separately, and after a write we call
// invalidateQueries(["household"]) to refresh it.
// TODO: add `enabled: !!householdId` like the other hooks, so this doesn't
// fire before the household id is known.
export const useHousehold = (householdId: string) => {
  return useQuery<HouseholdResponse>({
    queryKey: ["household", householdId],
    queryFn: () =>
      gqlClient.request<HouseholdResponse>(GET_HOUSEHOLD, { householdId }),
  });
};