import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, Search, Globe, Star } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import ManzilLogo from "../components/ManzilLogo";
import { getMapTileConfig } from "../config/tomtom";
import { useAuth } from "../contexts/auth-context";
import { useTripContext } from "../contexts/trip-context";

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const allDestinations = [
  { name: "Paris, France", lat: 48.8566, lng: 2.3522, image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&q=80", rating: 4.8, desc: "City of Light with iconic landmarks" },
  { name: "Tokyo, Japan", lat: 35.6762, lng: 139.6503, image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=400&q=80", rating: 4.9, desc: "Where tradition meets technology" },
  { name: "New York, USA", lat: 40.7128, lng: -74.006, image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400&q=80", rating: 4.7, desc: "The city that never sleeps" },
  { name: "Dubai, UAE", lat: 25.2048, lng: 55.2708, image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=400&q=80", rating: 4.6, desc: "Luxury and adventure in the desert" },
  { name: "Bangkok, Thailand", lat: 13.7563, lng: 100.5018, image: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=400&q=80", rating: 4.5, desc: "Temples, markets, and street food" },
  { name: "London, UK", lat: 51.5074, lng: -0.1278, image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=400&q=80", rating: 4.7, desc: "Royal heritage and modern culture" },
  { name: "Rome, Italy", lat: 41.9028, lng: 12.4964, image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=400&q=80", rating: 4.8, desc: "The Eternal City of ancient wonders" },
  { name: "Sydney, Australia", lat: -33.8688, lng: 151.2093, image: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=400&q=80", rating: 4.7, desc: "Harbour views and coastal beauty" },
  { name: "Istanbul, Turkey", lat: 41.0082, lng: 28.9784, image: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=400&q=80", rating: 4.6, desc: "Where East meets West" },
  { name: "Barcelona, Spain", lat: 41.3874, lng: 2.1686, image: "https://images.unsplash.com/photo-1583422409516-2895a77efded?w=400&q=80", rating: 4.7, desc: "Gaudi, beaches and vibrant culture" },
  { name: "Cape Town, South Africa", lat: -33.9249, lng: 18.4241, image: "https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=400&q=80", rating: 4.5, desc: "Table Mountain and coastal drives" },
  { name: "Rio de Janeiro, Brazil", lat: -22.9068, lng: -43.1729, image: "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?w=400&q=80", rating: 4.6, desc: "Carnival spirit and stunning views" },
];

export default function Destinations() {
  const navigate = useNavigate();
  const { addRecentDestination } = useAuth();
  const { updateTripDetails } = useTripContext();
  const [search, setSearch] = useState("");
  const [filtered, setFiltered] = useState(allDestinations);
  const tileConfig = getMapTileConfig();

  useEffect(() => {
    if (!search.trim()) {
      setFiltered(allDestinations);
      return;
    }
    setFiltered(allDestinations.filter((d) => d.name.toLowerCase().includes(search.toLowerCase())));
  }, [search]);

  const handleVisit = (dest: (typeof allDestinations)[0]) => {
    addRecentDestination({ name: dest.name, lat: dest.lat, lon: dest.lng, image: dest.image, timestamp: Date.now() });
    sessionStorage.setItem(
      "currentTrip",
      JSON.stringify({
        destination: dest.name,
        coords: { lat: dest.lat, lon: dest.lng },
        startDate: "",
        endDate: "",
        tripmates: [],
      })
    );
    updateTripDetails(dest.name, "", "", { lat: dest.lat, lon: dest.lng });
    navigate("/trip?section=itinerary", { state: { destination: dest.name, coords: { lat: dest.lat, lon: dest.lng } } });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-8">
            <ManzilLogo size="md" variant="light" linkTo="/" />
            <Link to="/" className="text-white/80 hover:text-white text-sm font-medium flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back to home
            </Link>
          </div>
          <h1 className="text-4xl font-bold mb-2">Explore Destinations</h1>
          <p className="text-teal-100 mb-6">Discover amazing places around the world and start planning your next trip</p>
          <div className="relative max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter destinations..."
              className="w-full pl-12 pr-4 py-3 rounded-xl text-gray-900 bg-white outline-none focus:ring-4 focus:ring-teal-300/40"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="rounded-2xl overflow-hidden shadow-xl mb-10 border border-gray-200" style={{ height: 400 }}>
          <MapContainer center={[20, 30]} zoom={2} scrollWheelZoom={true} style={{ height: "100%", width: "100%" }}>
            <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} />
            {filtered.map((dest) => (
              <Marker key={dest.name} position={[dest.lat, dest.lng]} icon={markerIcon}>
                <Popup>
                  <div className="text-center">
                    <strong className="text-sm">{dest.name}</strong>
                    <br />
                    <span className="text-xs text-gray-500">{dest.desc}</span>
                    <br />
                    <button
                      onClick={() => handleVisit(dest)}
                      className="mt-2 px-3 py-1 bg-teal-500 text-white rounded-lg text-xs font-medium hover:bg-teal-600"
                    >
                      Plan Trip
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((dest, i) => (
            <motion.div key={dest.name} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -6 }}>
              <div onClick={() => handleVisit(dest)} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl transition-all cursor-pointer group">
                <div className="relative h-44 overflow-hidden">
                  <img src={dest.image} alt={dest.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-3 right-3 bg-white/90 px-2 py-1 rounded-full flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                    <span className="text-xs font-semibold">{dest.rating}</span>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 text-sm mb-1">{dest.name}</h3>
                  <p className="text-xs text-gray-500">{dest.desc}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Globe className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No destinations match your search</p>
          </div>
        )}
      </div>
    </div>
  );
}
