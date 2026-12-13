import {
  ArrowLeft,
  ArrowRight,
  Bike,
  BookOpen,
  Building2,
  Calendar,
  Camera,
  Check,
  Heart,
  Landmark,
  Loader2,
  MapPin,
  Mountain,
  Music,
  Palmtree,
  ShoppingBag,
  Sparkles,
  Tent,
  Users,
  UtensilsCrossed,
  Waves,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Navigation } from "../components/navigation";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useTripContext } from "../contexts/trip-context";
import { tripsAPI } from "../lib/api";
import { askTravelAI } from "../lib/ai";
import { geocodePlace } from "../lib/geocode";

const travelTypes = [
  { id: "solo", label: "Solo", icon: Mountain, desc: "Just me" },
  { id: "couple", label: "Couple", icon: Heart, desc: "Romantic getaway" },
  { id: "family", label: "Family", icon: Users, desc: "With kids & parents" },
  { id: "friends", label: "Friends", icon: Palmtree, desc: "Group adventure" },
  { id: "business", label: "Business", icon: Building2, desc: "Work trip" },
  { id: "backpacking", label: "Backpacking", icon: Tent, desc: "Budget travel" },
];

const budgetOptions = [
  { id: "budget", label: "Budget", range: "₹5K - ₹15K / person", emoji: "💰" },
  { id: "moderate", label: "Moderate", range: "₹15K - ₹40K / person", emoji: "💎" },
  { id: "luxury", label: "Luxury", range: "₹40K - ₹1L+ / person", emoji: "👑" },
  { id: "no-limit", label: "No Limit", range: "Sky's the limit", emoji: "✨" },
];

const interestOptions = [
  { id: "food", label: "Food & Dining", icon: UtensilsCrossed },
  { id: "photography", label: "Photography", icon: Camera },
  { id: "nightlife", label: "Nightlife", icon: Music },
  { id: "shopping", label: "Shopping", icon: ShoppingBag },
  { id: "history", label: "History & Culture", icon: Landmark },
  { id: "beach", label: "Beach & Water", icon: Waves },
  { id: "adventure", label: "Adventure", icon: Mountain },
  { id: "relaxation", label: "Relaxation", icon: BookOpen },
  { id: "nature", label: "Nature & Wildlife", icon: Palmtree },
  { id: "sports", label: "Sports & Fitness", icon: Bike },
];

const TOTAL_STEPS = 5;

export default function CreateTrip() {
  const navigate = useNavigate();
  const { setFullTripData } = useTripContext();

  const [step, setStep] = useState(1);
  const [destination, setDestination] = useState("");
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [travelType, setTravelType] = useState("solo");
  const [numberOfPersons, setNumberOfPersons] = useState(1);
  const [ageRange, setAgeRange] = useState<[number, number]>([18, 65]);
  const [budgetPreference, setBudgetPreference] = useState("moderate");
  const [interests, setInterests] = useState<string[]>(["history", "food"]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const preselected = sessionStorage.getItem("selectedDestination");
    if (preselected) {
      try {
        const parsed = JSON.parse(preselected);
        if (parsed?.name) setDestination(parsed.name);
        if (parsed?.lat && parsed?.lon) {
          setSelectedCoords({ lat: parsed.lat, lon: parsed.lon });
        }
      } catch {
        // ignore
      }
      sessionStorage.removeItem("selectedDestination");
    }
  }, []);

  const fetchPlaces = async (value: string) => {
    if (!value.trim()) {
      setSuggestions([]);
      return;
    }
    const results = await geocodePlace(value, undefined, 5);
    setSuggestions(results);
  };

  const toggleInterest = (id: string) => {
    setInterests((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  // Fixed step validation matching actual UI steps 1..5!
  const canProceed = () => {
    switch (step) {
      case 1:
        return Boolean(destination.trim());
      case 2:
        return Boolean(travelType);
      case 3:
        return true; // age range always valid
      case 4:
        return Boolean(budgetPreference);
      case 5:
        return interests.length > 0;
      default:
        return false;
    }
  };

  const handleGenerateAndStart = async () => {
    setGenerating(true);

    let numDays = 3;
    if (startDate && endDate) {
      numDays = Math.min(
        10,
        Math.max(
          1,
          Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
        )
      );
    }

    let coords = selectedCoords;
    if (!coords) {
      const geo = await geocodePlace(destination, undefined, 1);
      coords = geo.length > 0 ? { lat: geo[0].lat, lon: geo[0].lng } : { lat: 20.5937, lon: 78.9629 };
    }

    let itineraryData: any[] = [];
    const interestLabels = interests
      .map((id) => interestOptions.find((o) => o.id === id)?.label || id)
      .join(", ");

    try {
      const { content } = await askTravelAI([
        {
          role: "user",
          content: `Create a ${numDays}-day travel itinerary for "${destination}".
Traveler profile: ${travelType}, ${numberOfPersons} person(s), age ${ageRange[0]}-${ageRange[1]}, budget: ${budgetPreference}, interests: ${interestLabels}.
Return ONLY valid JSON array (no markdown):
[
  {
    "day": "Day 1",
    "date": "",
    "location": "Area/Neighborhood",
    "hotel": "Recommended hotel name",
    "places": [
      {"id": "1", "name": "Specific Place Name"},
      {"id": "2", "name": "Specific Place Name 2"}
    ]
  }
]
Include 3-4 real specific places per day.`,
        },
      ]);

      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) {
        itineraryData = parsed;
      }
    } catch (err) {
      console.error("AI itinerary generation error:", err);
    }

    if (itineraryData.length === 0) {
      itineraryData = Array.from({ length: numDays }, (_, i) => ({
        day: `Day ${i + 1}`,
        date: "",
        location: destination,
        hotel: `${destination.split(",")[0]} Central Stay`,
        places: [
          { id: `${Date.now()}-${i}-1`, name: `${destination.split(",")[0]} Old Town` },
          { id: `${Date.now()}-${i}-2`, name: `${destination.split(",")[0]} Main Landmark` },
          { id: `${Date.now()}-${i}-3`, name: `${destination.split(",")[0]} Food Market` },
        ],
      }));
    }

    // Geocode Day 1 stops so map immediately shows pins!
    if (itineraryData[0]?.places?.length) {
      for (let i = 0; i < itineraryData[0].places.length; i++) {
        const stop = itineraryData[0].places[i];
        if (!stop.lat || !stop.lng) {
          const found = await geocodePlace(`${stop.name.split(" - ")[0]}, ${destination}`, coords, 1);
          if (found[0]) {
            stop.lat = found[0].lat;
            stop.lng = found[0].lng;
          }
        }
      }
    }

    const budgetMap: Record<string, number> = {
      budget: 15000 * numberOfPersons,
      moderate: 40000 * numberOfPersons,
      luxury: 100000 * numberOfPersons,
      "no-limit": 200000 * numberOfPersons,
    };
    const budgetTotal = budgetMap[budgetPreference] || 40000;

    let savedTripId: number | null = null;
    try {
      const tripResponse = await tripsAPI.createTrip({
        destination,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        persons: numberOfPersons,
        travelType,
        ageRange,
        budget: budgetPreference,
        interests,
        itinerary: { days: itineraryData, coords },
      });
      savedTripId = tripResponse?.id ?? null;
    } catch {
      // Guest / offline mode continues smoothly with local storage
    }

    setFullTripData({
      id: savedTripId,
      title: destination,
      startDate,
      endDate,
      coords,
      itinerary: itineraryData,
      budget: {
        total: budgetTotal,
        spent: 0,
        expenses: [],
        categories: [],
      },
      filters: {
        travelType,
        ageRange,
        budgetPreference,
        interests,
        numberOfPersons,
      },
    });

    sessionStorage.setItem(
      "currentTrip",
      JSON.stringify({ destination, startDate, endDate, coords, tripmates: [] })
    );

    setGenerating(false);
    navigate(savedTripId ? `/trip?tripId=${savedTripId}&section=itinerary` : "/trip?section=itinerary", {
      state: { destination, startDate, endDate, coords },
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-emerald-50">
      <Navigation />
      <main className="max-w-2xl mx-auto px-6 py-12">
        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 mb-10">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${
                  i + 1 < step
                    ? "bg-teal-500 text-white"
                    : i + 1 === step
                    ? "bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-lg scale-110"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {i + 1 < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              {i < TOTAL_STEPS - 1 && (
                <div className={`w-8 h-0.5 ${i + 1 < step ? "bg-teal-500" : "bg-gray-200"}`} />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">Where are you heading?</h1>
                <p className="text-gray-500">Pick your dream destination</p>
              </div>
              <Card className="p-8 bg-white rounded-3xl shadow-xl border-0 space-y-6">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">Destination</Label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      value={destination}
                      onChange={(e) => {
                        setDestination(e.target.value);
                        setSelectedCoords(null);
                        fetchPlaces(e.target.value);
                      }}
                      placeholder="e.g., Paris, Tokyo, Goa..."
                      className="pl-12 h-14 text-lg rounded-2xl border-gray-200"
                    />
                    {suggestions.length > 0 && (
                      <div className="absolute w-full bg-white border mt-2 rounded-xl shadow-lg z-50 max-h-60 overflow-y-auto">
                        {suggestions.map((place, index) => (
                          <div
                            key={index}
                            className="p-3 hover:bg-teal-50 cursor-pointer text-sm"
                            onClick={() => {
                              setDestination(place.name);
                              setSelectedCoords({ lat: place.lat, lon: place.lng });
                              setSuggestions([]);
                            }}
                          >
                            {place.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">Start date</Label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="pl-12 h-12 rounded-2xl" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-2 block">End date</Label>
                    <div className="relative">
                      <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="pl-12 h-12 rounded-2xl" />
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">Who's traveling?</h1>
                <p className="text-gray-500">This helps us tailor your experience</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                {travelTypes.map((type) => {
                  const Icon = type.icon;
                  const selected = travelType === type.id;
                  return (
                    <Card
                      key={type.id}
                      onClick={() => setTravelType(type.id)}
                      className={`p-5 rounded-2xl cursor-pointer transition-all text-center ${
                        selected ? "border-2 border-teal-500 bg-teal-50 shadow-lg" : "border-2 border-transparent bg-white"
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center ${
                          selected ? "bg-teal-500 text-white" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <p className="font-semibold text-gray-900 text-sm">{type.label}</p>
                      <p className="text-xs text-gray-500 mt-1">{type.desc}</p>
                    </Card>
                  );
                })}
              </div>

              <Card className="p-6 bg-white rounded-2xl border-0 shadow-md">
                <Label className="text-sm font-medium text-gray-700 mb-3 block">How many travelers?</Label>
                <div className="flex items-center gap-4">
                  <Button variant="outline" size="sm" className="rounded-xl w-10 h-10" onClick={() => setNumberOfPersons(Math.max(1, numberOfPersons - 1))}>
                    -
                  </Button>
                  <span className="text-2xl font-bold text-gray-900 w-10 text-center">{numberOfPersons}</span>
                  <Button variant="outline" size="sm" className="rounded-xl w-10 h-10" onClick={() => setNumberOfPersons(Math.min(20, numberOfPersons + 1))}>
                    +
                  </Button>
                  <span className="text-sm text-gray-500 ml-2">{numberOfPersons === 1 ? "person" : "people"}</span>
                </div>
              </Card>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">Age range of travelers</h1>
                <p className="text-gray-500">Helps us suggest age-appropriate activities</p>
              </div>
              <Card className="p-8 bg-white rounded-3xl shadow-xl border-0 space-y-6">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    Youngest traveler: <span className="text-teal-600 font-bold">{ageRange[0]} years</span>
                  </Label>
                  <input
                    type="range"
                    min={1}
                    max={90}
                    value={ageRange[0]}
                    onChange={(e) => setAgeRange([parseInt(e.target.value), Math.max(parseInt(e.target.value), ageRange[1])])}
                    className="w-full accent-teal-500"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    Oldest traveler: <span className="text-teal-600 font-bold">{ageRange[1]} years</span>
                  </Label>
                  <input
                    type="range"
                    min={1}
                    max={90}
                    value={ageRange[1]}
                    onChange={(e) => setAgeRange([Math.min(ageRange[0], parseInt(e.target.value)), parseInt(e.target.value)])}
                    className="w-full accent-teal-500"
                  />
                </div>
              </Card>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">What's your budget?</h1>
                <p className="text-gray-500">We'll match recommendations to your wallet</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {budgetOptions.map((opt) => {
                  const selected = budgetPreference === opt.id;
                  return (
                    <Card
                      key={opt.id}
                      onClick={() => setBudgetPreference(opt.id)}
                      className={`p-6 rounded-2xl cursor-pointer transition-all text-center ${
                        selected ? "border-2 border-teal-500 bg-teal-50 shadow-lg" : "border-2 border-transparent bg-white"
                      }`}
                    >
                      <span className="text-3xl block mb-2">{opt.emoji}</span>
                      <p className="font-semibold text-gray-900">{opt.label}</p>
                      <p className="text-xs text-gray-500 mt-1">{opt.range}</p>
                    </Card>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div key="step5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">What are you into?</h1>
                <p className="text-gray-500">Pick all that excite you (at least one)</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {interestOptions.map((opt) => {
                  const Icon = opt.icon;
                  const selected = interests.includes(opt.id);
                  return (
                    <Card
                      key={opt.id}
                      onClick={() => toggleInterest(opt.id)}
                      className={`p-4 rounded-2xl cursor-pointer transition-all flex items-center gap-3 ${
                        selected ? "border-2 border-teal-500 bg-teal-50" : "border-2 border-transparent bg-white"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          selected ? "bg-teal-500 text-white" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-medium text-gray-900">{opt.label}</span>
                      {selected && <Check className="w-4 h-4 text-teal-500 ml-auto" />}
                    </Card>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between mt-8">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep(step - 1)} className="rounded-2xl px-6 h-12">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
          ) : (
            <div />
          )}

          {step < TOTAL_STEPS ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-2xl px-6 h-12 shadow-lg disabled:opacity-40"
            >
              Next <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleGenerateAndStart}
              disabled={!canProceed() || generating}
              className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-2xl px-8 h-12 shadow-lg disabled:opacity-40"
            >
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" /> AI is planning your trip...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" /> Generate Itinerary with AI
                </>
              )}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
