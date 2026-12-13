import { RouterProvider } from "react-router";
import { router } from "./routes";
import { Toaster } from "sonner";
import { TripProvider } from "./contexts/trip-context";
import { AuthProvider } from "./contexts/auth-context";

export default function App() {
  return (
    <AuthProvider>
      <TripProvider>
        <RouterProvider router={router} />
        <Toaster position="top-right" richColors />
      </TripProvider>
    </AuthProvider>
  );
}