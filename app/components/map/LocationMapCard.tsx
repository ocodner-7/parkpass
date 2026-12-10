"use client";

import dynamic from "next/dynamic";

import { Card } from "../ui/Card";
import { usePostcodeLocation } from "@/hooks/queries/usePostcodeLocation";

const MapSkeleton = () => (
  <div className="h-48 animate-pulse rounded-xl bg-surface-elevated lg:h-auto lg:min-h-32 lg:flex-1" />
);

// Leaflet reads `window` on import, so it can't render on the server
const ParkingMap = dynamic(() => import("./ParkingMap"), {
  ssr: false,
  loading: MapSkeleton,
});

type Props = {
  postcode: string;
  addressLine1: string;
  className?: string;
};

export function LocationMapCard({ postcode, addressLine1, className = "" }: Props) {
  const { data, isPending, isError } = usePostcodeLocation(postcode);

  // The map is a nice-to-have, so if the lookup fails the card just doesn't show
  if (isError) return null;

  return (
    <Card aria-labelledby="map-heading" className={`flex flex-col p-5 ${className}`}>
      <h2 id="map-heading" className="text-base font-semibold text-content-primary">
        Your address
      </h2>
      <p className="mb-4 mt-1 text-sm text-content-secondary">
        {addressLine1}, {postcode}
      </p>
      {isPending || !data ? (
        <MapSkeleton />
      ) : (
        <ParkingMap
          latitude={data.latitude}
          longitude={data.longitude}
          label={`Map showing ${addressLine1}, ${postcode}`}
        />
      )}
    </Card>
  );
}