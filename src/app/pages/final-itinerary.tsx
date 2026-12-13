import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  DollarSign,
  Download,
  Hotel,
  Loader2,
  MapPin,
  Printer,
  Share2,
  StickyNote,
} from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { defaultTripData, TripData, useTripContext } from "../contexts/trip-context";
import { downloadTripICS, downloadTripJson, saveTripOffline } from "../lib/offline";
import { tripsAPI } from "../lib/api";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";

function encodeSharePayload(data: TripData): string {
  const minimal = {
    title: data.title,
    startDate: data.startDate,
    endDate: data.endDate,
    coords: data.coords,
    itinerary: data.itinerary,
    notes: data.notes,
    budget: data.budget,
  };
  const json = JSON.stringify(minimal);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function decodeSharePayload(encoded: string): Partial<TripData> | null {
  try {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as Partial<TripData>;
  } catch {
    return null;
  }
}

export default function FinalItinerary() {
  const navigate = useNavigate();
  const { shareId } = useParams<{ shareId?: string }>();
  const [searchParams] = useSearchParams();
  const permission = searchParams.get("permission") || "view";
  const encodedPayload = searchParams.get("d");

  const { tripData: contextTrip, setFullTripData } = useTripContext();
  const [sharedTrip, setSharedTrip] = useState<TripData | null>(null);
  const [loadingShared, setLoadingShared] = useState(Boolean(shareId));

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState<"view" | "edit" | null>(null);
  const [generatedLink, setGeneratedLink] = useState<string>("");
  const [generatingShare, setGeneratingShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!shareId) {
      setSharedTrip(null);
      setLoadingShared(false);
      return;
    }

    let active = true;
    setLoadingShared(true);

    if (encodedPayload) {
      const decoded = decodeSharePayload(encodedPayload);
      if (decoded && active) {
        setSharedTrip({
          ...defaultTripData,
          ...decoded,
          budget: { ...defaultTripData.budget, ...(decoded.budget || {}) },
        });
        setLoadingShared(false);
        return;
      }
    }

    tripsAPI
      .getSharedTrip(shareId)
      .then((dbTrip) => {
        if (!active) return;
        const itin = dbTrip.itinerary || {};
        const dayList = Array.isArray(itin)
          ? itin
          : Array.isArray(itin.days)
          ? itin.days
          : [];
        setSharedTrip({
          ...defaultTripData,
          id: null,
          shareToken: dbTrip.shareToken || shareId,
          title: dbTrip.destination || "",
          startDate: dbTrip.startDate ? String(dbTrip.startDate).slice(0, 10) : "",
          endDate: dbTrip.endDate ? String(dbTrip.endDate).slice(0, 10) : "",
          coords: itin.coords,
          itinerary: dayList,
          notes: itin.notes || "",
          budget: itin.budget || defaultTripData.budget,
          tripmates: itin.tripmates || [],
          placeLists: itin.placeLists || defaultTripData.placeLists,
          checklist: itin.checklist || defaultTripData.checklist,
          bookings: itin.bookings || [],
        });
      })
      .catch(() => {
        if (active) setSharedTrip(null);
      })
      .finally(() => {
        if (active) setLoadingShared(false);
      });

    return () => {
      active = false;
    };
  }, [shareId, encodedPayload]);

  const tripData = shareId && sharedTrip ? sharedTrip : contextTrip;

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
    tripData.budget.total > 0 ? (tripData.budget.spent / tripData.budget.total) * 100 : 0;

  const hasTripDetails = tripData.title || tripData.startDate || tripData.endDate;
  const hasNotes = tripData.notes && tripData.notes.trim().length > 0;
  const hasItinerary = tripData.itinerary && tripData.itinerary.length > 0;
  const hasBudget = tripData.budget.total > 0 || tripData.budget.spent > 0;

  const handlePermissionSelect = async (perm: "view" | "edit") => {
    setSelectedPermission(perm);
    setGeneratingShare(true);
    const baseUrl = window.location.origin;

    if (tripData.id) {
      try {
        const res = await tripsAPI.shareTrip(tripData.id);
        setGeneratedLink(`${baseUrl}${res.sharePath}?permission=${perm}`);
        setGeneratingShare(false);
        return;
      } catch {
        // Fall through to portable encoded link when offline or unauthenticated
      }
    }

    const encoded = encodeURIComponent(encodeSharePayload(tripData));
    setGeneratedLink(`${baseUrl}/shared/local?permission=${perm}&d=${encoded}`);
    setGeneratingShare(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImportSharedCopy = () => {
    if (!sharedTrip) return;
    setFullTripData({ ...sharedTrip, id: null, shareToken: null });
    toast.success("Imported shared itinerary into your Trip Workspace!");
    navigate("/trip?section=itinerary");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 print:hidden">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(shareId ? "/" : "/trip")} className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                {shareId ? "Shared Itinerary" : "Final Itinerary"}
              </h1>
              <p className="text-gray-600 text-sm">
                {shareId
                  ? `Shared with ${permission === "edit" ? "collaborator" : "view-only"} access`
                  : "Printable, offline-ready overview of your trip"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {shareId && sharedTrip && (
              <Button onClick={handleImportSharedCopy} className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl">
                Import to My Planner
              </Button>
            )}
            <Button variant="outline" onClick={() => window.print()} className="rounded-xl">
              <Printer className="w-4 h-4 mr-1.5" /> Print / PDF
            </Button>
            <Button variant="outline" onClick={() => downloadTripICS(tripData)} className="rounded-xl">
              <Calendar className="w-4 h-4 mr-1.5" /> .ICS
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                await saveTripOffline(tripData, tripData.coords);
                downloadTripJson(tripData);
                toast.success("Saved offline & downloaded JSON!");
              }}
              className="rounded-xl"
            >
              <Download className="w-4 h-4 mr-1.5" /> Save Offline
            </Button>
            {!shareId && (
              <Button
                onClick={() => {
                  setShareModalOpen(true);
                  setSelectedPermission(null);
                  setGeneratedLink("");
                }}
                className="bg-teal-500 hover:bg-teal-600 text-white rounded-xl px-5"
              >
                <Share2 className="w-4 h-4 mr-1.5" /> Share
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {loadingShared ? (
          <Card className="p-12 rounded-2xl bg-white text-center">
            <Loader2 className="w-10 h-10 text-teal-500 animate-spin mx-auto mb-3" />
            <p className="text-gray-600">Loading shared itinerary...</p>
          </Card>
        ) : shareId && !sharedTrip ? (
          <Card className="p-12 rounded-2xl bg-white text-center">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Shared itinerary not found</h3>
            <p className="text-gray-600 mb-6">This share link may be invalid or no longer active.</p>
            <Button onClick={() => navigate("/create-trip")} className="bg-teal-500 hover:bg-teal-600 text-white rounded-xl px-6">
              Plan Your Own Trip
            </Button>
          </Card>
        ) : (
          <>
            {hasTripDetails && (
              <Card className="p-8 mb-8 rounded-2xl border-gray-200 bg-white shadow-sm">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Trip Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {tripData.title && (
                    <div>
                      <div className="flex items-center gap-2 mb-1 text-sm text-gray-600">
                        <MapPin className="w-4 h-4 text-teal-500" /> Destination
                      </div>
                      <p className="text-lg font-semibold text-gray-900">{tripData.title}</p>
                    </div>
                  )}
                  {tripData.startDate && (
                    <div>
                      <div className="flex items-center gap-2 mb-1 text-sm text-gray-600">
                        <Calendar className="w-4 h-4 text-teal-500" /> Start Date
                      </div>
                      <p className="text-lg font-semibold text-gray-900">{formatDate(tripData.startDate)}</p>
                    </div>
                  )}
                  {tripData.endDate && (
                    <div>
                      <div className="flex items-center gap-2 mb-1 text-sm text-gray-600">
                        <Calendar className="w-4 h-4 text-teal-500" /> End Date
                      </div>
                      <p className="text-lg font-semibold text-gray-900">{formatDate(tripData.endDate)}</p>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {hasItinerary && (
              <Card className="p-8 mb-8 rounded-2xl border-gray-200 bg-white shadow-sm">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Daily Itinerary</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {tripData.itinerary.map((day, index) => (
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
                      {day.location && (
                        <p className="text-sm text-gray-700 mb-1 flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-teal-600" /> {day.location}
                        </p>
                      )}
                      {day.hotel && (
                        <p className="text-sm text-gray-700 mb-3 flex items-center gap-1.5">
                          <Hotel className="w-4 h-4 text-teal-600" /> {day.hotel}
                        </p>
                      )}
                      <ul className="space-y-2 pt-3 border-t border-gray-100">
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
              </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {hasBudget && (
                <Card className="p-6 rounded-2xl border-gray-200 bg-gradient-to-br from-teal-50 to-emerald-50">
                  <div className="flex items-center gap-2 mb-4">
                    <DollarSign className="w-5 h-5 text-teal-500" />
                    <h2 className="text-xl font-bold text-gray-900">Budget</h2>
                  </div>
                  <p className="text-3xl font-bold text-gray-900 mb-3">{formatCurrency(tripData.budget.total)}</p>
                  <div className="w-full bg-white rounded-full h-2 mb-3">
                    <div className="bg-gradient-to-r from-teal-500 to-emerald-500 h-2 rounded-full" style={{ width: `${Math.min(budgetPercentage, 100)}%` }} />
                  </div>
                  <div className="flex justify-between text-sm text-gray-700">
                    <span>Spent: {formatCurrency(tripData.budget.spent)}</span>
                    <span className="font-semibold text-teal-700">
                      Remaining: {formatCurrency(tripData.budget.total - tripData.budget.spent)}
                    </span>
                  </div>
                </Card>
              )}

              {hasNotes && (
                <Card className="p-6 rounded-2xl border-gray-200 bg-white">
                  <div className="flex items-center gap-2 mb-4">
                    <StickyNote className="w-5 h-5 text-teal-500" />
                    <h2 className="text-xl font-bold text-gray-900">Notes</h2>
                  </div>
                  <p className="text-gray-700 whitespace-pre-wrap text-sm">{tripData.notes}</p>
                </Card>
              )}
            </div>

            {!hasTripDetails && !hasItinerary && !hasBudget && !hasNotes && (
              <Card className="p-12 rounded-2xl bg-white text-center">
                <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No trip data yet</h3>
                <p className="text-gray-600 mb-6">Start planning your trip to see the complete itinerary here</p>
                <Button onClick={() => navigate("/create-trip")} className="bg-teal-500 hover:bg-teal-600 text-white rounded-xl px-6">
                  Start Planning
                </Button>
              </Card>
            )}
          </>
        )}
      </div>

      <Dialog open={shareModalOpen} onOpenChange={setShareModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-900">Share Itinerary</DialogTitle>
            <DialogDescription>Choose permission level for your shareable trip link</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {generatingShare ? (
              <div className="py-8 text-center">
                <Loader2 className="w-8 h-8 text-teal-500 animate-spin mx-auto mb-2" />
                <p className="text-sm text-gray-500">Generating share link...</p>
              </div>
            ) : !generatedLink ? (
              <div className="space-y-3">
                <button
                  onClick={() => handlePermissionSelect("view")}
                  className="w-full p-4 rounded-xl border-2 border-gray-200 hover:border-teal-500 text-left"
                >
                  <p className="font-semibold text-gray-900">View Only</p>
                  <p className="text-sm text-gray-600">Tripmates can view the itinerary</p>
                </button>
                <button
                  onClick={() => handlePermissionSelect("edit")}
                  className="w-full p-4 rounded-xl border-2 border-gray-200 hover:border-teal-500 text-left"
                >
                  <p className="font-semibold text-gray-900">Edit Access</p>
                  <p className="text-sm text-gray-600">Tripmates can import and collaborate</p>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-xl border">
                  <p className="text-xs text-gray-500 mb-1">Shareable Link ({selectedPermission})</p>
                  <p className="text-sm font-mono break-all text-gray-900">{generatedLink}</p>
                </div>
                <Button onClick={handleCopyLink} className="w-full bg-teal-500 hover:bg-teal-600 text-white rounded-xl">
                  {copied ? <><Check className="w-4 h-4 mr-1.5" /> Copied!</> : <><Copy className="w-4 h-4 mr-1.5" /> Copy Link</>}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
