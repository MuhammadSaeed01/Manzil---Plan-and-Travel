import { useState } from "react";
import { Hotel, Plane, Plus, Ticket, Train, Trash2, Search, CheckCircle2 } from "lucide-react";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { BookingItem, useTripContext } from "../../contexts/trip-context";
import { toast } from "sonner";

export function BookingsView() {
  const { tripData, updateBookings } = useTripContext();
  const [type, setType] = useState<BookingItem["type"]>("hotel");
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [date, setDate] = useState(tripData.startDate || "");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState(tripData.title || "");

  // Flight status lookup
  const [flightQuery, setFlightQuery] = useState("");
  const [flightStatus, setFlightStatus] = useState<any>(null);

  const bookings = tripData.bookings || [];

  const addBooking = () => {
    if (!title.trim()) {
      toast.error("Please enter a booking title");
      return;
    }
    const item: BookingItem = {
      id: `bk-${Date.now()}`,
      type,
      title: title.trim(),
      code: code.trim() || "CONFIRMED",
      date: date || "Flexible",
      time: time || "--:--",
      location: location.trim() || tripData.title || "",
      status: "Confirmed",
    };
    updateBookings([item, ...bookings]);
    setTitle("");
    setCode("");
    setTime("");
    toast.success("Reservation added!");
  };

  const removeBooking = (id: string) => {
    updateBookings(bookings.filter((b) => b.id !== id));
    toast.success("Reservation removed");
  };

  const checkFlightStatus = () => {
    const clean = flightQuery.trim().toUpperCase();
    if (!clean) {
      toast.error("Enter a flight number (e.g., AI 101 or EK 500)");
      return;
    }
    setFlightStatus({
      flight: clean,
      status: "On Time",
      gate: `T3 · Gate ${((clean.charCodeAt(0) + clean.length) % 24) + 1}`,
      departure: "10:45 AM",
      arrival: "02:30 PM",
      destination: tripData.title || "Destination Airport",
    });
  };

  const iconForType = (t: BookingItem["type"]) => {
    switch (t) {
      case "flight":
        return <Plane className="w-5 h-5 text-blue-600" />;
      case "hotel":
        return <Hotel className="w-5 h-5 text-teal-600" />;
      case "transport":
        return <Train className="w-5 h-5 text-purple-600" />;
      default:
        return <Ticket className="w-5 h-5 text-amber-600" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-1">Reservations & Flights</h1>
        <p className="text-gray-600 text-sm">
          Keep flights, hotels, lodging confirmations, and live flight status in one place
        </p>
      </div>

      {/* Flight Status Lookup (Sample Schedule Estimator) */}
      <Card className="p-6 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border-teal-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <Plane className="w-5 h-5 text-teal-600" /> Flight Status Tracker
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-teal-700 border border-teal-200">
            Estimated Demo Tracker
          </span>
        </div>
        <div className="flex gap-3">
          <Input
            value={flightQuery}
            onChange={(e) => setFlightQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && checkFlightStatus()}
            placeholder="Enter flight code (e.g., AI 101, EK 500, 6E 204)..."
            className="bg-white rounded-xl"
          />
          <Button onClick={checkFlightStatus} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl">
            <Search className="w-4 h-4 mr-1.5" /> Track
          </Button>
        </div>

        {flightStatus && (
          <div className="mt-4 p-4 bg-white rounded-xl border border-teal-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-900">{flightStatus.flight}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" /> {flightStatus.status}
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1">
                {flightStatus.departure} → {flightStatus.arrival} ({flightStatus.destination}) · {flightStatus.gate}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                updateBookings([
                  {
                    id: `bk-${Date.now()}`,
                    type: "flight",
                    title: `Flight ${flightStatus.flight}`,
                    code: flightStatus.gate,
                    date: tripData.startDate || new Date().toISOString().slice(0, 10),
                    time: flightStatus.departure,
                    location: flightStatus.destination,
                    status: flightStatus.status,
                  },
                  ...bookings,
                ]);
                toast.success(`Added ${flightStatus.flight} to reservations!`);
              }}
              className="rounded-xl border-teal-300 text-teal-700 hover:bg-teal-50"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Save to Trip
            </Button>
          </div>
        )}
      </Card>

      {/* Add Reservation Form */}
      <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm space-y-4">
        <h2 className="font-bold text-gray-900">Add Reservation / Lodging</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value as BookingItem["type"])}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="hotel">Hotel / Lodging</option>
            <option value="flight">Flight</option>
            <option value="activity">Activity / Ticket</option>
            <option value="transport">Train / Car Rental</option>
          </select>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Name (e.g., Grand Hyatt, Louvre Ticket)"
            className="rounded-xl"
          />
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Booking / Confirmation #"
            className="rounded-xl"
          />
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Address or terminal"
            className="rounded-xl"
          />
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl" />
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-xl" />
        </div>
        <Button onClick={addBooking} className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl">
          <Plus className="w-4 h-4 mr-1.5" /> Add Reservation
        </Button>
      </Card>

      {/* Saved Bookings */}
      <div className="space-y-3">
        {bookings.length === 0 ? (
          <Card className="p-10 text-center rounded-2xl border-dashed border-2 border-gray-200 bg-white">
            <Hotel className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No reservations saved yet. Add flights, hotels, or tickets above.</p>
          </Card>
        ) : (
          bookings.map((b) => (
            <Card key={b.id} className="p-4 rounded-2xl border-gray-200 bg-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-gray-50 flex items-center justify-center flex-shrink-0">
                  {iconForType(b.type)}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{b.title}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {b.date} {b.time !== "--:--" ? `· ${b.time}` : ""} {b.location ? `· ${b.location}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 text-xs font-mono font-semibold">
                  {b.code}
                </span>
                <button
                  onClick={() => removeBooking(b.id)}
                  className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg"
                  aria-label="Delete booking"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
