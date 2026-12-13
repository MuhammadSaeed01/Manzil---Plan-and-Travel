import {
  Bot,
  Calendar,
  CheckSquare,
  Compass,
  DollarSign,
  Eye,
  Filter,
  HelpCircle,
  Map as MapIcon,
  MapPin,
  Plane,
  StickyNote,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams, useLocation } from "react-router";
import { Navigation } from "../components/navigation";
import { ScrollArea } from "../components/ui/scroll-area";
import { AssistantView } from "../components/trip-views/assistant-view";
import { BookingsView } from "../components/trip-views/bookings-view";
import { BudgetView } from "../components/trip-views/budget-view";
import { ChecklistView } from "../components/trip-views/checklist-view";
import { ExploreView } from "../components/trip-views/explore-view";
import { FiltersView } from "../components/trip-views/filters-view";
import { ItineraryView } from "../components/trip-views/itinerary-view";
import { NotesView } from "../components/trip-views/notes-view";
import { OfflineView } from "../components/trip-views/offline-view";
import { OverviewView } from "../components/trip-views/overview-view";
import { PlacesView } from "../components/trip-views/places-view";
import { SupportView } from "../components/trip-views/support-view";
import { useTripContext } from "../contexts/trip-context";
import MapView from "../components/MapView";
import { tripsAPI } from "../lib/api";
import { OptimizedRouteResult } from "../lib/routing";

interface TripLocalMeta {
  destination: string;
  startDate: string;
  endDate: string;
  tripmates: string[];
  coords?: { lat: number; lon: number };
}

export default function Trip() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const sectionParam = searchParams.get("section");
  const tripIdParam = searchParams.get("tripId");

  const [activeSection, setActiveSection] = useState(sectionParam || "overview");
  const [mobileShowMap, setMobileShowMap] = useState(false);

  const { tripData: globalTrip, setFullTripData, updateTripDetails, updateItinerary } = useTripContext();

  const [tripMeta, setTripMeta] = useState<TripLocalMeta>({
    destination: globalTrip.title || "",
    startDate: globalTrip.startDate || "",
    endDate: globalTrip.endDate || "",
    tripmates: globalTrip.tripmates || [],
    coords: globalTrip.coords,
  });

  const [days, setDaysState] = useState<any[]>(() =>
    globalTrip.itinerary?.length ? globalTrip.itinerary : []
  );
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [optimizedRoute, setOptimizedRoute] = useState<OptimizedRouteResult | null>(null);

  const setDays = useCallback(
    (updater: React.SetStateAction<any[]>) => {
      setDaysState((prev) => {
        const next = typeof updater === "function" ? (updater as (p: any[]) => any[])(prev) : updater;
        updateItinerary(next);
        return next;
      });
    },
    [updateItinerary]
  );

  useEffect(() => {
    if (sectionParam) {
      setActiveSection(sectionParam);
    }
  }, [sectionParam]);

  useEffect(() => {
    const loadFromBackendOrSession = async () => {
      if (tripIdParam) {
        const numericId = Number(tripIdParam);
        if (!Number.isNaN(numericId)) {
          try {
            const dbTrip = await tripsAPI.getTrip(numericId);
            const itin = dbTrip.itinerary || {};
            const dayList = Array.isArray(itin)
              ? itin
              : Array.isArray(itin.days)
              ? itin.days
              : Array.isArray(itin.places)
              ? itin.places
              : [];

            setFullTripData({
              id: dbTrip.id,
              shareToken: dbTrip.shareToken || null,
              title: dbTrip.destination,
              startDate: dbTrip.startDate ? String(dbTrip.startDate).slice(0, 10) : "",
              endDate: dbTrip.endDate ? String(dbTrip.endDate).slice(0, 10) : "",
              coords: itin.coords,
              itinerary: dayList,
              notes: itin.notes || "",
              attachments: itin.attachments || [],
              budget: itin.budget || globalTrip.budget,
              tripmates: itin.tripmates || [],
              placeLists: itin.placeLists || globalTrip.placeLists,
              checklist: itin.checklist || globalTrip.checklist,
              bookings: itin.bookings || [],
              filters: {
                travelType: dbTrip.travelType || "",
                ageRange: dbTrip.ageRange || [18, 65],
                budgetPreference: dbTrip.budget || "",
                interests: dbTrip.interests || [],
                numberOfPersons: dbTrip.persons || 1,
              },
            });
            setTripMeta({
              destination: dbTrip.destination,
              startDate: dbTrip.startDate ? String(dbTrip.startDate).slice(0, 10) : "",
              endDate: dbTrip.endDate ? String(dbTrip.endDate).slice(0, 10) : "",
              tripmates: itin.tripmates || [],
              coords: itin.coords,
            });
            setDaysState(dayList);
            return;
          } catch {
            // Fall through to session/local storage
          }
        }
      }

      const routeState = location.state as any;
      let parsedStored: any = null;
      try {
        const storedRaw = sessionStorage.getItem("currentTrip");
        parsedStored = storedRaw ? JSON.parse(storedRaw) : null;
      } catch {
        parsedStored = null;
      }
      const source = routeState?.destination ? routeState : parsedStored;

      if (source?.destination) {
        setTripMeta({
          destination: source.destination,
          startDate: source.startDate || "",
          endDate: source.endDate || "",
          tripmates: source.tripmates || [],
          coords: source.coords,
        });
        if (!globalTrip.title) {
          updateTripDetails(
            source.destination,
            source.startDate || "",
            source.endDate || "",
            source.coords
          );
        }
      }
    };

    loadFromBackendOrSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripIdParam]);

  const selectSection = (id: string) => {
    setActiveSection(id);
    setMobileShowMap(false);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("section", id);
      return next;
    });
  };

  const handleAddPlaceToItinerary = (place: { name: string; lat?: number; lng?: number }) => {
    const newStop = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: place.name,
      lat: place.lat ?? null,
      lng: place.lng ?? null,
    };
    const nextDays =
      days.length > 0
        ? days.map((d, idx) =>
            idx === selectedDayIndex ? { ...d, isOpen: true, places: [...(d.places || []), newStop] } : d
          )
        : [
            {
              day: "Day 1",
              date: "",
              isOpen: true,
              location: tripMeta.destination || globalTrip.title || "",
              hotel: "",
              places: [newStop],
            },
          ];
    setDays(nextDays);
  };

  const sidebarItems = [
    { id: "overview", icon: Eye, label: "Overview" },
    { id: "itinerary", icon: Calendar, label: "Itinerary & Routes" },
    { id: "places", icon: MapPin, label: "Places to Visit" },
    { id: "bookings", icon: Plane, label: "Bookings & Flights" },
    { id: "checklist", icon: CheckSquare, label: "Packing Checklist" },
    { id: "budget", icon: DollarSign, label: "Budget & Split" },
    { id: "offline", icon: WifiOff, label: "Offline Access" },
    { id: "explore", icon: Compass, label: "Explore & Guides" },
    { id: "assistant", icon: Bot, label: "AI Assistant" },
    { id: "notes", icon: StickyNote, label: "Notes & Docs" },
    { id: "filters", icon: Filter, label: "Trip Filters" },
    { id: "support", icon: HelpCircle, label: "Support" },
  ];

  const renderContent = () => {
    switch (activeSection) {
      case "assistant":
        return <AssistantView />;
      case "overview":
        return <OverviewView tripData={tripMeta} onNavigateSection={selectSection} />;
      case "explore":
        return <ExploreView onAddToItinerary={handleAddPlaceToItinerary} />;
      case "filters":
        return <FiltersView />;
      case "notes":
        return <NotesView onOpenBudget={() => selectSection("budget")} />;
      case "places":
        return <PlacesView onAddPlaceToItinerary={handleAddPlaceToItinerary} />;
      case "bookings":
        return <BookingsView />;
      case "checklist":
        return <ChecklistView />;
      case "offline":
        return (
          <OfflineView
            onLoadOfflineTrip={(pkg) => {
              if (pkg.tripData?.itinerary) setDaysState(pkg.tripData.itinerary);
              setTripMeta({
                destination: pkg.destination,
                startDate: pkg.startDate,
                endDate: pkg.endDate,
                tripmates: pkg.tripData?.tripmates || [],
                coords: pkg.tripData?.coords,
              });
              selectSection("itinerary");
            }}
          />
        );
      case "itinerary":
        return (
          <ItineraryView
            startDate={globalTrip.startDate || tripMeta.startDate}
            endDate={globalTrip.endDate || tripMeta.endDate}
            days={days}
            setDays={setDays}
            selectedDayIndex={selectedDayIndex}
            setSelectedDayIndex={setSelectedDayIndex}
            optimizedRoute={optimizedRoute}
            setOptimizedRoute={setOptimizedRoute}
            onOpenOffline={() => selectSection("offline")}
          />
        );
      case "budget":
        return <BudgetView />;
      case "support":
        return <SupportView />;
      default:
        return <OverviewView tripData={tripMeta} onNavigateSection={selectSection} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navigation />

      {/* Mobile Tab / Map Bar */}
      <div className="lg:hidden bg-white border-b px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex gap-1.5 overflow-x-auto">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => selectSection(item.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
                activeSection === item.id && !mobileShowMap
                  ? "bg-teal-600 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setMobileShowMap((v) => !v)}
          className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 text-white flex items-center gap-1 flex-shrink-0"
        >
          <MapIcon className="w-3.5 h-3.5" /> {mobileShowMap ? "List" : "Map"}
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row lg:h-[calc(100vh-64px)] lg:overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 bg-white border-r flex-col flex-shrink-0">
          <ScrollArea className="flex-1 py-4">
            <nav className="space-y-1 px-3">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive ? "bg-teal-50 text-teal-700 font-semibold" : "text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </ScrollArea>
        </aside>

        {/* Split Main Content + Map */}
        <div className="flex-1 flex flex-col lg:flex-row lg:overflow-hidden">
          <main
            className={`${
              mobileShowMap ? "hidden lg:flex" : "flex"
            } w-full lg:w-1/2 flex-col lg:h-full overflow-y-auto bg-gray-50`}
          >
            {renderContent()}
          </main>

          <div
            className={`${
              mobileShowMap ? "block h-[75vh]" : "hidden lg:block"
            } w-full lg:w-1/2 lg:h-full border-t lg:border-t-0 lg:border-l border-gray-200`}
          >
            <MapView
              coords={
                globalTrip.coords?.lat && globalTrip.coords?.lon
                  ? globalTrip.coords
                  : tripMeta.coords?.lat && tripMeta.coords?.lon
                  ? tripMeta.coords
                  : { lat: 20.5937, lon: 78.9629 }
              }
              days={days}
              setDays={setDays}
              selectedDayIndex={selectedDayIndex}
              optimizedRoute={optimizedRoute}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
