import { TOMTOM_API_KEY, hasTomTomKey } from "../config/tomtom";

export interface OfflineTripPackage {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  savedAt: number;
  tripData: any;
  tilesCached: number;
}

const OFFLINE_TRIPS_KEY = "manzil_offline_trips_v1";

export function getOfflineTrips(): OfflineTripPackage[] {
  try {
    const raw = localStorage.getItem(OFFLINE_TRIPS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function deleteOfflineTrip(id: string): OfflineTripPackage[] {
  const updated = getOfflineTrips().filter((t) => t.id !== id);
  localStorage.setItem(OFFLINE_TRIPS_KEY, JSON.stringify(updated));
  return updated;
}

function latLonToTile(lat: number, lon: number, zoom: number) {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lon + 180) / 360) * n);
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

/** Pre-cache map tiles around trip coordinates into CacheStorage for offline map viewing */
export async function cacheMapTilesForArea(
  lat: number,
  lon: number,
  zooms = [11, 12, 13]
): Promise<number> {
  if (typeof caches === "undefined") return 0;
  const cache = await caches.open("manzil-tiles-v1");
  let cachedCount = 0;

  const urls: string[] = [];
  for (const z of zooms) {
    const center = latLonToTile(lat, lon, z);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const x = center.x + dx;
        const y = center.y + dy;
        const url = hasTomTomKey()
          ? `https://a.api.tomtom.com/map/1/tile/basic/main/${z}/${x}/${y}.png?key=${TOMTOM_API_KEY}`
          : `https://a.tile.openstreetmap.org/${z}/${x}/${y}.png`;
        urls.push(url);
      }
    }
  }

  await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, { mode: "cors" });
        if (res.ok) {
          await cache.put(url, res.clone());
          cachedCount++;
        }
      } catch {
        // Ignore single tile errors in offline/restricted envs
      }
    })
  );

  return cachedCount;
}

export async function saveTripOffline(
  tripData: any,
  coords?: { lat: number; lon: number }
): Promise<OfflineTripPackage> {
  const id = String(
    tripData?.id ||
      `${(tripData?.title || tripData?.destination || "trip").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
  );

  let tilesCached = 0;
  if (coords?.lat && coords?.lon && navigator.onLine) {
    tilesCached = await cacheMapTilesForArea(coords.lat, coords.lon);
  }

  const pkg: OfflineTripPackage = {
    id,
    destination: tripData?.title || tripData?.destination || "Untitled Trip",
    startDate: tripData?.startDate || "",
    endDate: tripData?.endDate || "",
    savedAt: Date.now(),
    tripData: { ...tripData, coords },
    tilesCached,
  };

  const existing = getOfflineTrips().filter((t) => t.id !== id);
  localStorage.setItem(OFFLINE_TRIPS_KEY, JSON.stringify([pkg, ...existing]));
  return pkg;
}

/** Download trip itinerary as a standalone JSON file */
export function downloadTripJson(tripData: any) {
  const blob = new Blob([JSON.stringify(tripData, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(tripData?.title || "manzil-trip").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-offline.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Download itinerary as an .ics calendar file */
export function downloadTripICS(tripData: any) {
  const days = tripData?.itinerary || [];
  const startBase = tripData?.startDate
    ? new Date(tripData.startDate)
    : new Date();

  const events = days.map((day: any, idx: number) => {
    const dt = new Date(startBase);
    dt.setDate(dt.getDate() + idx);
    const ymd = dt.toISOString().slice(0, 10).replace(/-/g, "");
    const placesList = (day.places || [])
      .map((p: any, i: number) => `${i + 1}. ${p.name}`)
      .join("\\n");
    return [
      "BEGIN:VEVENT",
      `UID:manzil-${idx}-${Date.now()}@manzilmaps`,
      `DTSTART;VALUE=DATE:${ymd}`,
      `SUMMARY:${tripData?.title || "Manzil Trip"} - ${day.day || `Day ${idx + 1}`}`,
      `LOCATION:${day.location || tripData?.title || ""}`,
      `DESCRIPTION:${placesList}${day.hotel ? `\\nHotel: ${day.hotel}` : ""}`,
      "END:VEVENT",
    ].join("\r\n");
  });

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ManzilMaps//Travel Planner//EN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(tripData?.title || "manzil-itinerary").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
