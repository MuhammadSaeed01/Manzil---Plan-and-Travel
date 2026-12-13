import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { getMapTileConfig, getTrafficTileUrl } from "../config/tomtom";
import { reverseGeocode } from "../lib/reverseGeocode";
import { OptimizedRouteResult } from "../lib/routing";
import { Layers, Navigation as NavIcon } from "lucide-react";

function createNumberedIcon(num: number, isActiveDay: boolean) {
  return L.divIcon({
    className: "manzil-numbered-pin",
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${
      isActiveDay ? "linear-gradient(135deg,#14b8a6,#059669)" : "#64748b"
    };color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.28);">${num}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function ClickHandler({
  selectedDayIndex,
  setDays,
}: {
  selectedDayIndex: number;
  setDays: React.Dispatch<React.SetStateAction<any[]>>;
}) {
  useMapEvents({
    click: async (e) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      const geo = await reverseGeocode(lat, lng);

      const newPlace = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: geo.place,
        lat,
        lng,
      };

      setDays((prev: any[]) => {
        const updated = [...prev];
        if (!updated[selectedDayIndex]) {
          return [
            {
              day: "Day 1",
              date: "",
              isOpen: true,
              location: geo.city || "",
              hotel: "",
              places: [newPlace],
            },
          ];
        }

        updated[selectedDayIndex] = {
          ...updated[selectedDayIndex],
          location: updated[selectedDayIndex].location || geo.city,
          places: [...(updated[selectedDayIndex].places || []), newPlace],
        };
        return updated;
      });
    },
  });

  return null;
}

function MapViewportController({
  coords,
  days,
  selectedDayIndex,
  optimizedRoute,
}: {
  coords: { lat: number; lon: number };
  days: any[];
  selectedDayIndex: number;
  optimizedRoute?: OptimizedRouteResult | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (optimizedRoute?.polyline && optimizedRoute.polyline.length >= 2) {
      const bounds = L.latLngBounds(
        optimizedRoute.polyline.map(([lat, lng]) => L.latLng(lat, lng))
      );
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
      return;
    }

    const selectedDay = days?.[selectedDayIndex];
    const validPlaces = (selectedDay?.places || []).filter(
      (p: any) => typeof p.lat === "number" && typeof p.lng === "number"
    );
    if (validPlaces.length > 1) {
      const bounds = L.latLngBounds(
        validPlaces.map((p: any) => L.latLng(p.lat, p.lng))
      );
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    } else if (validPlaces.length === 1) {
      map.flyTo([validPlaces[0].lat, validPlaces[0].lng], 13, { duration: 1.0 });
    } else if (coords?.lat && coords?.lon) {
      map.flyTo([coords.lat, coords.lon], 11, { duration: 1.0 });
    }
  }, [coords.lat, coords.lon, days, selectedDayIndex, optimizedRoute, map]);

  return null;
}

interface MapViewProps {
  coords?: { lat: number; lon: number };
  days: any[];
  setDays: React.Dispatch<React.SetStateAction<any[]>>;
  selectedDayIndex: number;
  optimizedRoute?: OptimizedRouteResult | null;
}

export default function MapView({
  coords,
  days,
  setDays,
  selectedDayIndex,
  optimizedRoute,
}: MapViewProps) {
  const [showTraffic, setShowTraffic] = useState(false);
  const tileConfig = getMapTileConfig();
  const trafficUrl = getTrafficTileUrl();

  const safeCoords =
    coords?.lat && coords?.lon
      ? coords
      : { lat: 20.5937, lon: 78.9629 };

  const activeDayPlaces = (days?.[selectedDayIndex]?.places || []).filter(
    (p: any) => typeof p.lat === "number" && typeof p.lng === "number"
  );

  const otherDayPlaces = (days || []).flatMap((day: any, dIdx: number) =>
    dIdx === selectedDayIndex
      ? []
      : (day.places || []).filter(
          (p: any) => typeof p.lat === "number" && typeof p.lng === "number"
        )
  );

  return (
    <div className="relative h-full w-full min-h-[420px]">
      {/* Map Controls Overlay */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col gap-2">
        {trafficUrl && (
          <button
            onClick={() => setShowTraffic((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold shadow-lg border flex items-center gap-1.5 transition-colors ${
              showTraffic
                ? "bg-teal-600 text-white border-teal-700"
                : "bg-white/95 text-gray-700 border-gray-200 hover:bg-gray-50"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {showTraffic ? "Traffic On" : "Traffic"}
          </button>
        )}
      </div>

      {/* Route Summary Pill Overlay */}
      {optimizedRoute && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto z-[400] bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-teal-100 px-4 py-3 flex items-center gap-4">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center flex-shrink-0">
            <NavIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-900">
              {(optimizedRoute.totalDistanceMeters / 1000).toFixed(1)} km ·{" "}
              {Math.max(1, Math.round(optimizedRoute.totalTimeSeconds / 60))} min
            </p>
            <p className="text-[11px] text-teal-700">
              {optimizedRoute.orderedStops.length} stops ({optimizedRoute.provider.toUpperCase()})
              {optimizedRoute.distanceSavedMeters > 100 &&
                ` · Saved ${(optimizedRoute.distanceSavedMeters / 1000).toFixed(1)} km`}
            </p>
          </div>
        </div>
      )}

      <div className="absolute top-3 left-14 z-[400] bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full text-xs font-medium text-gray-700 shadow border border-gray-200 pointer-events-none hidden sm:block">
        Click anywhere on map to pin a place to Day {selectedDayIndex + 1}
      </div>

      <MapContainer
        center={[safeCoords.lat, safeCoords.lon]}
        zoom={coords?.lat ? 11 : 5}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} />

        {showTraffic && trafficUrl && (
          <TileLayer url={trafficUrl} attribution="© TomTom Traffic" opacity={0.75} zIndex={10} />
        )}

        <ClickHandler selectedDayIndex={selectedDayIndex} setDays={setDays} />

        <MapViewportController
          coords={safeCoords}
          days={days}
          selectedDayIndex={selectedDayIndex}
          optimizedRoute={optimizedRoute}
        />

        {optimizedRoute?.polyline && optimizedRoute.polyline.length >= 2 && (
          <Polyline
            positions={optimizedRoute.polyline}
            pathOptions={{ color: "#0d9488", weight: 5, opacity: 0.85 }}
          />
        )}

        {otherDayPlaces.map((p: any, idx: number) => (
          <Marker
            key={`other-${p.id}-${idx}`}
            position={[p.lat, p.lng]}
            icon={createNumberedIcon(idx + 1, false)}
          >
            <Popup>
              <strong>{p.name}</strong>
            </Popup>
          </Marker>
        ))}

        {activeDayPlaces.map((p: any, idx: number) => (
          <Marker
            key={`active-${p.id}-${idx}`}
            position={[p.lat, p.lng]}
            icon={createNumberedIcon(idx + 1, true)}
          >
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-teal-700">Stop #{idx + 1}</p>
                <p className="font-medium text-gray-900">{p.name}</p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
