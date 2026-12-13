import { Check, Minus, Plus, Save, User, UserPlus, Users, UsersRound } from "lucide-react";
import { useState } from "react";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Slider } from "../ui/slider";
import { useTripContext } from "../../contexts/trip-context";
import { toast } from "sonner";

type TravelType = "solo" | "family" | "friends" | "group" | "couple" | "business" | "backpacking";
type BudgetPreference = "budget" | "moderate" | "luxury" | "no-limit";

const interestsList = [
  { id: "adventure", label: "Adventure" },
  { id: "nature", label: "Nature & Wildlife" },
  { id: "food", label: "Food & Dining" },
  { id: "nightlife", label: "Nightlife" },
  { id: "shopping", label: "Shopping" },
  { id: "relaxation", label: "Relaxation" },
  { id: "sightseeing", label: "Sightseeing" },
  { id: "culture", label: "Culture & History" },
];

export function FiltersView() {
  const { tripData, updateFilters } = useTripContext();
  const [travelType, setTravelType] = useState<TravelType>(
    (tripData.filters?.travelType as TravelType) || "solo"
  );
  const [numberOfPeople, setNumberOfPeople] = useState<number | "">(
    tripData.filters?.numberOfPersons || 1
  );
  const [soloAge, setSoloAge] = useState<number | "">(
    tripData.filters?.ageRange?.[0] || 28
  );
  const [ageRange, setAgeRange] = useState<number[]>(
    tripData.filters?.ageRange || [22, 45]
  );
  const [budgetPreference, setBudgetPreference] = useState<BudgetPreference>(
    (tripData.filters?.budgetPreference as BudgetPreference) || "moderate"
  );
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    tripData.filters?.interests?.length ? tripData.filters.interests : ["sightseeing"]
  );

  const handleTravelTypeChange = (value: TravelType) => {
    setTravelType(value);
    if (value === "solo") {
      setNumberOfPeople(1);
    } else if ((typeof numberOfPeople === "number" ? numberOfPeople : 1) < 2) {
      setNumberOfPeople(2);
    }
  };

  const toggleInterest = (interestId: string) => {
    if (selectedInterests.includes(interestId)) {
      if (selectedInterests.length > 1) {
        setSelectedInterests(selectedInterests.filter((id) => id !== interestId));
      }
    } else {
      setSelectedInterests([...selectedInterests, interestId]);
    }
  };

  const applyFilters = () => {
    const finalSoloAge = typeof soloAge === "number" ? soloAge : 28;
    const finalPersons =
      travelType === "solo" ? 1 : typeof numberOfPeople === "number" ? numberOfPeople : 2;

    updateFilters({
      travelType,
      ageRange: travelType === "solo" ? [finalSoloAge, finalSoloAge] : [ageRange[0], ageRange[1]],
      budgetPreference,
      interests: selectedInterests,
      numberOfPersons: finalPersons,
    });
    toast.success("Filters saved successfully!");
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Filters</h1>
        <p className="text-gray-600">Customize your travel experience with personalized preferences</p>
      </div>

      <div className="space-y-6">
        <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Travel Type</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            {[
              { id: "solo" as const, label: "Solo", icon: User },
              { id: "family" as const, label: "Family", icon: UserPlus },
              { id: "friends" as const, label: "Friends", icon: Users },
              { id: "group" as const, label: "Group", icon: UsersRound },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => handleTravelTypeChange(item.id)}
                className={`flex flex-col items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                  travelType === item.id
                    ? "border-teal-500 bg-teal-50"
                    : "border-gray-200 hover:border-gray-300 bg-white"
                }`}
              >
                <item.icon className={`w-8 h-8 ${travelType === item.id ? "text-teal-500" : "text-gray-600"}`} />
                <span className={`text-sm font-medium ${travelType === item.id ? "text-teal-600" : "text-gray-700"}`}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          {travelType !== "solo" && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <Label className="text-sm font-medium text-gray-700 mb-3 block">Number of people</Label>
              <div className="flex items-center gap-4">
                <button
                  onClick={() =>
                    setNumberOfPeople(Math.max(1, (typeof numberOfPeople === "number" ? numberOfPeople : 2) - 1))
                  }
                  className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                >
                  <Minus className="w-4 h-4 text-gray-600" />
                </button>
                <Input
                  type="number"
                  value={numberOfPeople}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setNumberOfPeople(e.target.value === "" ? "" : isNaN(val) ? 1 : Math.min(1000, Math.max(1, val)));
                  }}
                  className="text-center rounded-xl border-gray-200 text-lg font-semibold max-w-xs"
                />
                <button
                  onClick={() =>
                    setNumberOfPeople(Math.min(1000, (typeof numberOfPeople === "number" ? numberOfPeople : 1) + 1))
                  }
                  className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                >
                  <Plus className="w-4 h-4 text-gray-600" />
                </button>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Age Range</h3>
          {travelType === "solo" ? (
            <div className="space-y-4">
              <Label className="text-sm font-medium text-gray-700 block">Your age: {soloAge}</Label>
              <Slider
                value={[typeof soloAge === "number" ? soloAge : 25]}
                onValueChange={(vals) => setSoloAge(vals[0])}
                min={1}
                max={100}
                step={1}
              />
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-medium text-gray-700">Age range for travelers</Label>
                <span className="text-sm font-semibold text-gray-900">
                  {ageRange[0]} - {ageRange[1]} years
                </span>
              </div>
              <Slider value={ageRange} onValueChange={setAgeRange} min={0} max={100} step={1} />
            </div>
          )}
        </Card>

        <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Budget Preference</h3>
          <RadioGroup
            value={budgetPreference}
            onValueChange={(v) => setBudgetPreference(v as BudgetPreference)}
          >
            <div className="space-y-3">
              {[
                { id: "budget" as const, label: "Budget", desc: "Affordable options and cost-effective choices", emoji: "💰" },
                { id: "moderate" as const, label: "Moderate", desc: "Balance between comfort and value", emoji: "💵" },
                { id: "luxury" as const, label: "Luxury", desc: "Premium experiences and high-end services", emoji: "💎" },
              ].map((b) => (
                <div
                  key={b.id}
                  onClick={() => setBudgetPreference(b.id)}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    budgetPreference === b.id ? "border-teal-500 bg-teal-50" : "border-gray-200 bg-white"
                  }`}
                >
                  <RadioGroupItem value={b.id} id={b.id} className="border-2" />
                  <Label htmlFor={b.id} className="flex-1 cursor-pointer flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-900">{b.label}</p>
                      <p className="text-sm text-gray-600">{b.desc}</p>
                    </div>
                    <span className="text-2xl">{b.emoji}</span>
                  </Label>
                </div>
              ))}
            </div>
          </RadioGroup>
        </Card>

        <Card className="p-6 rounded-2xl border-gray-200 bg-white shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Interests</h3>
          <div className="flex flex-wrap gap-3">
            {interestsList.map((interest) => {
              const isSelected = selectedInterests.includes(interest.id);
              return (
                <button
                  key={interest.id}
                  onClick={() => toggleInterest(interest.id)}
                  className={`flex items-center gap-2 px-5 py-3 rounded-full border-2 transition-all font-medium ${
                    isSelected
                      ? "border-teal-500 bg-teal-500 text-white shadow-md"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {isSelected && <Check className="w-4 h-4" />}
                  <span className="text-sm">{interest.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <button
          onClick={applyFilters}
          className="w-full py-4 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white rounded-2xl font-semibold shadow-lg transition-all flex items-center justify-center gap-2"
        >
          <Save className="w-5 h-5" /> Save Filters
        </button>
      </div>
    </div>
  );
}
