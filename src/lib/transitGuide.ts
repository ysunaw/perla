import { Pearl, TravelMode } from "@/types/perla";

export interface TransitStation {
  name: string;
  line: string;
  lineColor: string;
  lat: number;
  lng: number;
}

export interface TransitCorridor {
  name: string;
  line: string;
  lineColor: string;
  stations: string[];
}

export interface DestinationTransitProfile {
  cityKey: string;
  cityCode: string;
  recommendedMode: TravelMode;
  secondaryMode: TravelMode;
  modeLabel: string;
  transitSystemName: string;
  passCardName: string;
  vibeHeadline: string;
  tips: string[];
  corridors: TransitCorridor[];
  stations: TransitStation[];
}

export interface LegTravelEstimate {
  mode: TravelMode;
  durationMins: number;
  distanceKm: number;
  summary: string;
  stationHint?: string;
  lineColor?: string;
  sameCorridor?: boolean;
}

export interface DirectionsRouteResult {
  mode: TravelMode;
  durationMins: number;
  distanceKm: number;
  summary: string;
  polyline: [number, number][];
  provider: "google" | "osrm" | "transit-corridor" | "estimate";
  originStation?: TransitStation | null;
  destinationStation?: TransitStation | null;
  transitLine?: string;
  transitLineColor?: string;
  walkToStationMins?: number;
  walkFromStationMins?: number;
}

export function haversineDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

const CITY_PROFILES: Record<string, DestinationTransitProfile> = {
  tokyo: {
    cityKey: "tokyo",
    cityCode: "TYO",
    recommendedMode: "subway",
    secondaryMode: "walk",
    modeLabel: "Subway + Walk",
    transitSystemName: "Tokyo Metro & JR Yamanote",
    passCardName: "Suica / PASMO (Apple Wallet)",
    vibeHeadline:
      "Clusters revolve around subway exits — ride one line between pockets, then wander on foot.",
    tips: [
      "Add a digital Suica or PASMO to Apple Wallet before landing — tap straight through every Metro & JR gate.",
      "Group west-side pockets together (Omotesando ↔ Shibuya ↔ Daikanyama) and east-side craft wards (Kiyosumi ↔ Kuramae) on a separate day.",
      "Check the exact numbered station exit in Google Maps — big hubs like Shinjuku & Shibuya have exits 8 minutes apart.",
    ],
    corridors: [
      {
        name: "Aoyama · Shibuya · Daikanyama",
        line: "Ginza / Toyoko",
        lineColor: "#F39700",
        stations: ["Omotesando", "Shibuya", "Daikanyama", "Nakameguro"],
      },
      {
        name: "Yoyogi · Harajuku · Shinjuku",
        line: "Chiyoda / Yamanote",
        lineColor: "#00BB85",
        stations: ["Yoyogi-Koen", "Meiji-Jingumae", "Shinjuku"],
      },
      {
        name: "Kiyosumi · Ginza · East Tokyo",
        line: "Hanzomon / Oedo",
        lineColor: "#8F76D6",
        stations: ["Kiyosumi-Shirakawa", "Ginza", "Kuramae"],
      },
    ],
    stations: [
      { name: "Omotesando Sta.", line: "Ginza · Chiyoda · Hanzomon", lineColor: "#F39700", lat: 35.6652, lng: 139.7123 },
      { name: "Shibuya Sta.", line: "Yamanote · Ginza · Toyoko", lineColor: "#80C342", lat: 35.658, lng: 139.7016 },
      { name: "Daikanyama Sta.", line: "Tokyu Toyoko Line", lineColor: "#DA0442", lat: 35.6481, lng: 139.7032 },
      { name: "Ebisu Sta.", line: "Yamanote · Hibiya Line", lineColor: "#80C342", lat: 35.6467, lng: 139.7101 },
      { name: "Nakameguro Sta.", line: "Toyoko · Hibiya Line", lineColor: "#DA0442", lat: 35.6443, lng: 139.6992 },
      { name: "Yoyogi-Koen Sta.", line: "Chiyoda Line", lineColor: "#00BB85", lat: 35.6691, lng: 139.6897 },
      { name: "Kiyosumi-Shirakawa Sta.", line: "Hanzomon · Oedo Line", lineColor: "#8F76D6", lat: 35.6821, lng: 139.7988 },
      { name: "Roppongi Sta.", line: "Hibiya · Oedo Line", lineColor: "#B5B5AC", lat: 35.6628, lng: 139.7314 },
      { name: "Ginza Sta.", line: "Ginza · Marunouchi · Hibiya", lineColor: "#F39700", lat: 35.6712, lng: 139.765 },
      { name: "Shinjuku Sta.", line: "Yamanote · Marunouchi", lineColor: "#F62E36", lat: 35.6896, lng: 139.7006 },
      { name: "Shimokitazawa Sta.", line: "Odakyu · Inokashira Line", lineColor: "#1E66B2", lat: 35.6616, lng: 139.6669 },
    ],
  },
  kyoto: {
    cityKey: "kyoto",
    cityCode: "KIX",
    recommendedMode: "subway",
    secondaryMode: "walk",
    modeLabel: "Rail + Slow Walk",
    transitSystemName: "Keihan Line, Karasuma Subway & City Bus",
    passCardName: "ICOCA / Suica (Apple Wallet)",
    vibeHeadline:
      "Pair east-bank temple walks along the Keihan Line; skip crowded buses with short train hops + strolls.",
    tips: [
      "The Keihan Main Line runs north–south along the Kamo River — faster than buses for Gion, Kiyomizu & Demachiyanagi.",
      "Walk the Higashiyama & Philosopher's Path stretches early before 9am while lanes are calm.",
      "Short taxis are inexpensive for 2–3 travelers heading up to hill temples or Arashiyama.",
    ],
    corridors: [
      {
        name: "Gion · Higashiyama · Kawaramachi",
        line: "Keihan Main Line",
        lineColor: "#007B43",
        stations: ["Gion-Shijo", "Sanjo", "Kiyomizu-Gojo"],
      },
      {
        name: "Central Kyoto · Nishiki · Palace",
        line: "Karasuma Subway",
        lineColor: "#31A354",
        stations: ["Kyoto", "Shijo", "Karasuma-Oike"],
      },
    ],
    stations: [
      { name: "Gion-Shijo Sta.", line: "Keihan Main Line", lineColor: "#007B43", lat: 35.0038, lng: 135.7721 },
      { name: "Sanjo Sta.", line: "Keihan · Tozai Line", lineColor: "#E85298", lat: 35.0091, lng: 135.7722 },
      { name: "Karasuma-Oike Sta.", line: "Karasuma · Tozai", lineColor: "#31A354", lat: 35.0104, lng: 135.7596 },
      { name: "Kyoto-Kawaramachi Sta.", line: "Hankyu Kyoto Line", lineColor: "#800020", lat: 35.0037, lng: 135.7691 },
      { name: "Kyoto Sta.", line: "JR · Karasuma Subway", lineColor: "#0072BC", lat: 34.9858, lng: 135.7588 },
      { name: "Saga-Arashiyama Sta.", line: "JR San-in Line", lineColor: "#7E57C2", lat: 35.0185, lng: 135.6812 },
    ],
  },
  seoul: {
    cityKey: "seoul",
    cityCode: "SEL",
    recommendedMode: "subway",
    secondaryMode: "walk",
    modeLabel: "Subway + Walk",
    transitSystemName: "Seoul Metro (Lines 2, 3 & 6)",
    passCardName: "T-money / Climate Card",
    vibeHeadline:
      "Line 2 links Hongdae, Euljiro & Seongsu directly — plan days by metro line to dodge Han River traffic.",
    tips: [
      "Pick up a T-money card at any CU or GS25 convenience store (cash top-up) — works on subway, bus & taxis.",
      "Use Naver Map or KakaoMap alongside Google Maps for live Seoul walking exits and bus arrivals.",
      "Stay on Line 2 for Seongsu + Euljiro + Yeonnam loops, or Line 3 for Bukchon + Anguk + Ikseon-dong.",
    ],
    corridors: [
      {
        name: "Seongsu · Euljiro · Hongdae",
        line: "Line 2 (Green Circle)",
        lineColor: "#00A84D",
        stations: ["Seongsu", "Euljiro 3-ga", "Hongik Univ."],
      },
      {
        name: "Anguk · Bukchon · Seochon",
        line: "Line 3 (Orange)",
        lineColor: "#EF7C1C",
        stations: ["Anguk", "Gyeongbokgung", "Jongno 3-ga"],
      },
      {
        name: "Hannam · Itaewon · Noksapyeong",
        line: "Line 6 (Brown)",
        lineColor: "#CD7C2F",
        stations: ["Hangangjin", "Itaewon", "Noksapyeong"],
      },
    ],
    stations: [
      { name: "Seongsu Sta.", line: "Line 2 (Green)", lineColor: "#00A84D", lat: 37.5446, lng: 127.056 },
      { name: "Tteokseom Sta.", line: "Line 2 (Green)", lineColor: "#00A84D", lat: 37.5472, lng: 127.0474 },
      { name: "Anguk Sta.", line: "Line 3 (Orange)", lineColor: "#EF7C1C", lat: 37.5765, lng: 126.9854 },
      { name: "Gyeongbokgung Sta.", line: "Line 3 (Orange)", lineColor: "#EF7C1C", lat: 37.5758, lng: 126.9736 },
      { name: "Euljiro 3-ga Sta.", line: "Line 2 · Line 3", lineColor: "#00A84D", lat: 37.5663, lng: 126.991 },
      { name: "Hangangjin Sta.", line: "Line 6 (Brown)", lineColor: "#CD7C2F", lat: 37.5396, lng: 127.0017 },
      { name: "Hongik Univ. Sta.", line: "Line 2 · AREX", lineColor: "#00A84D", lat: 37.5575, lng: 126.9245 },
    ],
  },
  lisbon: {
    cityKey: "lisbon",
    cityCode: "LIS",
    recommendedMode: "walk",
    secondaryMode: "subway",
    modeLabel: "Walk + Tram 28",
    transitSystemName: "Carris Trams, Funiculars & Metro",
    passCardName: "Navegante Card (Zapping)",
    vibeHeadline:
      "Lisbon is built on seven hills — start high (Príncipe Real / Graça) and drift downhill on foot!",
    tips: [
      "Load €10–15 'Zapping' credit onto a green Navegante card — covers Metro, Tram 28, Elevador da Bica & Cascais train.",
      "Always route downhill (Príncipe Real → Chiado → Cais do Sodré) and take Bolt/Uber or a funicular back uphill.",
      "For LX Factory & Belém along the riverfront, hop on Tram 15E from Cais do Sodré or take a 10-min Bolt.",
    ],
    corridors: [
      {
        name: "Príncipe Real · Chiado · Baixa",
        line: "Downhill Walk + Green Metro",
        lineColor: "#00A86B",
        stations: ["Rato", "Baixa-Chiado", "Cais do Sodré"],
      },
      {
        name: "Alfama · Graça · Castelo",
        line: "Tram 28E Heritage Loop",
        lineColor: "#E6A100",
        stations: ["Martim Moniz", "Portas do Sol", "Santa Apolónia"],
      },
      {
        name: "Alcântara · LX Factory · Belém",
        line: "Tram 15E Riverfront",
        lineColor: "#1DA1DC",
        stations: ["Cais do Sodré", "Alcântara-Mar", "Belém"],
      },
    ],
    stations: [
      { name: "Baixa-Chiado Metro", line: "Blue · Green Line", lineColor: "#00A86B", lat: 38.7107, lng: -9.1401 },
      { name: "Cais do Sodré", line: "Green Line · Tram 15E", lineColor: "#00A86B", lat: 38.7061, lng: -9.1449 },
      { name: "Rato Metro", line: "Yellow Line (Príncipe Real)", lineColor: "#E6B800", lat: 38.7201, lng: -9.1544 },
      { name: "Martim Moniz", line: "Green Line · Tram 28E", lineColor: "#E6A100", lat: 38.7156, lng: -9.1357 },
      { name: "Alcântara-Mar", line: "Tram 15E · Cascais Line", lineColor: "#1DA1DC", lat: 38.7016, lng: -9.1743 },
      { name: "Santa Apolónia", line: "Blue Line (Alfama)", lineColor: "#2563EB", lat: 38.7138, lng: -9.1225 },
    ],
  },
  paris: {
    cityKey: "paris",
    cityCode: "PAR",
    recommendedMode: "subway",
    secondaryMode: "walk",
    modeLabel: "Métro + Flâneur Walk",
    transitSystemName: "Paris Métro & RER",
    passCardName: "Navigo Easy (Apple Wallet / IDF Mobilités)",
    vibeHeadline:
      "Stations sit every 400m — walk within each arrondissement and hop the Métro across the Seine.",
    tips: [
      "Load single t+ Métro tickets onto your phone via the Bonjour RATP / Île-de-France Mobilités app — zero paper kiosks.",
      "Line 1 (automated) is the fastest east–west spine linking Le Marais, Louvre, Tuileries & Champs-Élysées.",
      "Le Marais, Canal Saint-Martin, and Saint-Germain are best explored purely on foot once you exit the Métro.",
    ],
    corridors: [
      {
        name: "Le Marais · Louvre · Tuileries",
        line: "Métro Line 1 (Yellow)",
        lineColor: "#FFCD00",
        stations: ["Saint-Paul", "Hôtel de Ville", "Palais Royal"],
      },
      {
        name: "Haut-Marais · Canal Saint-Martin",
        line: "Métro Lines 3 & 8",
        lineColor: "#837902",
        stations: ["Filles du Calvaire", "République", "Jacques Bonsergent"],
      },
      {
        name: "Saint-Germain · Left Bank",
        line: "Métro Line 4 (Plum)",
        lineColor: "#CF009E",
        stations: ["Saint-Germain-des-Prés", "Odéon", "Saint-Michel"],
      },
    ],
    stations: [
      { name: "Saint-Paul", line: "Métro Line 1", lineColor: "#FFCD00", lat: 48.8552, lng: 2.3608 },
      { name: "Filles du Calvaire", line: "Métro Line 8", lineColor: "#E19BDF", lat: 48.8632, lng: 2.3669 },
      { name: "République", line: "Lines 3 · 5 · 8 · 9 · 11", lineColor: "#837902", lat: 48.8675, lng: 2.3638 },
      { name: "Palais Royal – Musée du Louvre", line: "Lines 1 · 7", lineColor: "#FFCD00", lat: 48.8625, lng: 2.3364 },
      { name: "Saint-Germain-des-Prés", line: "Métro Line 4", lineColor: "#CF009E", lat: 48.8538, lng: 2.3335 },
      { name: "Abbesses", line: "Métro Line 12 (Montmartre)", lineColor: "#007852", lat: 48.8843, lng: 2.3385 },
    ],
  },
  nyc: {
    cityKey: "nyc",
    cityCode: "NYC",
    recommendedMode: "subway",
    secondaryMode: "walk",
    modeLabel: "Subway + Walk",
    transitSystemName: "MTA Subway (OMNY)",
    passCardName: "OMNY Tap-to-Pay (Apple Pay / Card)",
    vibeHeadline:
      "Ride Express lines north–south (A/C/E, 2/3, 4/5) and stroll crosstown between SoHo, LES & West Village.",
    tips: [
      "No MetroCard needed — tap the same phone or credit card at turnstiles for OMNY's weekly fare cap.",
      "Double-check Uptown vs. Downtown entrances before swiping so you don't cross under the tracks.",
      "SoHo, Nolita, Chinatown & Lower East Side flow effortlessly as a single walking loop.",
    ],
    corridors: [
      {
        name: "West Village · Chelsea · Midtown",
        line: "A/C/E & 1/2/3 Trains",
        lineColor: "#2850AD",
        stations: ["W 4 St", "14 St", "34 St"],
      },
      {
        name: "SoHo · Nolita · LES · Williamsburg",
        line: "F/M & L Trains",
        lineColor: "#FF6319",
        stations: ["Broadway-Lafayette", "Spring St", "Bedford Ave"],
      },
    ],
    stations: [
      { name: "Broadway-Lafayette", line: "B · D · F · M · 6", lineColor: "#FF6319", lat: 40.7253, lng: -73.9962 },
      { name: "West 4th St", line: "A · C · E · B · D · F · M", lineColor: "#2850AD", lat: 40.7323, lng: -74.0005 },
      { name: "Spring St", line: "6 Train (SoHo)", lineColor: "#00933C", lat: 40.7223, lng: -73.9971 },
      { name: "Bedford Ave", line: "L Train (Williamsburg)", lineColor: "#A7A9AC", lat: 40.7173, lng: -73.9569 },
      { name: "Union Square", line: "4 · 5 · 6 · N · Q · R · L", lineColor: "#FCCC0A", lat: 40.7357, lng: -73.9906 },
    ],
  },
  london: {
    cityKey: "london",
    cityCode: "LON",
    recommendedMode: "subway",
    secondaryMode: "walk",
    modeLabel: "Tube + Walk",
    transitSystemName: "London Underground & Elizabeth Line",
    passCardName: "Contactless / Apple Pay (Daily Cap)",
    vibeHeadline:
      "Use the Elizabeth & Victoria lines for fast cross-city leaps; walk between Soho, Covent Garden & Marylebone.",
    tips: [
      "Tap the same contactless card or phone in and out — Transport for London automatically caps your daily spend.",
      "Central Zone 1 stops (e.g. Leicester Sq ↔ Covent Garden) are often faster to walk than riding the Tube.",
      "The Overground (Windrush Line) links Shoreditch High St straight down to Peckham & South London.",
    ],
    corridors: [
      {
        name: "Soho · Marylebone · Bloomsbury",
        line: "Elizabeth · Central Line",
        lineColor: "#6950A1",
        stations: ["Bond Street", "Tottenham Court Rd", "Oxford Circus"],
      },
      {
        name: "Shoreditch · Hackney · East London",
        line: "Overground (Windrush)",
        lineColor: "#EE7C0E",
        stations: ["Shoreditch High St", "Liverpool St", "Old Street"],
      },
    ],
    stations: [
      { name: "Tottenham Court Rd", line: "Elizabeth · Central · Northern", lineColor: "#6950A1", lat: 51.5165, lng: -0.131 },
      { name: "Bond Street", line: "Elizabeth · Jubilee · Central", lineColor: "#6950A1", lat: 51.5142, lng: -0.1494 },
      { name: "Shoreditch High St", line: "Overground", lineColor: "#EE7C0E", lat: 51.5234, lng: -0.0752 },
      { name: "South Kensington", line: "Piccadilly · District · Circle", lineColor: "#003688", lat: 51.4941, lng: -0.1738 },
      { name: "London Bridge", line: "Jubilee · Northern", lineColor: "#A0A5A9", lat: 51.5052, lng: -0.0864 },
    ],
  },
  losangeles: {
    cityKey: "losangeles",
    cityCode: "LAX",
    recommendedMode: "drive",
    secondaryMode: "walk",
    modeLabel: "Drive + Pocket Walks",
    transitSystemName: "Car / Rideshare + Walkable Pockets",
    passCardName: "Rental Car or Waymo / Uber",
    vibeHeadline:
      "LA is a constellation of walkable villages — drive between pockets (Silver Lake, Arts District, Venice) and park once.",
    tips: [
      "Cluster one side of the city per day (Eastside vs. Westside) to avoid crossing the I-10 or 405 during 4–7pm rush.",
      "Park once in Silver Lake, Abbot Kinney, or the Arts District — each pocket has great café-to-boutique walking.",
      "Valet & metered street parking often take cards or ParkMobile app; read red/street-sweeping signs carefully.",
    ],
    corridors: [
      {
        name: "Silver Lake · Echo Park · Los Feliz",
        line: "Sunset Blvd Corridor",
        lineColor: "#F97E58",
        stations: ["Sunset Junction", "Echo Park Lake", "Hillhurst"],
      },
      {
        name: "Venice · Santa Monica · Culver City",
        line: "Westside Coastal Drive",
        lineColor: "#1DA1DC",
        stations: ["Abbot Kinney", "Main St", "Platform Culver"],
      },
    ],
    stations: [
      { name: "Union Station", line: "Metro A · B · D", lineColor: "#F97E58", lat: 34.0562, lng: -118.2365 },
      { name: "Downtown Santa Monica", line: "Metro E Line", lineColor: "#1DA1DC", lat: 34.014, lng: -118.4914 },
    ],
  },
  cdmx: {
    cityKey: "cdmx",
    cityCode: "MEX",
    recommendedMode: "walk",
    secondaryMode: "drive",
    modeLabel: "Walk + Uber / Ecobici",
    transitSystemName: "Walkable Roma–Condesa + Uber & Metrobus",
    passCardName: "Tarjeta de Movilidad Integrada + Uber",
    vibeHeadline:
      "Roma Norte, Condesa & Juárez link together under leafy jacarandas; take Uber for Coyoacán or Polanco hops.",
    tips: [
      "Walk freely between Roma Norte and Condesa — tree-lined Parque México and Álvaro Obregón connect most cafés.",
      "Use Uber for cross-city hops to Coyoacán (Frida Kahlo Museum) or San Ángel, leaving buffer time after 5pm.",
      "Grab a Tarjeta MI card if taking the pink Metrobus along Reforma or riding Ecobici bikes.",
    ],
    corridors: [
      {
        name: "Roma Norte · Condesa · Juárez",
        line: "Leafy Walking Loop",
        lineColor: "#5AB868",
        stations: ["Insurgentes", "Parque México", "Plaza Río de Janeiro"],
      },
    ],
    stations: [
      { name: "Metro Insurgentes", line: "Line 1 (Roma/Juárez)", lineColor: "#E45A9D", lat: 19.4235, lng: -99.1631 },
      { name: "Metro Chilpancingo", line: "Line 9 (Condesa)", lineColor: "#8D5B4C", lat: 19.4063, lng: -99.1684 },
      { name: "Metro Chapultepec", line: "Line 1 (Park/Polanco)", lineColor: "#E45A9D", lat: 19.4207, lng: -99.1763 },
    ],
  },
};

const DRIVE_FIRST_KEYWORDS = [
  "los angeles",
  "la ",
  "jeju",
  "okinawa",
  "hawaii",
  "maui",
  "oahu",
  "kauai",
  "iceland",
  "tuscany",
  "amalfi",
  "napa",
  "sonoma",
  "big sur",
  "palm springs",
  "joshua tree",
  "sedona",
  "austin",
  "miami",
  "scottsdale",
  "san diego",
  "malibu",
  "provence",
  "mallorca",
  "cotswolds",
  "queenstown",
  "road trip",
  "countryside",
  "island",
];

const SUBWAY_FIRST_KEYWORDS = [
  "tokyo",
  "osaka",
  "kyoto",
  "seoul",
  "busan",
  "paris",
  "london",
  "new york",
  "nyc",
  "manhattan",
  "brooklyn",
  "hong kong",
  "taipei",
  "singapore",
  "shanghai",
  "beijing",
  "berlin",
  "munich",
  "madrid",
  "barcelona",
  "milan",
  "chicago",
  "boston",
  "washington",
  "montreal",
  "toronto",
  "sydney",
  "melbourne",
  "vienna",
  "prague",
  "stockholm",
];

export function getDestinationTransitProfile(
  destination: string,
  pearls: Pick<Pearl, "neighborhood" | "lat" | "lng">[] = []
): DestinationTransitProfile {
  const haystack = `${destination} ${pearls
    .map((p) => p.neighborhood)
    .join(" ")}`.toLowerCase();

  if (haystack.includes("kyoto") || haystack.includes("gion") || haystack.includes("higashiyama")) {
    return CITY_PROFILES.kyoto;
  }
  if (
    haystack.includes("tokyo") ||
    haystack.includes("shibuya") ||
    haystack.includes("omotesando") ||
    haystack.includes("daikanyama") ||
    haystack.includes("shinjuku")
  ) {
    return CITY_PROFILES.tokyo;
  }
  if (
    haystack.includes("seoul") ||
    haystack.includes("seongsu") ||
    haystack.includes("bukchon") ||
    haystack.includes("hannam")
  ) {
    return CITY_PROFILES.seoul;
  }
  if (
    haystack.includes("lisbon") ||
    haystack.includes("alfama") ||
    haystack.includes("chiado") ||
    haystack.includes("príncipe real")
  ) {
    return CITY_PROFILES.lisbon;
  }
  if (
    haystack.includes("paris") ||
    haystack.includes("marais") ||
    haystack.includes("montmartre")
  ) {
    return CITY_PROFILES.paris;
  }
  if (
    haystack.includes("new york") ||
    haystack.includes("nyc") ||
    haystack.includes("soho") ||
    haystack.includes("brooklyn")
  ) {
    return CITY_PROFILES.nyc;
  }
  if (haystack.includes("london") || haystack.includes("shoreditch")) {
    return CITY_PROFILES.london;
  }
  if (
    haystack.includes("los angeles") ||
    haystack.includes("silver lake") ||
    haystack.includes("santa monica")
  ) {
    return CITY_PROFILES.losangeles;
  }
  if (
    haystack.includes("mexico city") ||
    haystack.includes("cdmx") ||
    haystack.includes("roma norte") ||
    haystack.includes("condesa")
  ) {
    return CITY_PROFILES.cdmx;
  }

  // Dynamic fallback based on destination character + geographic spread of pearls
  let spreadKm = 0;
  if (pearls.length >= 2) {
    for (let i = 0; i < pearls.length; i++) {
      for (let j = i + 1; j < pearls.length; j++) {
        spreadKm = Math.max(spreadKm, haversineDistanceKm(pearls[i], pearls[j]));
      }
    }
  }

  const cityClean = destination.split(",")[0]?.trim() || "Your Trip";
  const cityCode =
    cityClean
      .replace(/[^a-zA-Z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "TRV";

  const isDrive =
    DRIVE_FIRST_KEYWORDS.some((k) => haystack.includes(k)) || spreadKm > 28;
  const isSubway =
    !isDrive && SUBWAY_FIRST_KEYWORDS.some((k) => haystack.includes(k));

  const uniqueHoods = Array.from(
    new Set(pearls.map((p) => p.neighborhood?.trim()).filter(Boolean))
  ).slice(0, 4);

  if (isDrive) {
    return {
      cityKey: "custom-drive",
      cityCode,
      recommendedMode: "drive",
      secondaryMode: "walk",
      modeLabel: "Drive + Local Strolls",
      transitSystemName: "Car / Rideshare",
      passCardName: "Rental Car + Offline Google Maps",
      vibeHeadline: `Spots around ${cityClean} are spread out — group one area per day and drive between scenic pockets.`,
      tips: [
        `Download offline Google Maps for ${cityClean} before heading out in case reception dips.`,
        "Cluster stops along one road corridor each day so you park once per neighborhood.",
        "Check local parking garages or hotel valet ahead for dinner spots.",
      ],
      corridors: uniqueHoods.length
        ? [
            {
              name: uniqueHoods.slice(0, 3).join(" · "),
              line: "Scenic Drive Loop",
              lineColor: "#F97E58",
              stations: uniqueHoods,
            },
          ]
        : [],
      stations: [],
    };
  }

  if (isSubway) {
    return {
      cityKey: "custom-subway",
      cityCode,
      recommendedMode: "subway",
      secondaryMode: "walk",
      modeLabel: "Subway + Walk",
      transitSystemName: `${cityClean} Metro & Rail`,
      passCardName: "Local Transit IC Card / Contactless Tap",
      vibeHeadline: `Use ${cityClean}'s rail network to jump between districts, then explore each station pocket on foot.`,
      tips: [
        `Grab a contactless transit pass or tap-to-pay card at the first ${cityClean} station.`,
        "Cluster Pearls near the same metro line on the same day to cut transfer time.",
        "Use the Subway toggle on the map to check realistic station-to-station hops.",
      ],
      corridors: uniqueHoods.length
        ? [
            {
              name: uniqueHoods.slice(0, 3).join(" · "),
              line: "Metro Corridor",
              lineColor: "#7251FF",
              stations: uniqueHoods,
            },
          ]
        : [],
      stations: [],
    };
  }

  return {
    cityKey: "custom-walk",
    cityCode,
    recommendedMode: "walk",
    secondaryMode: "subway",
    modeLabel: "Walk + Short Transit",
    transitSystemName: "Walkable Core + Local Transit",
    passCardName: "Contactless Card / Local Day Pass",
    vibeHeadline: `${cityClean} shines at walking pace — link nearby spots on foot and hop on transit or rideshare for outliers.`,
    tips: [
      `Wear broken-in walking shoes — ${cityClean}'s best detours happen on side streets between pins.`,
      "Switch between Walk, Subway, and Drive on the map to compare real door-to-door timing.",
      "Save your hotel base so morning & evening routes anchor cleanly to your neighborhood.",
    ],
    corridors: uniqueHoods.length
      ? [
          {
            name: uniqueHoods.slice(0, 3).join(" · "),
            line: "Walking Pocket",
            lineColor: "#5AB868",
            stations: uniqueHoods,
          },
        ]
      : [],
    stations: [],
  };
}

export function findNearestStation(
  lat: number,
  lng: number,
  destination: string,
  maxKm = 2.0
): { station: TransitStation; walkMins: number; distanceKm: number } | null {
  const profile = getDestinationTransitProfile(destination);
  if (profile.stations.length === 0) return null;
  let best: TransitStation | null = null;
  let bestDist = Infinity;
  for (const st of profile.stations) {
    const d = haversineDistanceKm({ lat, lng }, st);
    if (d < bestDist) {
      bestDist = d;
      best = st;
    }
  }
  if (!best || bestDist > maxKm) return null;
  const walkKm = bestDist * 1.25;
  const walkMins = Math.max(2, Math.round((walkKm / 4.6) * 60));
  return { station: best, walkMins, distanceKm: Number(walkKm.toFixed(2)) };
}

/**
 * Estimates realistic door-to-door travel time & distance accounting for street detour
 * and real subway station hubs (not just raw straight-line Haversine distance).
 */
export function estimateLegTravel(
  from: { lat: number; lng: number; neighborhood?: string },
  to: { lat: number; lng: number; neighborhood?: string },
  mode: TravelMode,
  destination = ""
): LegTravelEstimate {
  const straightKm = haversineDistanceKm(from, to);

  if (mode === "walk") {
    const roadKm = Math.max(0.08, straightKm * 1.28);
    const mins = Math.max(2, Math.round((roadKm / 4.6) * 60));
    return {
      mode: "walk",
      durationMins: mins,
      distanceKm: Number(roadKm.toFixed(1)),
      summary: `${mins} min walk · ${roadKm.toFixed(1)} km`,
    };
  }

  if (mode === "drive") {
    const roadKm = Math.max(0.2, straightKm * 1.34);
    const avgKmh = roadKm > 8 ? 34 : 22;
    const mins = Math.max(4, Math.round((roadKm / avgKmh) * 60) + 2);
    return {
      mode: "drive",
      durationMins: mins,
      distanceKm: Number(roadKm.toFixed(1)),
      summary: `${mins} min drive · ${roadKm.toFixed(1)} km`,
    };
  }

  // Subway / Transit mode
  const roadKm = Math.max(0.1, straightKm * 1.26);
  // If spots are super close (< 0.85 km), walking beats entering a station
  if (straightKm < 0.85) {
    const walkMins = Math.max(2, Math.round((roadKm / 4.6) * 60));
    return {
      mode: "subway",
      durationMins: walkMins,
      distanceKm: Number(roadKm.toFixed(1)),
      summary: `${walkMins} min walk (same station pocket)`,
      sameCorridor: true,
    };
  }

  const startSt = findNearestStation(from.lat, from.lng, destination);
  const endSt = findNearestStation(to.lat, to.lng, destination);

  if (startSt && endSt) {
    if (startSt.station.name === endSt.station.name) {
      const walkMins = Math.max(3, Math.round((roadKm / 4.6) * 60));
      return {
        mode: "subway",
        durationMins: walkMins,
        distanceKm: Number(roadKm.toFixed(1)),
        summary: `${walkMins} min walk around ${startSt.station.name}`,
        stationHint: startSt.station.name,
        lineColor: startSt.station.lineColor,
        sameCorridor: true,
      };
    }

    const startLines = startSt.station.line
      .split("·")
      .map((s) => s.trim().toLowerCase());
    const endLines = endSt.station.line
      .split("·")
      .map((s) => s.trim().toLowerCase());
    const sharedLine = startLines.find((l) =>
      endLines.some((el) => el.includes(l) || l.includes(el))
    );

    const railKm = haversineDistanceKm(startSt.station, endSt.station) * 1.15;
    const rideMins = Math.max(3, Math.round((railKm / 28) * 60));
    const waitAndTransfer = sharedLine ? 4 : 9;
    const totalMins = startSt.walkMins + rideMins + waitAndTransfer + endSt.walkMins;

    return {
      mode: "subway",
      durationMins: totalMins,
      distanceKm: Number((railKm + startSt.distanceKm + endSt.distanceKm).toFixed(1)),
      summary: `${totalMins} min transit (${startSt.station.name.replace(" Sta.", "")} → ${endSt.station.name.replace(" Sta.", "")})`,
      stationHint: sharedLine
        ? `${startSt.station.name} → ${endSt.station.name} (direct)`
        : `${startSt.station.name} → ${endSt.station.name}`,
      lineColor: startSt.station.lineColor,
      sameCorridor: Boolean(sharedLine),
    };
  }

  const estTransitMins = Math.max(8, Math.round((roadKm / 18) * 60) + 6);
  return {
    mode: "subway",
    durationMins: estTransitMins,
    distanceKm: Number(roadKm.toFixed(1)),
    summary: `~${estTransitMins} min transit · ${roadKm.toFixed(1)} km`,
  };
}

/**
 * Generates an official Google Maps turn-by-turn directions URL for Walk / Subway (transit) / Drive.
 */
export function buildGoogleMapsDirectionsUrl(
  origin: { lat: number; lng: number; name?: string },
  destination: { lat: number; lng: number; name?: string },
  mode: TravelMode
): string {
  const travelmode =
    mode === "walk" ? "walking" : mode === "drive" ? "driving" : "transit";
  const origParam = encodeURIComponent(`${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}`);
  const destParam = encodeURIComponent(
    `${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}`
  );
  return `https://www.google.com/maps/dir/?api=1&origin=${origParam}&destination=${destParam}&travelmode=${travelmode}`;
}
