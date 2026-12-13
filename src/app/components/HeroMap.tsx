import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { getMapTileConfig } from "../config/tomtom";

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const sampleDestinations = [
  { name: "Paris", lat: 48.8566, lng: 2.3522 },
  { name: "Tokyo", lat: 35.6762, lng: 139.6503 },
  { name: "New York", lat: 40.7128, lng: -74.006 },
  { name: "Dubai", lat: 25.2048, lng: 55.2708 },
  { name: "Bangkok", lat: 13.7563, lng: 100.5018 },
  { name: "London", lat: 51.5074, lng: -0.1278 },
  { name: "Rome", lat: 41.9028, lng: 12.4964 },
  { name: "Sydney", lat: -33.8688, lng: 151.2093 },
  { name: "Istanbul", lat: 41.0082, lng: 28.9784 },
  { name: "Rio de Janeiro", lat: -22.9068, lng: -43.1729 },
];

export default function HeroMap() {
  const tileConfig = getMapTileConfig();

  return (
    <MapContainer
      center={[25, 45]}
      zoom={2}
      scrollWheelZoom={true}
      dragging={true}
      zoomControl={false}
      attributionControl={false}
      style={{
        height: "100%",
        width: "100%",
        borderRadius: "1.5rem",
      }}
    >
      <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} />
      {sampleDestinations.map((dest) => (
        <Marker key={dest.name} position={[dest.lat, dest.lng]} icon={markerIcon}>
          <Popup>
            <strong>{dest.name}</strong>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
