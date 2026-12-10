"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, TileLayer } from "react-leaflet";

type Props = {
  latitude: number;
  longitude: number;
  label: string;
};

// Same value as --color-accent. Leaflet draws SVG attributes, so a CSS variable isn't reliable here.
const MARKER_COLOUR = "#7fa9ec";
const SURFACE_COLOUR = "#161a21"; // --color-surface-secondary

export default function ParkingMap({ latitude, longitude, label }: Props) {
  const position: [number, number] = [latitude, longitude];

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        role="group"
        aria-label={label}
        className="relative isolate h-48 overflow-hidden rounded-xl lg:h-auto lg:min-h-32 lg:flex-1"
      >
        <div className="absolute inset-0">
          <MapContainer
            center={position}
            zoom={15}
            zoomControl={true}
            dragging={false}
            scrollWheelZoom={false}
            doubleClickZoom={true}
            touchZoom={false}
            keyboard={false}
            attributionControl={false}
            className="h-full w-full bg-surface-elevated"
          >
            <TileLayer
              url={`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${process.env.NEXT_PUBLIC_CARTO_KEY}`}
            />
            <CircleMarker
              center={position}
              radius={26}
              pathOptions={{
                stroke: false,
                fillColor: MARKER_COLOUR,
                fillOpacity: 0.18,
              }}
            />
            <CircleMarker
              center={position}
              radius={9}
              pathOptions={{
                color: SURFACE_COLOUR,
                weight: 3,
                fillColor: MARKER_COLOUR,
                fillOpacity: 1,
              }}
            />
          </MapContainer>
        </div>
      </div>
      <p className="absolute bottom-1.5 right-1.5 z-10 rounded-md bg-white/85 px-1.5 py-0.5 text-[10px] text-neutral-700">
        ©{" "}
        <a href="https://www.openstreetmap.org/copyright" className="underline">
          OpenStreetMap
        </a>{" "}
        contributors ©{" "}
        <a href="https://carto.com/attributions" className="underline">
          CARTO
        </a>
      </p>
    </div>
  );
}
