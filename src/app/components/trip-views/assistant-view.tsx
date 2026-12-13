import { Bot, Send, MapPin, Calendar, Utensils, Wallet, Compass, RotateCcw } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useTripContext } from "../../contexts/trip-context";
import { askTravelAI } from "../../lib/ai";

interface Message {
  role: "user" | "assistant";
  text: string;
}

export function AssistantView() {
  const { tripData } = useTripContext();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: `Hi! I'm your **Manzil AI Assistant** 🌍✨\n\nI can help you with:\n• 📍 Destination recommendations\n• 📅 Itinerary planning\n• 🍽️ Restaurant & café suggestions\n• 💰 Budget tips & cost breakdowns\n• 🎒 Packing checklists\n• 🏨 Hotel recommendations\n\n${
        tripData.title
          ? `I see you're planning a trip to **${tripData.title}**! Ask me anything about it.`
          : "Tell me where you're planning to go and I'll help you plan the perfect trip!"
      }`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = [
    { icon: Compass, text: `Best attractions${tripData.title ? ` in ${tripData.title}` : ""}` },
    {
      icon: Calendar,
      text: `Create a ${tripData.startDate && tripData.endDate ? "day-by-day" : "3-day"} itinerary${
        tripData.title ? ` for ${tripData.title}` : ""
      }`,
    },
    { icon: Utensils, text: `Top restaurants${tripData.title ? ` in ${tripData.title}` : ""}` },
    { icon: Wallet, text: `Budget breakdown${tripData.title ? ` for ${tripData.title}` : " for my trip"}` },
    { icon: MapPin, text: "Hidden gems & local tips" },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const buildSystemPrompt = () => {
    let systemPrompt = `You are Manzil AI, an expert travel planning assistant. Give specific, actionable recommendations with real place names, estimated costs, and practical tips.`;
    if (tripData.title) {
      systemPrompt += `\nCurrent trip: ${tripData.title} (${tripData.startDate || "Flexible"} to ${tripData.endDate || "Flexible"}).`;
    }
    if (tripData.filters?.travelType) systemPrompt += ` Travel type: ${tripData.filters.travelType}.`;
    if (tripData.filters?.budgetPreference) systemPrompt += ` Budget: ${tripData.filters.budgetPreference}.`;
    if (tripData.filters?.interests?.length) {
      systemPrompt += ` Interests: ${tripData.filters.interests.join(", ")}.`;
    }
    return systemPrompt;
  };

  const sendMessage = async (text?: string) => {
    const userMsg = (text || input).trim();
    if (!userMsg || loading) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setLoading(true);

    const history = [
      { role: "system" as const, content: buildSystemPrompt() },
      ...messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.text })),
      { role: "user" as const, content: userMsg },
    ];

    const { content } = await askTravelAI(history, { temperature: 0.85 });
    setMessages((prev) => [...prev, { role: "assistant", text: content }]);
    setLoading(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        text: `Chat cleared! How can I help you with your${tripData.title ? ` ${tripData.title}` : ""} trip planning?`,
      },
    ]);
  };

  const formatInline = (text: string) =>
    text
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>')
      .replace(/\*(.+?)\*/g, "<em>$1</em>");

  const formatText = (text: string) =>
    text.split("\n").map((line, i) => {
      if (line.startsWith("### ")) {
        return <h3 key={i} className="text-base font-bold text-gray-900 mt-3 mb-1">{line.replace("### ", "")}</h3>;
      }
      if (line.startsWith("## ")) {
        return <h2 key={i} className="text-lg font-bold text-gray-900 mt-3 mb-1">{line.replace("## ", "")}</h2>;
      }
      if (line.startsWith("• ") || line.startsWith("- ") || line.startsWith("* ")) {
        return (
          <div key={i} className="flex items-start gap-2 ml-1 my-0.5">
            <span className="text-teal-500 mt-1 text-xs">●</span>
            <span dangerouslySetInnerHTML={{ __html: formatInline(line.replace(/^[•\-*]\s/, "")) }} />
          </div>
        );
      }
      const numbered = line.match(/^(\d+)\.\s(.+)/);
      if (numbered) {
        return (
          <div key={i} className="flex items-start gap-2 ml-1 my-0.5">
            <span className="text-teal-600 font-semibold text-xs mt-0.5 min-w-[16px]">{numbered[1]}.</span>
            <span dangerouslySetInnerHTML={{ __html: formatInline(numbered[2]) }} />
          </div>
        );
      }
      if (line.trim() === "") return <div key={i} className="h-2" />;
      return <p key={i} className="my-0.5" dangerouslySetInnerHTML={{ __html: formatInline(line) }} />;
    });

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      <div className="px-6 py-4 border-b bg-white flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-teal-500/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">AI Travel Assistant</h1>
            <p className="text-xs text-gray-500">
              Powered by Manzil AI
              {tripData.title && <span className="ml-1 text-teal-600">• Planning: {tripData.title}</span>}
            </p>
          </div>
        </div>
        {messages.length > 1 && (
          <Button variant="ghost" size="sm" onClick={clearChat} className="text-gray-400 hover:text-gray-600 rounded-lg">
            <RotateCcw className="w-4 h-4 mr-1" /> Clear
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-gray-50/50">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-gradient-to-br from-teal-500 to-emerald-600 text-white px-5 py-3 rounded-br-md shadow-lg shadow-teal-500/20"
                    : "bg-white text-gray-700 px-5 py-4 rounded-bl-md shadow-sm border border-gray-100"
                }`}
              >
                {msg.role === "assistant" ? formatText(msg.text) : msg.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white px-5 py-4 rounded-2xl rounded-bl-md shadow-sm border border-gray-100 flex items-center gap-2">
              <span className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" />
              <span className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              <span className="text-xs text-gray-400 ml-1">Thinking...</span>
            </div>
          </div>
        )}

        {messages.length <= 1 && !loading && (
          <div className="pt-2">
            <p className="text-xs text-gray-400 mb-3 font-medium uppercase tracking-wide">Quick suggestions</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => sendMessage(s.text)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-teal-50 border border-gray-200 hover:border-teal-300 rounded-xl text-sm text-gray-700 hover:text-teal-700 transition-all shadow-sm"
                >
                  <s.icon className="w-4 h-4 text-teal-500" />
                  {s.text}
                </button>
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="px-6 py-4 border-t bg-white flex-shrink-0">
        <div className="flex gap-3 items-center">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder={tripData.title ? `Ask about ${tripData.title}...` : "Ask me anything about your trip..."}
            className="rounded-xl border-gray-200 h-12 bg-gray-50"
            disabled={loading}
          />
          <Button
            size="lg"
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl px-5 h-12"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
