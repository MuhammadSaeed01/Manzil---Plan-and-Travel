import { TOMTOM_API_KEY, hasTomTomKey } from "../config/tomtom";

export interface GeocodedPlace {
  name: string;
  lat: number;
  lng: number;
  country?: string;
  address?: string;
}

export async function geocodePlace(
  query: string,
  bias?: { lat: number; lon: number },
  limit = 6
): Promise<GeocodedPlace[]> {
  if (!query.trim()) return [];

  if (hasTomTomKey()) {
    try {
      const biasParam =
        bias?.lat && bias?.lon ? `&lat=${bias.lat}&lon=${bias.lon}` : "";
      const res = await fetch(
        `https://api.tomtom.com/search/2/search/${encodeURIComponent(query)}.json?key=${TOMTOM_API_KEY}&limit=${limit}&typeahead=true&language=en-US${biasParam}`
      );
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.results || [])
          .filter((r: any) => r.position?.lat != null && r.position?.lon != null)
          .map((r: any) => ({
            name: r.poi?.name
              ? `${r.poi.name}, ${r.address?.freeformAddress || ""}`
              : r.address?.freeformAddress || r.address?.municipality || query,
            lat: r.position.lat,
            lng: r.position.lon,
            country: r.address?.country || "",
            address: r.address?.freeformAddress || "",
          }));
        if (mapped.length > 0) return mapped;
      }
    } catch (err) {
      console.warn("TomTom geocode fallback triggered:", err);
    }
  }

  // Fallback to OpenStreetMap Nominatim
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=${limit}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data || []).map((item: any) => ({
      name: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      country: "",
      address: item.display_name,
    }));
  } catch (err) {
    console.error("Geocode error:", err);
    return [];
  }
}
