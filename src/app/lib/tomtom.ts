import { TOMTOM_API_KEY } from "../config/tomtom";

interface SearchResult {
  results: Array<{
    id: string;
    position: { lat: number; lon: number };
    address: { freeformAddress: string };
  }>;
}

interface GeoPosition {
  lat: number;
  lon: number;
}

interface GeoResult {
  results?: Array<{
    position: GeoPosition;
    address: { freeformAddress: string };
  }>;
}

interface RouteResult {
  routes?: Array<{
    summary: {
      lengthInMeters: number;
      travelTimeInSeconds: number;
    };
    legs: Array<{
      summary: {
        lengthInMeters: number;
      };
    }>;
  }>;
}

export const tomtomService = {
  /**
   * Search for places by query
   */
  async searchPlace(
    query: string,
    lat?: number,
    lon?: number
  ): Promise<SearchResult> {
    try {
      const params = new URLSearchParams({
        query,
        key: TOMTOM_API_KEY,
        limit: "10",
        typeahead: "true",
        language: "en-US",
        ...(lat && lon && { lat: String(lat), lon: String(lon) }),
      });

      const url = `https://api.tomtom.com/search/2/search.json?${params}`;
      console.log("🔍 TomTom Search URL:", url.replace(TOMTOM_API_KEY, "***"));

      const res = await fetch(url);
      
      if (!res.ok) {
        console.warn(`⚠️ TomTom Search failed with status ${res.status}:`, res.statusText);
        return { results: [] };
      }

      const data = await res.json();
      console.log("✅ TomTom Search Response:", data);

      if (!data.results || data.results.length === 0) {
        console.warn("⚠️ No results returned from TomTom");
        return { results: [] };
      }

      return data;
    } catch (error) {
      console.error("❌ TomTom Search Error:", error);
      return { results: [] };
    }
  },

  /**
   * Geocode address to coordinates
   */
  async geocode(address: string): Promise<GeoPosition | null> {
    try {
      const params = new URLSearchParams({
        query: address,
        key: TOMTOM_API_KEY,
      });

      const url = `https://api.tomtom.com/search/2/geocode.json?${params}`;
      console.log("📍 TomTom Geocode URL:", url.replace(TOMTOM_API_KEY, "***"));

      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`⚠️ Geocode failed with status ${res.status}`);
        return null;
      }

      const data: GeoResult = await res.json();
      const position = data.results?.[0]?.position || null;
      console.log("✅ Geocode Result:", position);
      return position;
    } catch (error) {
      console.error("❌ TomTom Geocode Error:", error);
      return null;
    }
  },

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(lat: number, lng: number): Promise<string | null> {
    try {
      const params = new URLSearchParams({
        key: TOMTOM_API_KEY,
      });

      const url = `https://api.tomtom.com/search/2/reverseGeocode/${lat},${lng}/json?${params}`;
      console.log("📍 Reverse Geocode URL:", url.replace(TOMTOM_API_KEY, "***"));

      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`⚠️ Reverse Geocode failed with status ${res.status}`);
        return null;
      }

      const data: GeoResult = await res.json();
      const address = data.results?.[0]?.address?.freeformAddress || null;
      console.log("✅ Reverse Geocode Result:", address);
      return address;
    } catch (error) {
      console.error("❌ TomTom Reverse Geocode Error:", error);
      return null;
    }
  },

  /**
   * Calculate route between two points
   */
  async getRoute(
    fromLat: number,
    fromLng: number,
    toLat: number,
    toLng: number
  ): Promise<RouteResult | null> {
    try {
      const params = new URLSearchParams({
        key: TOMTOM_API_KEY,
        routeType: "fastest",
        traffic: "true",
      });

      const res = await fetch(
        `https://api.tomtom.com/routing/1/calculateRoute/${fromLat},${fromLng}:${toLat},${toLng}/json?${params}`
      );
      const data: RouteResult = await res.json();
      return data;
    } catch (error) {
      console.error("TomTom Routing Error:", error);
      return null;
    }
  },

  /**
   * Get real-time traffic data
   */
  async getTraffic(bbox: string) {
    try {
      const params = new URLSearchParams({
        key: TOMTOM_API_KEY,
        style: "relative",
        zoom: "15",
      });

      const res = await fetch(
        `https://api.tomtom.com/traffic/1/flowSegmentData/absolute/10/json?bbox=${bbox}&${params}`
      );
      return res.json();
    } catch (error) {
      console.error("TomTom Traffic Error:", error);
      return null;
    }
  },

  /**
   * Calculate distance matrix between multiple points
   */
  async getDistanceMatrix(
    origins: Array<{ lat: number; lng: number }>,
    destinations: Array<{ lat: number; lng: number }>
  ) {
    try {
      const originString = origins.map((p) => `${p.lat},${p.lng}`).join(":");
      const destString = destinations.map((p) => `${p.lat},${p.lng}`).join(":");

      const params = new URLSearchParams({
        key: TOMTOM_API_KEY,
        routeType: "fastest",
      });

      const res = await fetch(
        `https://api.tomtom.com/routing/1/matrix/${originString}/${destString}?${params}`
      );
      return res.json();
    } catch (error) {
      console.error("TomTom Distance Matrix Error:", error);
      return null;
    }
  },
};
