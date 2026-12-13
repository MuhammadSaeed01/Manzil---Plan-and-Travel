import { useState } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, BookOpen, Eye, MapPin, ArrowRight, Star } from "lucide-react";
import ManzilLogo from "../components/ManzilLogo";

const guides = [
  { title: "Paris 5-Day Tourist Itinerary", author: "Elisa Li", views: "105K", places: 514, rating: 4.9,
    image: "https://images.unsplash.com/photo-1499856871958-5b9627545d1a?w=500&q=80",
    desc: "Complete guide covering the Eiffel Tower, Louvre, Montmartre, and hidden gems of Paris.", color: "from-rose-500 to-pink-600" },
  { title: "Japan: Ultimate Travel Guide", author: "Tuyet Nguyen", views: "36K", places: 691, rating: 4.8,
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=500&q=80",
    desc: "Explore Tokyo, Kyoto, Osaka and rural Japan with this quest-style adventure guide.", color: "from-red-500 to-orange-500" },
  { title: "Bali Hidden Gems Explorer", author: "Aarav Patel", views: "28K", places: 142, rating: 4.7,
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=500&q=80",
    desc: "Beyond the tourist spots — discover secret waterfalls, temples and local food in Bali.", color: "from-emerald-500 to-teal-500" },
  { title: "NYC Walking Tour Guide", author: "David Chen", views: "6.5K", places: 91, rating: 4.6,
    image: "https://images.unsplash.com/photo-1534430480872-3498386e7856?w=500&q=80",
    desc: "Best walking routes through Manhattan, Brooklyn and beyond. COVID-friendly outdoor exploration.", color: "from-blue-500 to-indigo-600" },
  { title: "Dubai: Luxury & Adventure", author: "Sara Al-Rashid", views: "18K", places: 120, rating: 4.8,
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=500&q=80",
    desc: "From desert safaris to sky-high restaurants — the ultimate Dubai experience guide.", color: "from-amber-500 to-yellow-500" },
  { title: "London on a Budget", author: "James Wilson", views: "14K", places: 89, rating: 4.5,
    image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=500&q=80",
    desc: "Explore London without breaking the bank. Free museums, parks, and affordable eats.", color: "from-violet-500 to-purple-600" },
];

export default function Blog() {
  const [selectedGuide, setSelectedGuide] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-8">
            <ManzilLogo size="md" variant="light" />
            <Link to="/" className="text-white/80 hover:text-white text-sm font-medium flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back to home
            </Link>
          </div>
          <h1 className="text-4xl font-bold mb-2">Travel Guides</h1>
          <p className="text-teal-100">Discover inspiring itineraries and guides from fellow travelers around the world.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {guides.map((guide, i) => (
            <motion.div key={guide.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08 }} whileHover={{ y: -6, transition: { duration: 0.2 } }}
              onClick={() => setSelectedGuide(selectedGuide === i ? null : i)}
              className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl transition-all cursor-pointer group">
              <div className="relative h-48 overflow-hidden">
                <img src={guide.image} alt={guide.title} loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1">
                  <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                  <span className="text-xs font-semibold">{guide.rating}</span>
                </div>
              </div>
              <div className="p-5">
                <h3 className="font-bold text-gray-900 mb-2">{guide.title}</h3>
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{guide.desc}</p>
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-7 h-7 bg-gradient-to-br ${guide.color} rounded-full flex items-center justify-center text-white text-xs font-bold`}>
                    {guide.author[0]}
                  </div>
                  <span className="text-sm text-gray-700 font-medium">{guide.author}</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {guide.views}</span>
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {guide.places} places</span>
                </div>
                {selectedGuide === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                    className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-sm text-gray-600 mb-3">{guide.desc}</p>
                    <Link to="/create-trip"
                      className="inline-flex items-center gap-1 text-teal-600 hover:text-teal-700 text-sm font-semibold">
                      Start planning <ArrowRight className="w-4 h-4" />
                    </Link>
                  </motion.div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}