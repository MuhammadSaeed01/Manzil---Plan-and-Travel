// TomTom API Configuration (reads from Vite environment variable; falls back to OSM when unset)
export const TOMTOM_API_KEY = (import.meta.env?.VITE_TOMTOM_API_KEY || "").trim();

export function hasTomTomKey(): boolean {
  return Boolean(TOMTOM_API_KEY && !TOMTOM_API_KEY.startsWith("your_"));
}

export const TOMTOM_ENDPOINTS = {
  TILES: "https://a.api.tomtom.com/map/1/tile",
  SEARCH: "https://api.tomtom.com/search/2/search",
  GEOCODE: "https://api.tomtom.com/search/2/geocode",
  REVERSE_GEOCODE: "https://api.tomtom.com/search/2/reverseGeocode",
  ROUTING: "https://api.tomtom.com/routing/1/calculateRoute",
  TRAFFIC: "https://api.tomtom.com/traffic/1",
};

export function getMapTileConfig(): { url: string; attribution: string } {
  if (hasTomTomKey()) {
    return {
      url: `https://a.api.tomtom.com/map/1/tile/basic/main/{z}/{x}/{y}.png?key=${TOMTOM_API_KEY}`,
      attribution: "© TomTom",
    };
  }
  return {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "© OpenStreetMap contributors",
  };
}

export function getTrafficTileUrl(): string | null {
  if (!hasTomTomKey()) return null;
  return `https://a.api.tomtom.com/map/1/tile/traffic/main/{z}/{x}/{y}.png?key=${TOMTOM_API_KEY}`;
}

export const TOMTOM_MAP_STYLES = {
  BASIC: getMapTileConfig().url,
  DARK: hasTomTomKey()
    ? `https://a.api.tomtom.com/map/1/tile/basic-dark/main/{z}/{x}/{y}.png?key=${TOMTOM_API_KEY}`
    : "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  LIGHT: hasTomTomKey()
    ? `https://a.api.tomtom.com/map/1/tile/basic-light/main/{z}/{x}/{y}.png?key=${TOMTOM_API_KEY}`
    : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
  TERRAIN: hasTomTomKey()
    ? `https://a.api.tomtom.com/map/1/tile/terrain/main/{z}/{x}/{y}.png?key=${TOMTOM_API_KEY}`
    : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  TRAFFIC: getTrafficTileUrl() || "",
};

export const getTomTomUrl = (endpoint: keyof typeof TOMTOM_ENDPOINTS, params: string) => {
  return `${TOMTOM_ENDPOINTS[endpoint]}${params}?key=${TOMTOM_API_KEY}`;
};
