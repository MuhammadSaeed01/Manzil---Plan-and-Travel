import {
  Bell,
  Search,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  BookOpen,
  Mail,
  Compass,
  Calendar,
  UserPlus,
  Wifi,
  WifiOff,
  Route,
  Map as MapIcon,
  Info,
  MapPin,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { Input } from "./ui/input";
import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import ManzilLogo from "./ManzilLogo";
import { useAuth } from "../contexts/auth-context";
import { useTripContext } from "../contexts/trip-context";
import { getOfflineTrips } from "../lib/offline";
import { geocodePlace, GeocodedPlace } from "../lib/geocode";

export function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const [navResults, setNavResults] = useState<GeocodedPlace[]>([]);
  const [navSearchOpen, setNavSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user, isLoggedIn, logout, addRecentDestination } = useAuth();
  const { startFreshTrip } = useTripContext();
  const offlineCount = getOfflineTrips().length;

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) setNavSearchOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!navSearch.trim() || navSearch.trim().length < 2) {
      setNavResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const results = await geocodePlace(navSearch.trim(), undefined, 5);
      setNavResults(results);
      setNavSearchOpen(results.length > 0);
    }, 300);
    return () => clearTimeout(timer);
  }, [navSearch]);

  const handleSelectNavPlace = (place: GeocodedPlace) => {
    setNavSearch("");
    setNavResults([]);
    setNavSearchOpen(false);
    addRecentDestination({
      name: place.name,
      lat: place.lat,
      lon: place.lng,
      timestamp: Date.now(),
    });
    sessionStorage.setItem(
      "currentTrip",
      JSON.stringify({
        destination: place.name,
        coords: { lat: place.lat, lon: place.lng },
        startDate: "",
        endDate: "",
        tripmates: [],
      })
    );
    startFreshTrip({
      title: place.name,
      coords: { lat: place.lat, lon: place.lng },
    });
    navigate("/trip?section=itinerary");
  };

  const navLinks = [
    { label: "Home", to: "/", icon: Home },
    { label: "Plan a Trip", to: "/create-trip", icon: Calendar },
    { label: "Trip Workspace & Route Optimizer", to: "/trip?section=itinerary", icon: Route },
    { label: "Offline Trips", to: "/trip?section=offline", icon: WifiOff },
    { label: "Destinations Map", to: "/destinations", icon: Compass },
    { label: "Travel Guides", to: "/blog", icon: BookOpen },
    { label: "API & Tech Info", to: "/api-info", icon: Info },
    { label: "Contact", to: "/contact", icon: Mail },
  ];

  return (
    <>
      <nav className="border-b border-gray-200 bg-white sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Left: Hamburger + Logo */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDrawerOpen(true)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5 text-gray-700" />
              </button>
              <ManzilLogo size="sm" linkTo="/" />
            </div>

            {/* Center: Search */}
            <div className="relative hidden md:block flex-1 max-w-md" ref={searchRef}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                onFocus={() => navResults.length > 0 && setNavSearchOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && navResults[0]) {
                    handleSelectNavPlace(navResults[0]);
                  }
                }}
                placeholder="Search destinations..."
                className="pl-10 w-full bg-gray-50 border-gray-200 rounded-full focus:ring-teal-300 focus:border-teal-400"
              />
              {navSearchOpen && navResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-100 max-h-64 overflow-y-auto z-50">
                  {navResults.map((place, idx) => (
                    <button
                      key={`${place.name}-${idx}`}
                      type="button"
                      onClick={() => handleSelectNavPlace(place)}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-teal-50 flex items-center gap-2.5 border-b border-gray-50 last:border-0"
                    >
                      <MapPin className="w-4 h-4 text-teal-600 flex-shrink-0" />
                      <span className="truncate text-gray-800">{place.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Online status + Notifications + Account */}
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/trip?section=offline"
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  isOnline
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
                title="Offline Access Manager"
              >
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                <span>{isOnline ? "Online" : "Offline"}</span>
                {offlineCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 bg-teal-600 text-white rounded-full text-[10px] leading-none">
                    {offlineCount}
                  </span>
                )}
              </Link>

              <div className="relative hidden sm:block" ref={notifRef}>
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5 text-gray-600" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-teal-500 rounded-full" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-3 w-72 bg-white rounded-xl shadow-xl border p-3 z-50 text-sm">
                    <p className="font-semibold text-gray-900 mb-2">Travel Updates</p>
                    <div className="space-y-2 text-xs text-gray-600">
                      <Link
                        to="/trip?section=itinerary"
                        onClick={() => setNotifOpen(false)}
                        className="block p-2.5 rounded-lg bg-teal-50 hover:bg-teal-100 transition-colors"
                      >
                        <p className="font-semibold text-teal-800 flex items-center gap-1.5">
                          <MapIcon className="w-3.5 h-3.5" /> Route Optimization Ready
                        </p>
                        <p className="text-teal-700 mt-0.5">Auto-order stops using TomTom Routing.</p>
                      </Link>
                      <Link
                        to="/trip?section=offline"
                        onClick={() => setNotifOpen(false)}
                        className="block p-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                      >
                        <p className="font-semibold text-gray-800">Offline Trips Saved: {offlineCount}</p>
                        <p className="text-gray-500 mt-0.5">Download itineraries & map tiles anytime.</p>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {isLoggedIn ? (
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="w-8 h-8 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-lg flex items-center justify-center text-white transition-all hover:scale-105 shadow-lg shadow-teal-500/20"
                    aria-label="User Profile"
                  >
                    <span className="text-sm font-bold">{user?.name?.[0]?.toUpperCase() || "U"}</span>
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 mt-3 w-56 bg-white rounded-xl shadow-lg border py-2 z-50">
                      <div className="px-4 py-2 border-b mb-1">
                        <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                        <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                      </div>
                      <Link
                        to="/account"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-gray-50 text-sm text-gray-700"
                      >
                        <Settings className="w-4 h-4" /> Account & Settings
                      </Link>
                      <button
                        className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-gray-50 text-sm w-full text-left text-red-500"
                        onClick={async () => {
                          await logout();
                          setMenuOpen(false);
                          navigate("/");
                        }}
                      >
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    to="/login"
                    className="hidden sm:block text-sm font-medium text-gray-700 hover:text-teal-600 px-3 py-2 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    className="text-sm font-semibold px-4 py-2 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-full shadow-lg shadow-teal-500/20 hover:scale-105 transition-all"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Slide-out Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/40 z-[200] backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed top-0 left-0 bottom-0 w-[300px] bg-white z-[201] shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b">
                <ManzilLogo size="sm" linkTo="/" />
                <button onClick={() => setDrawerOpen(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              {isLoggedIn && (
                <div className="px-4 py-4 border-b bg-gradient-to-r from-teal-50 to-emerald-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl flex items-center justify-center text-white font-bold">
                      {user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{user?.name}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex-1 overflow-y-auto py-3">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-3 px-5 py-3.5 text-gray-700 hover:bg-teal-50 hover:text-teal-700 transition-colors text-sm font-medium"
                  >
                    <link.icon className="w-5 h-5 flex-shrink-0" />
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="border-t p-4">
                {isLoggedIn ? (
                  <div className="space-y-1">
                    <Link
                      to="/account"
                      onClick={() => setDrawerOpen(false)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl text-sm font-medium"
                    >
                      <Settings className="w-5 h-5" /> Account Settings
                    </Link>
                    <button
                      onClick={async () => {
                        await logout();
                        setDrawerOpen(false);
                        navigate("/");
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-red-500 hover:bg-red-50 rounded-xl text-sm font-medium transition-colors"
                    >
                      <LogOut className="w-5 h-5" /> Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link
                      to="/login"
                      onClick={() => setDrawerOpen(false)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-gray-100 rounded-xl text-sm font-medium"
                    >
                      <User className="w-5 h-5" /> Log in
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setDrawerOpen(false)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-teal-500/20"
                    >
                      <UserPlus className="w-5 h-5" /> Create Account
                    </Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
