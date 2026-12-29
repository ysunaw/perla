"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BedDouble,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  FileText,
  Link2,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import {
  computeTripDays,
  DateMode,
  formatDateRange,
  HotelStay,
  Pearl,
  PROJECT_ACCENT_LIST,
  PROJECT_ACCENTS,
  ProjectAccent,
  TravelProject,
} from "@/types/perla";
import { CreateProjectInput } from "@/hooks/useTravelProjects";
import {
  CITY_STAMP_OPTIONS,
  CityStampIcon,
  GeneralizedStampId,
  getCityStampDescription,
  isGeneralizedStampId,
  SurpriseStampBadge,
} from "./CityStampIcon";
import {
  askTravelAgentApi,
  extractPearlApi,
  generateCityStampApi,
  searchPlacesApi,
} from "@/lib/apiClient";
import { CustomCityStampData, parseCustomStamp } from "@/lib/cityStamp";
import {
  extractUrlFromText,
  parsePlaceNameFromGoogleUrl,
  ResolvedPlaceHint,
} from "@/lib/urlResolver";
import { DateRangePicker } from "./DateRangePicker";

interface DestinationOption {
  label: string;
  region: string;
}

const POPULAR_DESTINATIONS: DestinationOption[] = [
  { label: "Tokyo, Japan", region: "Kanto · Japan" },
  { label: "Kyoto, Japan", region: "Kansai · Japan" },
  { label: "Osaka, Japan", region: "Kansai · Japan" },
  { label: "Seoul, South Korea", region: "Seoul Capital Area · South Korea" },
  { label: "Paris, France", region: "Île-de-France · France" },
  { label: "Lisbon, Portugal", region: "Estremadura · Portugal" },
  { label: "Mexico City, Mexico", region: "CDMX · Mexico" },
  { label: "London, United Kingdom", region: "England · United Kingdom" },
  { label: "Rome, Italy", region: "Lazio · Italy" },
  { label: "Florence, Italy", region: "Tuscany · Italy" },
  { label: "Barcelona, Spain", region: "Catalonia · Spain" },
  { label: "Madrid, Spain", region: "Community of Madrid · Spain" },
  { label: "Amsterdam, Netherlands", region: "North Holland · Netherlands" },
  { label: "Copenhagen, Denmark", region: "Zealand · Denmark" },
  { label: "New York, USA", region: "New York · United States" },
  { label: "San Francisco, USA", region: "California · United States" },
  { label: "Taipei, Taiwan", region: "Northern Taiwan · Taiwan" },
  { label: "Bangkok, Thailand", region: "Central Thailand · Thailand" },
  { label: "Melbourne, Australia", region: "Victoria · Australia" },
  { label: "Montreal, Canada", region: "Quebec · Canada" },
];

interface StagedPearlTag {
  tempId: string;
  status: "loading" | "ready";
  label: string;
  neighborhood?: string;
  sourceUrl: string;
  pearl?: Omit<Pearl, "id" | "createdAt">;
}

function extractAllUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s"'<>()]+/gi) || [];
  return Array.from(
    new Set(matches.map((u) => u.replace(/[.,;!?\]]+$/, "")).filter(Boolean))
  );
}

function formatDestinationFromHint(hint: ResolvedPlaceHint): DestinationOption {
  const parts = (hint.address || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const country = parts.length > 1 ? parts[parts.length - 1] : "";
  const primary = hint.name || parts[0] || "";
  const label =
    country && !primary.toLowerCase().includes(country.toLowerCase())
      ? `${primary}, ${country}`
      : primary;
  return {
    label,
    region: hint.address || country || "Destination",
  };
}

function parseAreaTags(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

interface ProjectFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  initialProject?: TravelProject | null;
  tourStep?: number;
  onTourNext?: () => void;
  onTourPrev?: () => void;
  onTourEnd?: () => void;
  onClose: () => void;
  onSubmit: (values: CreateProjectInput) => void;
}

const MODAL_TOUR_TIPS: Record<
  number,
  { title: string; body: string; ctaLabel: string }
> = {
  2: {
    title: "Name your trip & choose dates",
    body: "Give your trip a name, pick your destination from the live dropdown, then tap Travel Dates to pick exact dates or flexible days.",
    ctaLabel: "Next: Hotel Base",
  },
  3: {
    title: "Pin where you're staying",
    body: "Start typing your hotel name to pick from live results — or paste a Google Maps link. perla uses this to calculate walking times and prioritize nearby spots.",
    ctaLabel: "Next: Vibe & Theme",
  },
  4: {
    title: "Add areas, paste links & open the map",
    body: "Separate neighborhoods into tags with Enter or comma, or paste any Maps/IG link to turn it straight into a Pearl pin. Then hit Create Trip & Open Map!",
    ctaLabel: "Got it — start typing!",
  },
};

export function ProjectFormModal({
  open,
  mode,
  initialProject,
  tourStep = 0,
  onTourNext,
  onTourPrev,
  onTourEnd,
  onClose,
  onSubmit,
}: ProjectFormModalProps) {
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [destDropdownOpen, setDestDropdownOpen] = useState(false);
  const [destRemoteOptions, setDestRemoteOptions] = useState<
    DestinationOption[]
  >([]);
  const [isSearchingDest, setIsSearchingDest] = useState(false);
  const destBoxRef = useRef<HTMLDivElement | null>(null);

  // Neighborhoods & Areas tag list + pasted link Pearls
  const [areaTags, setAreaTags] = useState<string[]>([]);
  const [areaInput, setAreaInput] = useState("");
  const [stagedPearls, setStagedPearls] = useState<StagedPearlTag[]>([]);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const areaInputRef = useRef<HTMLInputElement | null>(null);

  const [dateMode, setDateMode] = useState<DateMode>("exact");
  const [startDate, setStartDate] = useState("2026-07-10");
  const [endDate, setEndDate] = useState("2026-07-14");
  const [flexibleDays, setFlexibleDays] = useState<number>(4);
  const [flexibleWindow, setFlexibleWindow] = useState<string>("Anytime");
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const [hotelQuery, setHotelQuery] = useState("");
  const [hotelNotes, setHotelNotes] = useState("");
  const [pinnedHotel, setPinnedHotel] = useState<HotelStay | null>(null);
  const [isFindingHotel, setIsFindingHotel] = useState(false);
  const [hotelSuggestions, setHotelSuggestions] = useState<ResolvedPlaceHint[]>(
    []
  );
  const [hotelError, setHotelError] = useState<string | null>(null);
  const basicsSectionRef = useRef<HTMLDivElement>(null);
  const hotelSectionRef = useRef<HTMLDivElement>(null);
  const vibeSectionRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const [instructions, setInstructions] = useState("");
  const [accent, setAccent] = useState<ProjectAccent>("violet");
  const [stampMode, setStampMode] = useState<"surprise" | "sticker">("surprise");
  const [stickerId, setStickerId] = useState<GeneralizedStampId>("oyster");
  const [legacyStampId, setLegacyStampId] = useState<string | null>(null);
  const [generatedStamp, setGeneratedStamp] =
    useState<CustomCityStampData | null>(null);
  const [generatedStampEncoded, setGeneratedStampEncoded] = useState<
    string | null
  >(null);
  const [generatedForDest, setGeneratedForDest] = useState("");
  const [triedStampLabels, setTriedStampLabels] = useState<string[]>([]);
  const [isGeneratingStamp, setIsGeneratingStamp] = useState(false);
  const [stampError, setStampError] = useState<string | null>(null);

  // Smoothly scroll the spotlighted modal section into view during the walkthrough
  useEffect(() => {
    if (!open || !tourStep) return;
    const target =
      tourStep === 2
        ? basicsSectionRef.current
        : tourStep === 3
          ? hotelSectionRef.current
          : tourStep === 4
            ? vibeSectionRef.current
            : null;
    target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [open, tourStep]);

  useEffect(() => {
    if (!open) return;
    setDateDropdownOpen(false);
    setDestDropdownOpen(false);
    setDestRemoteOptions([]);
    setAreaInput("");
    setStagedPearls([]);
    setPasteNotice(null);
    setIsGeneratingStamp(false);
    setStampError(null);

    if (mode === "edit" && initialProject) {
      setName(initialProject.name);
      setDestination(initialProject.destination);
      setAreaTags(parseAreaTags(initialProject.placesToGo));
      setDateMode(initialProject.dateMode || "exact");
      setStartDate(initialProject.startDate || "2026-07-10");
      setEndDate(initialProject.endDate || "2026-07-14");
      setFlexibleDays(initialProject.flexibleDays || 4);
      setFlexibleWindow(initialProject.flexibleWindow || "Anytime");
      setPinnedHotel(initialProject.hotel || null);
      setHotelQuery(initialProject.hotel?.name || "");
      setHotelNotes(initialProject.hotel?.notes || "");
      setInstructions(initialProject.instructions);
      setAccent(initialProject.accent);

      const parsedCustom = parseCustomStamp(initialProject.emoji);
      if (parsedCustom) {
        setStampMode("surprise");
        setStickerId("oyster");
        setLegacyStampId(null);
        setGeneratedStamp(parsedCustom);
        setGeneratedStampEncoded(initialProject.emoji);
        setGeneratedForDest(
          (initialProject.destination || initialProject.name).trim().toLowerCase()
        );
        setTriedStampLabels([parsedCustom.label]);
      } else if (isGeneralizedStampId(initialProject.emoji)) {
        setStampMode("sticker");
        setStickerId(initialProject.emoji);
        setLegacyStampId(null);
        setGeneratedStamp(null);
        setGeneratedStampEncoded(null);
        setGeneratedForDest("");
        setTriedStampLabels([]);
      } else {
        // Preserve existing city-specific legacy stamp (e.g. demo trips) until user swaps it
        setStampMode("sticker");
        setStickerId("oyster");
        setLegacyStampId(initialProject.emoji || null);
        setGeneratedStamp(null);
        setGeneratedStampEncoded(null);
        setGeneratedForDest("");
        setTriedStampLabels([]);
      }
    } else {
      setName("");
      setDestination("");
      setAreaTags([]);
      setDateMode("exact");
      setStartDate("2026-07-10");
      setEndDate("2026-07-14");
      setFlexibleDays(4);
      setFlexibleWindow("Anytime");
      setPinnedHotel(null);
      setHotelQuery("");
      setHotelNotes("");
      setInstructions("");
      setAccent("violet");
      // Default new trips to AI Surprise so every city gets a unique bespoke sticker
      setStampMode("surprise");
      setStickerId("oyster");
      setLegacyStampId(null);
      setGeneratedStamp(null);
      setGeneratedStampEncoded(null);
      setGeneratedForDest("");
      setTriedStampLabels([]);
    }
  }, [open, mode, initialProject]);

  // Close destination dropdown when clicking outside
  useEffect(() => {
    if (!destDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        destBoxRef.current &&
        !destBoxRef.current.contains(e.target as Node)
      ) {
        setDestDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [destDropdownOpen]);

  const stampTargetCity = (destination.trim() || name.trim()).trim();
  const stampTargetKey = stampTargetCity.toLowerCase();
  const hasFreshGeneratedStamp = Boolean(
    generatedStamp &&
      generatedStampEncoded &&
      stampTargetKey.length > 0 &&
      generatedForDest === stampTargetKey
  );

  const handleGenerateCityStamp = useCallback(
    async (reroll = false): Promise<string | null> => {
      const target = (destination.trim() || name.trim()).trim();
      if (!target) {
        setStampError("Add a destination first so we know which city to draw!");
        return null;
      }
      const targetKey = target.toLowerCase();
      setIsGeneratingStamp(true);
      setStampError(null);
      try {
        const avoidLabels =
          reroll && generatedForDest === targetKey ? triedStampLabels : [];
        const res = await generateCityStampApi({
          destination: target,
          tripName: name.trim() || undefined,
          instructions: instructions.trim() || undefined,
          avoidLabels,
        });
        setGeneratedStamp(res.stamp);
        setGeneratedStampEncoded(res.encoded);
        setGeneratedForDest(targetKey);
        setTriedStampLabels((prev) => {
          const base = generatedForDest === targetKey ? prev : [];
          return Array.from(new Set([...base, res.stamp.label])).slice(-8);
        });
        return res.encoded;
      } catch (err) {
        setStampError(
          err instanceof Error
            ? err.message
            : "Couldn't sketch a city stamp right now — try again!"
        );
        return null;
      } finally {
        setIsGeneratingStamp(false);
      }
    },
    [destination, name, instructions, generatedForDest, triedStampLabels]
  );

  // Live destination autocomplete search via backend /api/places/search
  useEffect(() => {
    if (!open || !destDropdownOpen) return;
    const q = destination.trim();
    if (q.length < 2) {
      setDestRemoteOptions([]);
      setIsSearchingDest(false);
      return;
    }

    let cancelled = false;
    setIsSearchingDest(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchPlacesApi(q, undefined, 6);
        if (cancelled) return;
        setDestRemoteOptions(
          results
            .map(formatDestinationFromHint)
            .filter((opt) => opt.label.length > 0)
        );
      } finally {
        if (!cancelled) setIsSearchingDest(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, destDropdownOpen, destination]);

  const destinationOptions = useMemo(() => {
    const q = destination.trim().toLowerCase();
    const curatedMatches = q
      ? POPULAR_DESTINATIONS.filter(
          (d) =>
            d.label.toLowerCase().includes(q) ||
            d.region.toLowerCase().includes(q)
        )
      : POPULAR_DESTINATIONS;

    const seen = new Set<string>();
    const combined: DestinationOption[] = [];
    for (const item of [...curatedMatches, ...destRemoteOptions]) {
      const key = item.label.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
      if (combined.length >= 10) break;
    }
    return combined;
  }, [destination, destRemoteOptions]);

  // Live hotel autocomplete search via backend proxy
  useEffect(() => {
    if (!open) {
      setHotelSuggestions([]);
      setHotelError(null);
      return;
    }
    const q = hotelQuery.trim();
    if (
      q.length < 3 ||
      extractUrlFromText(q) ||
      (pinnedHotel && pinnedHotel.name.toLowerCase() === q.toLowerCase())
    ) {
      setHotelSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const results = await searchPlacesApi(q, destination || undefined, 5);
      if (!cancelled) {
        setHotelSuggestions(results);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, hotelQuery, destination, pinnedHotel]);

  const addLinkAsPearl = useCallback(
    async (rawText: string, explicitUrl?: string) => {
      const url = explicitUrl || extractUrlFromText(rawText);
      if (!url) return;

      // Avoid duplicates for the same pasted URL
      let alreadyExists = false;
      setStagedPearls((prev) => {
        if (prev.some((p) => p.sourceUrl === url)) {
          alreadyExists = true;
          return prev;
        }
        return prev;
      });
      if (alreadyExists) return;

      const tempId = `staged-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const quickName =
        parsePlaceNameFromGoogleUrl(url) ||
        (() => {
          try {
            return new URL(url).hostname.replace(/^www\./, "");
          } catch {
            return "Saved link";
          }
        })();

      setStagedPearls((prev) => {
        if (prev.some((p) => p.sourceUrl === url)) return prev;
        return [
          ...prev,
          {
            tempId,
            status: "loading",
            label: quickName,
            sourceUrl: url,
          },
        ];
      });

      setPasteNotice(`Added link as a separate Pearl: ${quickName}`);
      window.setTimeout(() => {
        setPasteNotice((cur) =>
          cur?.includes(quickName) ? null : cur
        );
      }, 3200);

      try {
        const res = await extractPearlApi({
          text: rawText.trim() || url,
          contextCity: destination || undefined,
          projectBrief: {
            name: name || "New Trip",
            destination: destination || "",
            placesToGo: areaTags.join(", "),
            startDate,
            endDate,
            instructions,
          },
        });

        const extracted: Omit<Pearl, "id" | "createdAt"> = {
          ...res.pearl,
          sourceNote: rawText.trim() || "Pasted on Start a New Trip",
          sourceUrl: url,
        };

        setStagedPearls((prev) =>
          prev.map((item) =>
            item.tempId === tempId
              ? {
                  ...item,
                  status: "ready",
                  label: extracted.name,
                  neighborhood: extracted.neighborhood,
                  pearl: extracted,
                }
              : item
          )
        );
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Couldn't read the place details from that link. Try pasting the place name with the link.";
        setStagedPearls((prev) =>
          prev.filter((item) => item.tempId !== tempId)
        );
        setPasteNotice(msg);
      }
    },
    [areaTags, destination, endDate, instructions, name, startDate]
  );

  const commitAreaTokens = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;

      // 1. Pull out any pasted URLs as separate Pearl tags
      const urls = extractAllUrls(trimmed);
      let remaining = trimmed;
      if (urls.length > 0) {
        for (const u of urls) {
          void addLinkAsPearl(trimmed, u);
          remaining = remaining.replace(u, " ");
        }
      }

      // 2. Split any non-URL area names by comma or newline into individual area tags
      const nextPieces = remaining
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      if (nextPieces.length > 0) {
        setAreaTags((prev) => {
          const existingLower = new Set(prev.map((t) => t.toLowerCase()));
          const merged = [...prev];
          for (const piece of nextPieces) {
            if (!existingLower.has(piece.toLowerCase())) {
              existingLower.add(piece.toLowerCase());
              merged.push(piece);
            }
          }
          return merged;
        });
      }
    },
    [addLinkAsPearl]
  );

  const handleModalPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pasted = e.clipboardData.getData("text");
    const urls = extractAllUrls(pasted);
    if (urls.length === 0) return;

    const targetEl = e.target as HTMLElement | null;
    const targetId = targetEl?.id || "";

    // Let the Hotel Base input handle its own Google Maps hotel links normally
    if (targetId === "proj-hotel") return;

    // If pasting into the Neighborhoods & Areas box OR anywhere on the modal canvas (not an input),
    // intercept so raw URLs never clutter the text input and turn straight into Pearl tags!
    const isInputOrTextarea =
      targetEl instanceof HTMLInputElement ||
      targetEl instanceof HTMLTextAreaElement;

    if (targetId === "proj-places" || !isInputOrTextarea) {
      e.preventDefault();
      commitAreaTokens(pasted);
      if (targetId === "proj-places") {
        setAreaInput("");
      }
      return;
    }

    // If pasting a link inside Trip Vibe & Notes, keep their note AND also pin it as a separate Pearl tag!
    if (targetId === "proj-instructions") {
      for (const u of urls) {
        void addLinkAsPearl(pasted, u);
      }
    }
  };

  if (!open) return null;

  const selectHotelSuggestion = (item: ResolvedPlaceHint) => {
    if (item.lat === undefined || item.lng === undefined) return;
    const resolved: HotelStay = {
      name: item.name || hotelQuery.trim(),
      neighborhood: item.neighborhood || destination.split(",")[0] || "",
      address: item.address,
      lat: item.lat,
      lng: item.lng,
      notes: hotelNotes.trim() || undefined,
    };
    setPinnedHotel(resolved);
    setHotelQuery(resolved.name);
    setHotelSuggestions([]);
    setHotelError(null);
  };

  const resolveHotelFromQuery = async (
    queryText: string
  ): Promise<HotelStay | null> => {
    const q = queryText.trim();
    if (!q) return null;
    setIsFindingHotel(true);
    setHotelError(null);
    setHotelSuggestions([]);
    try {
      const hasUrl = Boolean(extractUrlFromText(q));

      // For plain hotel names, hit cached backend place search proxy first
      if (!hasUrl) {
        const directMatches = await searchPlacesApi(
          q,
          destination || undefined,
          3
        );
        const top = directMatches[0];
        if (top && top.lat !== undefined && top.lng !== undefined) {
          const resolved: HotelStay = {
            name: top.name || q,
            neighborhood: top.neighborhood || destination.split(",")[0] || "",
            address: top.address,
            lat: top.lat,
            lng: top.lng,
            notes: hotelNotes.trim() || undefined,
          };
          setPinnedHotel(resolved);
          setHotelQuery(resolved.name);
          return resolved;
        }
      }

      // For pasted Google Maps links (including maps.app.goo.gl) or fallback AI resolution
      const data = await askTravelAgentApi({
        message: `My hotel is ${q}`,
        history: [],
        pearls: [],
        projectBrief: {
          name: name || "Trip",
          destination: destination || "Tokyo",
          placesToGo: areaTags.join(", "),
          startDate,
          endDate,
          instructions,
        },
      });
      if (data.detectedHotel) {
        const resolved: HotelStay = {
          ...data.detectedHotel,
          notes: hotelNotes.trim() || data.detectedHotel.notes,
        };
        setPinnedHotel(resolved);
        setHotelQuery(resolved.name);
        return resolved;
      }
      setHotelError(
        "Couldn't find that hotel yet — try adding the city name or pasting its Google Maps link."
      );
      return null;
    } catch {
      setHotelError("Hotel lookup timed out — please try again.");
      return null;
    } finally {
      setIsFindingHotel(false);
    }
  };

  const handlePinHotel = async () => {
    if (!hotelQuery.trim() || isFindingHotel) return;
    await resolveHotelFromQuery(hotelQuery);
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    if (formRef.current && !formRef.current.reportValidity()) {
      return;
    }
    if (
      !name.trim() ||
      isFindingHotel ||
      hasExtractingPearls ||
      isGeneratingStamp
    ) {
      return;
    }

    // Include any uncommitted text currently sitting in the area tag input
    const finalAreaTags = [...areaTags];
    const leftover = areaInput.trim();
    if (leftover && !extractUrlFromText(leftover)) {
      const existingLower = new Set(finalAreaTags.map((t) => t.toLowerCase()));
      for (const piece of parseAreaTags(leftover)) {
        if (!existingLower.has(piece.toLowerCase())) {
          existingLower.add(piece.toLowerCase());
          finalAreaTags.push(piece);
        }
      }
    }

    let finalHotel: HotelStay | null = pinnedHotel
      ? {
          ...pinnedHotel,
          notes: hotelNotes.trim() || pinnedHotel.notes,
        }
      : null;

    // Auto-pin the hotel if the user typed a hotel name/link and hit Save directly
    if (
      hotelQuery.trim() &&
      (!finalHotel ||
        finalHotel.name.toLowerCase() !== hotelQuery.trim().toLowerCase())
    ) {
      const autoResolved = await resolveHotelFromQuery(hotelQuery);
      if (autoResolved) finalHotel = autoResolved;
    }

    // Resolve final city stamp: either already-generated AI stamp, surprise-on-create AI stamp, or selected cute sticker
    let finalEmoji: string = legacyStampId || stickerId;
    if (stampMode === "surprise") {
      if (hasFreshGeneratedStamp && generatedStampEncoded) {
        finalEmoji = generatedStampEncoded;
      } else {
        const crafted = await handleGenerateCityStamp(false);
        finalEmoji = crafted || generatedStampEncoded || "oyster";
      }
    }

    const readyPearls = stagedPearls
      .map((s) => s.pearl)
      .filter((p): p is Omit<Pearl, "id" | "createdAt"> => Boolean(p));

    onSubmit({
      name: name.trim(),
      destination: destination.trim() || name.trim(),
      placesToGo: finalAreaTags.join(", "),
      dateMode,
      startDate: dateMode === "exact" ? startDate : "",
      endDate: dateMode === "exact" ? endDate : "",
      flexibleDays: dateMode === "flexible" ? flexibleDays : undefined,
      flexibleWindow: dateMode === "flexible" ? flexibleWindow : undefined,
      hotel: finalHotel,
      instructions: instructions.trim(),
      accent,
      emoji: finalEmoji,
      initialPearls: readyPearls.length > 0 ? readyPearls : undefined,
    });
  };

  const currentAccent = PROJECT_ACCENTS[accent];
  const computedDays = computeTripDays(
    startDate,
    endDate,
    dateMode,
    flexibleDays
  );
  const formattedSummary = formatDateRange(
    startDate,
    endDate,
    dateMode,
    flexibleDays,
    flexibleWindow
  );
  const hasExtractingPearls = stagedPearls.some((p) => p.status === "loading");

  const headerStampValue =
    stampMode === "surprise"
      ? hasFreshGeneratedStamp && generatedStampEncoded
        ? generatedStampEncoded
        : "surprise"
      : legacyStampId || stickerId;

  return (
    <div
      data-perla-theme={accent}
      onPaste={handleModalPaste}
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-plum/30 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "create" ? "New Travel Project" : "Edit Travel Project"}
    >
      <div className="relative flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border-[1.5px] border-b-0 border-plum/70 bg-paper-cream shadow-[6px_6px_0_0_rgba(38,22,62,0.16)] sm:max-h-[92vh] sm:rounded-3xl sm:border-b">
        {/* Mobile grab handle */}
        <div
          className={`flex justify-center pt-2 sm:hidden ${currentAccent.coverBg} ${currentAccent.patternClass}`}
        >
          <span className="h-1 w-10 rounded-full bg-plum/25" />
        </div>

        {/* Flat 2D Matte Cardstock Cover Header matching Home & Folder Detail */}
        <div
          className={`relative flex shrink-0 items-center justify-between border-b-[1.5px] border-plum/25 px-5 py-3.5 text-plum sm:px-6 sm:py-4 ${currentAccent.coverBg} ${currentAccent.patternClass}`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              title={
                stampMode === "surprise" && !hasFreshGeneratedStamp
                  ? "Surprise me — unique city stamp"
                  : getCityStampDescription(headerStampValue, destination, name)
              }
              className="perla-stamp-2d flex h-11 w-11 shrink-0 rotate-1 items-center justify-center rounded-xl p-1 sm:h-12 sm:w-12"
            >
              {isGeneratingStamp ? (
                <Loader2 className="h-5 w-5 animate-spin text-lavender" />
              ) : (
                <CityStampIcon
                  stamp={headerStampValue}
                  destination={destination}
                  name={name}
                  size={30}
                />
              )}
            </span>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-plum-700/80">
                {mode === "create" ? "New Travel Folder" : "Edit Trip Folder"}
              </span>
              <h2 className="truncate font-display text-xl font-normal leading-tight text-plum sm:text-2xl">
                {mode === "create"
                  ? "Start a New Trip"
                  : "Update Trip Details"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-plum/35 bg-paper-cream/95 text-plum shadow-[2px_2px_0_0_rgba(38,22,62,0.08)] transition hover:border-plum hover:bg-white sm:h-8 sm:w-8"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="perla-scroll flex-1 overflow-y-auto">

        {/* Sticky Interactive Walkthrough Tooltip Card (Steps 2–4) */}
        {tourStep >= 2 && tourStep <= 4 && MODAL_TOUR_TIPS[tourStep] && (
          <div className="sticky top-0 z-20 border-b border-lavender/25 bg-plum px-5 py-3.5 text-white shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] font-medium text-lilac-200">
                    Step {tourStep} of 4
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className={`h-1.5 rounded-full transition-all ${
                          n === tourStep
                            ? "w-4 bg-white"
                            : n < tourStep
                              ? "w-1.5 bg-lilac-300"
                              : "w-1.5 bg-white/25"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="font-display text-xl font-normal leading-snug text-white">
                  {MODAL_TOUR_TIPS[tourStep].title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-lilac-100/90">
                  {MODAL_TOUR_TIPS[tourStep].body}
                </p>
              </div>
              <button
                type="button"
                onClick={onTourEnd}
                aria-label="Close tour"
                className="shrink-0 rounded-full p-1 text-lilac-200 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onTourPrev}
                className="rounded-full border border-white/20 px-3 py-1 text-[11px] font-semibold text-lilac-100 transition hover:bg-white/10"
              >
                ← Back
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onTourEnd}
                  className="text-[11px] font-medium text-lilac-200 hover:text-white"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={tourStep === 4 ? onTourEnd : onTourNext}
                  className="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-plum shadow-soft-sm transition hover:bg-lilac-100"
                >
                  {MODAL_TOUR_TIPS[tourStep].ctaLabel}
                </button>
              </div>
            </div>
          </div>
        )}

        <form
          ref={formRef}
          onSubmit={(e) => e.preventDefault()}
          className="space-y-4 p-5 sm:p-6"
        >
          {/* Name + Destination + Dates (Step 2 Spotlight) */}
          <div
            ref={basicsSectionRef}
            className={`space-y-4 rounded-2xl transition-all ${
              tourStep === 2
                ? "bg-lilac-50/70 p-3 ring-2 ring-lavender ring-offset-2"
                : ""
            }`}
          >
            {/* Name + Destination */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="proj-name"
                  className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700"
                >
                  <Sparkles className="h-3.5 w-3.5 text-lavender" />
                  Trip Name *
                </label>
                <input
                  id="proj-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Kyoto Autumn Escape"
                  className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
                />
              </div>

              {/* Destination Combobox with Live Places Dropdown Button */}
              <div ref={destBoxRef} className="relative">
                <label
                  htmlFor="proj-dest"
                  className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700"
                >
                  <Compass className="h-3.5 w-3.5 text-rose-accent" />
                  Destination *
                </label>
                <div className="relative flex items-center">
                  <input
                    id="proj-dest"
                    type="text"
                    required
                    role="combobox"
                    aria-expanded={destDropdownOpen}
                    aria-controls="destination-suggestions-listbox"
                    aria-autocomplete="list"
                    autoComplete="off"
                    value={destination}
                    onFocus={() => setDestDropdownOpen(true)}
                    onChange={(e) => {
                      setDestination(e.target.value);
                      setDestDropdownOpen(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setDestDropdownOpen(false);
                      } else if (
                        e.key === "Enter" &&
                        destDropdownOpen &&
                        destinationOptions.length > 0
                      ) {
                        e.preventDefault();
                        setDestination(destinationOptions[0].label);
                        setDestDropdownOpen(false);
                      }
                    }}
                    placeholder="Type or pick a destination…"
                    className="w-full rounded-2xl border border-lilac-200 bg-lilac-50/60 py-2.5 pl-3.5 pr-9 text-sm text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
                  />
                  <button
                    type="button"
                    onClick={() => setDestDropdownOpen((v) => !v)}
                    aria-label="Toggle destination suggestions"
                    title="Browse available places"
                    className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full text-plum-500 transition hover:bg-lilac-100 hover:text-plum"
                  >
                    {isSearchingDest ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-lavender" />
                    ) : (
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          destDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    )}
                  </button>
                </div>

                {destDropdownOpen && (
                  <div
                    id="destination-suggestions-listbox"
                    role="listbox"
                    className="perla-scroll absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-56 overflow-y-auto rounded-2xl border-[1.5px] border-plum/75 bg-paper-cream p-1.5 shadow-[4px_4px_0_0_rgba(38,22,62,0.14)]"
                  >
                    {destinationOptions.length > 0 ? (
                      destinationOptions.map((opt) => {
                        const isSelected =
                          destination.trim().toLowerCase() ===
                          opt.label.toLowerCase();
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setDestination(opt.label);
                              setDestDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                              isSelected
                                ? "bg-lilac-100/95 text-plum"
                                : "hover:bg-paper-warm"
                            }`}
                          >
                            <div className="flex min-w-0 items-start gap-2">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lavender" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-plum">
                                  {opt.label}
                                </p>
                                <p className="truncate font-mono text-[10px] text-plum-600/85">
                                  {opt.region}
                                </p>
                              </div>
                            </div>
                            {isSelected && (
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-lavender text-white">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-3 py-2.5 text-[11px] text-plum-600">
                        {isSearchingDest
                          ? "Searching places…"
                          : "Keep typing any city or region to use it as your destination."}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Dropdown Selection for Date Range OR Flexible Days */}
            <div className="relative">
              <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700">
                <Calendar className="h-3.5 w-3.5 text-lavender" />
                Travel Dates &amp; Trip Length
              </span>

              <button
                type="button"
                onClick={() => setDateDropdownOpen((o) => !o)}
                aria-expanded={dateDropdownOpen}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border-[1.5px] border-plum/30 bg-paper px-3.5 py-2.5 text-left shadow-[2px_2px_0_0_rgba(38,22,62,0.06)] transition hover:border-plum hover:bg-white focus:border-plum focus:outline-none"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-plum/25 bg-lilac-100/90 px-2 py-0.5 text-[10px] font-semibold text-plum">
                    {dateMode === "flexible" ? "Flexible" : "Exact Dates"}
                  </span>
                  <span className="font-mono text-xs text-plum">
                    {formattedSummary}
                  </span>
                  {dateMode === "exact" && (
                    <span className="rounded-md border border-plum/20 bg-white px-1.5 py-0.5 font-mono text-[10px] text-plum-700">
                      {computedDays}d
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-plum-600 transition-transform ${
                    dateDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dateDropdownOpen && (
                <div className="mt-2">
                  <DateRangePicker
                    value={{
                      dateMode,
                      startDate,
                      endDate,
                      flexibleDays,
                      flexibleWindow,
                    }}
                    onChange={(next) => {
                      setDateMode(next.dateMode);
                      setStartDate(next.startDate);
                      setEndDate(next.endDate);
                      setFlexibleDays(next.flexibleDays);
                      setFlexibleWindow(next.flexibleWindow);
                    }}
                    onDone={() => setDateDropdownOpen(false)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Hotel / Home Base (Optional) (Step 3 Spotlight) */}
          <div
            ref={hotelSectionRef}
            className={`rounded-2xl border border-lilac-200 bg-butter-soft/35 p-3.5 transition-all ${
              tourStep === 3 ? "ring-2 ring-lavender ring-offset-2" : ""
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="proj-hotel"
                className="flex items-center gap-1.5 text-xs font-bold text-plum"
              >
                <BedDouble className="h-3.5 w-3.5 text-butter-ink" />
                Hotel / Home Base (Optional)
              </label>
              {pinnedHotel && (
                <button
                  type="button"
                  onClick={() => {
                    setPinnedHotel(null);
                    setHotelQuery("");
                    setHotelNotes("");
                  }}
                  className="text-[11px] font-semibold text-plum-600 hover:text-rose-ink"
                >
                  Clear
                </button>
              )}
            </div>
            <p className="mb-2 text-[11px] text-plum-600">
              Search any hotel name or paste a Google Maps link — perla
              dynamically updates distances, routes, and nearby picks around it.
            </p>
            <div className="relative">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="proj-hotel"
                  type="text"
                  value={hotelQuery}
                  onChange={(e) => {
                    setHotelQuery(e.target.value);
                    setHotelError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handlePinHotel();
                    }
                  }}
                  placeholder="Type a hotel name (e.g. Park Hyatt Tokyo) or paste a Maps link"
                  className="min-w-0 flex-1 rounded-xl border border-lilac-200 bg-white px-3 py-2.5 text-xs text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none sm:py-2"
                />
                <button
                  type="button"
                  onClick={handlePinHotel}
                  disabled={!hotelQuery.trim() || isFindingHotel}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1 rounded-xl bg-plum px-3.5 py-2 text-xs font-bold text-white transition hover:bg-lavender disabled:opacity-45 sm:min-h-0"
                >
                  {isFindingHotel ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5" />
                  )}
                  Pin Hotel
                </button>
              </div>

              {/* Live Autocomplete Dropdown */}
              {hotelSuggestions.length > 0 && (
                <div className="mt-1.5 overflow-hidden rounded-2xl border border-lilac-200 bg-white shadow-soft">
                  {hotelSuggestions.map((item, idx) => (
                    <button
                      key={`${item.name}-${idx}`}
                      type="button"
                      onClick={() => selectHotelSuggestion(item)}
                      className="flex w-full items-start gap-2 border-b border-lilac-100 px-3 py-2.5 text-left transition last:border-b-0 hover:bg-lilac-50 sm:py-2"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lavender" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-plum">
                          {item.name}
                        </p>
                        {item.address && (
                          <p className="truncate text-[10px] text-plum-500">
                            {item.address}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {hotelError && (
              <p className="mt-1.5 text-[11px] font-medium text-rose-ink">
                {hotelError}
              </p>
            )}
            {pinnedHotel && (
              <div className="mt-2 space-y-1.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-matcha-ink">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  <span>
                    Pinned: {pinnedHotel.name}
                    {pinnedHotel.neighborhood
                      ? ` (${pinnedHotel.neighborhood})`
                      : ""}
                  </span>
                </p>
                <input
                  type="text"
                  value={hotelNotes}
                  onChange={(e) => setHotelNotes(e.target.value)}
                  placeholder="Optional hotel note (e.g. check-in 3pm, near Ginza line)"
                  className="w-full rounded-xl border border-lilac-200 bg-white/90 px-3 py-2 text-[11px] text-plum placeholder:text-plum-400 focus:border-lavender focus:outline-none sm:py-1.5"
                />
              </div>
            )}
          </div>

          {/* Places to go + Vibe + Launch (Step 4 Spotlight) */}
          <div
            ref={vibeSectionRef}
            className={`space-y-4 rounded-2xl transition-all ${
              tourStep === 4
                ? "bg-lilac-50/70 p-3 ring-2 ring-lavender ring-offset-2"
                : ""
            }`}
          >
            {/* Neighborhoods & Areas to Explore (Tag Input + Link-to-Pearl Auto-Pinning) */}
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                <label
                  htmlFor="proj-places"
                  className="flex items-center gap-1.5 text-xs font-semibold text-plum-700"
                >
                  <MapPin className="h-3.5 w-3.5 text-lavender" />
                  Neighborhoods &amp; Areas to Explore
                </label>
                <span className="text-[10.5px] font-medium text-plum-500">
                  Press <kbd className="rounded border border-lilac-200 bg-lilac-50 px-1 font-mono text-[9.5px] text-plum">Enter</kbd> or <kbd className="rounded border border-lilac-200 bg-lilac-50 px-1 font-mono text-[9.5px] text-plum">,</kbd> to add tags
                </span>
              </div>

              <div
                onClick={() => areaInputRef.current?.focus()}
                className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3 py-2 transition focus-within:border-lavender focus-within:bg-white focus-within:ring-2 focus-within:ring-lavender/15"
              >
                {areaTags.map((tag) => (
                  <span
                    key={tag}
                    className={`inline-flex items-center gap-1 rounded-full border border-lilac-200/90 px-2.5 py-0.5 text-xs font-medium text-plum shadow-soft-sm ${currentAccent.softBg}`}
                  >
                    <MapPin className="h-2.5 w-2.5 text-lavender" />
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAreaTags((prev) => prev.filter((t) => t !== tag));
                      }}
                      aria-label={`Remove area ${tag}`}
                      className="ml-0.5 rounded-full p-0.5 text-plum-500 transition hover:bg-white/80 hover:text-rose-ink"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}

                <input
                  ref={areaInputRef}
                  id="proj-places"
                  type="text"
                  value={areaInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.includes(",")) {
                      commitAreaTokens(val);
                      setAreaInput("");
                    } else {
                      setAreaInput(val);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      e.stopPropagation();
                      if (areaInput.trim()) {
                        commitAreaTokens(areaInput);
                        setAreaInput("");
                      }
                    } else if (
                      e.key === "Backspace" &&
                      areaInput === "" &&
                      areaTags.length > 0
                    ) {
                      setAreaTags((prev) => prev.slice(0, -1));
                    }
                  }}
                  onBlur={() => {
                    if (areaInput.trim()) {
                      commitAreaTokens(areaInput);
                      setAreaInput("");
                    }
                  }}
                  placeholder={
                    areaTags.length > 0
                      ? "Add another area or paste a link…"
                      : "Type e.g. Gion, Arashiyama — or paste any spot link"
                  }
                  className="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm text-plum placeholder:text-plum-400 focus:outline-none"
                />

                {areaInput.trim() && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      commitAreaTokens(areaInput);
                      setAreaInput("");
                    }}
                    className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-lavender px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-lavender-700 sm:px-2.5 sm:text-[10px]"
                  >
                    <Plus className="h-2.5 w-2.5" />
                    Add
                  </button>
                )}
              </div>

              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-plum-500">
                <Link2 className="h-3 w-3 shrink-0 text-lavender" />
                <span>
                  Paste a Google Maps, Instagram, or place link anywhere on this
                  page to automatically create a separate{" "}
                  <strong className="font-semibold text-plum-700">Pearl</strong>{" "}
                  tag for it.
                </span>
              </p>

              {/* Separate Pearl Tags created from pasted links */}
              {stagedPearls.length > 0 && (
                <div className="mt-2.5 rounded-2xl border border-lavender/30 bg-pearl-mist/55 p-3">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-plum">
                      <Sparkles className="h-3 w-3 text-lavender" />
                      Pearls to Pin ({stagedPearls.length})
                    </span>
                    <span className="text-[10px] text-plum-600">
                      Pinned automatically onto your map
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {stagedPearls.map((item) => (
                      <span
                        key={item.tempId}
                        title={item.sourceUrl}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-lavender/40 bg-white px-2.5 py-1 text-[11px] font-semibold text-plum shadow-soft-sm"
                      >
                        {item.status === "loading" ? (
                          <Loader2 className="h-3 w-3 shrink-0 animate-spin text-lavender" />
                        ) : (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-lavender" />
                        )}
                        <span className="max-w-[180px] truncate">
                          {item.label}
                        </span>
                        {item.neighborhood && (
                          <span className="text-[10px] font-normal text-plum-500">
                            · {item.neighborhood}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setStagedPearls((prev) =>
                              prev.filter((p) => p.tempId !== item.tempId)
                            )
                          }
                          aria-label={`Remove pearl ${item.label}`}
                          className="rounded-full p-0.5 text-plum-400 transition hover:bg-rose-soft hover:text-rose-ink"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {pasteNotice && (
                <p className="mt-1.5 text-[11px] font-medium text-lavender-700">
                  {pasteNotice}
                </p>
              )}
            </div>

            {/* Trip Vibe & Notes */}
            <div>
              <label
                htmlFor="proj-instructions"
                className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-plum-700"
              >
                <FileText className="h-3.5 w-3.5 text-lavender" />
                Trip Vibe &amp; Notes
              </label>
              <textarea
                id="proj-instructions"
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Share your pace, favorite cafés, shops, or things to skip — perla will tailor your routes and suggestions."
                className="w-full resize-none rounded-2xl border border-lilac-200 bg-lilac-50/60 px-3.5 py-2.5 text-sm leading-relaxed text-plum placeholder:text-plum-400 focus:border-lavender focus:bg-white focus:outline-none focus:ring-2 focus:ring-lavender/15"
              />
            </div>

            {/* Curated Stationery Color Theme Picker (10 Themes) */}
            <div>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
                <span className="text-xs font-semibold text-plum-700">
                  Color Theme
                </span>
                <span className="text-[11px] font-medium text-plum-600">
                  {currentAccent.label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {PROJECT_ACCENT_LIST.map((key) => {
                  const theme = PROJECT_ACCENTS[key];
                  const active = accent === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAccent(key)}
                      aria-label={theme.label}
                      aria-pressed={active}
                      title={theme.label}
                      className={`group/swatch relative flex items-center gap-2 rounded-xl border-[1.5px] px-2.5 py-2 text-left transition sm:flex-col sm:items-start sm:gap-1.5 sm:px-2.5 sm:py-2 ${
                        theme.coverBg
                      } ${theme.patternClass} ${
                        active
                          ? "border-plum shadow-[2.5px_2.5px_0_0_rgba(38,22,62,0.22)] -translate-y-0.5"
                          : "border-plum/30 opacity-90 hover:-translate-y-0.5 hover:border-plum/75 hover:opacity-100"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0 rounded-full border-[1.5px] border-plum/60 shadow-[1px_1px_0_0_rgba(38,22,62,0.16)]"
                          style={{ backgroundColor: theme.inkAccent }}
                        />
                        {active && (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-plum text-white">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <span className="truncate text-[10px] font-semibold tracking-tight text-plum">
                        {theme.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* City Stamp — Surprise me + Generalized Cute Stickers */}
            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <span className="text-xs font-semibold text-plum-700">
                  City Stamp
                </span>
                <span className="text-[11px] text-plum-500">
                  Pick a cute sticker or let us surprise you with a unique city stamp
                </span>
              </div>

              {legacyStampId && stampMode === "sticker" && (
                <div className="mb-2 flex items-center justify-between gap-2.5 rounded-2xl border border-lilac-200 bg-lilac-50/70 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="perla-stamp-2d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl p-1">
                      <CityStampIcon
                        stamp={legacyStampId}
                        destination={destination}
                        name={name}
                        size={26}
                      />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-semibold text-plum">
                        Current: {getCityStampDescription(legacyStampId, destination, name)}
                      </p>
                      <p className="text-[10px] text-plum-500">
                        Pick any sticker below or tap Surprise me to refresh
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {/* Featured Tile #1: Surprise me Unique City Stamp */}
                <button
                  type="button"
                  onClick={() => {
                    setStampMode("surprise");
                    setLegacyStampId(null);
                    setStampError(null);
                    if (
                      stampTargetCity &&
                      !hasFreshGeneratedStamp &&
                      !isGeneratingStamp
                    ) {
                      void handleGenerateCityStamp(false);
                    }
                  }}
                  title="Surprise me! Craft a unique sticker celebrating this city's special charm"
                  className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2.5 transition sm:py-2 ${
                    stampMode === "surprise"
                      ? "border-lavender bg-gradient-to-br from-[#F4ECFF] via-[#FFF4FA] to-[#FFFDF0] shadow-soft-sm ring-1 ring-lavender/35"
                      : "border-dashed border-lavender/50 bg-gradient-to-br from-[#FAF6FF] to-[#FFF9FC] hover:border-lavender hover:bg-lilac-50"
                  }`}
                >
                  {isGeneratingStamp ? (
                    <span className="flex h-7 w-7 items-center justify-center">
                      <Loader2 className="h-5 w-5 animate-spin text-lavender" />
                    </span>
                  ) : hasFreshGeneratedStamp && generatedStampEncoded ? (
                    <CityStampIcon stamp={generatedStampEncoded} size={28} />
                  ) : (
                    <SurpriseStampBadge size={28} />
                  )}
                  <span className="max-w-full truncate text-[10px] font-bold text-lavender-700">
                    Surprise me
                  </span>
                </button>

                {/* Generalized Cute Stickers */}
                {CITY_STAMP_OPTIONS.map((opt) => {
                  const active =
                    stampMode === "sticker" &&
                    !legacyStampId &&
                    stickerId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setStampMode("sticker");
                        setStickerId(opt.id);
                        setLegacyStampId(null);
                        setStampError(null);
                      }}
                      title={`${opt.label} · ${opt.vibeHint}`}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] px-1.5 py-2.5 transition sm:py-2 ${
                        active
                          ? "border-plum bg-paper-cream shadow-[2px_2px_0_0_rgba(38,22,62,0.16)]"
                          : "border-plum/25 bg-white hover:border-plum/60 hover:bg-paper"
                      }`}
                    >
                      <CityStampIcon stamp={opt.id} size={28} />
                      <span className="max-w-full truncate text-[10px] font-medium text-plum-700">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Surprise me Interactive Card (Reveal / Peek / Re-roll) */}
              {stampMode === "surprise" && (
                <div className="mt-2.5 rounded-2xl border border-dashed border-lavender/45 bg-gradient-to-r from-[#F8F3FF] via-[#FFF8FC] to-[#FFFDF4] p-3">
                  {isGeneratingStamp ? (
                    <div className="flex items-center gap-3">
                      <span className="perla-stamp-2d flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/90">
                        <Loader2 className="h-5 w-5 animate-spin text-lavender" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-plum">
                          Sketching a unique stamp for{" "}
                          {stampTargetCity.split(",")[0] || "your city"}…
                        </p>
                        <p className="mt-0.5 text-[11px] text-plum-600">
                          Finding an iconic local food, landmark, or charm to draw
                        </p>
                      </div>
                    </div>
                  ) : hasFreshGeneratedStamp &&
                    generatedStamp &&
                    generatedStampEncoded ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="perla-stamp-2d flex h-12 w-12 shrink-0 -rotate-2 items-center justify-center rounded-xl p-1">
                          <CityStampIcon
                            stamp={generatedStampEncoded}
                            size={38}
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-plum">
                              {generatedStamp.label}
                            </span>
                            <span className="rounded-full bg-lavender/15 px-2 py-0.5 text-[9.5px] font-semibold text-lavender-700">
                              Unique City Stamp
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-plum-600">
                            {generatedStamp.motif}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleGenerateCityStamp(true)}
                        disabled={isGeneratingStamp}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-lavender/40 bg-white px-3 py-1.5 text-[11px] font-semibold text-plum transition hover:border-lavender hover:bg-lilac-50 disabled:opacity-50"
                      >
                        <RefreshCw className="h-3 w-3 text-lavender" />
                        New Surprise
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="perla-stamp-2d flex h-11 w-11 shrink-0 rotate-2 items-center justify-center rounded-xl p-1">
                          <SurpriseStampBadge size={34} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-plum">
                            {stampTargetCity
                              ? `Surprise stamp ready for ${stampTargetCity.split(",")[0]}!`
                              : "Surprise me"}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-plum-600">
                            {stampTargetCity
                              ? "We'll automatically craft a unique city sticker on create — or peek now."
                              : "Type your destination above and we'll craft a one-of-a-kind sticker just for that city."}
                          </p>
                        </div>
                      </div>
                      {stampTargetCity && (
                        <button
                          type="button"
                          onClick={() => void handleGenerateCityStamp(false)}
                          disabled={isGeneratingStamp}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lavender px-3 py-1.5 text-[11px] font-semibold text-white shadow-soft-sm transition hover:bg-lavender-700 disabled:opacity-50"
                        >
                          <Wand2 className="h-3 w-3" />
                          Craft Preview
                        </button>
                      )}
                    </div>
                  )}

                  {stampError && (
                    <p className="mt-2 text-[11px] font-medium text-rose-ink">
                      {stampError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </form>
        </div>

        {/* Sticky Footer Actions (always reachable on mobile without scrolling back down) */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t-[1.5px] border-plum/20 bg-paper-cream/95 px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border-[1.5px] border-plum/30 bg-white px-4 py-2 text-xs font-semibold text-plum-700 transition hover:border-plum hover:text-plum sm:min-h-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isFindingHotel || hasExtractingPearls || isGeneratingStamp}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-plum/85 bg-lavender px-5 py-2.5 text-xs font-bold text-white shadow-[2.5px_2.5px_0_0_rgba(38,22,62,0.22)] transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-55 sm:min-h-0 sm:flex-none"
          >
            {hasExtractingPearls || isGeneratingStamp ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {isGeneratingStamp
              ? "Crafting City Stamp…"
              : mode === "create"
                ? "Create Trip & Open Map"
                : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
