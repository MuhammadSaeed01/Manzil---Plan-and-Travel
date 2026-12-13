import { useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Download,
  FileJson,
  HardDriveDownload,
  Printer,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { useTripContext } from "../../contexts/trip-context";
import {
  OfflineTripPackage,
  deleteOfflineTrip,
  downloadTripICS,
  downloadTripJson,
  getOfflineTrips,
  saveTripOffline,
} from "../../lib/offline";
import { toast } from "sonner";

export function OfflineView({
  onLoadOfflineTrip,
}: {
  onLoadOfflineTrip?: (pkg: OfflineTripPackage) => void;
}) {
  const { tripData, setFullTripData } = useTripContext();
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [savedTrips, setSavedTrips] = useState<OfflineTripPackage[]>(getOfflineTrips);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const up = () => setIsOnline(true);
    const down = () => setIsOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  const handleSaveOffline = async () => {
    setSaving(true);
    try {
      const pkg = await saveTripOffline(tripData, tripData.coords);
      setSavedTrips(getOfflineTrips());
      toast.success(
        `Saved "${pkg.destination}" offline${
          pkg.tilesCached > 0 ? ` with ${pkg.tilesCached} cached map tiles!` : "!"
        }`
      );
    } catch {
      toast.error("Could not cache offline trip");
    }
    setSaving(false);
  };

  const handleDelete = (id: string) => {
    setSavedTrips(deleteOfflineTrip(id));
    toast.success("Removed offline copy");
  };

  const handleOpen = (pkg: OfflineTripPackage) => {
    setFullTripData(pkg.tripData);
    onLoadOfflineTrip?.(pkg);
    toast.success(`Loaded offline trip: ${pkg.destination}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Offline Access & Exports</h1>
          <p className="text-gray-600 text-sm">
            Download your itinerary, cache map tiles, and access everything without internet
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border ${
            isOnline
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-amber-50 text-amber-800 border-amber-200"
          }`}
        >
          {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          {isOnline ? "Online · Ready to Sync" : "Offline Mode Active"}
        </div>
      </div>

      {/* Save Current Trip Card */}
      <Card className="p-6 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border-teal-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <HardDriveDownload className="w-5 h-5 text-teal-600" />
              {tripData.title ? `Save "${tripData.title}" for Offline` : "Save Active Trip for Offline"}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Caches itinerary, notes, budget, packing checklist, reservations, and nearby map tiles in browser storage.
            </p>
          </div>
          <Button
            onClick={handleSaveOffline}
            disabled={saving}
            className="bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white rounded-xl px-6 shadow-md flex-shrink-0"
          >
            <Download className="w-4 h-4 mr-2" />
            {saving ? "Caching Tiles..." : "Save Offline"}
          </Button>
        </div>

        {/* File Exports */}
        <div className="flex flex-wrap gap-3 mt-5 pt-5 border-t border-teal-200/60">
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadTripJson(tripData)}
            className="bg-white rounded-xl"
          >
            <FileJson className="w-4 h-4 mr-1.5 text-teal-600" /> Export JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadTripICS(tripData)}
            className="bg-white rounded-xl"
          >
            <Calendar className="w-4 h-4 mr-1.5 text-teal-600" /> Export Calendar (.ics)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open("/final-itinerary", "_blank")}
            className="bg-white rounded-xl"
          >
            <Printer className="w-4 h-4 mr-1.5 text-teal-600" /> Printable PDF View
          </Button>
        </div>
      </Card>

      {/* Cached Trips List */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-3">
          Downloaded Offline Trips ({savedTrips.length})
        </h2>
        {savedTrips.length === 0 ? (
          <Card className="p-10 text-center rounded-2xl border-dashed border-2 border-gray-200 bg-white">
            <WifiOff className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">No offline trips downloaded yet</p>
            <p className="text-xs text-gray-400 mt-1">
              Click "Save Offline" above to access your trip anytime without Wi-Fi or mobile data.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {savedTrips.map((pkg) => (
              <Card
                key={pkg.id}
                className="p-4 rounded-2xl border-gray-200 bg-white flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-bold text-gray-900">{pkg.destination}</h3>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Saved {new Date(pkg.savedAt).toLocaleString()} ·{" "}
                    {pkg.tripData?.itinerary?.length || 0} days · {pkg.tilesCached} map tiles cached
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleOpen(pkg)}
                    className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
                  >
                    Open Trip
                  </Button>
                  <button
                    onClick={() => handleDelete(pkg.id)}
                    className="p-2 text-gray-400 hover:text-red-500 rounded-lg"
                    aria-label="Delete offline package"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
