import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, User, MapPin, Shield, Bell, Globe, LogOut, WifiOff, Lock } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import ManzilLogo from "../components/ManzilLogo";
import { useAuth } from "../contexts/auth-context";
import { authAPI, tripsAPI } from "../lib/api";
import { getOfflineTrips } from "../lib/offline";

const PREFS_KEY = "manzil_user_prefs";

interface UserPrefs {
  emailAlerts: boolean;
  offlineAutoSync: boolean;
  currency: string;
  distanceUnit: string;
}

const DEFAULT_PREFS: UserPrefs = {
  emailAlerts: true,
  offlineAutoSync: true,
  currency: "INR (₹)",
  distanceUnit: "Kilometers (km)",
};

export default function Account() {
  const navigate = useNavigate();
  const { user, isLoggedIn, updateProfile, logout, recentDestinations } = useAuth();
  const [activeTab, setActiveTab] = useState<"profile" | "security" | "notifications" | "preferences">("profile");
  const [profile, setProfile] = useState({
    name: user?.name || "Traveler",
    email: user?.email || "guest@manzilmaps.com",
    location: user?.location || "Mumbai, India",
  });
  const [editing, setEditing] = useState(false);
  const [tripCount, setTripCount] = useState(0);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [prefs, setPrefs] = useState<UserPrefs>(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name,
        email: user.email,
        location: user.location || "India",
      });
    }
  }, [user]);

  useEffect(() => {
    if (isLoggedIn) {
      tripsAPI
        .getAllTrips()
        .then((list) => setTripCount(Array.isArray(list) ? list.length : 0))
        .catch(() => setTripCount(0));
    }
  }, [isLoggedIn]);

  const updatePrefs = (patch: Partial<UserPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const handleSave = async () => {
    await updateProfile({ name: profile.name, location: profile.location });
    setEditing(false);
    toast.success("Profile updated successfully!");
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 6) {
      toast.error("Enter current password and a new password (min 6 characters)");
      return;
    }
    setChangingPassword(true);
    try {
      await authAPI.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated successfully!");
    } catch (err: any) {
      toast.error(err?.message || "Could not update password");
    } finally {
      setChangingPassword(false);
    }
  };

  const offlineCount = getOfflineTrips().length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-teal-500 to-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-8">
            <ManzilLogo size="md" variant="light" linkTo="/" />
            <Link to="/" className="text-white/80 hover:text-white text-sm font-medium flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" /> Back to home
            </Link>
          </div>
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border-2 border-white/30">
              <User className="w-10 h-10 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">{profile.name}</h1>
              <p className="text-teal-100">{profile.email}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="space-y-2">
            {[
              { id: "profile" as const, icon: User, label: "Profile" },
              { id: "security" as const, icon: Shield, label: "Security" },
              { id: "notifications" as const, icon: Bell, label: "Notifications" },
              { id: "preferences" as const, icon: Globe, label: "Preferences" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  activeTab === item.id ? "bg-teal-50 text-teal-700" : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
            <button
              onClick={async () => {
                await logout();
                toast.success("Signed out");
                navigate("/");
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-colors mt-4"
            >
              <LogOut className="w-5 h-5" /> Sign Out
            </button>
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-2">
            {activeTab === "profile" && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-900">Profile Information</h2>
                  <Button
                    onClick={() => (editing ? handleSave() : setEditing(true))}
                    className={
                      editing
                        ? "bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl shadow-lg shadow-teal-500/25"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl"
                    }
                  >
                    {editing ? "Save Changes" : "Edit Profile"}
                  </Button>
                </div>

                <div className="space-y-5">
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-1.5 block">Full Name</Label>
                    {editing ? (
                      <Input
                        value={profile.name}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        className="rounded-xl focus:ring-teal-300 focus:border-teal-400"
                      />
                    ) : (
                      <p className="text-gray-900 font-medium py-2">{profile.name}</p>
                    )}
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-1.5 block">Email</Label>
                    <p className="text-gray-900 font-medium py-2">{profile.email}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700 mb-1.5 block">Location</Label>
                    {editing ? (
                      <Input
                        value={profile.location}
                        onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                        className="rounded-xl focus:ring-teal-300 focus:border-teal-400"
                      />
                    ) : (
                      <p className="text-gray-900 font-medium py-2 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-teal-500" /> {profile.location}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "security" && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
                <h2 className="text-xl font-bold text-gray-900">Security &amp; Session</h2>
                <p className="text-sm text-gray-600">
                  Your session is secured with HTTP-only JWT cookies and bcrypt-hashed credentials.
                </p>
                <div className="p-4 rounded-xl bg-teal-50 border border-teal-100 text-sm text-teal-800">
                  Signed in status: <strong>{isLoggedIn ? "Authenticated" : "Guest"}</strong>
                </div>
                {isLoggedIn ? (
                  <form onSubmit={handlePasswordChange} className="space-y-4 pt-2 border-t border-gray-100">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2 text-sm">
                      <Lock className="w-4 h-4 text-teal-600" /> Update Password
                    </h3>
                    <div>
                      <Label className="text-xs font-medium text-gray-600 mb-1 block">Current Password</Label>
                      <Input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                        className="rounded-xl"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-gray-600 mb-1 block">New Password</Label>
                      <Input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="rounded-xl"
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={changingPassword}
                      className="bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl"
                    >
                      {changingPassword ? "Updating..." : "Change Password"}
                    </Button>
                  </form>
                ) : (
                  <Button onClick={() => navigate("/login")} className="bg-teal-600 text-white rounded-xl">
                    Log In / Switch Account
                  </Button>
                )}
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
                <h2 className="text-xl font-bold text-gray-900">Notifications</h2>
                <label className="flex items-center justify-between p-4 rounded-xl bg-gray-50 cursor-pointer">
                  <span className="text-sm font-medium text-gray-800">Trip &amp; flight reminders</span>
                  <input
                    type="checkbox"
                    checked={prefs.emailAlerts}
                    onChange={(e) => {
                      updatePrefs({ emailAlerts: e.target.checked });
                      toast.success("Notification preference saved");
                    }}
                    className="accent-teal-600 w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-4 rounded-xl bg-gray-50 cursor-pointer">
                  <span className="text-sm font-medium text-gray-800">Auto-cache trips for offline access</span>
                  <input
                    type="checkbox"
                    checked={prefs.offlineAutoSync}
                    onChange={(e) => {
                      updatePrefs({ offlineAutoSync: e.target.checked });
                      toast.success("Offline sync preference saved");
                    }}
                    className="accent-teal-600 w-4 h-4"
                  />
                </label>
              </div>
            )}

            {activeTab === "preferences" && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
                <h2 className="text-xl font-bold text-gray-900">Travel Preferences</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-gray-50">
                    <label className="text-xs text-gray-500 block mb-1">Default Currency</label>
                    <select
                      value={prefs.currency}
                      onChange={(e) => {
                        updatePrefs({ currency: e.target.value });
                        toast.success("Currency preference updated");
                      }}
                      className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-gray-900"
                    >
                      <option value="INR (₹)">INR (₹)</option>
                      <option value="USD ($)">USD ($)</option>
                      <option value="EUR (€)">EUR (€)</option>
                      <option value="GBP (£)">GBP (£)</option>
                    </select>
                  </div>
                  <div className="p-4 rounded-xl bg-gray-50">
                    <label className="text-xs text-gray-500 block mb-1">Distance Units</label>
                    <select
                      value={prefs.distanceUnit}
                      onChange={(e) => {
                        updatePrefs({ distanceUnit: e.target.value });
                        toast.success("Distance unit updated");
                      }}
                      className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-gray-900"
                    >
                      <option value="Kilometers (km)">Kilometers (km)</option>
                      <option value="Miles (mi)">Miles (mi)</option>
                    </select>
                  </div>
                </div>
                <Link
                  to="/trip?section=offline"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-teal-600 hover:text-teal-700"
                >
                  <WifiOff className="w-4 h-4" /> Manage Offline Trips ({offlineCount})
                </Link>
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 mt-6">
              {[
                { label: "Trips Saved", value: String(tripCount), icon: "✈️" },
                { label: "Recently Viewed", value: String(recentDestinations.length), icon: "📍" },
                { label: "Offline Packages", value: String(offlineCount), icon: "📶" },
              ].map((stat) => (
                <div key={stat.label} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-center">
                  <span className="text-2xl mb-2 block">{stat.icon}</span>
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
