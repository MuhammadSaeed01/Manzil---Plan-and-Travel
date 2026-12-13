import { useState } from "react";
import { MapPin, Plus, Search, Trash2, Check } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { useTripContext } from "../../contexts/trip-context";
import { geocodePlace } from "../../lib/geocode";
import { toast } from "sonner";

const RECOMMENDED_PLACES = [
  {
    title: "Historic Old Town Square",
    image: "https://images.unsplash.com/photo-1566382161144-66fe8f840f34?w=600&q=80",
  },
  {
    title: "National Art Museum",
    image: "https://images.unsplash.com/photo-1701813937501-142771fa5dca?w=600&q=80",
  },
  {
    title: "Royal Botanical Gardens",
    image: "https://images.unsplash.com/photo-1615107312926-95bd45b53d38?w=600&q=80",
  },
  {
    title: "Local Artisan Cafe",
    image: "https://images.unsplash.com/photo-1577056922988-2387f2cee50d?w=600&q=80",
  },
  {
    title: "Waterfront Promenade",
    image: "https://images.unsplash.com/photo-1723984727287-181003bdc4cb?w=600&q=80",
  },
  {
    title: "Sunset Boulevard Market",
    image: "https://images.unsplash.com/photo-1643345016185-a8780d017b63?w=600&q=80",
  },
];

export function PlacesView({ onAddPlaceToItinerary }: { onAddPlaceToItinerary?: (place: any) => void }) {
  const { tripData, updatePlaceLists } = useTripContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>(
    tripData.placeLists?.[0]?.id || "must-see"
  );
  const [newListName, setNewListName] = useState("");

  const lists = tripData.placeLists || [];

  const handleSearch = async (val: string) => {
    setSearchQuery(val);
    if (val.trim().length > 2) {
      const results = await geocodePlace(val, tripData.coords, 5);
      setSuggestions(results);
    } else {
      setSuggestions([]);
    }
  };

  const addPlaceToList = (place: { name: string; lat?: number; lng?: number; image?: string }) => {
    const targetId = selectedListId || lists[0]?.id;
    const item = {
      id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      image: place.image,
      listId: targetId,
    };

    const updated = lists.map((list) =>
      list.id === targetId ? { ...list, items: [...list.items, item] } : list
    );
    updatePlaceLists(updated);
    setSearchQuery("");
    setSuggestions([]);
    toast.success(`Saved "${place.name.split(",")[0]}" to list!`);
  };

  const removePlaceFromList = (listId: string, itemId: string) => {
    updatePlaceLists(
      lists.map((list) =>
        list.id === listId ? { ...list, items: list.items.filter((i) => i.id !== itemId) } : list
      )
    );
  };

  const handleCreateList = () => {
    if (!newListName.trim()) {
      toast.error("Enter a list title");
      return;
    }
    const id = `list-${Date.now()}`;
    updatePlaceLists([...lists, { id, name: newListName.trim(), items: [] }]);
    setSelectedListId(id);
    setNewListName("");
    toast.success(`Created list "${newListName.trim()}"`);
  };

  const handleRecommendedAdd = async (title: string, image: string) => {
    const query = tripData.title ? `${title} in ${tripData.title}` : title;
    const found = await geocodePlace(query, tripData.coords, 1);
    addPlaceToList({
      name: found[0]?.name || query,
      lat: found[0]?.lat,
      lng: found[0]?.lng,
      image,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Places to Visit</h1>
        <p className="text-gray-600">
          Search places with TomTom, organize custom lists, and push them straight into your itinerary
        </p>
      </div>

      {/* Add a Place Input */}
      <Card className="p-5 mb-8 rounded-2xl border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={`Search a place${tripData.title ? ` in ${tripData.title}` : ""}...`}
              className="pl-12 h-12 rounded-xl border-gray-200 focus:border-teal-500 focus:ring-teal-500"
            />
            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-white border rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => addPlaceToList({ name: s.name, lat: s.lat, lng: s.lng })}
                    className="w-full px-4 py-3 text-left text-sm hover:bg-teal-50 flex items-center gap-2 border-b border-gray-50 last:border-0"
                  >
                    <MapPin className="w-4 h-4 text-teal-600 flex-shrink-0" />
                    <span className="truncate">{s.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <select
            value={selectedListId}
            onChange={(e) => setSelectedListId(e.target.value)}
            className="h-12 px-3 rounded-xl border border-gray-200 text-sm bg-white"
          >
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                Add to: {l.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Recommended Places */}
      <div className="mb-10">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Inspiration</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {RECOMMENDED_PLACES.map((place, index) => (
            <Card
              key={index}
              onClick={() => handleRecommendedAdd(place.title, place.image)}
              className="overflow-hidden rounded-2xl border-gray-200 shadow-sm hover:shadow-lg transition-all cursor-pointer group"
            >
              <div className="relative h-36">
                <img
                  src={place.image}
                  alt={place.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 right-3 w-8 h-8 bg-white group-hover:bg-teal-500 rounded-full flex items-center justify-center shadow-md transition-colors">
                  <Plus className="w-4 h-4 text-gray-700 group-hover:text-white" />
                </div>
              </div>
              <div className="p-3">
                <h3 className="font-medium text-sm text-gray-900">{place.title}</h3>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Custom Lists */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">Your Lists ({lists.length})</h2>
        {lists.map((list) => (
          <Card key={list.id} className="p-5 rounded-2xl border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                {list.name}
                <span className="text-xs font-normal text-gray-500">({list.items.length})</span>
              </h3>
              {selectedListId === list.id && (
                <span className="text-xs text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Check className="w-3 h-3" /> Active
                </span>
              )}
            </div>
            {list.items.length === 0 ? (
              <p className="text-sm text-gray-400 italic">No places saved in this list yet.</p>
            ) : (
              <div className="space-y-2">
                {list.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-teal-600 flex-shrink-0" />
                      <span className="text-sm font-medium text-gray-800 truncate">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {onAddPlaceToItinerary && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onAddPlaceToItinerary(item)}
                          className="h-7 text-xs rounded-lg border-teal-200 text-teal-700"
                        >
                          + Day 1
                        </Button>
                      )}
                      <button
                        onClick={() => removePlaceFromList(list.id, item.id)}
                        className="p-1 text-gray-400 hover:text-red-500"
                        aria-label="Remove place"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}

        {/* Create New List */}
        <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Create a new list
              </label>
              <Input
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateList()}
                placeholder="e.g., Sunset Spots, Museums..."
                className="h-11 rounded-xl border-gray-200"
              />
            </div>
            <Button
              onClick={handleCreateList}
              className="bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white rounded-xl px-6 h-11 shadow-md"
            >
              <Plus className="w-4 h-4 mr-2" /> New list
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
