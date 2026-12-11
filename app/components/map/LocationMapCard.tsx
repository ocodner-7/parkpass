"use client";

import dynamic from "next/dynamic";
import { MapPinOff } from "lucide-react";

import { Card } from "../ui/Card";
import { usePostcodeLocation } from "@/hooks/queries/usePostcodeLocation";

// The same sizing as the real map, so the card never changes height
const MAP_SIZE = "h-48 lg:h-auto lg:min-h-32 lg:flex-1";

const MapSkeleton = () => (
  <div className={`animate-pulse rounded-xl bg-surface-elevated ${MAP_SIZE}`} />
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

export function LocationMapCard({
  postcode,
  addressLine1,
  className = "",
}: Props) {
  const { data, isPending, isError, refetch } = usePostcodeLocation(postcode);

  return (
    <Card
      aria-labelledby="map-heading"
      className={`flex flex-col p-5 ${className}`}
    >
      <div className="mb-3 flex items-baseline gap-2">
        <h2
          id="map-heading"
          className="shrink-0 text-base font-semibold text-content-primary"
        >
          Your address
        </h2>
        <p
          title={`${addressLine1}, ${postcode}`}
          className="min-w-0 truncate text-sm text-content-secondary"
        >
          {addressLine1}, {postcode}
        </p>
      </div>

      {isError ? (
        <div
          role="status"
          className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-default bg-surface-elevated p-4 text-center ${MAP_SIZE}`}
        >
          <MapPinOff className="size-6 text-content-muted" aria-hidden />
          <p className="text-sm text-content-secondary">
            We couldn&apos;t load the map for {postcode}.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="text-sm font-medium text-accent hover:text-accent-hover"
          >
            Try again
          </button>
        </div>
      ) : isPending || !data ? (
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
