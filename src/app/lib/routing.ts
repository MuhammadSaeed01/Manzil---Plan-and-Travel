import { TOMTOM_API_KEY, hasTomTomKey } from "../config/tomtom";
import { geocodePlace } from "./geocode";

export interface RouteStop {
  id: string | number;
  name: string;
  lat?: number | null;
  lng?: number | null;
}

export interface RouteLegSummary {
  fromName: string;
  toName: string;
  distanceMeters: number;
  travelTimeSeconds: number;
}

export interface OptimizedRouteResult {
  orderedStops: Array<RouteStop & { lat: number; lng: number }>;
  polyline: Array<[number, number]>;
  totalDistanceMeters: number;
  totalTimeSeconds: number;
  trafficDelaySeconds: number;
  distanceSavedMeters: number;
  legs: RouteLegSummary[];
  provider: "tomtom" | "osrm" | "offline-haversine";
  googleMapsUrl: string;
}

/** Haversine distance in meters between two lat/lng points */
export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function pathHaversineMeters(stops: Array<{ lat: number; lng: number }>): number {
  let total = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    total += haversineMeters(stops[i], stops[i + 1]);
  }
  return total;
}

/** Open-path TSP optimization (Nearest Neighbor + 2-opt keeping start stop) */
export function optimizeStopOrder<T extends { lat: number; lng: number }>(stops: T[]): T[] {
  if (stops.length <= 2) return [...stops];

  // Nearest-neighbor starting from first stop
  const remaining = stops.slice(1);
  const ordered: T[] = [stops[0]];
  while (remaining.length > 0) {
    const current = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestDist = haversineMeters(current, remaining[0]);
    for (let i = 1; i < remaining.length; i++) {
      const d = haversineMeters(current, remaining[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }

  // 2-opt refinement on open path (keep index 0 fixed)
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < ordered.length - 1; i++) {
      for (let j = i + 1; j < ordered.length; j++) {
        const currentDist = pathHaversineMeters(ordered);
        const candidate = [
          ...ordered.slice(0, i),
          ...ordered.slice(i, j + 1).reverse(),
          ...ordered.slice(j + 1),
        ];
        if (pathHaversineMeters(candidate) + 1 < currentDist) {
          ordered.splice(0, ordered.length, ...candidate);
          improved = true;
        }
      }
    }
  }

  return ordered;
}

/** Geocode stops that only have names (no lat/lng yet) */
export async function resolveStopCoordinates(
  stops: RouteStop[],
  destinationBias?: { lat: number; lon: number },
  destinationName?: string
): Promise<Array<RouteStop & { lat: number; lng: number }>> {
  const resolved: Array<RouteStop & { lat: number; lng: number }> = [];

  for (const stop of stops) {
    if (typeof stop.lat === "number" && typeof stop.lng === "number") {
      resolved.push({ ...stop, lat: stop.lat, lng: stop.lng });
      continue;
    }

    const cleanName = (stop.name || "").split(" - ")[0].trim();
    if (!cleanName) continue;

    const query = destinationName ? `${cleanName}, ${destinationName}` : cleanName;
    const found = await geocodePlace(query, destinationBias, 1);
    if (found.length > 0) {
      resolved.push({
        ...stop,
        lat: found[0].lat,
        lng: found[0].lng,
      });
    }
  }

  return resolved;
}

export function buildGoogleMapsRouteUrl(
  stops: Array<{ lat: number; lng: number; name?: string }>
): string {
  if (stops.length === 0) return "https://www.google.com/maps";
  if (stops.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${stops[0].lat},${stops[0].lng}`;
  }
  const origin = `${stops[0].lat},${stops[0].lng}`;
  const destination = `${stops[stops.length - 1].lat},${stops[stops.length - 1].lng}`;
  const waypoints = stops
    .slice(1, -1)
    .map((s) => `${s.lat},${s.lng}`)
    .join("|");
  const params = new URLSearchParams({
    api: "1",
    origin,
    destination,
    travelmode: "driving",
  });
  if (waypoints) params.set("waypoints", waypoints);
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export async function calculateOptimizedRoute(
  stops: RouteStop[],
  options?: {
    reorder?: boolean;
    destinationBias?: { lat: number; lon: number };
    destinationName?: string;
  }
): Promise<OptimizedRouteResult | null> {
  const resolved = await resolveStopCoordinates(
    stops,
    options?.destinationBias,
    options?.destinationName
  );
  if (resolved.length < 2) return null;

  const originalAirDistance = pathHaversineMeters(resolved);
  const shouldReorder = options?.reorder !== false;
  let ordered = shouldReorder ? optimizeStopOrder(resolved) : [...resolved];
  const optimizedAirDistance = pathHaversineMeters(ordered);
  const airSaved = Math.max(0, Math.round(originalAirDistance - optimizedAirDistance));

  // 1. Try TomTom Routing API
  if (hasTomTomKey()) {
    try {
      const coordString = ordered.map((s) => `${s.lat},${s.lng}`).join(":");
      const params = new URLSearchParams({
        key: TOMTOM_API_KEY,
        routeType: "fastest",
        traffic: "true",
        travelMode: "car",
      });
      if (shouldReorder && ordered.length >= 3 && ordered.length <= 25) {
        params.set("computeBestOrder", "true");
      }

      const res = await fetch(
        `https://api.tomtom.com/routing/1/calculateRoute/${coordString}/json?${params}`
      );

      if (res.ok) {
        const data = await res.json();
        const route = data?.routes?.[0];
        if (route) {
          // If TomTom refined intermediate order further, apply it
          if (Array.isArray(data.optimizedWaypoints) && data.optimizedWaypoints.length > 0) {
            const reindexed = [...ordered];
            for (const wp of data.optimizedWaypoints) {
              if (
                typeof wp.providedIndex === "number" &&
                typeof wp.optimizedIndex === "number" &&
                ordered[wp.providedIndex]
              ) {
                reindexed[wp.optimizedIndex] = ordered[wp.providedIndex];
              }
            }
            ordered = reindexed;
          }

          const polyline: Array<[number, number]> = [];
          const legs: RouteLegSummary[] = (route.legs || []).map((leg: any, idx: number) => {
            for (const pt of leg.points || []) {
              polyline.push([pt.latitude, pt.longitude]);
            }
            return {
              fromName: ordered[idx]?.name || `Stop ${idx + 1}`,
              toName: ordered[idx + 1]?.name || `Stop ${idx + 2}`,
              distanceMeters: leg.summary?.lengthInMeters || 0,
              travelTimeSeconds: leg.summary?.travelTimeInSeconds || 0,
            };
          });

          return {
            orderedStops: ordered,
            polyline:
              polyline.length >= 2
                ? polyline
                : ordered.map((s) => [s.lat, s.lng] as [number, number]),
            totalDistanceMeters: route.summary?.lengthInMeters || Math.round(optimizedAirDistance),
            totalTimeSeconds: route.summary?.travelTimeInSeconds || 0,
            trafficDelaySeconds: route.summary?.trafficDelayInSeconds || 0,
            distanceSavedMeters: airSaved,
            legs,
            provider: "tomtom",
            googleMapsUrl: buildGoogleMapsRouteUrl(ordered),
          };
        }
      }
    } catch (err) {
      console.warn("TomTom routing fallback triggered:", err);
    }
  }

  // 2. Try OSRM public driving route fallback
  try {
    const osrmCoords = ordered.map((s) => `${s.lng},${s.lat}`).join(";");
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${osrmCoords}?overview=full&geometries=geojson`
    );
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route?.geometry?.coordinates) {
        const polyline: Array<[number, number]> = route.geometry.coordinates.map(
          ([lon, lat]: [number, number]) => [lat, lon]
        );
        const legs: RouteLegSummary[] = (route.legs || []).map((leg: any, idx: number) => ({
          fromName: ordered[idx]?.name || `Stop ${idx + 1}`,
          toName: ordered[idx + 1]?.name || `Stop ${idx + 2}`,
          distanceMeters: Math.round(leg.distance || 0),
          travelTimeSeconds: Math.round(leg.duration || 0),
        }));
        return {
          orderedStops: ordered,
          polyline,
          totalDistanceMeters: Math.round(route.distance || optimizedAirDistance),
          totalTimeSeconds: Math.round(route.duration || 0),
          trafficDelaySeconds: 0,
          distanceSavedMeters: airSaved,
          legs,
          provider: "osrm",
          googleMapsUrl: buildGoogleMapsRouteUrl(ordered),
        };
      }
    }
  } catch (err) {
    console.warn("OSRM routing fallback triggered:", err);
  }

  // 3. Offline Haversine fallback (works 100% without network!)
  const legs: RouteLegSummary[] = [];
  let totalDist = 0;
  for (let i = 0; i < ordered.length - 1; i++) {
    const dist = Math.round(haversineMeters(ordered[i], ordered[i + 1]) * 1.25);
    totalDist += dist;
    legs.push({
      fromName: ordered[i].name,
      toName: ordered[i + 1].name,
      distanceMeters: dist,
      travelTimeSeconds: Math.round((dist / 1000 / 32) * 3600),
    });
  }

  return {
    orderedStops: ordered,
    polyline: ordered.map((s) => [s.lat, s.lng] as [number, number]),
    totalDistanceMeters: totalDist,
    totalTimeSeconds: legs.reduce((acc, l) => acc + l.travelTimeSeconds, 0),
    trafficDelaySeconds: 0,
    distanceSavedMeters: airSaved,
    legs,
    provider: "offline-haversine",
    googleMapsUrl: buildGoogleMapsRouteUrl(ordered),
  };
}
