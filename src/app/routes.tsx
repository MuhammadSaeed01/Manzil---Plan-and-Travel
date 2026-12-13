import { createBrowserRouter, Navigate } from "react-router";
import Account from "./pages/account";
import APIInfo from "./pages/api-info";
import Blog from "./pages/blog";
import Contact from "./pages/contact";
import CreateTrip from "./pages/create-trip";
import Destinations from "./pages/destinations";
import FinalItinerary from "./pages/final-itinerary";
import Home from "./pages/home";
import Landing from "./pages/landing";
import Login from "./pages/login";
import SignUp from "./pages/signup";
import Trip from "./pages/trip";
import { useAuth } from "./contexts/auth-context";

function RootPage() {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? <Home /> : <Landing />;
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootPage,
  },
  {
    path: "/home",
    Component: Home,
  },
  {
    path: "/explore-landing",
    Component: Landing,
  },
  {
    path: "/api-info",
    Component: APIInfo,
  },
  {
    path: "/signup",
    Component: SignUp,
  },
  {
    path: "/login",
    Component: Login,
  },
  {
    path: "/destinations",
    Component: Destinations,
  },
  {
    path: "/blog",
    Component: Blog,
  },
  {
    path: "/contact",
    Component: Contact,
  },
  {
    path: "/create-trip",
    Component: CreateTrip,
  },
  {
    path: "/trip",
    Component: Trip,
  },
  {
    path: "/final-itinerary",
    element: <FinalItinerary />,
  },
  {
    path: "/shared/:shareId",
    element: <FinalItinerary />,
  },
  {
    path: "/account",
    element: <Account />,
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
