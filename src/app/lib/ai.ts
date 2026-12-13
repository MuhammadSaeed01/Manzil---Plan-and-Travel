import { apiCall } from "./api";

export interface AIChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function askTravelAI(
  messages: AIChatMessage[],
  options?: { temperature?: number; max_tokens?: number }
): Promise<{ content: string; isFallback: boolean }> {
  try {
    const data = await apiCall("POST", "/ai/chat", {
      messages,
      temperature: options?.temperature ?? 0.8,
      max_tokens: options?.max_tokens ?? 1200,
    });
    const text = data?.content || data?.choices?.[0]?.message?.content;
    if (text) {
      return { content: text, isFallback: false };
    }
  } catch (err) {
    console.warn("Backend AI proxy unavailable, using smart fallback:", err);
  }

  // Graceful offline / unconfigured fallback
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
  return {
    content: buildLocalFallbackResponse(lastUser),
    isFallback: true,
  };
}

function buildLocalFallbackResponse(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes("json") && lower.includes("day")) {
    return JSON.stringify([
      {
        day: "Day 1",
        date: "",
        location: "Historic City Center",
        hotel: "Central Heritage Hotel",
        places: [
          { id: `${Date.now()}-1`, name: "Morning Walk at Old Town Square" },
          { id: `${Date.now()}-2`, name: "Local Market & Street Food Tasting" },
          { id: `${Date.now()}-3`, name: "National Museum & Cultural Quarter" },
          { id: `${Date.now()}-4`, name: "Sunset Viewpoint & Waterfront Dinner" },
        ],
      },
      {
        day: "Day 2",
        date: "",
        location: "Scenic & Arts District",
        hotel: "Central Heritage Hotel",
        places: [
          { id: `${Date.now()}-5`, name: "Botanical Gardens & Morning Cafe" },
          { id: `${Date.now()}-6`, name: "Artisan Quarter & Craft Galleries" },
          { id: `${Date.now()}-7`, name: "Panoramic Observation Deck" },
        ],
      },
      {
        day: "Day 3",
        date: "",
        location: "Hidden Gems & Day Trip",
        hotel: "Central Heritage Hotel",
        places: [
          { id: `${Date.now()}-8`, name: "Local Neighborhood Bakery Breakfast" },
          { id: `${Date.now()}-9`, name: "Heritage Monument & Park" },
          { id: `${Date.now()}-10`, name: "Farewell Rooftop Dinner" },
        ],
      },
    ]);
  }

  if (lower.includes("budget")) {
    return "For a well-balanced trip, allocate ~35% to accommodation, 25% to food & dining, 20% to transport & flights, and 20% to activities and buffer. Track every expense inside the Budget tab and split costs with tripmates automatically.";
  }

  if (lower.includes("packing") || lower.includes("pack")) {
    return "Essential packing tips: bring breathable layers, comfortable walking shoes, a universal adapter, power bank, offline copies of IDs/tickets, and a compact daypack. Use Manzil's Packing Checklist tab to track everything before departure!";
  }

  return "✨ **Chefchaouen, Morocco** — Known as the 'Blue Pearl', this mountain town charms travelers with tranquil indigo streets, artisan markets, and Atlas views. Start your itinerary in the Trip Planner and click **Optimize Route** to arrange every stop efficiently!";
}
