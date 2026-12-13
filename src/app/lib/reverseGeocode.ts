import { TOMTOM_API_KEY, hasTomTomKey } from "../config/tomtom";

export async function reverseGeocode(lat: number, lon: number) {
  if (hasTomTomKey()) {
    try {
      const res = await fetch(
        `https://api.tomtom.com/search/2/reverseGeocode/${lat},${lon}.json?key=${TOMTOM_API_KEY}`
      );
      if (res.ok) {
        const data = await res.json();
        if (data.addresses && data.addresses.length > 0) {
          const address = data.addresses[0].address;
          const place =
            address.poiName ||
            address.streetName ||
            address.freeformAddress ||
            "Pinned Place";
          const city =
            address.municipality ||
            address.localName ||
            address.countrySubdivision ||
            "";
          return {
            place,
            city,
            full: address.freeformAddress || place,
          };
        }
      }
    } catch (err) {
      console.warn("TomTom reverseGeocode fallback triggered:", err);
    }
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
    );
    const data = await res.json();
    const addr = data?.address || {};
    return {
      place:
        data?.name ||
        addr.tourism ||
        addr.amenity ||
        addr.road ||
        data?.display_name?.split(",")[0] ||
        "Pinned Place",
      city: addr.city || addr.town || addr.village || addr.state || "",
      full: data?.display_name || "",
    };
  } catch (err) {
    console.error("Reverse geocode error:", err);
    return {
      place: `Location (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
      city: "",
      full: "",
    };
  }
}
