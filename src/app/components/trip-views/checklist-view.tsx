import { useState } from "react";
import { CheckSquare, Plus, Sparkles, Trash2, Loader2 } from "lucide-react";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { useTripContext } from "../../contexts/trip-context";
import { askTravelAI } from "../../lib/ai";
import { toast } from "sonner";

const CATEGORIES = ["Documents", "Clothing", "Electronics", "Toiletries", "Health", "Essentials"];

export function ChecklistView() {
  const { tripData, updateChecklist } = useTripContext();
  const [newItem, setNewItem] = useState("");
  const [category, setCategory] = useState("Essentials");
  const [generating, setGenerating] = useState(false);

  const items = tripData.checklist || [];
  const packedCount = items.filter((i) => i.checked).length;
  const pct = items.length > 0 ? Math.round((packedCount / items.length) * 100) : 0;

  const addItem = () => {
    if (!newItem.trim()) return;
    const item = {
      id: `chk-${Date.now()}`,
      label: newItem.trim(),
      category,
      checked: false,
    };
    updateChecklist([...items, item]);
    setNewItem("");
  };

  const toggleItem = (id: string) => {
    updateChecklist(items.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
  };

  const removeItem = (id: string) => {
    updateChecklist(items.filter((i) => i.id !== id));
  };

  const generateSmartList = async () => {
    setGenerating(true);
    const dest = tripData.title || "general travel";
    const travelType = tripData.filters?.travelType || "leisure";
    const { content } = await askTravelAI([
      {
        role: "user",
        content: `Create a practical 8-item packing checklist for a ${travelType} trip to "${dest}". Return ONLY a valid JSON array like [{"label":"Item name","category":"Clothing"}] with categories from: Documents, Clothing, Electronics, Toiletries, Health, Essentials.`,
      },
    ]);

    try {
      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existingLabels = new Set(items.map((i) => i.label.toLowerCase()));
        const additions = parsed
          .filter((p: any) => p.label && !existingLabels.has(String(p.label).toLowerCase()))
          .map((p: any, idx: number) => ({
            id: `chk-${Date.now()}-${idx}`,
            label: String(p.label),
            category: CATEGORIES.includes(p.category) ? p.category : "Essentials",
            checked: false,
          }));
        updateChecklist([...items, ...additions]);
        toast.success(`Added ${additions.length} smart packing items!`);
        setGenerating(false);
        return;
      }
    } catch {
      // Fallback smart items
    }

    const fallbackExtras = [
      { label: "Universal travel adapter", category: "Electronics" },
      { label: "Weather-appropriate jacket", category: "Clothing" },
      { label: "First-aid kit & prescriptions", category: "Health" },
      { label: "Reusable water bottle", category: "Essentials" },
    ];
    const existing = new Set(items.map((i) => i.label.toLowerCase()));
    const merged = [
      ...items,
      ...fallbackExtras
        .filter((f) => !existing.has(f.label.toLowerCase()))
        .map((f, idx) => ({ id: `chk-${Date.now()}-${idx}`, ...f, checked: false })),
    ];
    updateChecklist(merged);
    toast.success("Added recommended packing items!");
    setGenerating(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">Packing Checklist</h1>
          <p className="text-gray-600 text-sm">
            Never forget anything important{tripData.title ? ` for ${tripData.title}` : ""}
          </p>
        </div>
        <Button
          onClick={generateSmartList}
          disabled={generating}
          className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl shadow-md"
        >
          {generating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
          AI Smart Pack
        </Button>
      </div>

      {/* Progress */}
      <Card className="p-6 mb-6 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 border-0 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-teal-600" />
            {packedCount} of {items.length} items packed
          </span>
          <span className="text-sm font-bold text-teal-700">{pct}%</span>
        </div>
        <div className="w-full h-2.5 bg-white rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </Card>

      {/* Add item */}
      <Card className="p-4 mb-6 rounded-2xl border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addItem()}
            placeholder="Add packing item (e.g., Sunglasses, Raincoat)..."
            className="flex-1 rounded-xl"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white text-gray-700"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Button onClick={addItem} className="bg-teal-600 hover:bg-teal-700 text-white rounded-xl">
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </Card>

      {/* Items List */}
      <div className="space-y-2.5">
        {items.map((item) => (
          <Card
            key={item.id}
            className={`p-4 rounded-xl border transition-all flex items-center justify-between gap-3 ${
              item.checked ? "bg-teal-50/50 border-teal-200" : "bg-white border-gray-200"
            }`}
          >
            <label className="flex items-center gap-3 flex-1 cursor-pointer">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => toggleItem(item.id)}
                className="w-5 h-5 accent-teal-600 rounded"
              />
              <span className={`text-sm font-medium ${item.checked ? "line-through text-gray-400" : "text-gray-900"}`}>
                {item.label}
              </span>
            </label>
            <span className="px-2.5 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">
              {item.category}
            </span>
            <button
              onClick={() => removeItem(item.id)}
              className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg"
              aria-label="Remove item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
