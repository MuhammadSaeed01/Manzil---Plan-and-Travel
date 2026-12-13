import {
  CheckCircle,
  Cpu,
  Database,
  ExternalLink,
  Globe,
  MapPin,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Navigation } from "../components/navigation";

const APIInfo = () => {
  const navigate = useNavigate();

  const apis = [
    {
      name: "TomTom Maps, Search & Routing API",
      status: "active",
      uses: ["Interactive map & traffic tiles", "Typeahead search & geocoding", "Reverse geocoding", "Route optimization (computeBestOrder)"],
      pricing: "Free tier (2,500 req/day) + OSM/OSRM fallback",
      docs: "https://developer.tomtom.com/",
      icon: MapPin,
      color: "from-teal-500 to-emerald-500",
    },
    {
      name: "Groq / Gemini AI (Server Proxy)",
      status: "active",
      uses: ["AI Travel Assistant chat", "Day-by-day itinerary generation", "Smart packing checklists", "Destination recommendations"],
      pricing: "Free tier via backend /api/ai/chat proxy",
      docs: "https://console.groq.com/",
      icon: Cpu,
      color: "from-violet-500 to-purple-500",
    },
    {
      name: "SQLite + Prisma Backend",
      status: "active",
      uses: ["User accounts & JWT cookies", "Trip persistence", "Itineraries & budget storage", "Zero-config local database"],
      pricing: "100% Free & self-contained",
      docs: "https://www.prisma.io/docs/",
      icon: Database,
      color: "from-emerald-500 to-green-600",
    },
    {
      name: "Leaflet + PWA Offline Cache",
      status: "active",
      uses: ["Offline map tile caching", "Route polylines & custom markers", "Offline trip packages & .ics export"],
      pricing: "Free & open source",
      docs: "https://leafletjs.com/",
      icon: WifiOff,
      color: "from-cyan-500 to-blue-600",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 bg-teal-100 text-teal-700 rounded-full text-xs font-semibold mb-3">
            <Globe className="w-3.5 h-3.5" /> Architecture & APIs
          </span>
          <h1 className="text-4xl font-bold text-gray-900 mb-3">API & Services Architecture</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            All external secrets live safely in environment variables and backend proxies — ready for GitHub and production.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {apis.map((api) => {
            const IconComponent = api.icon;
            return (
              <Card key={api.name} className="bg-white border-gray-200 p-6 rounded-2xl shadow-sm">
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${api.color}`}>
                    <IconComponent className="w-6 h-6 text-white" />
                  </div>
                  <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> {api.status}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">{api.name}</h3>
                <p className="text-gray-500 text-xs mb-4">{api.pricing}</p>
                <ul className="space-y-1.5 mb-4">
                  {api.uses.map((use) => (
                    <li key={use} className="text-sm text-gray-700 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-teal-500 rounded-full" />
                      {use}
                    </li>
                  ))}
                </ul>
                <a
                  href={api.docs}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-teal-600 hover:text-teal-700 text-sm font-semibold inline-flex items-center gap-1.5"
                >
                  View Documentation <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </Card>
            );
          })}
        </div>

        <Card className="bg-white border-gray-200 p-8 rounded-2xl shadow-sm mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-teal-600" /> Environment Configuration
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Frontend (.env)</h3>
              <pre className="bg-slate-900 p-4 rounded-xl text-xs text-slate-200 overflow-x-auto">
{`VITE_TOMTOM_API_KEY=your_tomtom_api_key_here`}
              </pre>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Backend (server/.env)</h3>
              <pre className="bg-slate-900 p-4 rounded-xl text-xs text-slate-200 overflow-x-auto">
{`DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-random-secret"
PORT=4000
GROQ_API_KEY="your_groq_api_key_here"
GEMINI_API_KEY="your_gemini_api_key_here"`}
              </pre>
            </div>
          </div>
        </Card>

        <div className="text-center flex justify-center gap-3">
          <Button onClick={() => navigate("/")} className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl px-6">
            Go to Home
          </Button>
          <Link to="/trip?section=itinerary" className="px-6 py-2.5 border border-gray-200 bg-white rounded-xl text-sm font-semibold text-gray-800 hover:border-teal-400">
            Open Trip Planner
          </Link>
        </div>
      </div>
    </div>
  );
};

export default APIInfo;
