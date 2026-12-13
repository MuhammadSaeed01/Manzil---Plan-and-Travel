import {
  ChevronDown,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Route,
  Save,
  Sparkles,
  Trash2,
  WifiOff,
} from "lucide-react";
import { useEffect, useState } from "react";
import { eachDayOfInterval, format, parseISO } from "date-fns";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { Input } from "../ui/input";
import { useTripContext } from "../../contexts/trip-context";
import { toast } from "sonner";
import { geocodePlace } from "../../lib/geocode";
import { calculateOptimizedRoute, OptimizedRouteResult } from "../../lib/routing";
import { askTravelAI } from "../../lib/ai";
import { saveTripOffline } from "../../lib/offline";

interface ItineraryViewProps {
  startDate: string;
  endDate: string;
  days: any[];
  setDays: React.Dispatch<React.SetStateAction<any[]>>;
  selectedDayIndex: number;
  setSelectedDayIndex: (idx: number) => void;
  optimizedRoute: OptimizedRouteResult | null;
  setOptimizedRoute: (route: OptimizedRouteResult | null) => void;
  onOpenOffline?: () => void;
}

export function ItineraryView({
  startDate,
  endDate,
  days,
  setDays,
  selectedDayIndex,
  setSelectedDayIndex,
  optimizedRoute,
  setOptimizedRoute,
  onOpenOffline,
}: ItineraryViewProps) {
  const { tripData, updateItinerary } = useTripContext();
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [activeInput, setActiveInput] = useState<{ dayIndex: number; placeIndex: number } | null>(null);
  const [optimizingDay, setOptimizingDay] = useState<number | null>(null);
  const [autoFillingDay, setAutoFillingDay] = useState<number | null>(null);

  useEffect(() => {
    if (days.length > 0) return;

    if (tripData.itinerary && tripData.itinerary.length > 0) {
      setDays(
        tripData.itinerary.map((d, idx) => ({
          ...d,
          isOpen: d.isOpen ?? idx === 0,
          places: d.places || [],
        }))
      );
      return;
    }

    if (startDate && endDate) {
      try {
        const start = parseISO(startDate);
        const end = parseISO(endDate);
        if (end >= start) {
          const daysList = eachDayOfInterval({ start, end });
          const generatedDays = daysList.map((date, index) => ({
            day: format(date, "EEEE, MMMM d"),
            date: format(date, "yyyy"),
            isOpen: index === 0,
            location: tripData.title || "",
            hotel: "",
            places: [],
          }));
          setDays(generatedDays);
          return;
        }
      } catch {
        // fall through
      }
    }

    setDays([
      {
        day: "Day 1",
        date: "",
        isOpen: true,
        location: tripData.title || "",
        hotel: "",
        places: [],
      },
    ]);
  }, [startDate, endDate, tripData.itinerary, tripData.title, days.length, setDays]);

  const toggleDay = (index: number) => {
    setDays((prev) =>
      prev.map((day, i) => (i === index ? { ...day, isOpen: !day.isOpen } : day))
    );
  };

  const addAnotherDay = () => {
    setDays((prev) => {
      const nextNum = prev.length + 1;
      let dayLabel = `Day ${nextNum}`;
      let yearLabel = "";

      if (startDate) {
        try {
          const base = parseISO(startDate);
          const nextDate = new Date(base);
          nextDate.setDate(base.getDate() + prev.length);
          dayLabel = format(nextDate, "EEEE, MMMM d");
          yearLabel = format(nextDate, "yyyy");
        } catch {
          dayLabel = `Day ${nextNum}`;
        }
      }

      return [
        ...prev,
        {
          day: dayLabel,
          date: yearLabel,
          isOpen: true,
          location: tripData.title || "",
          hotel: "",
          places: [],
        },
      ];
    });
  };

  const updateDayField = (dayIndex: number, field: string, value: string) => {
    setDays((prev) =>
      prev.map((day, i) => (i === dayIndex ? { ...day, [field]: value } : day))
    );
  };

  const updatePlace = (dayIndex: number, placeId: string | number, field: string, value: any) => {
    setDays((prev) =>
      prev.map((day, i) =>
        i === dayIndex
          ? {
              ...day,
              places: (day.places || []).map((place: any) =>
                place.id === placeId ? { ...place, [field]: value } : place
              ),
            }
          : day
      )
    );
  };

  const deletePlace = (dayIndex: number, placeId: string | number) => {
    setDays((prev) =>
      prev.map((day, i) =>
        i === dayIndex
          ? {
              ...day,
              places: (day.places || []).filter((place: any) => place.id !== placeId),
            }
          : day
      )
    );
  };

  const handleOptimizeRoute = async (dayIndex: number) => {
    const day = days[dayIndex];
    const places = (day?.places || []).filter((p: any) => p.name?.trim() || (p.lat && p.lng));

    if (places.length < 2) {
      toast.info("Add at least 2 places to optimize your route (or click on the map to pin places).");
      return;
    }

    setSelectedDayIndex(dayIndex);
    setOptimizingDay(dayIndex);

    try {
      const result = await calculateOptimizedRoute(places, {
        reorder: true,
        destinationBias: tripData.coords,
        destinationName: day.location || tripData.title,
      });

      if (!result) {
        toast.error("Could not locate enough stops on the map. Pick places from the search suggestions.");
        setOptimizingDay(null);
        return;
      }

      const updatedDays = days.map((d, i) =>
        i === dayIndex ? { ...d, places: result.orderedStops } : d
      );
      setDays(updatedDays);
      updateItinerary(updatedDays);
      setOptimizedRoute(result);

      const km = (result.totalDistanceMeters / 1000).toFixed(1);
      const mins = Math.max(1, Math.round(result.totalTimeSeconds / 60));
      const savedMsg =
        result.distanceSavedMeters > 100
          ? ` — saved ${(result.distanceSavedMeters / 1000).toFixed(1)} km!`
          : "!";
      toast.success(`Route optimized (${km} km, ~${mins} min)${savedMsg}`);
    } catch (err) {
      console.error("Optimize route error:", err);
      toast.error("Route optimization encountered an error.");
    }

    setOptimizingDay(null);
  };

  const handleAutoFillDay = async (dayIndex: number) => {
    const day = days[dayIndex];
    const dest = day?.location || tripData.title;
    if (!dest) {
      toast.info("Enter a Location or destination first to auto-fill.");
      return;
    }

    setAutoFillingDay(dayIndex);
    setSelectedDayIndex(dayIndex);

    const { content } = await askTravelAI([
      {
        role: "user",
        content: `Suggest 4 real must-visit stops for one day in "${dest}". Return ONLY a valid JSON array of short place names (no descriptions, just searchable landmark/restaurant names), e.g. ["Place 1", "Place 2", "Place 3", "Place 4"].`,
      },
    ]);

    let placeNames: string[] = [];
    try {
      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) {
        placeNames = parsed.map((p) => (typeof p === "string" ? p : p?.name || "")).filter(Boolean);
      }
    } catch {
      placeNames = [
        `${dest} City Center`,
        `${dest} Main Museum`,
        `${dest} Botanical Park`,
        `${dest} Old Market`,
      ];
    }

    const newPlaces: any[] = [];
    for (let i = 0; i < placeNames.slice(0, 4).length; i++) {
      const name = placeNames[i];
      const found = await geocodePlace(`${name}, ${dest}`, tripData.coords, 1);
      newPlaces.push({
        id: `${Date.now()}-${i}`,
        name,
        lat: found[0]?.lat ?? null,
        lng: found[0]?.lng ?? null,
      });
    }

    const updatedDays = days.map((d, i) =>
      i === dayIndex
        ? { ...d, isOpen: true, places: [...(d.places || []), ...newPlaces] }
        : d
    );
    setDays(updatedDays);
    updateItinerary(updatedDays);
    setAutoFillingDay(null);
    toast.success(`Auto-filled ${newPlaces.length} places for ${day.day}!`);
  };

  const saveItinerary = () => {
    updateItinerary(days);
    toast.success("Itinerary saved successfully!");
  };

  const handleQuickSaveOffline = async () => {
    const pkg = await saveTripOffline({ ...tripData, itinerary: days }, tripData.coords);
    toast.success(
      `Saved "${pkg.destination}" offline (${pkg.tilesCached} map tiles cached)!`
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Itinerary & Route Optimizer</h1>
          <p className="text-sm text-gray-600 mt-1">
            Add stops, pin places on the map, or click Optimize Route to auto-arrange the shortest path
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleQuickSaveOffline}
            className="rounded-xl border-teal-200 text-teal-700 hover:bg-teal-50"
          >
            <WifiOff className="w-4 h-4 mr-1.5" /> Save Offline
          </Button>
          {onOpenOffline && (
            <Button variant="ghost" size="sm" onClick={onOpenOffline} className="rounded-xl text-gray-600">
              Offline Manager
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {days.map((daySection: any, index: number) => (
          <Card
            key={index}
            onClick={() => setSelectedDayIndex(index)}
            className={`overflow-hidden rounded-2xl border shadow-sm transition-all ${
              selectedDayIndex === index ? "border-teal-500 ring-2 ring-teal-200" : "border-gray-200"
            }`}
          >
            <Collapsible open={daySection.isOpen} onOpenChange={() => toggleDay(index)}>
              <CollapsibleTrigger className="w-full text-left">
                <div className="p-5 flex items-center justify-between bg-white hover:bg-gray-50/70 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{daySection.day}</h3>
                      <p className="text-xs text-gray-500">
                        {daySection.date ? `${daySection.date} · ` : ""}
                        {(daySection.places || []).length} stops
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-gray-500 transition-transform ${
                      daySection.isOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <div className="p-5 pt-2 space-y-4 border-t border-gray-100">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Input
                      placeholder="Location / Neighborhood"
                      value={daySection.location || ""}
                      onChange={(e) => updateDayField(index, "location", e.target.value)}
                      className="rounded-xl"
                    />
                    <Input
                      placeholder="Hotel / Stay"
                      value={daySection.hotel || ""}
                      onChange={(e) => updateDayField(index, "hotel", e.target.value)}
                      className="rounded-xl"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Stops (ordered)
                    </label>

                    {(daySection.places || []).map((place: any, i: number) => (
                      <div key={place.id} className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-teal-100 text-teal-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                          {i + 1}
                        </span>

                        <div className="w-full relative">
                          <Input
                            value={place.name}
                            onChange={async (e) => {
                              const value = e.target.value;
                              updatePlace(index, place.id, "name", value);
                              setActiveInput({ dayIndex: index, placeIndex: i });
                              if (value.length > 2) {
                                const results = await geocodePlace(value, tripData.coords);
                                setSuggestions(results || []);
                              } else {
                                setSuggestions([]);
                              }
                            }}
                            placeholder={`Enter stop ${i + 1} (or click map)...`}
                            className="rounded-xl pr-8"
                          />
                          {typeof place.lat === "number" && (
                            <span
                              title="Pinned on map"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-teal-600"
                            >
                              <MapPin className="w-4 h-4" />
                            </span>
                          )}

                          {activeInput?.dayIndex === index &&
                            activeInput?.placeIndex === i &&
                            suggestions.length > 0 && (
                              <div className="bg-white border rounded-xl shadow-xl mt-1 z-30 absolute left-0 right-0 max-h-52 overflow-y-auto">
                                {suggestions.map((s: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className="px-3 py-2.5 text-sm hover:bg-teal-50 cursor-pointer border-b border-gray-50 last:border-0"
                                    onClick={(ev) => {
                                      ev.stopPropagation();
                                      setDays((prev) =>
                                        prev.map((d, dIdx) =>
                                          dIdx === index
                                            ? {
                                                ...d,
                                                places: d.places.map((p: any) =>
                                                  p.id === place.id
                                                    ? { ...p, name: s.name, lat: s.lat, lng: s.lng }
                                                    : p
                                                ),
                                              }
                                            : d
                                        )
                                      );
                                      setSuggestions([]);
                                      setActiveInput(null);
                                    }}
                                  >
                                    {s.name}
                                  </div>
                                ))}
                              </div>
                            )}
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deletePlace(index, place.id);
                          }}
                          className="p-2 text-gray-400 hover:text-red-500 rounded-lg"
                          aria-label="Delete stop"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const newPlace = {
                          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          name: "",
                          lat: null,
                          lng: null,
                        };
                        setDays((prev) =>
                          prev.map((d, dIdx) =>
                            dIdx === index ? { ...d, places: [...(d.places || []), newPlace] } : d
                          )
                        );
                      }}
                      className="w-full border border-dashed border-gray-300 rounded-xl p-2.5 text-sm text-gray-600 hover:border-teal-400 hover:bg-teal-50/40 transition-colors"
                    >
                      + Add Place
                    </button>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={autoFillingDay === index}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAutoFillDay(index);
                        }}
                        className="rounded-xl border-teal-200 text-teal-700 hover:bg-teal-50"
                      >
                        {autoFillingDay === index ? (
                          <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 mr-1.5" />
                        )}
                        Auto-fill day
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        disabled={optimizingDay === index}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOptimizeRoute(index);
                        }}
                        className="rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 text-white hover:from-teal-600 hover:to-emerald-700"
                      >
                        {optimizingDay === index ? (
                          <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                        ) : (
                          <Route className="w-4 h-4 mr-1.5" />
                        )}
                        Optimize Route
                      </Button>
                    </div>

                    {/* Optimized Route Details Card */}
                    {selectedDayIndex === index && optimizedRoute && (
                      <div className="mt-4 p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Navigation className="w-4 h-4 text-teal-700" />
                            <span className="text-sm font-bold text-teal-900">
                              Optimized Route ({(optimizedRoute.totalDistanceMeters / 1000).toFixed(1)} km ·{" "}
                              {Math.max(1, Math.round(optimizedRoute.totalTimeSeconds / 60))} min)
                            </span>
                          </div>
                          <a
                            href={optimizedRoute.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                          >
                            Export to Google Maps <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        {optimizedRoute.legs.length > 0 && (
                          <div className="space-y-1.5 text-xs text-teal-800">
                            {optimizedRoute.legs.map((leg, lIdx) => (
                              <div key={lIdx} className="flex items-center justify-between bg-white/70 px-3 py-1.5 rounded-lg">
                                <span className="truncate pr-2">
                                  {lIdx + 1}. {leg.fromName} → {leg.toName}
                                </span>
                                <span className="font-semibold flex-shrink-0">
                                  {(leg.distanceMeters / 1000).toFixed(1)} km · {Math.max(1, Math.round(leg.travelTimeSeconds / 60))}m
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-4 mt-8">
        <Button onClick={addAnotherDay} variant="outline" className="rounded-xl px-6">
          <Plus className="w-4 h-4 mr-2" /> Add another day
        </Button>
        <Button
          onClick={saveItinerary}
          className="bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white rounded-xl px-6 shadow-md"
        >
          <Save className="w-4 h-4 mr-2" /> Save Itinerary
        </Button>
      </div>
    </div>
  );
}
