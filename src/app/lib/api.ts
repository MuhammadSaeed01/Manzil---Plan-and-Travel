const rawApiUrl = (import.meta.env?.VITE_API_URL || "").trim().replace(/\/$/, "");
const API_BASE = rawApiUrl ? (rawApiUrl.endsWith("/api") ? rawApiUrl : `${rawApiUrl}/api`) : "/api";

const getAuthToken = () => localStorage.getItem("authToken");

export const apiCall = async (method: string, endpoint: string, data?: any) => {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options: RequestInit = {
    method,
    headers,
    credentials: "include",
  };

  if (data !== undefined) {
    options.body = JSON.stringify(data);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, options);
  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(json?.error || `API Error: ${res.status}`);
  }
  return json;
};

export const tripsAPI = {
  getAllTrips: async () => apiCall("GET", "/trips"),

  createTrip: async (tripData: {
    destination: string;
    startDate?: string;
    endDate?: string;
    persons?: number;
    travelType?: string;
    ageRange?: any;
    budget?: string;
    interests?: string[];
    itinerary?: any;
  }) => apiCall("POST", "/trips", tripData),

  getTrip: async (id: number) => apiCall("GET", `/trips/${id}`),

  updateTrip: async (id: number, data: any) => apiCall("PUT", `/trips/${id}`, data),

  deleteTrip: async (id: number) => apiCall("DELETE", `/trips/${id}`),

  shareTrip: async (id: number): Promise<{ shareToken: string; sharePath: string }> =>
    apiCall("POST", `/trips/${id}/share`),

  getSharedTrip: async (shareId: string) =>
    apiCall("GET", `/trips/shared/${encodeURIComponent(shareId)}`),

  addPlace: async (
    tripId: number,
    place: {
      name: string;
      lat: number;
      lon: number;
      type?: string;
      description?: string;
      day?: number;
    }
  ) => {
    const trip = await apiCall("GET", `/trips/${tripId}`);
    const places = trip.itinerary?.places || [];
    places.push({ ...place, id: Date.now() });
    return apiCall("PUT", `/trips/${tripId}`, {
      itinerary: { ...trip.itinerary, places },
    });
  },

  updateItinerary: async (tripId: number, itinerary: any) =>
    apiCall("PUT", `/trips/${tripId}`, { itinerary }),
};

export const authAPI = {
  me: async () => apiCall("GET", "/auth/me"),

  updateProfile: async (data: { name?: string; location?: string }) =>
    apiCall("PUT", "/auth/me", data),

  changePassword: async (currentPassword: string, newPassword: string) =>
    apiCall("POST", "/auth/change-password", { currentPassword, newPassword }),

  signup: async (name: string, email: string, password: string) => {
    const res = await apiCall("POST", "/auth/signup", { name, email, password });
    if (res?.token) localStorage.setItem("authToken", res.token);
    return res;
  },

  login: async (email: string, password: string) => {
    const res = await apiCall("POST", "/auth/login", { email, password });
    if (res?.token) localStorage.setItem("authToken", res.token);
    return res;
  },

  demoLogin: async () => {
    const res = await apiCall("POST", "/auth/demo");
    if (res?.token) localStorage.setItem("authToken", res.token);
    return res;
  },

  logout: async () => {
    try {
      await apiCall("POST", "/auth/logout");
    } finally {
      localStorage.removeItem("authToken");
      localStorage.removeItem("userId");
    }
  },
};

export const contactAPI = {
  sendMessage: async (data: { name: string; email: string; subject?: string; message: string }) =>
    apiCall("POST", "/contact", data),
};
