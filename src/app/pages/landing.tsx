import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  X as CloseIcon,
  Globe,
  Hotel,
  Map,
  MapPin,
  Menu,
  MessageCircle,
  Plane,
  Route,
  Send,
  Sparkles,
  Star,
  Users,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import HeroMap from "../components/HeroMap";
import { useAuth } from "../contexts/auth-context";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { getMapTileConfig } from "../config/tomtom";
import { geocodePlace } from "../lib/geocode";
import { askTravelAI } from "../lib/ai";
import { useTripContext } from "../contexts/trip-context";

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.8, ease: "easeOut" as const } },
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: (i = 0) => ({
    opacity: 1,
    scale: 1,
    transition: { duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  return (
    <motion.section
      ref={ref}
      initial="hidden"
      animate={inView ? "visible" : "hidden"}
      variants={fadeIn}
      className={className}
    >
      {children}
    </motion.section>
  );
}

const features = [
  { icon: Route, title: "Route Optimization", desc: "Auto-arrange the best route with TomTom Routing for a smooth trip.", to: "/trip?section=itinerary" },
  { icon: WifiOff, title: "Offline Access", desc: "Download your itinerary & map tiles and access them anytime offline.", to: "/trip?section=offline" },
  { icon: Calendar, title: "Itinerary", desc: "Organize dates, destinations, stops & activities in one view.", to: "/trip?section=itinerary" },
  { icon: Hotel, title: "Reservations", desc: "Keep all hotel, flight and activity booking confirmations organized.", to: "/trip?section=bookings" },
  { icon: MapPin, title: "Lodging", desc: "Manage hotels, stays, and neighborhood picks for every day.", to: "/trip?section=bookings" },
  { icon: Plane, title: "Flight Status", desc: "Track live flight codes and save departures straight to your trip.", to: "/trip?section=bookings" },
  { icon: Users, title: "Collaboration", desc: "Invite trip-mates, split costs, and share editable itinerary links.", to: "/trip?section=budget" },
  { icon: Sparkles, title: "AI Assistant", desc: "Ask Manzil AI to build day-by-day plans or recommend hidden gems.", to: "/trip?section=assistant" },
  { icon: CheckSquare, title: "Packing Checklist", desc: "Never forget essentials with AI-generated smart checklists.", to: "/trip?section=checklist" },
  { icon: BookOpen, title: "Travel Guides", desc: "Get inspired by curated guides with expert tips & recommendations.", to: "/blog" },
  { icon: Wallet, title: "Budgeting", desc: "Set budgets, track expenses & split costs for group trips.", to: "/trip?section=budget" },
  { icon: Map, title: "Map View", desc: "Pin places directly on interactive TomTom maps instantly.", to: "/destinations" },
];

const testimonials = [
  {
    name: "Sarah Mitchell",
    avatar: "S",
    rating: 5,
    text: "Absolutely loved this travel app to prepare for my 7-day trip to Paris. Planning each day with route optimization saved us hours!",
    color: "from-violet-500 to-purple-600",
  },
  {
    name: "James Rodriguez",
    avatar: "J",
    rating: 5,
    text: "I used Manzil to plan a trip across Asia. Downloading the itinerary offline before boarding made navigating effortless.",
    color: "from-blue-500 to-cyan-500",
  },
  {
    name: "Priya Sharma",
    avatar: "P",
    rating: 5,
    text: "The best tool ever to plan solo or group trips — itinerary, maps, packing list, and expense splitting all in one clean place!",
    color: "from-orange-500 to-rose-500",
  },
];

const destinations = [
  { city: "Paris, France", lat: 48.8566, lon: 2.3522, attractions: "Eiffel Tower · Louvre Museum · Notre-Dame", image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=80" },
  { city: "Tokyo, Japan", lat: 35.6762, lon: 139.6503, attractions: "Tokyo Tower · Senso-ji · Shibuya Crossing", image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=600&q=80" },
  { city: "New York, USA", lat: 40.7128, lon: -74.006, attractions: "Statue of Liberty · Central Park · Times Square", image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=600&q=80" },
  { city: "Dubai, UAE", lat: 25.2048, lon: 55.2708, attractions: "Burj Khalifa · Dubai Mall · Palm Jumeirah", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&q=80" },
  { city: "Bangkok, Thailand", lat: 13.7563, lon: 100.5018, attractions: "Grand Palace · Wat Arun · Chatuchak Market", image: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=600&q=80" },
  { city: "London, UK", lat: 51.5074, lon: -0.1278, attractions: "Tower of London · British Museum · Big Ben", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&q=80" },
  { city: "Rome, Italy", lat: 41.9028, lon: 12.4964, attractions: "Colosseum · Vatican City · Pantheon", image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&q=80" },
  { city: "Sydney, Australia", lat: -33.8688, lon: 151.2093, attractions: "Opera House · Harbour Bridge · Bondi Beach", image: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600&q=80" },
];

const guides = [
  { title: "Paris 5-Day Tourist Itinerary", author: "Elisa Li", views: "105K", places: 514, image: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=400&q=80", color: "from-rose-500 to-pink-600" },
  { title: "Japan: Ultimate Travel Guide", author: "Tuyet Nguyen", views: "36K", places: 691, image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=400&q=80", color: "from-red-500 to-orange-500" },
  { title: "Bali Hidden Gems Explorer", author: "Aarav Patel", views: "28K", places: 142, image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=400&q=80", color: "from-emerald-500 to-teal-500" },
  { title: "NYC Walking Tour Guide", author: "David Chen", views: "6.5K", places: 91, image: "https://images.unsplash.com/photo-1534430480872-3498386e7856?w=400&q=80", color: "from-blue-500 to-indigo-600" },
];

const pressLogos = [
  { name: "TechCrunch", color: "#0A7", letter: "T" },
  { name: "Forbes", color: "#B00", letter: "F" },
  { name: "Wired", color: "#000", letter: "W" },
  { name: "The Guardian", color: "#052962", letter: "G" },
  { name: "CN Traveler", color: "#C8102E", letter: "C" },
];

const PARIS_DEMO_STOPS: Array<{ time: string; place: string; type: string; color: string; lat: number; lon: number }> = [
  { time: "9:00 AM", place: "Eiffel Tower", type: "Attraction", color: "bg-rose-500", lat: 48.8584, lon: 2.2945 },
  { time: "12:00 PM", place: "Le Marais Café", type: "Restaurant", color: "bg-amber-500", lat: 48.8575, lon: 2.3584 },
  { time: "2:30 PM", place: "Louvre Museum", type: "Museum", color: "bg-blue-500", lat: 48.8606, lon: 2.3376 },
  { time: "6:00 PM", place: "Seine River Cruise", type: "Activity", color: "bg-violet-500", lat: 48.8626, lon: 2.3095 },
];

function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([
    { role: "assistant", text: "Hi! I'm Manzil AI 🌍 Ask me anything about destinations, itineraries, budgets, or packing tips!" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setLoading(true);

    const history = [
      {
        role: "system" as const,
        content: "You are Manzil AI, a friendly travel planning assistant. Keep responses concise (2-3 sentences max) and helpful.",
      },
      ...messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.text })),
      { role: "user" as const, content: userMsg },
    ];

    const { content } = await askTravelAI(history);
    setMessages((prev) => [...prev, { role: "assistant", text: content }]);
    setLoading(false);
  };

  return (
    <>
      <motion.button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-[9999] w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-2xl flex items-center justify-center hover:scale-110 transition-transform"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Open AI Chat"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-[9999] w-[360px] sm:w-[380px] max-h-[520px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
          >
            <div className="bg-gradient-to-r from-teal-500 to-emerald-600 p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-sm">Manzil AI</h3>
                <p className="text-white/80 text-xs">Your travel planning assistant</p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[340px]">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      msg.role === "user" ? "bg-teal-500 text-white rounded-br-md" : "bg-gray-100 text-gray-800 rounded-bl-md"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-4 py-3 rounded-2xl text-xs text-gray-500">Thinking...</div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <div className="p-3 border-t border-gray-100 flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Ask about any destination..."
                className="flex-1 px-4 py-2.5 bg-gray-50 rounded-full text-sm outline-none focus:ring-2 focus:ring-teal-300"
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const { addRecentDestination, recentDestinations } = useAuth();
  const { updateTripDetails } = useTripContext();
  const tileConfig = getMapTileConfig();

  const [scrolled, setScrolled] = useState(false);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [mockupTab, setMockupTab] = useState<"itinerary" | "map" | "budget">("itinerary");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<any>(null);
  const [placeDetails, setPlaceDetails] = useState<string>("");
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setTestimonialIdx((p) => (p + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchSuggestions([]);
      return;
    }
    const timeout = setTimeout(async () => {
      setSearchLoading(true);
      const results = await geocodePlace(searchQuery, undefined, 5);
      setSearchSuggestions(
        results.map((r) => ({
          name: r.name,
          lat: r.lat,
          lon: r.lng,
          address: r.address,
        }))
      );
      setSearchLoading(false);
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const generateDreamTrip = async () => {
    if (!aiPrompt.trim() || aiGenerating) return;
    setAiGenerating(true);
    setAiResponse("");
    const { content } = await askTravelAI([
      {
        role: "user",
        content: `Suggest a perfect travel destination based on this desire: "${aiPrompt}". Provide the destination name in bold followed by a 2-sentence vivid reason why it's perfect.`,
      },
    ]);
    setAiResponse(content);
    setAiGenerating(false);
  };

  const handleSearchSelect = async (place: any) => {
    setSelectedPlace(place);
    setSearchQuery("");
    setSearchSuggestions([]);
    setLoadingDetails(true);

    addRecentDestination({
      name: place.name,
      lat: place.lat,
      lon: place.lon,
      timestamp: Date.now(),
    });

    const { content } = await askTravelAI([
      {
        role: "user",
        content: `Provide concise travel info about ${place.name}: 1) Best time to visit, 2) Top 3 attractions, 3) Estimated daily budget, 4) Local vibe.`,
      },
    ]);
    setPlaceDetails(content);
    setLoadingDetails(false);
  };

  const continueToTrip = () => {
    if (!selectedPlace) return;
    sessionStorage.setItem("selectedDestination", JSON.stringify(selectedPlace));
    sessionStorage.setItem(
      "currentTrip",
      JSON.stringify({
        destination: selectedPlace.name,
        coords: { lat: selectedPlace.lat, lon: selectedPlace.lon },
        startDate: "",
        endDate: "",
        tripmates: [],
      })
    );
    updateTripDetails(selectedPlace.name, "", "", { lat: selectedPlace.lat, lon: selectedPlace.lon });
    setSelectedPlace(null);
    navigate("/create-trip");
  };

  const openDestinationTrip = (dest: { city: string; lat: number; lon: number; image: string }) => {
    addRecentDestination({ name: dest.city, lat: dest.lat, lon: dest.lon, image: dest.image, timestamp: Date.now() });
    sessionStorage.setItem(
      "currentTrip",
      JSON.stringify({
        destination: dest.city,
        coords: { lat: dest.lat, lon: dest.lon },
        startDate: "",
        endDate: "",
        tripmates: [],
      })
    );
    updateTripDetails(dest.city, "", "", { lat: dest.lat, lon: dest.lon });
    navigate("/trip?section=itinerary");
  };

  return (
    <div className="min-h-screen bg-white font-sans antialiased">
      {/* Place Details Modal */}
      <AnimatePresence>
        {selectedPlace && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 sm:p-8"
            onClick={() => setSelectedPlace(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white rounded-3xl shadow-2xl w-full max-w-6xl h-[85vh] overflow-hidden flex flex-col md:flex-row"
            >
              <button
                onClick={() => setSelectedPlace(null)}
                className="absolute top-4 right-4 z-[10000] bg-white/90 hover:bg-white text-gray-900 rounded-full p-2.5 shadow-xl"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-full md:w-[35%] h-[40vh] md:h-full bg-white flex flex-col overflow-hidden shadow-xl z-20">
                <div className="h-44 bg-gradient-to-br from-teal-500 to-emerald-600 flex-shrink-0 flex items-end p-6">
                  <div>
                    <h2 className="text-2xl font-bold text-white mb-1 leading-tight">
                      {selectedPlace.name?.split(",")[0]}
                    </h2>
                    <p className="text-white/85 text-xs truncate">{selectedPlace.name}</p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                  <div className="flex gap-4 mb-5 pb-5 border-b border-gray-100 text-sm">
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 uppercase font-semibold">Latitude</p>
                      <p className="font-medium text-gray-900">{selectedPlace.lat?.toFixed(4)}</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-gray-500 uppercase font-semibold">Longitude</p>
                      <p className="font-medium text-gray-900">{selectedPlace.lon?.toFixed(4)}</p>
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-teal-500" /> AI Insights
                  </h3>
                  {loadingDetails ? (
                    <p className="text-sm text-gray-500 animate-pulse">Gathering travel tips...</p>
                  ) : (
                    <div className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">{placeDetails}</div>
                  )}
                </div>
                <div className="flex gap-3 p-4 border-t bg-gray-50">
                  <button
                    onClick={() => setSelectedPlace(null)}
                    className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-100"
                  >
                    Back
                  </button>
                  <button
                    onClick={continueToTrip}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold rounded-xl flex items-center justify-center gap-2"
                  >
                    Plan Trip <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="w-full md:w-[65%] h-[45vh] md:h-full relative bg-gray-100 z-10">
                {selectedPlace.lat && selectedPlace.lon && (
                  <MapContainer
                    center={[selectedPlace.lat, selectedPlace.lon]}
                    zoom={12}
                    style={{ height: "100%", width: "100%" }}
                  >
                    <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} />
                    <Marker position={[selectedPlace.lat, selectedPlace.lon]} />
                  </MapContainer>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navbar with 3-line Menu */}
      <motion.header
        className={`fixed top-0 left-0 right-0 z-[100] transition-all duration-500 ${
          scrolled ? "bg-white/95 backdrop-blur-xl shadow-lg shadow-black/5" : "bg-transparent"
        }`}
        initial={{ y: -100 }}
        animate={{ y: 0 }}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNav(!mobileNav)}
              className={`p-2 rounded-lg transition-colors ${scrolled ? "text-gray-800 hover:bg-gray-100" : "text-white hover:bg-white/10"}`}
              aria-label="Open menu"
            >
              {mobileNav ? <CloseIcon className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/30">
                <span className="text-white font-black text-base">M</span>
              </div>
              <span className={`font-bold text-xl tracking-tight ${scrolled ? "text-gray-900" : "text-white"}`}>
                Manzil
              </span>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-7">
            {[
              { label: "Trip Planner", to: "/trip?section=itinerary" },
              { label: "Offline Access", to: "/trip?section=offline" },
              { label: "Destinations", to: "/destinations" },
              { label: "Travel Guides", to: "/blog" },
              { label: "Contact", to: "/contact" },
            ].map((link) => (
              <Link
                key={link.label}
                to={link.to}
                className={`text-sm font-medium transition-colors hover:opacity-80 ${
                  scrolled ? "text-gray-700" : "text-white/90"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              className={`text-sm font-medium px-4 py-2 rounded-full transition-all ${
                scrolled ? "text-gray-700 hover:bg-gray-100" : "text-white/90 hover:text-white hover:bg-white/10"
              }`}
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="text-sm font-semibold px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-full shadow-lg hover:scale-105 transition-all"
            >
              Sign up
            </Link>
          </div>
        </div>

        <AnimatePresence>
          {mobileNav && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-white border-t shadow-xl overflow-hidden"
            >
              <div className="max-w-7xl mx-auto p-4 grid sm:grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { label: "Plan a Trip", to: "/create-trip" },
                  { label: "Route Optimizer", to: "/trip?section=itinerary" },
                  { label: "Offline Trips", to: "/trip?section=offline" },
                  { label: "Destinations Map", to: "/destinations" },
                  { label: "Travel Guides", to: "/blog" },
                  { label: "Budget & Split", to: "/trip?section=budget" },
                  { label: "API & Tech Info", to: "/api-info" },
                  { label: "Log in / Sign up", to: "/login" },
                ].map((link) => (
                  <Link
                    key={link.label}
                    to={link.to}
                    onClick={() => setMobileNav(false)}
                    className="block px-4 py-2.5 text-gray-800 hover:bg-teal-50 hover:text-teal-700 rounded-xl text-sm font-medium"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Hero */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-900" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 w-full pt-28 pb-20">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div initial="hidden" animate="visible" className="space-y-7">
              <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
                <Sparkles className="w-4 h-4 text-teal-300" />
                <span className="text-sm text-teal-200 font-medium">AI-powered travel planning & TomTom maps</span>
              </motion.div>

              <motion.h1 variants={fadeUp} custom={1} className="text-5xl lg:text-6xl font-extrabold text-white leading-[1.1] tracking-tight">
                One app for{" "}
                <span className="bg-gradient-to-r from-teal-300 to-emerald-300 bg-clip-text text-transparent">
                  all your travel
                </span>{" "}
                planning needs
              </motion.h1>

              <motion.p variants={fadeUp} custom={2} className="text-lg text-gray-300 max-w-lg leading-relaxed">
                Create detailed itineraries, optimize routes with live traffic, access plans offline, and collaborate seamlessly.
              </motion.p>

              {/* AI Prompt Bar */}
              <motion.div variants={fadeUp} custom={3}>
                <div className="relative flex items-center bg-white/10 backdrop-blur-xl border border-white/20 rounded-full p-2 shadow-2xl">
                  <Sparkles className="w-5 h-5 text-teal-300 ml-4 hidden sm:block" />
                  <input
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && generateDreamTrip()}
                    placeholder="Describe your dream vacation..."
                    className="w-full bg-transparent border-none text-white placeholder:text-white/50 px-4 py-2.5 outline-none text-base"
                  />
                  <button
                    onClick={generateDreamTrip}
                    disabled={aiGenerating || !aiPrompt.trim()}
                    className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-semibold py-2.5 px-6 rounded-full hover:scale-105 transition-transform disabled:opacity-50 flex items-center gap-2 flex-shrink-0"
                  >
                    {aiGenerating ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        Ask AI <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>

                {aiResponse && (
                  <div className="mt-4 bg-white/10 backdrop-blur-xl border border-teal-300/30 rounded-2xl p-4 text-white/95 text-sm">
                    <p>{aiResponse}</p>
                    <Link to="/create-trip" className="text-teal-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1 mt-2">
                      Plan this trip <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </motion.div>

              {/* TomTom Search Bar */}
              <motion.div variants={fadeUp} custom={4} className="max-w-lg relative">
                <label className="block text-sm text-gray-300 mb-2 font-medium">Search destinations on TomTom Maps</label>
                <div className="flex items-center bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl px-4 py-3">
                  <MapPin className="w-5 h-5 text-teal-300 mr-3" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Paris, Tokyo, Goa..."
                    className="flex-1 bg-transparent text-white placeholder:text-white/40 outline-none text-base"
                  />
                  {searchLoading && <div className="w-4 h-4 border-2 border-teal-300/30 border-t-teal-300 rounded-full animate-spin" />}
                </div>
                {searchSuggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900/95 backdrop-blur-xl border border-white/20 rounded-xl shadow-2xl z-50 overflow-hidden">
                    {searchSuggestions.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSearchSelect(s)}
                        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-white/10 text-left border-b border-white/10 last:border-0"
                      >
                        <MapPin className="w-4 h-4 text-teal-300 flex-shrink-0" />
                        <span className="text-white text-sm truncate">{s.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            </motion.div>

            {/* Hero Map */}
            <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="hidden lg:block">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-3 shadow-2xl">
                <div className="h-[440px] rounded-xl overflow-hidden">
                  <HeroMap />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Recently Viewed (if any) */}
      {recentDestinations.length > 0 && (
        <section className="py-10 bg-teal-50/50 border-b border-teal-100">
          <div className="max-w-7xl mx-auto px-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Recently Viewed Destinations</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentDestinations.slice(0, 4).map((d, idx) => (
                <button
                  key={d.name + idx}
                  onClick={() => openDestinationTrip({ city: d.name, lat: d.lat, lon: d.lon, image: d.image || "" })}
                  className="p-4 bg-white rounded-xl border border-teal-100 hover:shadow-md text-left flex items-center gap-3 transition-all"
                >
                  <MapPin className="w-5 h-5 text-teal-600 flex-shrink-0" />
                  <span className="font-medium text-sm text-gray-900 truncate">{d.name}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Interactive Itinerary + Map Preview */}
      <Section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-teal-100 text-teal-700 rounded-full text-sm font-medium">
              <Map className="w-4 h-4" /> Smart Planning
            </span>
            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
              Your itinerary and your map{" "}
              <span className="bg-gradient-to-r from-teal-500 to-emerald-500 bg-clip-text text-transparent">
                in one view
              </span>
            </h2>
            <p className="text-lg text-gray-600 leading-relaxed">
              Add stops, optimize routes with TomTom traffic data, track budgets, and download your entire plan for offline travel.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/trip?section=itinerary"
                className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-full font-semibold shadow-lg hover:scale-105 transition-all"
              >
                Open Route Optimizer <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/create-trip"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 text-gray-800 rounded-full font-semibold hover:border-teal-400 transition-all"
              >
                AI Trip Wizard
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
            <div className="flex border-b bg-gray-50 px-4">
              {(["itinerary", "map", "budget"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setMockupTab(tab)}
                  className={`px-4 py-3 text-sm font-semibold capitalize transition-colors ${
                    mockupTab === tab ? "text-teal-600 border-b-2 border-teal-500" : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {mockupTab === "itinerary" && (
              <div className="p-5 space-y-3">
                {PARIS_DEMO_STOPS.map((item, i) => (
                  <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50">
                    <div className={`w-2 h-8 ${item.color} rounded-full`} />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900">{item.place}</p>
                      <p className="text-xs text-gray-500">{item.type}</p>
                    </div>
                    <span className="text-xs text-gray-400 font-medium">{item.time}</span>
                  </div>
                ))}
              </div>
            )}

            {mockupTab === "map" && (
              <div className="h-[296px]">
                <MapContainer center={[48.859, 2.326]} zoom={13} style={{ height: "100%", width: "100%" }}>
                  <TileLayer url={tileConfig.url} attribution={tileConfig.attribution} />
                  <Polyline positions={PARIS_DEMO_STOPS.map((s) => [s.lat, s.lon])} pathOptions={{ color: "#0d9488", weight: 4 }} />
                  {PARIS_DEMO_STOPS.map((s) => (
                    <Marker key={s.place} position={[s.lat, s.lon]} />
                  ))}
                </MapContainer>
              </div>
            )}

            {mockupTab === "budget" && (
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm text-gray-500">Paris 5-Day Budget</span>
                  <span className="text-2xl font-bold text-gray-900">₹85,000</span>
                </div>
                {[
                  { cat: "Accommodation", amt: "₹35,000", pct: "41%" },
                  { cat: "Flights & Transit", amt: "₹28,000", pct: "33%" },
                  { cat: "Food & Museums", amt: "₹22,000", pct: "26%" },
                ].map((row) => (
                  <div key={row.cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium text-gray-700">
                      <span>{row.cat}</span>
                      <span>{row.amt}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-500 rounded-full" style={{ width: row.pct }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* Interactive Features Grid */}
      <Section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-teal-100 text-teal-700 rounded-full text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" /> Features
            </span>
            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
              Features to replace{" "}
              <span className="bg-gradient-to-r from-teal-500 to-emerald-500 bg-clip-text text-transparent">
                all your other tools
              </span>
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Click any tool below to launch it directly inside the Manzil travel workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {features.map((feat, i) => (
              <motion.div
                key={feat.title}
                variants={scaleIn}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.1 }}
                whileHover={{ y: -6 }}
                onClick={() => navigate(feat.to)}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-xl hover:border-teal-300 transition-all cursor-pointer group"
              >
                <div className="w-12 h-12 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-xl flex items-center justify-center mb-4 group-hover:from-teal-500 group-hover:to-emerald-600 transition-colors">
                  <feat.icon className="w-6 h-6 text-teal-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1.5">{feat.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed mb-3">{feat.desc}</p>
                <span className="text-xs font-semibold text-teal-600 inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                  Open tool <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* Testimonials */}
      <Section className="py-20 bg-gray-50">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900">What travelers say</h2>
          </div>
          <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
            <p className="text-lg text-gray-700 leading-relaxed mb-6 italic">
              "{testimonials[testimonialIdx].text}"
            </p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 bg-gradient-to-br ${testimonials[testimonialIdx].color} rounded-full flex items-center justify-center text-white font-bold`}>
                  {testimonials[testimonialIdx].avatar}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{testimonials[testimonialIdx].name}</p>
                  <p className="text-xs text-gray-500">Verified Traveler</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setTestimonialIdx((p) => (p - 1 + testimonials.length) % testimonials.length)}
                  className="w-9 h-9 rounded-full border flex items-center justify-center hover:bg-gray-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTestimonialIdx((p) => (p + 1) % testimonials.length)}
                  className="w-9 h-9 rounded-full border flex items-center justify-center hover:bg-gray-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Press */}
      <Section className="py-14 bg-white border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap items-center justify-center gap-10">
          {pressLogos.map((logo) => (
            <div key={logo.name} className="flex items-center gap-2 opacity-70">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: logo.color }}>
                {logo.letter}
              </div>
              <span className="text-lg font-semibold text-gray-700">{logo.name}</span>
            </div>
          ))}
        </div>
      </Section>

      {/* Destinations */}
      <Section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-gray-900 mb-3">Explore hundreds of places</h2>
            <p className="text-gray-600">Click any destination to open it in your Trip Planner</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {destinations.map((dest) => (
              <div
                key={dest.city}
                onClick={() => openDestinationTrip(dest)}
                className="group relative overflow-hidden rounded-2xl cursor-pointer shadow-lg hover:shadow-2xl transition-all"
              >
                <div className="aspect-[3/4] relative">
                  <img src={dest.image} alt={dest.city} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <h3 className="text-xl font-bold text-white mb-1">{dest.city}</h3>
                    <p className="text-sm text-white/80">{dest.attractions}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Guides */}
      <Section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-gray-900 mb-3">Find your next adventure</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {guides.map((guide) => (
              <div
                key={guide.title}
                onClick={() => navigate("/blog")}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border hover:shadow-xl transition-all cursor-pointer group"
              >
                <div className="relative h-44 overflow-hidden">
                  <img src={guide.image} alt={guide.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">{guide.title}</h3>
                  <p className="text-xs text-gray-500">By {guide.author} · {guide.views} views</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-black text-base">M</span>
            </div>
            <span className="text-white font-bold text-xl">Manzil</span>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <Link to="/trip?section=itinerary" className="hover:text-teal-400">Route Optimizer</Link>
            <Link to="/trip?section=offline" className="hover:text-teal-400">Offline Access</Link>
            <Link to="/destinations" className="hover:text-teal-400">Destinations</Link>
            <Link to="/blog" className="hover:text-teal-400">Guides</Link>
            <Link to="/api-info" className="hover:text-teal-400">API Info</Link>
            <Link to="/contact" className="hover:text-teal-400">Contact</Link>
          </div>
          <p className="text-xs">© 2026 ManzilMaps. All rights reserved.</p>
        </div>
      </footer>

      <AIChatWidget />
    </div>
  );
}
