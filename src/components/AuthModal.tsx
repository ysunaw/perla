"use client";

import React, { useState } from "react";
import {
  Check,
  CheckCircle2,
  Database,
  Edit3,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { CustomPlace, DatabaseBackendKind } from "@/types/perla";
import { searchPlacesApi } from "@/lib/apiClient";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  folderCount: number;
  onPinCustomPlaceToTrip?: (place: CustomPlace) => void;
  activeTripName?: string;
}

const BACKEND_LABELS: Record<
  DatabaseBackendKind,
  { label: string; desc: string }
> = {
  supabase: {
    label: "Supabase Cloud DB",
    desc: "Multi-device PostgreSQL database with Row-Level Security",
  },
  "server-db": {
    label: "Server Database",
    desc: "Persistent disk database with salted scrypt auth & REST API",
  },
  "browser-vault": {
    label: "Account Vault",
    desc: "Per-user isolated browser database (add Supabase env vars for cross-device sync)",
  },
};

const PLACE_CATEGORIES = [
  "Coffee & Tea",
  "Dining",
  "Culture & Art",
  "Shopping & Craft",
  "Architecture",
  "Nature & Parks",
  "Nightlife",
  "Hidden Gem",
];

export function AuthModal({
  open,
  onClose,
  folderCount,
  onPinCustomPlaceToTrip,
  activeTripName,
}: AuthModalProps) {
  const {
    user,
    backend,
    syncing,
    syncError,
    customPlaces,
    signIn,
    signUp,
    signOut,
    updateProfile,
    addCustomPlace,
    deleteCustomPlace,
  } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inline profile name editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Add custom place form state
  const [showAddPlace, setShowAddPlace] = useState(false);
  const [placeName, setPlaceName] = useState("");
  const [placeCity, setPlaceCity] = useState("");
  const [placeCategory, setPlaceCategory] = useState("Hidden Gem");
  const [placeNotes, setPlaceNotes] = useState("");
  const [placeUrl, setPlaceUrl] = useState("");
  const [savingPlace, setSavingPlace] = useState(false);

  if (!open) return null;

  const backendMeta = BACKEND_LABELS[backend];

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "signup") {
        await signUp({ email, password, displayName });
      } else {
        await signIn({ email, password });
      }
      setPassword("");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = profileNameDraft.trim();
    if (!cleaned || savingProfile) return;
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await updateProfile({ displayName: cleaned });
      setEditingProfile(false);
      setProfileMsg("Display name updated.");
      window.setTimeout(() => setProfileMsg(null), 2400);
    } catch (err) {
      setProfileMsg(
        err instanceof Error ? err.message : "Could not update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddCustomPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeName.trim() || savingPlace) return;
    setSavingPlace(true);
    try {
      const matches = await searchPlacesApi(
        placeName.trim(),
        placeCity.trim() || undefined,
        1
      );
      const geo = matches[0] || null;
      addCustomPlace({
        name: placeName.trim(),
        city: placeCity.trim() || geo?.neighborhood || "Custom",
        neighborhood: geo?.neighborhood || placeCity.trim() || "Saved Spot",
        category: placeCategory,
        lat: geo?.lat ?? 35.6762,
        lng: geo?.lng ?? 139.7176,
        estimatedDurationMins: 60,
        notes: placeNotes.trim() || "Saved to my personal places library.",
        sourceUrl: placeUrl.trim() || undefined,
        vibeTags: [placeCategory.split(" ")[0], "Custom Save"],
      });
      setPlaceName("");
      setPlaceCity("");
      setPlaceNotes("");
      setPlaceUrl("");
      setShowAddPlace(false);
    } finally {
      setSavingPlace(false);
    }
  };

  const initials = user
    ? user.displayName
        .split(/\s+/)
        .map((s) => s[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-end justify-center bg-plum/35 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={user ? "Your perla Account & Database" : "Sign in to perla"}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-b-0 border-lilac-200 bg-white shadow-soft-hover sm:max-h-[90vh] sm:rounded-3xl sm:border-b">
        {/* Mobile sheet grab handle */}
        <div className="flex justify-center bg-pearl-mist/60 pt-2 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-lilac-300/80" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-lilac-200 bg-pearl-mist/60 px-5 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-sm font-bold text-lavender shadow-soft-sm">
              {user ? initials || <User className="h-4 w-4" /> : <Database className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-plum-600">
                {user ? "Personal Travel Database" : "Your perla Account"}
              </p>
              <h2 className="truncate font-display text-xl font-normal leading-tight text-plum sm:text-2xl">
                {user ? user.displayName : mode === "signin" ? "Welcome back" : "Create your account"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-plum transition hover:bg-white sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="perla-scroll flex-1 overflow-y-auto px-5 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6">
          {!user ? (
            <>
              {/* Sign In / Create Account Switcher */}
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-lilac-200 bg-lilac-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${
                    mode === "signin"
                      ? "bg-plum text-white shadow-soft-sm"
                      : "text-plum-600 hover:text-plum"
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition ${
                    mode === "signup"
                      ? "bg-plum text-white shadow-soft-sm"
                      : "text-plum-600 hover:text-plum"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Create Account
                </button>
              </div>

              <p className="mb-4 text-xs leading-relaxed text-plum-600">
                {mode === "signup"
                  ? "Save your login credentials, private trip folders, hotel pins, and custom places in your personal database. Your current trips carry over automatically."
                  : "Sign in to load your own saved travel folders, itineraries, and customized places."}
              </p>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1 block text-xs font-semibold text-plum-700"
                    >
                      Your Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g. Alex"
                      className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1 block text-xs font-semibold text-plum-700"
                  >
                    Email *
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1 block text-xs font-semibold text-plum-700"
                  >
                    Password *
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "signup" ? "At least 6 characters" : "Your password"
                    }
                    className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
                  />
                </div>

                {error && (
                  <div className="rounded-2xl border border-rose-accent/30 bg-rose-soft/60 px-3.5 py-2 text-xs font-medium text-rose-ink">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-iris-grad px-5 py-3 text-xs font-semibold text-white shadow-soft-sm transition hover:brightness-105 disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : mode === "signup" ? (
                    <UserPlus className="h-4 w-4" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  <span>
                    {submitting
                      ? "Please wait…"
                      : mode === "signup"
                        ? "Create Account & Save My Trips"
                        : "Sign In to My Folders"}
                  </span>
                </button>
              </form>

              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-lilac-200 bg-paper-cream px-3.5 py-2.5 text-[11px] text-plum-600">
                <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lavender" />
                <div>
                  <strong className="text-plum">{backendMeta.label}:</strong>{" "}
                  {backendMeta.desc}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              {/* Signed-In Status & DB Summary */}
              <div className="rounded-2xl border border-lilac-200 bg-paper-cream p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-semibold text-plum">
                        {user.email}
                      </p>
                      {!editingProfile && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileNameDraft(user.displayName);
                            setEditingProfile(true);
                            setProfileMsg(null);
                          }}
                          title="Edit display name"
                          className="inline-flex items-center gap-0.5 rounded-full border border-lilac-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-plum-600 transition hover:border-lavender hover:text-plum"
                        >
                          <Edit3 className="h-2.5 w-2.5" />
                          Rename
                        </button>
                      )}
                    </div>
                    <p
                      className={`mt-0.5 inline-flex items-center gap-1 text-[11px] ${
                        syncError ? "text-rose-ink" : "text-matcha-ink"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {syncError
                        ? syncError
                        : syncing
                          ? "Syncing changes…"
                          : `Synced · ${backendMeta.label}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-lilac-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-plum transition hover:border-rose-accent hover:bg-rose-soft/50 hover:text-rose-ink"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>

                {editingProfile && (
                  <form
                    onSubmit={handleSaveProfileName}
                    className="mt-2.5 flex flex-wrap items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={profileNameDraft}
                      onChange={(e) => setProfileNameDraft(e.target.value)}
                      placeholder="Display name"
                      maxLength={60}
                      className="min-w-[140px] flex-1 rounded-xl border border-lilac-200 bg-white px-2.5 py-2 text-xs text-plum focus:border-lavender focus:outline-none sm:py-1.5"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="submit"
                        disabled={savingProfile || !profileNameDraft.trim()}
                        className="inline-flex items-center gap-1 rounded-full bg-lavender px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-lavender-700 disabled:opacity-50"
                      >
                        {savingProfile ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Check className="h-3 w-3" />
                        )}
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProfile(false)}
                        className="rounded-full px-2.5 py-1.5 text-[11px] text-plum-600 hover:bg-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {profileMsg && (
                  <p className="mt-1.5 text-[11px] font-medium text-lavender-700">
                    {profileMsg}
                  </p>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-lilac-200 bg-white px-3 py-2">
                    <p className="font-mono text-lg font-medium text-plum">
                      {folderCount}
                    </p>
                    <p className="text-[11px] text-plum-600">Saved Trip Folders</p>
                  </div>
                  <div className="rounded-xl border border-lilac-200 bg-white px-3 py-2">
                    <p className="font-mono text-lg font-medium text-plum">
                      {customPlaces.length}
                    </p>
                    <p className="text-[11px] text-plum-600">Customized Places</p>
                  </div>
                </div>
              </div>

              {/* Reusable Customized Places Library */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-normal text-plum">
                      My Customized Places
                    </h3>
                    <p className="text-[11px] text-plum-600">
                      Save favorite spots once and reuse them in any trip folder.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddPlace((v) => !v)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-plum px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-lavender"
                  >
                    <Plus className="h-3 w-3" />
                    Add Place
                  </button>
                </div>

                {showAddPlace && (
                  <form
                    onSubmit={handleAddCustomPlace}
                    className="mb-3 space-y-2.5 rounded-2xl border border-lilac-200 bg-lilac-50/70 p-3.5"
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={placeName}
                        onChange={(e) => setPlaceName(e.target.value)}
                        placeholder="Place name (e.g. Bar Benfiddich)"
                        className="rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none"
                      />
                      <input
                        type="text"
                        value={placeCity}
                        onChange={(e) => setPlaceCity(e.target.value)}
                        placeholder="City or neighborhood (e.g. Shinjuku, Tokyo)"
                        className="rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <select
                        value={placeCategory}
                        onChange={(e) => setPlaceCategory(e.target.value)}
                        className="rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum focus:border-lavender focus:outline-none"
                      >
                        {PLACE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="url"
                        value={placeUrl}
                        onChange={(e) => setPlaceUrl(e.target.value)}
                        placeholder="Optional link (Maps, IG, website)"
                        className="rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      value={placeNotes}
                      onChange={(e) => setPlaceNotes(e.target.value)}
                      placeholder="Personal note (e.g. reserve 2 weeks ahead, order yuzu cocktail)"
                      className="w-full rounded-xl border border-lilac-200 bg-white px-3 py-2 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddPlace(false)}
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-plum-600 hover:bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingPlace}
                        className="inline-flex items-center gap-1 rounded-full bg-lavender px-4 py-1.5 text-xs font-semibold text-white hover:bg-lavender-700 disabled:opacity-50"
                      >
                        {savingPlace ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3" />
                        )}
                        Save to Database
                      </button>
                    </div>
                  </form>
                )}

                {customPlaces.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-lilac-300 bg-paper-cream/60 p-4 text-center text-xs text-plum-600">
                    No customized places saved yet — click{" "}
                    <strong className="text-plum">+ Add Place</strong> to start
                    your personal favorites library.
                  </div>
                ) : (
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {customPlaces.map((place) => (
                      <div
                        key={place.id}
                        className="flex items-start justify-between gap-2 rounded-2xl border border-lilac-200 bg-white p-3 shadow-soft-sm"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-pearl text-lg italic leading-tight text-plum">
                              {place.name}
                            </p>
                            <span className="rounded-full bg-lilac-100 px-2 py-0.5 text-[10px] font-semibold text-plum-700">
                              {place.category}
                            </span>
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-plum-600">
                            <MapPin className="h-3 w-3 text-lavender" />
                            {place.neighborhood}
                            {place.city && place.city !== place.neighborhood
                              ? ` · ${place.city}`
                              : ""}
                          </p>
                          {place.notes && (
                            <p className="mt-1 text-[11px] text-plum-700">
                              {place.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {onPinCustomPlaceToTrip && (
                            <button
                              type="button"
                              onClick={() => onPinCustomPlaceToTrip(place)}
                              title={`Add to ${activeTripName || "current trip"}`}
                              className="rounded-full bg-lavender px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-lavender-700"
                            >
                              + Trip
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteCustomPlace(place.id)}
                            aria-label={`Delete ${place.name}`}
                            className="rounded-lg p-1.5 text-plum-500 hover:bg-rose-soft hover:text-rose-ink"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
