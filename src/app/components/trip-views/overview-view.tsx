import { format, parseISO } from "date-fns";
import {
  Calendar,
  CheckSquare,
  DollarSign,
  FileCheck,
  Hotel,
  Loader2,
  MapPin,
  Plane,
  Route,
  Sparkles,
  StickyNote,
  WifiOff,
} from "lucide-react";
import { useState } from "react";
import { useTripContext } from "../../contexts/trip-context";
import { askTravelAI } from "../../lib/ai";
import { saveTripOffline } from "../../lib/offline";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { toast } from "sonner";

interface OverviewViewProps {
  tripData: {
    destination: string;
    startDate: string;
    endDate: string;
  };
  onNavigateSection?: (section: string) => void;
}

export function OverviewView({ tripData, onNavigateSection }: OverviewViewProps) {
  const { tripData: globalTripData, updateItinerary } = useTripContext();
  const [aiGenerating, setAiGenerating] = useState(false);

  const generateAiItinerary = async () => {
    const destination = globalTripData.title || tripData.destination;
    if (!destination) return;
    setAiGenerating(true);

    try {
      const numDays =
        globalTripData.startDate && globalTripData.endDate
          ? Math.max(
              1,
              Math.ceil(
                (new Date(globalTripData.endDate).getTime() -
                  new Date(globalTripData.startDate).getTime()) /
                  (1000 * 60 * 60 * 24)
              ) + 1
            )
          : 3;

      const { content } = await askTravelAI([
        {
          role: "user",
          content: `Create a ${numDays}-day travel itinerary for "${destination}". Return ONLY valid JSON (no markdown, no code blocks):
[
  {
    "day": "Day 1",
    "date": "",
    "location": "Area/Neighborhood name",
    "hotel": "Recommended hotel name",
    "places": [
      {"id": "1", "name": "Place to visit"},
      {"id": "2", "name": "Another place"}
    ]
  }
]
Include 3-5 real, specific place names per day.`,
        },
      ]);

      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      const parsed = JSON.parse(cleaned);
      updateItinerary(parsed);
      toast.success("AI itinerary generated!");
    } catch (err) {
      console.error("AI itinerary generation error:", err);
      toast.error("Could not generate itinerary. Try adding stops in Itinerary tab.");
    }
    setAiGenerating(false);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    try {
      return format(parseISO(dateString), "MMM d, yyyy");
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
  const budgetPercentage =
    globalTripData.budget.total > 0
      ? (globalTripData.budget.spent / globalTripData.budget.total) * 100
      : 0;
  const packedCount = (globalTripData.checklist || []).filter((c) => c.checked).length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Overview</h1>
          <p className="text-gray-600">View all your trip details, routes, bookings, and offline readiness at a glance</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              const pkg = await saveTripOffline(globalTripData, globalTripData.coords);
              toast.success(`Saved "${pkg.destination}" offline!`);
            }}
            className="rounded-xl border-teal-200 text-teal-700 hover:bg-teal-50"
          >
            <WifiOff className="w-4 h-4 mr-2" /> Save Offline
          </Button>
          <Button
            onClick={() => onNavigateSection?.("itinerary")}
            className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl"
          >
            <Route className="w-4 h-4 mr-2" /> Optimize Route
          </Button>
        </div>
      </div>

      {/* Trip Details Summary */}
      <Card className="p-8 mb-8 rounded-2xl border-gray-200 bg-white shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Trip Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-5 h-5 text-teal-500" />
              <label className="text-sm font-medium text-gray-600">Destination</label>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {globalTripData.title || tripData.destination || "Not set"}
            </p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-teal-500" />
              <label className="text-sm font-medium text-gray-600">Start Date</label>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {formatDate(globalTripData.startDate || tripData.startDate) || "Flexible"}
            </p>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-teal-500" />
              <label className="text-sm font-medium text-gray-600">End Date</label>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {formatDate(globalTripData.endDate || tripData.endDate) || "Flexible"}
            </p>
          </div>
        </div>

        {/* Quick Feature Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-gray-100">
          <button
            onClick={() => onNavigateSection?.("bookings")}
            className="p-3 rounded-xl bg-gray-50 hover:bg-teal-50 text-left transition-colors"
          >
            <Plane className="w-4 h-4 text-teal-600 mb-1" />
            <p className="text-sm font-semibold text-gray-900">
              {(globalTripData.bookings || []).length} Reservations
            </p>
            <p className="text-xs text-gray-500">Flights & hotels</p>
          </button>
          <button
            onClick={() => onNavigateSection?.("checklist")}
            className="p-3 rounded-xl bg-gray-50 hover:bg-teal-50 text-left transition-colors"
          >
            <CheckSquare className="w-4 h-4 text-teal-600 mb-1" />
            <p className="text-sm font-semibold text-gray-900">
              {packedCount}/{(globalTripData.checklist || []).length} Packed
            </p>
            <p className="text-xs text-gray-500">Packing checklist</p>
          </button>
          <button
            onClick={() => onNavigateSection?.("offline")}
            className="p-3 rounded-xl bg-gray-50 hover:bg-teal-50 text-left transition-colors"
          >
            <WifiOff className="w-4 h-4 text-teal-600 mb-1" />
            <p className="text-sm font-semibold text-gray-900">Offline Access</p>
            <p className="text-xs text-gray-500">Cache & export</p>
          </button>
        </div>
      </Card>

      {/* Notes & Budget */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <StickyNote className="w-5 h-5 text-teal-500" />
              <h2 className="text-xl font-bold text-gray-900">Notes</h2>
            </div>
            <button onClick={() => onNavigateSection?.("notes")} className="text-xs text-teal-600 font-semibold">
              Edit
            </button>
          </div>
          {globalTripData.notes ? (
            <p className="text-gray-700 whitespace-pre-wrap line-clamp-6 text-sm">{globalTripData.notes}</p>
          ) : (
            <p className="text-gray-500 italic text-sm">No notes yet</p>
          )}
        </Card>

        <Card className="p-6 rounded-2xl border-gray-200 bg-gradient-to-br from-teal-50 to-emerald-50 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-teal-500" />
              <h2 className="text-xl font-bold text-gray-900">Budget</h2>
            </div>
            <button onClick={() => onNavigateSection?.("budget")} className="text-xs text-teal-600 font-semibold">
              Manage
            </button>
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-3">{formatCurrency(globalTripData.budget.total)}</p>
          <div className="w-full bg-white rounded-full h-2 mb-3">
            <div
              className="bg-gradient-to-r from-teal-500 to-emerald-500 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(budgetPercentage, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-600">
            <span>Spent: {formatCurrency(globalTripData.budget.spent)}</span>
            <span className="font-semibold text-teal-700">
              Remaining: {formatCurrency(globalTripData.budget.total - globalTripData.budget.spent)}
            </span>
          </div>
        </Card>
      </div>

      {/* Daily Itinerary */}
      <Card className="p-8 rounded-2xl border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Daily Itinerary</h2>
          <button
            onClick={() => onNavigateSection?.("itinerary")}
            className="text-sm font-semibold text-teal-600 hover:text-teal-700"
          >
            Edit & Optimize →
          </button>
        </div>

        {globalTripData.itinerary && globalTripData.itinerary.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {globalTripData.itinerary.map((day, index) => (
              <Card key={index} className="p-6 rounded-xl border-2 border-gray-200 bg-white">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 flex items-center justify-center text-white font-bold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{day.day}</h3>
                    {day.date && <p className="text-xs text-gray-500">{day.date}</p>}
                  </div>
                </div>
                {day.hotel && (
                  <p className="text-xs text-gray-600 flex items-center gap-1.5 mb-3">
                    <Hotel className="w-3.5 h-3.5 text-teal-600" /> {day.hotel}
                  </p>
                )}
                <ul className="space-y-1.5">
                  {(day.places || []).map((place, pIdx) => (
                    <li key={place.id} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-teal-100 text-teal-700 text-xs font-medium flex-shrink-0">
                        {pIdx + 1}
                      </span>
                      <span>{place.name}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-10">
            {aiGenerating ? (
              <>
                <Loader2 className="w-12 h-12 text-teal-500 mx-auto mb-3 animate-spin" />
                <p className="text-gray-600">Creating personalized itinerary...</p>
              </>
            ) : (
              <>
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600 mb-5">No itinerary stops yet</p>
                <div className="flex justify-center gap-3">
                  {(globalTripData.title || tripData.destination) && (
                    <Button
                      onClick={generateAiItinerary}
                      className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl"
                    >
                      <Sparkles className="w-4 h-4 mr-2" /> Generate with AI
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => onNavigateSection?.("itinerary")} className="rounded-xl">
                    Plan Manually
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Card>

      <div className="flex justify-center mt-8">
        <Button
          onClick={() => window.open("/final-itinerary", "_blank")}
          className="bg-teal-500 hover:bg-teal-600 text-white rounded-xl px-8 py-3"
          size="lg"
        >
          <FileCheck className="w-5 h-5 mr-2" /> Export & Share Final Itinerary
        </Button>
      </div>
    </div>
  );
}
