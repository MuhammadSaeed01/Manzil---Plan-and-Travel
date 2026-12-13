import { HelpCircle, MapPin, Route, WifiOff, Sparkles, Mail, Info, ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { Card } from "../ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/accordion";

export function SupportView() {
  const tips = [
    {
      icon: MapPin,
      title: "Pin Places Directly on the Map",
      desc: "Click anywhere on the interactive map to reverse-geocode and pin a stop onto your selected day.",
    },
    {
      icon: Route,
      title: "One-Click Route Optimization",
      desc: "Add 2+ stops to a day and click Optimize Route to calculate the shortest driving path and export to Google Maps.",
    },
    {
      icon: WifiOff,
      title: "Offline PWA & Tile Caching",
      desc: "Open Offline Access to save your itinerary locally, cache nearby map tiles, and export JSON or .ICS calendar files.",
    },
    {
      icon: Sparkles,
      title: "AI Travel Assistant",
      desc: "Use the AI Assistant or Auto-fill Day to generate tailored sightseeing, food, and packing recommendations.",
    },
  ];

  const faqs = [
    {
      q: "Do I need a TomTom or AI API key to try ManzilMaps?",
      a: "No! When API keys are omitted, ManzilMaps automatically falls back to OpenStreetMap tiles, Nominatim geocoding, OSRM / Haversine routing, and local curated AI suggestions.",
    },
    {
      q: "How do shareable itinerary links work?",
      a: "Open Export & Share Final Itinerary from the Overview tab and click Share. Signed-in trips generate a persistent server share link, while guest trips also work offline.",
    },
    {
      q: "Are my changes saved automatically?",
      a: "Yes. Every stop, note, budget item, reservation, and checklist update saves immediately to browser storage and syncs to your SQLite account when online.",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-1 flex items-center gap-2.5">
          <HelpCircle className="w-7 h-7 text-teal-600" /> Support &amp; Quick Guide
        </h1>
        <p className="text-gray-600 text-sm">
          Everything you need to plan routes, cache trips offline, and configure external services
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {tips.map((tip) => (
          <Card key={tip.title} className="p-5 rounded-2xl border-gray-200 bg-white shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
              <tip.icon className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-gray-900 text-sm mb-1">{tip.title}</h2>
            <p className="text-xs text-gray-600 leading-relaxed">{tip.desc}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
        <h2 className="text-lg font-bold text-gray-900 mb-3">Frequently Asked Questions</h2>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((item, idx) => (
            <AccordionItem key={idx} value={`faq-${idx}`}>
              <AccordionTrigger className="text-sm font-semibold text-gray-800 text-left">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-gray-600 leading-relaxed">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/api-info"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-50 text-teal-700 font-semibold text-sm hover:bg-teal-100 transition-colors"
        >
          <Info className="w-4 h-4" /> View API &amp; Architecture Info <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 font-semibold text-sm hover:border-teal-300 transition-colors"
        >
          <Mail className="w-4 h-4" /> Contact Support
        </Link>
      </div>
    </div>
  );
}
