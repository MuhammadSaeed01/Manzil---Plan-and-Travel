import { createContext, useContext, useState, useCallback, useRef, ReactNode } from "react";
import { tripsAPI } from "../lib/api";

export interface Place {
  id: string | number;
  name: string;
  lat?: number | null;
  lng?: number | null;
  notes?: string;
}

export interface DayItinerary {
  day: string;
  date: string;
  isOpen?: boolean;
  location: string;
  hotel: string;
  places: Place[];
}

export interface TripFilters {
  travelType: string;
  ageRange: [number, number];
  budgetPreference: string;
  interests: string[];
  numberOfPersons: number;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
}

export interface Expense {
  id: string;
  name: string;
  amount: number;
  category: string;
  date: string;
  paidBy?: string;
}

export interface BudgetCategory {
  name: string;
  total: number;
  color: string;
}

export interface SavedPlace {
  id: string;
  name: string;
  lat?: number;
  lng?: number;
  category?: string;
  listId?: string;
  image?: string;
}

export interface PlaceList {
  id: string;
  name: string;
  items: SavedPlace[];
}

export interface ChecklistItem {
  id: string;
  label: string;
  category: string;
  checked: boolean;
}

export interface BookingItem {
  id: string;
  type: "flight" | "hotel" | "activity" | "transport";
  title: string;
  code: string;
  date: string;
  time: string;
  status: string;
  location?: string;
  notes?: string;
}

export interface TripData {
  id?: number | null;
  shareToken?: string | null;
  title: string;
  startDate: string;
  endDate: string;
  coords?: { lat: number; lon: number };
  tripmates: string[];
  itinerary: DayItinerary[];
  notes: string;
  attachments: Attachment[];
  budget: {
    total: number;
    spent: number;
    expenses: Expense[];
    categories: BudgetCategory[];
  };
  filters: TripFilters;
  placeLists: PlaceList[];
  checklist: ChecklistItem[];
  bookings: BookingItem[];
}

interface TripContextType {
  tripData: TripData;
  setFullTripData: (data: Partial<TripData>) => void;
  startFreshTrip: (details: {
    title: string;
    startDate?: string;
    endDate?: string;
    coords?: { lat: number; lon: number };
  }) => void;
  updateItinerary: (itinerary: DayItinerary[]) => void;
  updateNotes: (notes: string) => void;
  updateAttachments: (attachments: Attachment[]) => void;
  updateBudget: (budget: {
    total: number;
    spent: number;
    expenses?: Expense[];
    categories?: BudgetCategory[];
  }) => void;
  addExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  updateTripmates: (tripmates: string[]) => void;
  updateFilters: (filters: TripFilters) => void;
  updateTripDetails: (
    title: string,
    startDate: string,
    endDate: string,
    coords?: { lat: number; lon: number },
    id?: number | null
  ) => void;
  updatePlaceLists: (lists: PlaceList[]) => void;
  updateChecklist: (items: ChecklistItem[]) => void;
  updateBookings: (bookings: BookingItem[]) => void;
  resetTrip: () => void;
}

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "chk-1", label: "Passport / Government ID", category: "Documents", checked: false },
  { id: "chk-2", label: "Phone charger & power bank", category: "Electronics", checked: false },
  { id: "chk-3", label: "Comfortable walking shoes", category: "Clothing", checked: false },
  { id: "chk-4", label: "Offline itinerary & hotel confirmation", category: "Documents", checked: false },
];

export const defaultTripData: TripData = {
  id: null,
  shareToken: null,
  title: "",
  startDate: "",
  endDate: "",
  coords: undefined,
  tripmates: [],
  itinerary: [],
  notes: "",
  attachments: [],
  budget: {
    total: 0,
    spent: 0,
    expenses: [],
    categories: [],
  },
  filters: {
    travelType: "",
    ageRange: [18, 65],
    budgetPreference: "",
    interests: [],
    numberOfPersons: 1,
  },
  placeLists: [
    { id: "must-see", name: "Must Visit", items: [] },
    { id: "food", name: "Food & Cafes", items: [] },
  ],
  checklist: DEFAULT_CHECKLIST,
  bookings: [],
};

const STORAGE_KEY = "manzil_active_trip";

function loadInitialTripData(): TripData {
  const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem("tripData");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      return {
        ...defaultTripData,
        ...parsed,
        budget: { ...defaultTripData.budget, ...(parsed.budget || {}) },
        filters: { ...defaultTripData.filters, ...(parsed.filters || {}) },
        placeLists: parsed.placeLists?.length ? parsed.placeLists : defaultTripData.placeLists,
        checklist: parsed.checklist?.length ? parsed.checklist : defaultTripData.checklist,
        bookings: parsed.bookings || [],
        tripmates: parsed.tripmates || [],
        attachments: parsed.attachments || [],
      };
    } catch {
      return defaultTripData;
    }
  }
  return defaultTripData;
}

const TripContext = createContext<TripContextType | undefined>(undefined);

export function TripProvider({ children }: { children: ReactNode }) {
  const [tripData, setTripData] = useState<TripData>(loadInitialTripData);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback((next: TripData) => {
    try {
      const serialized = JSON.stringify(next);
      localStorage.setItem(STORAGE_KEY, serialized);
      sessionStorage.setItem("tripData", serialized);
    } catch {
      // ignore storage quota warnings
    }

    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    if (next.id && navigator.onLine) {
      syncTimerRef.current = setTimeout(() => {
        tripsAPI
          .updateTrip(next.id!, {
            destination: next.title,
            startDate: next.startDate || null,
            endDate: next.endDate || null,
            persons: next.filters?.numberOfPersons || 1,
            travelType: next.filters?.travelType || null,
            ageRange: next.filters?.ageRange || null,
            budget: next.filters?.budgetPreference || null,
            interests: next.filters?.interests || [],
            itinerary: {
              days: next.itinerary,
              coords: next.coords,
              notes: next.notes,
              attachments: next.attachments,
              budget: next.budget,
              tripmates: next.tripmates,
              placeLists: next.placeLists,
              checklist: next.checklist,
              bookings: next.bookings,
            },
          })
          .catch(() => {
            // Offline or unauthenticated - local persistence already succeeded
          });
      }, 400);
    }
  }, []);

  const updateState = useCallback(
    (updater: (prev: TripData) => TripData) => {
      setTripData((prev) => {
        const next = updater(prev);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const setFullTripData = useCallback(
    (data: Partial<TripData>) => {
      updateState((prev) => ({
        ...defaultTripData,
        ...prev,
        ...data,
        budget: { ...defaultTripData.budget, ...(data.budget || prev.budget) },
        filters: { ...defaultTripData.filters, ...(data.filters || prev.filters) },
        placeLists: data.placeLists?.length ? data.placeLists : prev.placeLists,
        checklist: data.checklist?.length ? data.checklist : prev.checklist,
        bookings: data.bookings ?? prev.bookings,
        tripmates: data.tripmates ?? prev.tripmates,
        attachments: data.attachments ?? prev.attachments,
      }));
    },
    [updateState]
  );

  const startFreshTrip = useCallback(
    (details: {
      title: string;
      startDate?: string;
      endDate?: string;
      coords?: { lat: number; lon: number };
    }) => {
      const fresh: TripData = {
        ...defaultTripData,
        id: null,
        shareToken: null,
        title: details.title,
        startDate: details.startDate || "",
        endDate: details.endDate || "",
        coords: details.coords,
        placeLists: defaultTripData.placeLists.map((list) => ({ ...list, items: [] })),
        checklist: DEFAULT_CHECKLIST.map((item) => ({ ...item })),
      };
      persist(fresh);
      setTripData(fresh);
    },
    [persist]
  );

  const updateItinerary = useCallback(
    (itinerary: DayItinerary[]) => {
      updateState((prev) => ({ ...prev, itinerary }));
    },
    [updateState]
  );

  const updateNotes = useCallback(
    (notes: string) => {
      updateState((prev) => ({ ...prev, notes }));
    },
    [updateState]
  );

  const updateAttachments = useCallback(
    (attachments: Attachment[]) => {
      updateState((prev) => ({ ...prev, attachments }));
    },
    [updateState]
  );

  const updateBudget = useCallback(
    (budget: {
      total: number;
      spent: number;
      expenses?: Expense[];
      categories?: BudgetCategory[];
    }) => {
      updateState((prev) => ({
        ...prev,
        budget: {
          total: budget.total,
          spent: budget.spent,
          expenses: budget.expenses ?? prev.budget.expenses,
          categories: budget.categories ?? prev.budget.categories,
        },
      }));
    },
    [updateState]
  );

  const addExpense = useCallback(
    (expense: Expense) => {
      updateState((prev) => {
        const expenses = [expense, ...prev.budget.expenses];
        const spent = expenses.reduce((sum, e) => sum + e.amount, 0);
        return {
          ...prev,
          budget: { ...prev.budget, expenses, spent },
        };
      });
    },
    [updateState]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      updateState((prev) => {
        const expenses = prev.budget.expenses.filter((e) => e.id !== id);
        const spent = expenses.reduce((sum, e) => sum + e.amount, 0);
        return {
          ...prev,
          budget: { ...prev.budget, expenses, spent },
        };
      });
    },
    [updateState]
  );

  const updateTripmates = useCallback(
    (tripmates: string[]) => {
      updateState((prev) => ({ ...prev, tripmates }));
    },
    [updateState]
  );

  const updateFilters = useCallback(
    (filters: TripFilters) => {
      updateState((prev) => ({ ...prev, filters }));
    },
    [updateState]
  );

  const updateTripDetails = useCallback(
    (
      title: string,
      startDate: string,
      endDate: string,
      coords?: { lat: number; lon: number },
      id?: number | null
    ) => {
      updateState((prev) => ({
        ...prev,
        title,
        startDate,
        endDate,
        coords: coords ?? prev.coords,
        id: id !== undefined ? id : prev.id,
      }));
    },
    [updateState]
  );

  const updatePlaceLists = useCallback(
    (placeLists: PlaceList[]) => {
      updateState((prev) => ({ ...prev, placeLists }));
    },
    [updateState]
  );

  const updateChecklist = useCallback(
    (checklist: ChecklistItem[]) => {
      updateState((prev) => ({ ...prev, checklist }));
    },
    [updateState]
  );

  const updateBookings = useCallback(
    (bookings: BookingItem[]) => {
      updateState((prev) => ({ ...prev, bookings }));
    },
    [updateState]
  );

  const resetTrip = useCallback(() => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem("tripData");
    setTripData(defaultTripData);
  }, []);

  return (
    <TripContext.Provider
      value={{
        tripData,
        setFullTripData,
        startFreshTrip,
        updateItinerary,
        updateNotes,
        updateAttachments,
        updateBudget,
        addExpense,
        deleteExpense,
        updateTripmates,
        updateFilters,
        updateTripDetails,
        updatePlaceLists,
        updateChecklist,
        updateBookings,
        resetTrip,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTripContext() {
  const context = useContext(TripContext);
  if (context === undefined) {
    throw new Error("useTripContext must be used within a TripProvider");
  }
  return context;
}
