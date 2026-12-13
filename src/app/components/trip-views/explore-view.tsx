import { Loader2, MapPin, Plus, Search, Sparkles, Star } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { askTravelAI } from "../../lib/ai";
import { geocodePlace } from "../../lib/geocode";
import { useTripContext } from "../../contexts/trip-context";
import { toast } from "sonner";

interface PlaceItem {
  title: string;
  description: string;
  image: string;
  rating: number;
  location: string;
}

const fallbackImages = {
  attractions: [
    "https://images.unsplash.com/photo-1566382161144-66fe8f840f34?w=600&q=80",
    "https://images.unsplash.com/photo-1701813937501-142771fa5dca?w=600&q=80",
    "https://images.unsplash.com/photo-1615107312926-95bd45b53d38?w=600&q=80",
    "https://images.unsplash.com/photo-1643345016185-a8780d017b63?w=600&q=80",
  ],
  restaurants: [
    "https://images.unsplash.com/photo-1577056922988-2387f2cee50d?w=600&q=80",
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80",
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&q=80",
  ],
  hotels: [
    "https://images.unsplash.com/photo-1629140727571-9b5c6f6267b4?w=600&q=80",
    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80",
    "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80",
  ],
};

export function ExploreView({
  onAddToItinerary,
}: {
  onAddToItinerary?: (place: { name: string; lat?: number; lng?: number }) => void;
}) {
  const { tripData } = useTripContext();
  const [destination, setDestination] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [attractions, setAttractions] = useState<PlaceItem[]>([]);
  const [restaurants, setRestaurants] = useState<PlaceItem[]>([]);
  const [hotels, setHotels] = useState<PlaceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const dest = tripData.title || (() => {
      try {
        return JSON.parse(sessionStorage.getItem("currentTrip") || "{}").destination;
      } catch {
        return "";
      }
    })();

    if (dest) {
      setDestination(dest);
      setSearchInput(dest);
      fetchPlaces(dest);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchPlaces = async (dest: string) => {
    if (!dest.trim()) return;
    setLoading(true);
    setHasSearched(true);
    setDestination(dest);

    try {
      const { content } = await askTravelAI([
        {
          role: "user",
          content: `For the destination "${dest}", provide recommendations in EXACTLY this JSON format (no markdown, no code blocks, just raw JSON):
{
  "attractions": [
    {"title": "Name", "description": "One sentence description", "rating": 4.8, "location": "Area/Neighborhood"}
  ],
  "restaurants": [
    {"title": "Restaurant Name", "description": "One sentence about cuisine and vibe", "rating": 4.6, "location": "Area"}
  ],
  "hotels": [
    {"title": "Hotel Name", "description": "One sentence about the hotel", "rating": 4.8, "location": "Area"}
  ]
}
Provide 4 attractions, 3 restaurants, and 3 hotels. Use real places.`,
        },
      ]);

      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      const parsed = JSON.parse(cleaned);

      setAttractions(
        (parsed.attractions || []).map((a: any, i: number) => ({
          ...a,
          image: fallbackImages.attractions[i % fallbackImages.attractions.length],
        }))
      );
      setRestaurants(
        (parsed.restaurants || []).map((r: any, i: number) => ({
          ...r,
          image: fallbackImages.restaurants[i % fallbackImages.restaurants.length],
        }))
      );
      setHotels(
        (parsed.hotels || []).map((h: any, i: number) => ({
          ...h,
          image: fallbackImages.hotels[i % fallbackImages.hotels.length],
        }))
      );
    } catch {
      // Fallback curated entries using destination name
      setAttractions([
        {
          title: `${dest} Historic Quarter`,
          description: `Walkable heritage streets and landmarks in the heart of ${dest}.`,
          rating: 4.8,
          location: "City Center",
          image: fallbackImages.attractions[0],
        },
        {
          title: `${dest} National Museum`,
          description: `Art, culture, and regional history curated in an iconic building.`,
          rating: 4.7,
          location: "Museum District",
          image: fallbackImages.attractions[1],
        },
      ]);
      setRestaurants([
        {
          title: `${dest} Kitchen & Bistro`,
          description: `Local specialties and seasonal dishes loved by travelers.`,
          rating: 4.7,
          location: "Old Town",
          image: fallbackImages.restaurants[0],
        },
      ]);
      setHotels([
        {
          title: `The Grand ${dest.split(",")[0]} Hotel`,
          description: `Centrally located stay with easy access to top attractions.`,
          rating: 4.8,
          location: "Downtown",
          image: fallbackImages.hotels[0],
        },
      ]);
    }
    setLoading(false);
  };

  const handleAddCard = async (item: PlaceItem) => {
    const found = await geocodePlace(`${item.title}, ${destination}`, tripData.coords, 1);
    onAddToItinerary?.({
      name: item.title,
      lat: found[0]?.lat,
      lng: found[0]?.lng,
    });
    toast.success(`Added "${item.title}" to your Day 1 itinerary!`);
  };

  const RecommendationCard = ({ item }: { item: PlaceItem }) => (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -4 }}>
      <Card className="overflow-hidden rounded-2xl shadow-md hover:shadow-xl transition-all border-0">
        <div className="relative h-44">
          <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
          <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 bg-white/95 rounded-full">
            <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
            <span className="text-xs font-semibold text-gray-900">{item.rating}</span>
          </div>
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-base text-gray-900 mb-1">{item.title}</h3>
          <p className="text-xs text-gray-600 mb-3 line-clamp-2">{item.description}</p>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="w-3.5 h-3.5" /> {item.location}
            </span>
            {onAddToItinerary && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleAddCard(item)}
                className="h-7 text-xs rounded-lg border-teal-200 text-teal-700 hover:bg-teal-50"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add to Trip
              </Button>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Explore{destination ? ` ${destination}` : " destinations"}
        </h1>
        <p className="text-gray-600 mb-5">
          Discover top attractions, restaurants, and hotels powered by AI & TomTom
        </p>

        <div className="flex gap-3 max-w-lg">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchPlaces(searchInput)}
              placeholder="Enter a destination (e.g., Tokyo, Paris, Goa)..."
              className="pl-10 rounded-xl border-gray-200"
            />
          </div>
          <Button
            onClick={() => fetchPlaces(searchInput)}
            disabled={loading || !searchInput.trim()}
            className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl px-5"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Sparkles className="w-4 h-4 mr-1.5" /> Explore</>}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-teal-500 animate-spin mb-3" />
          <p className="text-gray-500 text-sm">Finding the best places in {destination}...</p>
        </div>
      ) : (
        <Tabs defaultValue="attractions" className="w-full">
          <TabsList className="mb-8 bg-gray-100 p-1 rounded-xl">
            <TabsTrigger value="attractions" className="rounded-lg">Attractions ({attractions.length})</TabsTrigger>
            <TabsTrigger value="restaurants" className="rounded-lg">Restaurants ({restaurants.length})</TabsTrigger>
            <TabsTrigger value="hotels" className="rounded-lg">Hotels ({hotels.length})</TabsTrigger>
          </TabsList>

          {[
            { key: "attractions", items: attractions },
            { key: "restaurants", items: restaurants },
            { key: "hotels", items: hotels },
          ].map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="mt-0">
              {tab.items.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {tab.items.map((item, idx) => (
                    <RecommendationCard key={idx} item={item} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 text-sm">
                  {hasSearched ? `No ${tab.key} found.` : `Search for a destination to discover ${tab.key}.`}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}
