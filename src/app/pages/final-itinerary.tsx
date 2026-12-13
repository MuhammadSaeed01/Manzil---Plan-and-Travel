import { useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  DollarSign,
  Download,
  Hotel,
  MapPin,
  Printer,
  Share2,
  StickyNote,
} from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { useTripContext } from "../contexts/trip-context";
import { downloadTripICS, downloadTripJson, saveTripOffline } from "../lib/offline";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";

export default function FinalItinerary() {
  const navigate = useNavigate();
  const { tripData } = useTripContext();
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState<"view" | "edit" | null>(null);
  const [generatedLink, setGeneratedLink] = useState<string>("");
  const [copied, setCopied] = useState(false);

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

  const handlePermissionSelect = (permission: "view" | "edit") => {
    setSelectedPermission(permission);
    const baseUrl = window.location.origin;
    const shareToken = tripData.id || Math.random().toString(36).substring(2, 12);
    setGeneratedLink(`${baseUrl}/shared/${shareToken}?permission=${permission}`);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 print:hidden">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/trip")} className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Final Itinerary</h1>
              <p className="text-gray-600 text-sm">Printable, offline-ready overview of your trip</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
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
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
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
      </div>

      <Dialog open={shareModalOpen} onOpenChange={setShareModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-900">Share Itinerary</DialogTitle>
            <DialogDescription>Choose permission level for your shareable trip link</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            {!generatedLink ? (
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
                  <p className="text-sm text-gray-600">Tripmates can view and collaborate</p>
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
