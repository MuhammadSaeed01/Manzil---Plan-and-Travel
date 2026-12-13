import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronRight,
  Clock,
  Eye,
  Globe,
  Hotel,
  Map,
  MapPin,
  MessageCircle,
  Plane,
  Plus,
  Route,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Navigation } from "../components/navigation";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { useAuth } from "../contexts/auth-context";
import { tripsAPI } from "../lib/api";
import { geocodePlace } from "../lib/geocode";
import { askTravelAI } from "../lib/ai";
import { useTripContext } from "../contexts/trip-context";
import { getOfflineTrips } from "../lib/offline";

const popularDestinations = [
  { name: "Paris, France", image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=80", rating: "4.8", desc: "The City of Light", lat: 48.8566, lon: 2.3522 },
  { name: "Tokyo, Japan", image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=600&q=80", rating: "4.9", desc: "Where tradition meets future", lat: 35.6762, lon: 139.6503 },
  { name: "Bali, Indonesia", image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&q=80", rating: "4.8", desc: "Island of the Gods", lat: -8.3405, lon: 115.092 },
  { name: "Dubai, UAE", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&q=80", rating: "4.6", desc: "Luxury in the desert", lat: 25.2048, lon: 55.2708 },
  { name: "New York, USA", image: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=600&q=80", rating: "4.7", desc: "The city that never sleeps", lat: 40.7128, lon: -74.006 },
  { name: "London, UK", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&q=80", rating: "4.7", desc: "Royal heritage & culture", lat: 51.5074, lon: -0.1278 },
  { name: "Rome, Italy", image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&q=80", rating: "4.8", desc: "The Eternal City", lat: 41.9028, lon: 12.4964 },
  { name: "Sydney, Australia", image: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600&q=80", rating: "4.7", desc: "Harbour views & beaches", lat: -33.8688, lon: 151.2093 },
];

const trendingPlaces = [
  { name: "Santorini, Greece", trend: "+28%", icon: "🇬🇷" },
  { name: "Kyoto, Japan", trend: "+19%", icon: "🇯🇵" },
  { name: "Amalfi Coast, Italy", trend: "+15%", icon: "🇮🇹" },
  { name: "Machu Picchu, Peru", trend: "+12%", icon: "🇵🇪" },
  { name: "Maldives", trend: "+10%", icon: "🇲🇻" },
];

const featureHub = [
  { icon: Route, title: "Route Optimization", desc: "Auto-arrange stops for the fastest path", to: "/trip?section=itinerary" },
  { icon: WifiOff, title: "Offline Access", desc: "Download itineraries & map tiles", to: "/trip?section=offline" },
  { icon: Calendar, title: "Day Itinerary", desc: "Plan stops, hotels & schedules", to: "/trip?section=itinerary" },
  { icon: Plane, title: "Flights & Bookings", desc: "Track flight status & confirmations", to: "/trip?section=bookings" },
  { icon: CheckSquare, title: "Packing Checklist", desc: "Smart AI packing lists", to: "/trip?section=checklist" },
  { icon: Wallet, title: "Budget & Split", desc: "Track expenses & group balances", to: "/trip?section=budget" },
  { icon: Hotel, title: "Places & Lodging", desc: "Save hotels, cafes & landmarks", to: "/trip?section=places" },
  { icon: Sparkles, title: "AI Assistant", desc: "Ask AI for custom trip plans", to: "/trip?section=assistant" },
];

const quickFeatures = [
  { icon: Route, label: "Route Optimizer", to: "/trip?section=itinerary" },
  { icon: WifiOff, label: "Offline Trips", to: "/trip?section=offline" },
  { icon: Wallet, label: "Budget", to: "/trip?section=budget" },
  { icon: Plane, label: "Flights", to: "/trip?section=bookings" },
  { icon: CheckSquare, label: "Packing", to: "/trip?section=checklist" },
  { icon: BookOpen, label: "Guides", to: "/blog" },
  { icon: Globe, label: "Explore", to: "/destinations" },
];

function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([
    { role: "assistant", text: "Hi! I'm Manzil AI 🌍 Ask me anything about travel planning!" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((p) => [...p, { role: "user", text: userMsg }]);
    setLoading(true);
    const history = [
      { role: "system" as const, content: "You are Manzil AI, a travel assistant. Be concise (2-3 sentences), helpful, enthusiastic." },
      ...messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.text })),
      { role: "user" as const, content: userMsg },
    ];
    const { content } = await askTravelAI(history);
    setMessages((p) => [...p, { role: "assistant", text: content }]);
    setLoading(false);
  };

  return (
    <>
      <motion.button
        onClick={() => setOpen(!open)}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-6 z-[9999] w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-2xl flex items-center justify-center"
        aria-label="AI Chat"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 z-[9999] w-[360px] sm:w-[380px] max-h-[520px] bg-white rounded-2xl shadow-2xl border flex flex-col overflow-hidden"
          >
            <div className="bg-gradient-to-r from-teal-500 to-emerald-600 p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-semibold text-sm">Manzil AI</h3>
                <p className="text-white/80 text-xs">Your travel assistant</p>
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
              {loading && <div className="text-xs text-gray-400">Thinking...</div>}
              <div ref={endRef} />
            </div>
            <div className="p-3 border-t flex items-center gap-2">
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

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  return (
    <motion.section
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] as const }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { isLoggedIn, user, addRecentDestination, recentDestinations } = useAuth();
  const { updateTripDetails } = useTripContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [trips, setTrips] = useState<any[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const offlineTrips = getOfflineTrips();

  useEffect(() => {
    const loadTrips = async () => {
      if (!isLoggedIn) {
        setLoadingTrips(false);
        return;
      }
      try {
        const userTrips = await tripsAPI.getAllTrips();
        setTrips(userTrips || []);
      } catch {
        setTrips([]);
      }
      setLoadingTrips(false);
    };
    loadTrips();
  }, [isLoggedIn]);

  const deleteTrip = async (tripId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this trip?")) {
      try {
        await tripsAPI.deleteTrip(tripId);
        setTrips(trips.filter((t) => t.id !== tripId));
      } catch (error) {
        console.error("Error deleting trip:", error);
      }
    }
  };

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      return;
    }
    const timeout = setTimeout(async () => {
      setSearchLoading(true);
      const results = await geocodePlace(searchQuery, undefined, 6);
      setSuggestions(
        results.map((r) => ({
          name: r.name,
          lat: r.lat,
          lon: r.lng,
          country: r.country || "",
        }))
      );
      setSearchLoading(false);
    }, 350);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const handleSelect = (place: { name: string; lat: number; lon: number; image?: string }) => {
    setSearchQuery("");
    setSuggestions([]);
    addRecentDestination({ name: place.name, lat: place.lat, lon: place.lon, image: place.image, timestamp: Date.now() });
    sessionStorage.setItem(
      "currentTrip",
      JSON.stringify({
        destination: place.name,
        coords: { lat: place.lat, lon: place.lon },
        startDate: "",
        endDate: "",
        tripmates: [],
      })
    );
    updateTripDetails(place.name, "", "", { lat: place.lat, lon: place.lon });
    navigate("/trip?section=itinerary");
  };

  const getAiSuggestion = async () => {
    setAiLoading(true);
    const { content } = await askTravelAI(
      [
        {
          role: "user",
          content: "Suggest one unique, lesser-known travel destination with a 2-sentence reason why to visit. Format: **Destination Name** — reason.",
        },
      ],
      { temperature: 1.0 }
    );
    setAiSuggestion(content);
    setAiLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />

      <main>
        {/* Hero Search */}
        <section className="bg-gradient-to-br from-teal-500 via-teal-600 to-emerald-700 relative overflow-hidden">
          <div className="relative z-10 max-w-5xl mx-auto px-6 py-12 lg:py-16 text-center">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white mb-3 leading-tight">
              {isLoggedIn ? `Welcome back, ${user?.name?.split(" ")[0]} 👋` : "Where to next?"}
            </h1>
            <p className="text-teal-100 text-lg mb-8 max-w-2xl mx-auto">
              Search destinations with TomTom maps, optimize routes, and access trips offline
            </p>

            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cities, countries, landmarks..."
                className="w-full pl-14 pr-5 py-4 sm:py-5 rounded-2xl text-base sm:text-lg bg-white shadow-2xl outline-none focus:ring-4 focus:ring-teal-300/40"
              />
              {searchLoading && (
                <div className="absolute right-5 top-1/2 -translate-y-1/2">
                  <div className="w-5 h-5 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" />
                </div>
              )}
              {suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border max-h-72 overflow-y-auto z-50">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSelect({ name: s.name, lat: s.lat, lon: s.lon })}
                      className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-teal-50 transition-colors text-left border-b border-gray-50 last:border-0"
                    >
                      <MapPin className="w-4 h-4 text-teal-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-800 truncate font-medium">{s.name}</p>
                        {s.country && <p className="text-xs text-gray-400">{s.country}</p>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {quickFeatures.map((f) => (
                <Link
                  key={f.label}
                  to={f.to}
                  className="flex items-center gap-1.5 px-4 py-2 bg-white/15 backdrop-blur-sm text-white text-xs font-medium rounded-full border border-white/20 hover:bg-white/25 transition-colors"
                >
                  <f.icon className="w-3.5 h-3.5" /> {f.label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-6 py-8">
          {/* My Trips */}
          {isLoggedIn && (
            <Section className="mb-10">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <MapPin className="w-6 h-6 text-teal-500" /> My Trips
                </h2>
                <Link
                  to="/create-trip"
                  className="px-4 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-lg hover:shadow-lg flex items-center gap-2 font-semibold"
                >
                  <Plus className="w-4 h-4" /> New Trip
                </Link>
              </div>

              {loadingTrips ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-4 border-teal-200 border-t-teal-500 rounded-full animate-spin" />
                </div>
              ) : trips.length > 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {trips.map((trip, idx) => (
                    <div key={trip.id || idx} className="group cursor-pointer relative">
                      <button
                        onClick={(e) => deleteTrip(trip.id, e)}
                        className="absolute top-2 right-2 z-10 p-2 bg-red-500/80 hover:bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                        title="Delete trip"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <Card
                        className="h-full rounded-xl overflow-hidden border-teal-200/50 hover:shadow-xl transition-shadow"
                        onClick={() => navigate(`/trip?tripId=${trip.id}&section=overview`)}
                      >
                        <div className="relative h-36 bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center">
                          <MapPin className="w-10 h-10 text-white/60" />
                        </div>
                        <div className="p-4">
                          <h3 className="font-bold text-lg text-gray-900 truncate">{trip.destination}</h3>
                          <p className="text-sm text-gray-600 mt-1 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {trip.startDate ? new Date(trip.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Flexible"}
                            {trip.endDate && ` - ${new Date(trip.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                          </p>
                          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2 text-teal-600 text-sm font-semibold">
                            Open Trip Planner <ArrowRight className="w-4 h-4" />
                          </div>
                        </div>
                      </Card>
                    </div>
                  ))}
                </div>
              ) : (
                <Card className="p-8 rounded-xl text-center border-dashed border-2 border-gray-300">
                  <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">No saved trips yet</h3>
                  <p className="text-gray-600 mb-5">Create your first AI-powered trip itinerary!</p>
                  <Link
                    to="/create-trip"
                    className="inline-block px-6 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-lg font-semibold"
                  >
                    Create Trip
                  </Link>
                </Card>
              )}
            </Section>
          )}

          {/* Working Features Hub */}
          <Section className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Map className="w-5 h-5 text-teal-500" /> Travel Tools & Features
              </h2>
              {offlineTrips.length > 0 && (
                <Link to="/trip?section=offline" className="text-xs font-semibold text-teal-600 hover:underline">
                  {offlineTrips.length} Offline Trip(s) Cached
                </Link>
              )}
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {featureHub.map((feat) => (
                <Link
                  key={feat.title}
                  to={feat.to}
                  className="bg-white p-4 rounded-2xl border border-gray-100 hover:border-teal-300 hover:shadow-md transition-all group"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-50 group-hover:bg-teal-500 flex items-center justify-center mb-3 transition-colors">
                    <feat.icon className="w-5 h-5 text-teal-600 group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-semibold text-sm text-gray-900">{feat.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">{feat.desc}</p>
                </Link>
              ))}
            </div>
          </Section>

          {/* AI Suggestion */}
          <Section className="mb-10">
            <Card className="p-5 bg-gradient-to-r from-teal-50 to-emerald-50 border-teal-200 rounded-2xl">
              <div className="flex items-start gap-4 flex-col sm:flex-row">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-1">AI Travel Suggestion</h3>
                  {aiSuggestion ? (
                    <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">{aiSuggestion}</p>
                  ) : (
                    <p className="text-gray-500 text-sm">Click the button to get a personalised destination recommendation powered by AI!</p>
                  )}
                </div>
                <Button
                  onClick={getAiSuggestion}
                  disabled={aiLoading}
                  className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl flex-shrink-0"
                >
                  {aiLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Sparkles className="w-4 h-4 mr-1" /> Suggest</>}
                </Button>
              </div>
            </Card>
          </Section>

          {/* Recently Viewed + Trending */}
          <Section className="grid lg:grid-cols-3 gap-8 mb-12">
            <div className="lg:col-span-2">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-teal-500" /> Recently viewed & upcoming
              </h2>
              {recentDestinations.length > 0 ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  {recentDestinations.slice(0, 4).map((dest, i) => (
                    <Card
                      key={dest.name + i}
                      className="p-4 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-lg hover:border-teal-200 transition-all cursor-pointer flex items-center gap-4"
                      onClick={() => handleSelect(dest)}
                    >
                      <div className="w-12 h-12 bg-gradient-to-br from-teal-100 to-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                        <MapPin className="w-5 h-5 text-teal-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{dest.name}</p>
                        <p className="text-xs text-gray-400 flex items-center gap-1">
                          <Eye className="w-3 h-3" /> viewed {new Date(dest.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-300" />
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="p-10 text-center border-dashed border-2 border-teal-200 bg-white rounded-2xl">
                  <Calendar className="w-12 h-12 text-teal-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold mb-2 text-gray-900">No recent destinations yet</h3>
                  <p className="text-gray-500 mb-5">Search a destination above or start a new AI-planned trip</p>
                  <Link to="/create-trip">
                    <Button className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-full px-8">
                      <Plus className="w-5 h-5 mr-2" /> Plan new trip
                    </Button>
                  </Link>
                </Card>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-teal-500" />
                <h2 className="text-xl font-bold text-gray-900">Trending now</h2>
              </div>
              <Card className="bg-white rounded-2xl shadow-sm divide-y">
                {trendingPlaces.map((place, i) => (
                  <button
                    key={i}
                    onClick={() => setSearchQuery(place.name)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-teal-50 transition-colors"
                  >
                    <span className="text-xl">{place.icon}</span>
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-gray-900">{place.name}</p>
                    </div>
                    <span className="text-xs font-semibold text-teal-600 bg-teal-50 px-2 py-1 rounded-full">{place.trend}</span>
                  </button>
                ))}
              </Card>
            </div>
          </Section>

          {/* Popular Destinations */}
          <Section className="mb-16">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-gray-900">Popular destinations</h2>
              <Link to="/destinations" className="text-teal-600 hover:text-teal-700 text-sm font-medium flex items-center gap-1">
                See all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {popularDestinations.map((dest, i) => (
                <div
                  key={i}
                  className="relative group overflow-hidden rounded-2xl cursor-pointer shadow-lg hover:shadow-2xl transition-shadow"
                  onClick={() => handleSelect({ name: dest.name, lat: dest.lat, lon: dest.lon, image: dest.image })}
                >
                  <div className="aspect-[3/4] relative">
                    <img src={dest.image} alt={dest.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute top-3 right-3 bg-white/90 px-2 py-1 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                      <span className="text-xs font-semibold">{dest.rating}</span>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <h3 className="text-lg font-bold text-white mb-0.5">{dest.name}</h3>
                      <p className="text-xs text-white/80">{dest.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </main>

      <AIChatWidget />
    </div>
  );
}
