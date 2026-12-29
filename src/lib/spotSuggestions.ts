import { Pearl, PearlCategory, ProjectBrief } from "@/types/perla";

export interface SpotSuggestion {
  label: string;
  neighborhood: string;
  category: PearlCategory | string;
  text: string;
  lat?: number;
  lng?: number;
  estimatedDurationMins?: number;
  vibeTags?: string[];
  summary?: string;
  websiteUrl?: string;
}

interface CitySpotBank {
  aliases: string[];
  cityLabel: string;
  spots: SpotSuggestion[];
}

/**
 * Curated bank of real, culturally specific local spots across 25+ destinations
 * with real coordinates, neighborhoods, and authentic journal-style notes / Maps links.
 */
export const CURATED_CITY_SPOT_BANKS: CitySpotBank[] = [
  {
    aliases: ["tokyo", "shibuya", "shinjuku", "omotesando", "daikanyama"],
    cityLabel: "Tokyo",
    spots: [
      {
        label: "Fuglen Tokyo",
        neighborhood: "Tomigaya",
        category: "Coffee & Tea",
        text: "Fuglen Tokyo in Tomigaya next to Yoyogi Park — Norwegian espresso bar by morning, mid-century cocktail salon after dusk.",
        lat: 35.6673,
        lng: 139.6897,
        estimatedDurationMins: 50,
        vibeTags: ["Nordic Roast", "Mid-Century", "Day-to-Night"],
        summary:
          "Norwegian espresso bar by morning and vintage cocktail salon by dusk, tucked beside Yoyogi Park's leafy backstreets.",
        websiteUrl: "https://fuglentokyo.com/",
      },
      {
        label: "Tsukiji Outer Market",
        neighborhood: "Tsukiji",
        category: "Dining",
        text: "https://www.google.com/maps/place/Tsukiji+Outer+Market/@35.6654861,139.7706668,17z",
        lat: 35.6655,
        lng: 139.7707,
        estimatedDurationMins: 90,
        vibeTags: ["Street Bites", "Morning Energy", "Seafood"],
        summary:
          "Lively morning maze of dashi artisans, tamagoyaki counters, and seafood bowls best wandered before 9 AM.",
      },
      {
        label: "Bonus Track Shimokita",
        neighborhood: "Shimokitazawa",
        category: "Shopping & Craft",
        text: "Bonus Track in Shimokitazawa — low-slung timber walkway of indie bookshops, vinyl stalls, and fermentation cafes over the old rail line.",
        lat: 35.6606,
        lng: 139.6656,
        estimatedDurationMins: 95,
        vibeTags: ["Indie Shops", "Bookshops", "Timber"],
        summary:
          "Low-slung timber promenade of micro-bookstores, vinyl counters, and fermentation bistros built above old railway tracks.",
        websiteUrl: "https://bonus-track.net/",
      },
      {
        label: "Nezu Museum Garden",
        neighborhood: "Minami-Aoyama",
        category: "Architecture",
        text: "Nezu Museum in Minami-Aoyama — Kengo Kuma bamboo entrance corridor leading to pre-modern Japanese art and a quiet moss teahouse garden.",
        lat: 35.6622,
        lng: 139.717,
        estimatedDurationMins: 100,
        vibeTags: ["Kengo Kuma", "Moss Garden", "Quiet"],
        summary:
          "Kengo Kuma's tranquil bamboo-flanked museum opening onto a hidden hillside garden with stone lanterns and a glass teahouse.",
        websiteUrl: "https://www.nezu-muse.or.jp/en/",
      },
      {
        label: "Kakimori Stationery",
        neighborhood: "Kuramae",
        category: "Shopping & Craft",
        text: "Kakimori in Kuramae — craft your own custom bound travel notebook and mix bespoke fountain pen ink at the Inkstand bar.",
        lat: 35.7024,
        lng: 139.7897,
        estimatedDurationMins: 65,
        vibeTags: ["Stationery", "Custom Notebook", "Craft"],
        summary:
          "Cult Tokyo stationery workshop where you pick paper stock, linen covers, and brass clasps to bind a custom travel journal.",
        websiteUrl: "https://kakimori.com/en",
      },
      {
        label: "Koffee Mameya",
        neighborhood: "Omotesando",
        category: "Coffee & Tea",
        text: "Koffee Mameya in Omotesando — minimalist omakase tasting bar for rare single-origin roasts served in a timber-lined alley.",
        lat: 35.6677,
        lng: 139.7114,
        estimatedDurationMins: 45,
        vibeTags: ["Omakase Coffee", "Minimalist", "Single Origin"],
        summary:
          "Lab-coat baristas guide you through a quiet omakase tasting of global micro-lot roasts inside a serene backstreet cedar bar.",
        websiteUrl: "https://koffee-mameya.com/",
      },
      {
        label: "Bar Trench",
        neighborhood: "Ebisu",
        category: "Nightlife",
        text: "Bar Trench in Ebisu — intimate dark-wood craft cocktail bar specializing in Japanese botanicals, absinthe, and herbal infusions.",
        lat: 35.6476,
        lng: 139.7082,
        estimatedDurationMins: 80,
        vibeTags: ["Botanical", "Craft Cocktails", "Intimate"],
        summary:
          "Candlelit apothecary-style cocktail room in Ebisu celebrated for bitter-sweet herbal drinks and warm late-night hospitality.",
      },
      {
        label: "21_21 Design Sight",
        neighborhood: "Roppongi",
        category: "Architecture",
        text: "21_21 Design Sight in Midtown Garden — Tadao Ando folded steel-plate pavilion curated by Issey Miyake for everyday design exhibitions.",
        lat: 35.6673,
        lng: 139.7305,
        estimatedDurationMins: 85,
        vibeTags: ["Tadao Ando", "Design Museum", "Minimalist"],
        summary:
          "Low-slung origami-roofed concrete pavilion by Tadao Ando celebrating Japanese industrial and graphic design.",
        websiteUrl: "https://www.2121designsight.jp/en/",
      },
      {
        label: "Kappabashi Street",
        neighborhood: "Asakusa",
        category: "Shopping & Craft",
        text: "Wander Kappabashi Kitchen Town between Ueno and Asakusa for hand-forged knives, ceramic ramen bowls, and retro kissaten cups.",
        lat: 35.7145,
        lng: 139.7888,
        estimatedDurationMins: 90,
        vibeTags: ["Ceramics", "Chef Knives", "Craft"],
        summary:
          "Eight-block kitchenware avenue stocked with handmade Mino ceramics, carbon-steel knives, and classic Japanese tableware.",
      },
      {
        label: "Shinjuku Gyoen Greenhouse",
        neighborhood: "Shinjuku",
        category: "Nature & Parks",
        text: "Slow morning walk through Shinjuku Gyoen's quiet Japanese pond garden and soaring glass tropical conservatory.",
        lat: 35.6852,
        lng: 139.71,
        estimatedDurationMins: 90,
        vibeTags: ["Pond Garden", "Greenhouse", "Peaceful"],
        summary:
          "Expansive imperial garden blending manicured traditional ponds, maple groves, and a sun-filled botanical glasshouse.",
      },
    ],
  },
  {
    aliases: ["kyoto", "gion", "arashiyama", "higashiyama"],
    cityLabel: "Kyoto",
    spots: [
      {
        label: "Weekenders Coffee",
        neighborhood: "Nakagyo",
        category: "Coffee & Tea",
        text: "Weekenders Coffee Tominokoji — tiny machiya timber espresso stand tucked at the back of a quiet Kyoto parking courtyard.",
        lat: 35.0063,
        lng: 135.7634,
        estimatedDurationMins: 35,
        vibeTags: ["Machiya", "Light Roast", "Hidden Courtyard"],
        summary:
          "Beloved wooden espresso stand tucked behind a courtyard parking lot serving bright Kyoto light roasts.",
        websiteUrl: "https://www.weekenderscoffee.com/",
      },
      {
        label: "Keibunsha Ichijoji",
        neighborhood: "Ichijoji",
        category: "Shopping & Craft",
        text: "Keibunsha Ichijoji — warm wood-paneled independent bookshop, ceramic gallery, and paper goods room in northern Kyoto.",
        lat: 35.0436,
        lng: 135.7885,
        estimatedDurationMins: 75,
        vibeTags: ["Indie Bookshop", "Ceramics", "Quiet"],
        summary:
          "Storied Kyoto neighborhood bookstore curating art monographs, hand-thrown tableware, and small-press Japanese zines.",
        websiteUrl: "https://www.keibunsha-store.com/",
      },
      {
        label: "Philosopher's Path",
        neighborhood: "Sakyo",
        category: "Nature & Parks",
        text: "Early morning stroll along Philosopher's Path canal from Ginkaku-ji toward Nanzen-ji with stone bridges and quiet teahouses.",
        lat: 35.0268,
        lng: 135.7955,
        estimatedDurationMins: 85,
        vibeTags: ["Canal Walk", "Morning Quiet", "Temples"],
        summary:
          "Cherry-lined stone canal footpath linking quiet mountain temples, handmade pottery studios, and sunlit teahouses.",
      },
      {
        label: "K6 Cocktail Bar",
        neighborhood: "Kiyamachi",
        category: "Nightlife",
        text: "Bar K6 along Kiyamachi — classic Kyoto listening & whisky bar with floor-to-ceiling bottles and crisp seasonal highballs.",
        lat: 35.0099,
        lng: 135.7702,
        estimatedDurationMins: 80,
        vibeTags: ["Whisky", "Listening Bar", "Classic"],
        summary:
          "Long-standing Kiyamachi craft bar with warm mahogany shelves, Japanese single malts, and meticulous ice carving.",
      },
      {
        label: "Otagi Nenbutsu-ji",
        neighborhood: "Arashiyama",
        category: "Hidden Gem",
        text: "Otagi Nenbutsu-ji in northern Sagano — hillside moss temple filled with 1,200 whimsical hand-carved stone rakan statues.",
        lat: 35.0315,
        lng: 135.6602,
        estimatedDurationMins: 70,
        vibeTags: ["Moss Temple", "Offbeat", "Stone Statues"],
        summary:
          "Forested hillside sanctuary above Arashiyama dotted with over a thousand expressive, moss-covered stone sculptures.",
      },
      {
        label: "Monk Kyoto",
        neighborhood: "Philosopher's Path",
        category: "Dining",
        text: "Monk on Philosopher's Path — 14-seat wood-fired counter serving seasonal Ohara farm vegetables and sourdough pizza.",
        lat: 35.0226,
        lng: 135.7945,
        estimatedDurationMins: 105,
        vibeTags: ["Wood-Fired", "Farm-to-Counter", "Intimate"],
        summary:
          "Intimate fourteen-seat wood-oven restaurant crafting hyper-seasonal Ohara vegetable courses along the canal.",
      },
    ],
  },
  {
    aliases: ["osaka", "namba", "dotonbori", "nakazakicho"],
    cityLabel: "Osaka",
    spots: [
      {
        label: "Nakazakicho Alleys",
        neighborhood: "Nakazakicho",
        category: "Hidden Gem",
        text: "Wander Nakazakicho's pre-war wooden lanes for vintage clothing, kissaten coffee rooms, and tiny indie bakeries.",
        lat: 34.7069,
        lng: 135.5055,
        estimatedDurationMins: 95,
        vibeTags: ["Vintage", "Retro Lanes", "Kissaten"],
        summary:
          "Labyrinth of narrow nostalgic lanes filled with restored machiya cafes, indie vintage racks, and quiet neighborhood bakeries.",
      },
      {
        label: "Lilo Coffee Roasters",
        neighborhood: "Shinsaibashi",
        category: "Coffee & Tea",
        text: "Lilo Coffee Roasters in Amerikamura — tiny standing roastery pouring 20+ single-origin beans with handwritten tasting cards.",
        lat: 34.6725,
        lng: 135.4985,
        estimatedDurationMins: 40,
        vibeTags: ["Handwritten Menu", "Pour Over", "Friendly"],
        summary:
          "Playful micro-roastery pairing expressive pour-overs with illustrated flavor cards and zero pretension.",
      },
      {
        label: "Kuromon & Hozenji Yokocho",
        neighborhood: "Namba",
        category: "Dining",
        text: "Dusk dinner down stone-paved Hozenji Yokocho — lantern-lit kushiage counters, sizzling okonomiyaki, and moss-covered shrine.",
        lat: 34.6681,
        lng: 135.5028,
        estimatedDurationMins: 85,
        vibeTags: ["Lantern Alley", "Okonomiyaki", "Evening"],
        summary:
          "Flagstone alleyway tucked steps from Dotonbori with glowing lanterns, smoky counters, and a moss-draped water shrine.",
      },
      {
        label: "Nakanoshima Museum",
        neighborhood: "Nakanoshima",
        category: "Culture & Art",
        text: "Nakanoshima Museum of Art — monolithic black cube housing modern Japanese design, posters, and riverfront exhibitions.",
        lat: 34.6924,
        lng: 135.4914,
        estimatedDurationMins: 100,
        vibeTags: ["Modern Art", "Architecture", "Design"],
        summary:
          "Striking dark architectural volume on Nakanoshima island celebrating modern Japanese graphic design and contemporary art.",
      },
      {
        label: "Bar Nayuta",
        neighborhood: "Shinsaibashi",
        category: "Nightlife",
        text: "Bar Nayuta in Shinsaibashi — moody fifth-floor bespoke cocktail hideaway with no menu and tailor-made drinks.",
        lat: 34.6731,
        lng: 135.4981,
        estimatedDurationMins: 75,
        vibeTags: ["Bespoke Drinks", "Hidden Door", "Moody"],
        summary:
          "Candlelit fifth-floor cocktail room where bartenders craft custom drinks from fresh fruit and rare spirits on the spot.",
      },
    ],
  },
  {
    aliases: ["seoul", "seongsu", "euljiro", "hannam", "ikseon"],
    cityLabel: "Seoul",
    spots: [
      {
        label: "Cafe Onion Seongsu",
        neighborhood: "Seongsu-dong",
        category: "Coffee & Tea",
        text: "Cafe Onion in Seongsu-dong — raw 1970s concrete metalworks factory turned bakery roastery with sunlit rooftop pandoro tables.",
        lat: 37.5446,
        lng: 127.0581,
        estimatedDurationMins: 60,
        vibeTags: ["Brutalist", "Bakery", "Rooftop"],
        summary:
          "Raw industrial metalworks warehouse reimagined as a cult bakery-roastery with powdered-sugar pandoro and rooftop seating.",
      },
      {
        label: "Gwangjang Market",
        neighborhood: "Jongno",
        category: "Dining",
        text: "Gwangjang Market night stalls in Jongno for sizzling mung-bean bindaetteok, knife-cut kalguksu, and chilled makgeolli.",
        lat: 37.57,
        lng: 126.9997,
        estimatedDurationMins: 85,
        vibeTags: ["Street Food", "Electric", "Late Night"],
        summary:
          "Bustling covered market serving crisp bindaetteok, hand-cut noodles, and frosty makgeolli beneath warm canopy lights.",
      },
      {
        label: "Point of View",
        neighborhood: "Seongsu-dong",
        category: "Shopping & Craft",
        text: "Point of View in Seongsu — three-story stationery & creative tools sanctuary filled with notebooks, fountain pens, and desk curios.",
        lat: 37.5432,
        lng: 127.0558,
        estimatedDurationMins: 65,
        vibeTags: ["Stationery", "Curated", "Design"],
        summary:
          "Atmospheric three-floor stationery house in Seongsu celebrating fine notebooks, writing instruments, and paper craft.",
      },
      {
        label: "MMCA Seoul",
        neighborhood: "Samcheong-dong",
        category: "Culture & Art",
        text: "National Museum of Modern and Contemporary Art (MMCA) in Samcheong-dong — red-brick courtyard galleries beside Gyeongbokgung.",
        lat: 37.5786,
        lng: 126.9804,
        estimatedDurationMins: 110,
        vibeTags: ["Contemporary", "Courtyard", "Exhibitions"],
        summary:
          "Airy contemporary museum weaving historic red-brick architecture with bold Korean installations and a sunlit courtyard.",
      },
      {
        label: "Bar Cham",
        neighborhood: "Seochon",
        category: "Nightlife",
        text: "Bar Cham in Seochon — intimate hanok cocktail salon pouring drinks crafted with small-batch Korean spirits and local botanicals.",
        lat: 37.5792,
        lng: 126.9708,
        estimatedDurationMins: 80,
        vibeTags: ["Hanok Bar", "Korean Spirits", "Warm Wood"],
        summary:
          "Restored wooden hanok in Seochon serving inventive cocktails built around regional Korean soju, pear, and wild pine.",
      },
      {
        label: "Fritz Coffee Dohwa",
        neighborhood: "Mapo",
        category: "Coffee & Tea",
        text: "Fritz Coffee Company in Dohwa — retro 1970s Korean townhouse bakery & roastery with seal mascot branding and flaky pastries.",
        lat: 37.5413,
        lng: 126.9488,
        estimatedDurationMins: 55,
        vibeTags: ["Retro Hanok", "Roastery", "Pastries"],
        summary:
          "Charming vintage brick house combining award-winning direct-trade coffee with nostalgic sourdough and cream buns.",
      },
    ],
  },
  {
    aliases: ["lisbon", "lisboa", "alfama", "principe real", "chiado"],
    cityLabel: "Lisbon",
    spots: [
      {
        label: "Pastéis de Belém",
        neighborhood: "Belém",
        category: "Dining",
        text: "Warm cinnamon-dusted pastéis de nata straight from the ovens at Pastéis de Belém, then a riverside stroll to the MAAT museum.",
        lat: 38.6975,
        lng: -9.2032,
        estimatedDurationMins: 70,
        vibeTags: ["Warm Pastry", "Historic", "River Walk"],
        summary:
          "Iconic blue-tiled pastry halls serving blistered custard tarts still warm from the wood-fired ovens since 1837.",
        websiteUrl: "https://pasteisdebelem.pt/en/",
      },
      {
        label: "Comoba Cais",
        neighborhood: "Cais do Sodré",
        category: "Coffee & Tea",
        text: "Comoba in Cais do Sodré — sunlit corner cafe for ceremonial matcha, seasonal plates, and specialty flat whites.",
        lat: 38.7077,
        lng: -9.1466,
        estimatedDurationMins: 55,
        vibeTags: ["Sunlit", "Matcha", "Brunch"],
        summary:
          "Breezy whitewashed cafe near the river serving bright specialty espresso, matcha, and fresh morning bowls.",
      },
      {
        label: "A Vida Portuguesa",
        neighborhood: "Chiado",
        category: "Shopping & Craft",
        text: "A Vida Portuguesa in Chiado — heritage department shop of vintage-packaged Portuguese soaps, ceramics, notebooks, and tinned fish.",
        lat: 38.7107,
        lng: -9.1419,
        estimatedDurationMins: 60,
        vibeTags: ["Heritage Craft", "Packaging", "Souvenirs"],
        summary:
          "Beloved wooden-shelved treasure trove showcasing classic Portuguese makers, tin lithographs, wool blankets, and stationery.",
        websiteUrl: "https://www.avidaportuguesa.com/en",
      },
      {
        label: "Taberna da Rua das Flores",
        neighborhood: "Chiado",
        category: "Dining",
        text: "Taberna da Rua das Flores — chalkboard petiscos tavern serving daily market seafood, octopus salad, and crisp Vinho Verde.",
        lat: 38.7097,
        lng: -9.1434,
        estimatedDurationMins: 95,
        vibeTags: ["Petiscos", "Chalkboard Menu", "Local Gem"],
        summary:
          "Intimate old-world apothecary turned bustling petiscos tavern with a daily handwritten chalkboard of Atlantic seafood.",
      },
      {
        label: "Gulbenkian Gardens",
        neighborhood: "Avenidas Novas",
        category: "Nature & Parks",
        text: "Calouste Gulbenkian Foundation & Gardens — serene modernist concrete pavilions floating over duck ponds and shady willow paths.",
        lat: 38.7372,
        lng: -9.1544,
        estimatedDurationMins: 100,
        vibeTags: ["Modernist", "Shady Park", "Art Museum"],
        summary:
          "Peaceful mid-century art sanctuary wrapped in lush landscaped gardens, winding streams, and quiet reading benches.",
      },
      {
        label: "Copenhagen Coffee Lab",
        neighborhood: "Baixa",
        category: "Coffee & Tea",
        text: "Copenhagen Coffee Lab in Príncipe Real — flaky cardamom knots and Nordic pour-over coffee on a quiet cobbled corner.",
        lat: 38.7151,
        lng: -9.1476,
        estimatedDurationMins: 45,
        vibeTags: ["Cardamom Buns", "Nordic", "Cobbled Street"],
        summary:
          "Bright Nordic roastery and bakery pairing crisp filter coffee with warm knotted cardamom buns.",
      },
    ],
  },
  {
    aliases: ["mexico city", "cdmx", "roma norte", "condesa", "coyoacan"],
    cityLabel: "Mexico City",
    spots: [
      {
        label: "Panadería Rosetta",
        neighborhood: "Roma Norte",
        category: "Coffee & Tea",
        text: "Panadería Rosetta on Calle Colima — warm guava rolls and cardamom pastries fresh out of the oven with morning cortados.",
        lat: 19.4198,
        lng: -99.1597,
        estimatedDurationMins: 45,
        vibeTags: ["Guava Roll", "Morning Queue", "Bakery"],
        summary:
          "Beloved Roma Norte corner bakery renowned for flaky guava-and-ricotta rolls, rosemary focaccia, and espresso.",
      },
      {
        label: "Kurimanzutto Gallery",
        neighborhood: "San Miguel Chapultepec",
        category: "Culture & Art",
        text: "Kurimanzutto in San Miguel Chapultepec — airy timber-trussed former lumberyard showcasing boundary-pushing contemporary art.",
        lat: 19.4136,
        lng: -99.1886,
        estimatedDurationMins: 75,
        vibeTags: ["Contemporary Art", "Daylit Space", "Gallery"],
        summary:
          "Pioneering Mexican contemporary gallery inside a sun-drenched industrial timber warehouse.",
        websiteUrl: "https://www.kurimanzutto.com/",
      },
      {
        label: "Parque México",
        neighborhood: "Condesa",
        category: "Nature & Parks",
        text: "Morning walk beneath jacarandas and Art Deco fountains in Parque México, looping past street booksellers and dog walkers.",
        lat: 19.4121,
        lng: -99.1695,
        estimatedDurationMins: 60,
        vibeTags: ["Art Deco", "Leafy Loop", "People Watching"],
        summary:
          "Oval Art Deco park shaded by towering canopy trees, curving concrete pergolas, and lively neighborhood paths.",
      },
      {
        label: "Taquería Orinoco",
        neighborhood: "Roma Norte",
        category: "Dining",
        text: "Late-night chicharrón and trompo tacos at Taquería Orinoco on Álvaro Obregón with smoky red salsa and jamaica.",
        lat: 19.418,
        lng: -99.1636,
        estimatedDurationMins: 45,
        vibeTags: ["Trompo Tacos", "Late Night", "Lively"],
        summary:
          "Retro tiled Monterrey-style taquería dishing crisp chicharrón, tender trompo, and vibrant house salsas.",
      },
      {
        label: "Utilitario Mexicano",
        neighborhood: "Juárez",
        category: "Shopping & Craft",
        text: "Utilitario Mexicano in Juárez — curated shop of timeless everyday Mexican enamelware, glassware, notebooks, and woven baskets.",
        lat: 19.4272,
        lng: -99.1562,
        estimatedDurationMins: 50,
        vibeTags: ["Everyday Craft", "Enamelware", "Design"],
        summary:
          "Design-forward archive celebrating iconic utilitarian Mexican household objects, notebooks, and hand-blown glass.",
      },
      {
        label: "Handshake Speakeasy",
        neighborhood: "Juárez",
        category: "Nightlife",
        text: "Handshake Speakeasy in Colonia Juárez — velvet-and-brass 1920s salon pouring clarified mezcal and seasonal botanical cocktails.",
        lat: 19.4277,
        lng: -99.1645,
        estimatedDurationMins: 85,
        vibeTags: ["Clarified Cocktails", "Art Deco", "Reservation"],
        summary:
          "Dimly lit black-and-brass cocktail lab acclaimed for crystalline, technique-driven agave and botanical creations.",
      },
    ],
  },
  {
    aliases: ["paris", "marais", "montmartre", "saint-germain"],
    cityLabel: "Paris",
    spots: [
      {
        label: "Du Pain et des Idées",
        neighborhood: "Canal Saint-Martin",
        category: "Coffee & Tea",
        text: "Du Pain et des Idées near Canal Saint-Martin — pistachio-chocolate escargot pastries and crusty Pain des Amis under painted glass ceilings.",
        lat: 48.8712,
        lng: 2.3629,
        estimatedDurationMins: 40,
        vibeTags: ["Escargot Pastry", "Historic Bakery", "Canal"],
        summary:
          "1875 boulangerie with hand-painted ceilings turning out caramelized pistachio escargots and wood-fired country loaves.",
      },
      {
        label: "Bourse de Commerce",
        neighborhood: "1st Arr.",
        category: "Architecture",
        text: "Bourse de Commerce – Pinault Collection — Tadao Ando's serene concrete cylinder dropped inside a 19th-century painted glass rotunda.",
        lat: 48.8628,
        lng: 2.3428,
        estimatedDurationMins: 110,
        vibeTags: ["Tadao Ando", "Rotunda", "Contemporary"],
        summary:
          "Dramatic architectural dialogue between Tadao Ando's minimalist concrete drum and an ornate historic Parisian dome.",
        websiteUrl: "https://www.pinaultcollection.com/en/boursedecommerce",
      },
      {
        label: "Papier Tigre",
        neighborhood: "Haut-Marais",
        category: "Shopping & Craft",
        text: "Papier Tigre on Rue des Filles du Calvaire — playful graphic Parisian stationery studio for custom color-blocked notebooks and pens.",
        lat: 48.8621,
        lng: 2.3652,
        estimatedDurationMins: 45,
        vibeTags: ["Stationery", "Graphic Print", "Marais"],
        summary:
          "Vibrant Marais paper workshop crafting recycled notebooks, calendars, and clever desk essentials made in Paris.",
      },
      {
        label: "Clamato",
        neighborhood: "11th Arr.",
        category: "Dining",
        text: "Clamato on Rue de Charonne — lively marble-counter seafood bistro for raw sea urchin, maple syrup tart, and crisp natural whites.",
        lat: 48.8534,
        lng: 2.3809,
        estimatedDurationMins: 95,
        vibeTags: ["Seafood", "No Reservations", "Natural Wine"],
        summary:
          "Sunlit neighborhood seafood bar from the Septime team pouring mineral wines alongside immaculate seasonal crudo.",
      },
      {
        label: "Musée de la Vie Romantique",
        neighborhood: "9th Arr.",
        category: "Hidden Gem",
        text: "Musée de la Vie Romantique in Nouvelle Athènes — ivy-draped 1830s townhouse with a tucked-away rose garden conservatory tearoom.",
        lat: 48.8809,
        lng: 2.3332,
        estimatedDurationMins: 70,
        vibeTags: ["Rose Garden", "Greenhouse Cafe", "Quiet"],
        summary:
          "Cobbled courtyard pavilion hiding a dreamy glass-house garden cafe and intimate 19th-century literary rooms.",
      },
      {
        label: "Le Barav",
        neighborhood: "Haut-Marais",
        category: "Nightlife",
        text: "Le Barav in Haut-Marais — pick any bottle from the wine shop next door and drink it on the lively sidewalk terrace with charcuterie.",
        lat: 48.8634,
        lng: 2.3612,
        estimatedDurationMins: 85,
        vibeTags: ["Wine Caviste", "Sidewalk Terrace", "Convivial"],
        summary:
          "Neighborhood wine bar paired with its own bottle shop, spilling out onto a charming Marais corner at dusk.",
      },
    ],
  },
  {
    aliases: ["london", "shoreditch", "soho", "marylebone", "notting hill"],
    cityLabel: "London",
    spots: [
      {
        label: "Daunt Books Marylebone",
        neighborhood: "Marylebone",
        category: "Shopping & Craft",
        text: "Daunt Books on Marylebone High Street — Edwardian oak-galleried travel bookshop organized by country beneath a long skylight.",
        lat: 51.5204,
        lng: -0.1523,
        estimatedDurationMins: 55,
        vibeTags: ["Travel Books", "Oak Galleries", "Skylight"],
        summary:
          "Iconic Edwardian bookshop with soaring oak balconies where fiction and guides are shelved together by destination.",
      },
      {
        label: "Jolene Bakery",
        neighborhood: "Newington Green",
        category: "Coffee & Tea",
        text: "Jolene on Newington Green — terracotta-plastered neighborhood bakery milling ancient grains for flaky morning buns and seasonal lunch.",
        lat: 51.5517,
        lng: -0.0846,
        estimatedDurationMins: 55,
        vibeTags: ["Wild Grains", "Plaster Walls", "Morning"],
        summary:
          "Warm, earthy bakery-restaurant turning freshly milled heritage wheat into blistered pastries and rustic candlelit dinners.",
      },
      {
        label: "Sir John Soane's Museum",
        neighborhood: "Holborn",
        category: "Architecture",
        text: "Sir John Soane's Museum in Lincoln's Inn Fields — extraordinary architect's townhouse packed with skylights, mirrors, and antiquities.",
        lat: 51.5169,
        lng: -0.1174,
        estimatedDurationMins: 90,
        vibeTags: ["Cabinet of Curiosities", "Skylights", "Free"],
        summary:
          "Eccentric Georgian townhouse museum untouched since 1837, brimming with architectural models, Hogarth paintings, and dramatic light.",
      },
      {
        label: "Brawn",
        neighborhood: "Columbia Road",
        category: "Dining",
        text: "Brawn on Columbia Road — vinyl-spinning neighborhood bistro serving daily chalked-up seasonal plates and low-intervention wines.",
        lat: 51.5293,
        lng: -0.0706,
        estimatedDurationMins: 100,
        vibeTags: ["Natural Wine", "Seasonal", "East London"],
        summary:
          "Convivial East London dining room pairing rustic European cooking with a deep cellar and warm neighborhood hum.",
      },
      {
        label: "Bar Termini",
        neighborhood: "Soho",
        category: "Nightlife",
        text: "Bar Termini on Old Compton Street — tiny rose-marble Italian espresso bar by day and pre-bottled Negroni counter by night.",
        lat: 51.5136,
        lng: -0.1319,
        estimatedDurationMins: 60,
        vibeTags: ["Negroni", "Retro Italian", "Tiny Room"],
        summary:
          "Jewel-box Soho counter inspired by 1950s Rome, serving velvety aged Negronis and crisp morning espressos.",
      },
    ],
  },
  {
    aliases: ["rome", "roma", "trastevere", "monti"],
    cityLabel: "Rome",
    spots: [
      {
        label: "Sant'Eustachio Il Caffè",
        neighborhood: "Centro Storico",
        category: "Coffee & Tea",
        text: "Stand at the brass counter at Sant'Eustachio near the Pantheon for a velvety wood-roasted Gran Caffè before the morning rush.",
        lat: 41.8984,
        lng: 12.4754,
        estimatedDurationMins: 30,
        vibeTags: ["Standing Bar", "Wood-Roasted", "Classic"],
        summary:
          "Historic 1938 Roman roastery famed for its secret crema-whipped espresso served at a bustling marble bar.",
      },
      {
        label: "Roscioli Salumeria",
        neighborhood: "Campo de' Fiori",
        category: "Dining",
        text: "Roscioli Salumeria con Cucina — bustling deli counter and wine cellar serving transcendent cacio e pepe and aged cheeses.",
        lat: 41.8942,
        lng: 12.4743,
        estimatedDurationMins: 95,
        vibeTags: ["Cacio e Pepe", "Deli Counter", "Wine Cellar"],
        summary:
          "Storied Roman gourmet deli and kitchen pairing towering shelves of artisanal cheeses with textbook pastas.",
      },
      {
        label: "Giardino degli Aranci",
        neighborhood: "Aventine Hill",
        category: "Nature & Parks",
        text: "Golden hour at Parco Savello (Orange Garden) on Aventine Hill overlooking St. Peter's dome and terracotta rooftops.",
        lat: 41.8851,
        lng: 12.4801,
        estimatedDurationMins: 50,
        vibeTags: ["Orange Trees", "Golden Hour", "Panorama"],
        summary:
          "Fragrant hilltop terrace lined with bitter orange trees and umbrella pines framing Rome's classic sunset silhouette.",
      },
      {
        label: "MAXXI Museum",
        neighborhood: "Flaminio",
        category: "Architecture",
        text: "MAXXI National Museum of 21st Century Arts — Zaha Hadid's sweeping concrete ribbons, suspended staircases, and design bookshop.",
        lat: 41.9282,
        lng: 12.4665,
        estimatedDurationMins: 105,
        vibeTags: ["Zaha Hadid", "Concrete Curves", "Contemporary"],
        summary:
          "Fluid concrete contemporary art and architecture museum carved with dramatic skylights and soaring suspended walkways.",
      },
      {
        label: "Bar San Calisto",
        neighborhood: "Trastevere",
        category: "Nightlife",
        text: "Bar San Calisto in Trastevere — timeless neighborhood piazza bar for €3 spritzes, gelato, and late-night Roman conversation.",
        lat: 41.889,
        lng: 12.4706,
        estimatedDurationMins: 70,
        vibeTags: ["Piazza Life", "Old School", "Aperitivo"],
        summary:
          "Unchanged 1960s Trastevere institution where locals and night owls gather over plastic tables on a glowing piazza.",
      },
    ],
  },
  {
    aliases: ["florence", "firenze", "oltrarno"],
    cityLabel: "Florence",
    spots: [
      {
        label: "Ditta Artigianale",
        neighborhood: "Oltrarno",
        category: "Coffee & Tea",
        text: "Ditta Artigianale on Via dello Sprone — sunlit specialty coffee bar and gin counter tucked in Oltrarno's artisan quarter.",
        lat: 43.7676,
        lng: 11.2504,
        estimatedDurationMins: 45,
        vibeTags: ["Specialty Roast", "Oltrarno", "Morning"],
        summary:
          "Florence's pioneering specialty roastery pouring bright filter coffees and Italian pastries inside a breezy studio.",
      },
      {
        label: "Il Papiro Stationery",
        neighborhood: "Centro",
        category: "Shopping & Craft",
        text: "Il Papiro near Piazza del Duomo — traditional hand-marbled Florentine paper, leather journals, and wax seal stamps.",
        lat: 43.7729,
        lng: 11.2554,
        estimatedDurationMins: 40,
        vibeTags: ["Marbled Paper", "Bookbinding", "Artisan"],
        summary:
          "Classic Florentine paper workshop keeping centuries-old hand-marbling and fine leather journal binding alive.",
      },
      {
        label: "Trattoria Sostanza",
        neighborhood: "Santa Maria Novella",
        category: "Dining",
        text: "Trattoria Sostanza — white-tiled 1869 Florentine trattoria famous for sizzling butter chicken breast and artichoke omelets.",
        lat: 43.7726,
        lng: 11.2463,
        estimatedDurationMins: 90,
        vibeTags: ["1869 Classic", "White Tile", "Iconic"],
        summary:
          "Beloved tiny marble-tabled trattoria turning out timeless Tuscan dishes over a glowing charcoal hearth.",
      },
      {
        label: "Giardino Bardini",
        neighborhood: "Oltrarno",
        category: "Nature & Parks",
        text: "Giardino Bardini — terraced hillside wisteria pergola and quiet baroque staircase overlooking the entire Duomo skyline.",
        lat: 43.7635,
        lng: 11.2572,
        estimatedDurationMins: 75,
        vibeTags: ["Wisteria", "Duomo View", "Terraced Garden"],
        summary:
          "Tranquil Renaissance garden above the Arno with shaded pergolas, fruit orchards, and postcard views of Florence.",
      },
    ],
  },
  {
    aliases: ["barcelona", "el born", "gracia", "eixample"],
    cityLabel: "Barcelona",
    spots: [
      {
        label: "Nomad Coffee Lab",
        neighborhood: "El Born",
        category: "Coffee & Tea",
        text: "Nomad Coffee Lab in Passatge Sert — hidden cobblestoned courtyard roastery pouring crisp filter coffee and flat whites.",
        lat: 41.3889,
        lng: 2.1778,
        estimatedDurationMins: 45,
        vibeTags: ["Hidden Passage", "Specialty Coffee", "Roastery"],
        summary:
          "Barcelona's benchmark specialty coffee bar tucked inside a serene pedestrian passage in El Born.",
      },
      {
        label: "Bar Brutal",
        neighborhood: "El Born",
        category: "Nightlife",
        text: "Can Cisa / Bar Brutal in El Born — candlelit brick cellar overflowing with Catalan natural wines and vibrant small plates.",
        lat: 41.3854,
        lng: 2.1812,
        estimatedDurationMins: 90,
        vibeTags: ["Natural Wine", "Brick Cellar", "Lively"],
        summary:
          "Bustling pioneer of Barcelona's natural wine scene with thousands of bottles lining historic stone walls.",
      },
      {
        label: "Fundació Joan Miró",
        neighborhood: "Montjuïc",
        category: "Architecture",
        text: "Fundació Joan Miró on Montjuïc — radiant white Mediterranean modernist galleries by Josep Lluís Sert overlooking the sea.",
        lat: 41.3686,
        lng: 2.1599,
        estimatedDurationMins: 110,
        vibeTags: ["Mediterranean Modernism", "Rooftop Sculptures", "Light"],
        summary:
          "Sun-washed white concrete museum filled with playful Miró canvases and breezy sculpture terraces above the city.",
      },
      {
        label: "El Xampanyet",
        neighborhood: "El Born",
        category: "Dining",
        text: "El Xampanyet on Carrer de Montcada — blue-tiled 1929 cava bar for sparkling house pours, Cantabrian anchovies, and tapas.",
        lat: 41.3846,
        lng: 2.1816,
        estimatedDurationMins: 65,
        vibeTags: ["Cava", "Blue Tiles", "Tapas"],
        summary:
          "Joyful family-run 1929 tapas bar wedged beside the Picasso Museum with clinking glasses and marble tables.",
      },
    ],
  },
  {
    aliases: ["madrid", "malasana", "chueca", "retiro"],
    cityLabel: "Madrid",
    spots: [
      {
        label: "Acid Café",
        neighborhood: "Barrio de las Letras",
        category: "Coffee & Tea",
        text: "Acid Café in Barrio de las Letras — minimalist concrete coffee bar & bakery serving laminated croissants and La Cabra beans.",
        lat: 40.4139,
        lng: -3.6975,
        estimatedDurationMins: 45,
        vibeTags: ["Minimalist", "Viennoiserie", "Specialty Coffee"],
        summary:
          "Crisp contemporary coffee room pairing Nordic roasts with warm house-baked pastries in literary Madrid.",
      },
      {
        label: "Casa Toni",
        neighborhood: "Sol",
        category: "Dining",
        text: "Casa Toni near Plaza de Santa Ana — lively zinc-counter tavern for sizzling garlic mushrooms, patatas bravas, and cold cañas.",
        lat: 40.4158,
        lng: -3.7024,
        estimatedDurationMins: 65,
        vibeTags: ["Zinc Counter", "Classic Tapas", "Bustling"],
        summary:
          "Old-school Madrilenian bar where bartenders call out orders over smoky plancha plates and chilled draft beer.",
      },
      {
        label: "Palacio de Cristal",
        neighborhood: "Retiro",
        category: "Architecture",
        text: "Palacio de Cristal in Retiro Park — luminous 1887 iron-and-glass conservatory hosting site-specific contemporary installations.",
        lat: 40.4136,
        lng: -3.682,
        estimatedDurationMins: 60,
        vibeTags: ["Glass Pavilion", "Park Pond", "Free Art"],
        summary:
          "Soaring glass-and-iron pavilion mirrored in a cypress-ringed pond inside Madrid's grand central park.",
      },
    ],
  },
  {
    aliases: ["amsterdam", "jordaan", "de pijp"],
    cityLabel: "Amsterdam",
    spots: [
      {
        label: "Café Winkel 43",
        neighborhood: "Jordaan",
        category: "Coffee & Tea",
        text: "Winkel 43 on Noordermarkt — warm cinnamon-spiced Dutch apple pie piled with fresh cream on a canal-side corner terrace.",
        lat: 52.3797,
        lng: 4.8856,
        estimatedDurationMins: 50,
        vibeTags: ["Apple Pie", "Canal Terrace", "Market Square"],
        summary:
          "Beloved Jordaan institution overlooking Noordermarkt famous for thick-crusted homemade appeltaart.",
      },
      {
        label: "Athenaeum Nieuwscentrum",
        neighborhood: "Spui",
        category: "Shopping & Craft",
        text: "Athenaeum Bookshop & Magazine Corner on Spui — towering shelves of indie print magazines, art monographs, and Dutch design.",
        lat: 52.3688,
        lng: 4.8891,
        estimatedDurationMins: 55,
        vibeTags: ["Indie Magazines", "Bookshop", "Spui"],
        summary:
          "Legendary Amsterdam independent bookstore and newsstand celebrating print culture from around the globe.",
      },
      {
        label: "Glouglou Wine Bar",
        neighborhood: "De Pijp",
        category: "Nightlife",
        text: "Glouglou in De Pijp — cozy corner vin naturel bar with chalkboard pours, rillettes, and sunlit sidewalk benches.",
        lat: 52.3563,
        lng: 4.8927,
        estimatedDurationMins: 80,
        vibeTags: ["Vin Naturel", "Cozy", "Sidewalk"],
        summary:
          "Relaxed neighborhood wine bar pouring juicy low-intervention European bottles alongside simple French nibbles.",
      },
      {
        label: "FOAM Photography Museum",
        neighborhood: "Keizersgracht",
        category: "Culture & Art",
        text: "FOAM on Keizersgracht — canal-house photography museum linking intimate stairwells with bold international photo exhibitions.",
        lat: 52.364,
        lng: 4.8933,
        estimatedDurationMins: 90,
        vibeTags: ["Photography", "Canal House", "Contemporary"],
        summary:
          "Lively photography museum spanning three connected historic canal houses with a sunlit courtyard cafe.",
      },
    ],
  },
  {
    aliases: ["copenhagen", "kobenhavn", "norrebro", "vesterbro"],
    cityLabel: "Copenhagen",
    spots: [
      {
        label: "Hart Bageri",
        neighborhood: "Frederiksberg",
        category: "Coffee & Tea",
        text: "Hart Bageri on Gammel Kongevej — blistered sourdough loaves, warm cardamom croissants, and crisp Nordic filter coffee.",
        lat: 55.6753,
        lng: 12.5469,
        estimatedDurationMins: 40,
        vibeTags: ["Cardamom Croissant", "Sourdough", "Morning"],
        summary:
          "Celebrated neighborhood bakery turning out caramelized pastries, rye loaves, and velvety morning coffee.",
      },
      {
        label: "Louisiana Museum",
        neighborhood: "Humlebæk",
        category: "Culture & Art",
        text: "Louisiana Museum of Modern Art — glass corridors winding through coastal sculpture gardens overlooking the Øresund Strait.",
        lat: 55.9693,
        lng: 12.5432,
        estimatedDurationMins: 150,
        vibeTags: ["Coastal Art", "Modernist", "Sculpture Park"],
        summary:
          "World-class modernist museum set in a seaside park where art, architecture, and sea views merge effortlessly.",
      },
      {
        label: "Pompette Wine Bar",
        neighborhood: "Nørrebro",
        category: "Nightlife",
        text: "Pompette on Møllegade — breezy Nørrebro natural wine bar with five rotating pours by the glass and burrata plates.",
        lat: 55.6902,
        lng: 12.5594,
        estimatedDurationMins: 75,
        vibeTags: ["Natural Wine", "Nørrebro", "Casual"],
        summary:
          "Friendly neighborhood wine bar pouring crisp unfiltered bottles on a leafy cobbled street.",
      },
      {
        label: "HAY House",
        neighborhood: "Indre By",
        category: "Shopping & Craft",
        text: "HAY House overlooking Amagertorv — colorful Danish homeware, stationery, candles, and playful architectural objects.",
        lat: 55.6788,
        lng: 12.5784,
        estimatedDurationMins: 50,
        vibeTags: ["Danish Design", "Color Objects", "Stationery"],
        summary:
          "Light-filled upstairs flagship overlooking Strøget bursting with colorful Danish design goods and desk accessories.",
      },
    ],
  },
  {
    aliases: ["new york", "nyc", "manhattan", "brooklyn", "soho"],
    cityLabel: "New York",
    spots: [
      {
        label: "McNally Jackson Books",
        neighborhood: "Seaport / SoHo",
        category: "Shopping & Craft",
        text: "McNally Jackson Goods for the Study & Books — literary independent bookshop paired with Japanese pens, paper, and cozy cafe.",
        lat: 40.7235,
        lng: -73.996,
        estimatedDurationMins: 60,
        vibeTags: ["Indie Books", "Stationery", "Downtown"],
        summary:
          "Beloved downtown literary anchor and sister stationery shop stocked with global literature and fine notebooks.",
      },
      {
        label: "Abraco Espresso",
        neighborhood: "East Village",
        category: "Coffee & Tea",
        text: "Abraço on East 7th Street — olive oil cake, rich espresso, and electric East Village neighborhood energy.",
        lat: 40.7273,
        lng: -73.9862,
        estimatedDurationMins: 35,
        vibeTags: ["Olive Oil Cake", "Espresso", "East Village"],
        summary:
          "Cult tiny East Village coffee bar famous for spiced cortados, warm olive oil cake, and upbeat vinyl playlists.",
      },
      {
        label: "The Noguchi Museum",
        neighborhood: "Long Island City",
        category: "Culture & Art",
        text: "The Noguchi Museum in Queens — serene indoor-outdoor basalt sculpture garden and glowing Akari paper lanterns.",
        lat: 40.7669,
        lng: -73.9377,
        estimatedDurationMins: 100,
        vibeTags: ["Sculpture Garden", "Akari Lanterns", "Meditative"],
        summary:
          "Isamu Noguchi's quiet studio sanctuary of carved stone works, birch trees, and luminous handmade paper lamps.",
      },
      {
        label: "Via Carota",
        neighborhood: "West Village",
        category: "Dining",
        text: "Via Carota on Grove Street — sunlit West Village trattoria for insalata verde, cacio e pepe, and chilled vermouth.",
        lat: 40.7331,
        lng: -74.0037,
        estimatedDurationMins: 95,
        vibeTags: ["West Village", "Italian", "Golden Hour"],
        summary:
          "Charming corner trattoria with antique wooden tables celebrating rustic Tuscan vegetables and handmade pastas.",
      },
      {
        label: "Bar Pisellino",
        neighborhood: "West Village",
        category: "Nightlife",
        text: "Bar Pisellino across from Via Carota — standing marble Italian aperitivo bar for crisp Campari spritzes and olives.",
        lat: 40.7332,
        lng: -74.0033,
        estimatedDurationMins: 55,
        vibeTags: ["Aperitivo", "Marble Bar", "Spritz"],
        summary:
          "Sparkling jewel-box Italian bar designed for afternoon vermouth, bitter-sweet cocktails, and warm West Village buzz.",
      },
    ],
  },
  {
    aliases: ["san francisco", "sf", "bay area"],
    cityLabel: "San Francisco",
    spots: [
      {
        label: "Tartine Manufactory",
        neighborhood: "Mission District",
        category: "Coffee & Tea",
        text: "Tartine Manufactory on Alabama Street — soaring sunlit bakery loft for country sourdough toast, morning buns, and coffee.",
        lat: 37.7614,
        lng: -122.412,
        estimatedDurationMins: 65,
        vibeTags: ["Sourdough", "Sunlit Loft", "Morning"],
        summary:
          "Airy Mission bakery and dining hall turning out blistered country loaves, flaky croissants, and California produce.",
      },
      {
        label: "City Lights Booksellers",
        neighborhood: "North Beach",
        category: "Shopping & Craft",
        text: "City Lights Bookstore in North Beach — legendary three-story Beat Generation bookshop with creaky wooden floors and poetry room.",
        lat: 37.7976,
        lng: -122.4066,
        estimatedDurationMins: 60,
        vibeTags: ["Beat Poetry", "Historic", "Indie Books"],
        summary:
          "Landmark independent bookstore and publisher founded in 1953, brimming with radical literature and quiet reading corners.",
      },
      {
        label: "Lands End Trail",
        neighborhood: "Outer Richmond",
        category: "Nature & Parks",
        text: "Afternoon coastal walk along Lands End Trail past Sutro Baths ruins with cypress trees framing the Golden Gate Bridge.",
        lat: 37.7879,
        lng: -122.5055,
        estimatedDurationMins: 85,
        vibeTags: ["Ocean Cliffs", "Golden Gate", "Cypress"],
        summary:
          "Windswept cliffside footpath winding through Monterey cypress groves above Pacific surf and Golden Gate views.",
      },
      {
        label: "Nopa",
        neighborhood: "NoPa",
        category: "Dining",
        text: "Late wood-fired California dinner at Nopa on Divisadero — bustling two-story room, flatbreads, and crisp cocktails.",
        lat: 37.7748,
        lng: -122.4375,
        estimatedDurationMins: 95,
        vibeTags: ["Wood-Fired", "California", "Lively"],
        summary:
          "Iconic neighborhood gathering spot anchored by a glowing wood oven and late-night Northern California seasonal cooking.",
      },
    ],
  },
  {
    aliases: ["los angeles", "la", "silver lake", "venice", "arts district"],
    cityLabel: "Los Angeles",
    spots: [
      {
        label: "Maru Coffee",
        neighborhood: "Los Feliz",
        category: "Coffee & Tea",
        text: "Maru Coffee on Hillhurst — serene white minimalist espresso bar pouring silky cream-top iced coffee and clean pour-overs.",
        lat: 34.1059,
        lng: -118.2873,
        estimatedDurationMins: 40,
        vibeTags: ["Cream Top", "Minimalist", "Morning"],
        summary:
          "Calm architectural coffee studio beloved for velvety cream-top cold brew and meticulously dialed single-origin espresso.",
      },
      {
        label: "The Getty Center",
        neighborhood: "Brentwood",
        category: "Architecture",
        text: "The Getty Center — Richard Meier's travertine pavilions, cactus garden, and sweeping golden-hour views to the Pacific.",
        lat: 34.078,
        lng: -118.4741,
        estimatedDurationMins: 140,
        vibeTags: ["Travertine", "Gardens", "Golden Hour"],
        summary:
          "Hilltop travertine cultural campus overlooking Los Angeles with serene reflecting pools and Robert Irwin's Central Garden.",
      },
      {
        label: "Skylight Books",
        neighborhood: "Los Feliz",
        category: "Shopping & Craft",
        text: "Skylight Books on Vermont Avenue — ficus-tree-centered neighborhood bookshop with art zines and handwritten staff notes.",
        lat: 34.1042,
        lng: -118.2917,
        estimatedDurationMins: 50,
        vibeTags: ["Indie Books", "Ficus Tree", "Zines"],
        summary:
          "Warm Los Feliz literary hub built around an indoor ficus tree, paired with an arts annex next door.",
      },
      {
        label: "Gjelina",
        neighborhood: "Venice",
        category: "Dining",
        text: "Gjelina on Abbot Kinney — sunlit back patio for charred wood-oven vegetables, blistered pizza, and California natural wine.",
        lat: 33.9912,
        lng: -118.4694,
        estimatedDurationMins: 95,
        vibeTags: ["Wood Oven", "Back Patio", "Venice"],
        summary:
          "Archetypal California-coastal dining room celebrating market produce, smoky sourdough pies, and breezy patio tables.",
      },
    ],
  },
  {
    aliases: ["taipei", "taiwan", "da'an", "dadaocheng"],
    cityLabel: "Taipei",
    spots: [
      {
        label: "Simple Kaffa Flagship",
        neighborhood: "Zhongzheng",
        category: "Coffee & Tea",
        text: "Simple Kaffa on Huashan — brick-walled roastery pouring Taiwanese Alishan pour-overs and signature brown-sugar lattes.",
        lat: 25.0442,
        lng: 121.5297,
        estimatedDurationMins: 55,
        vibeTags: ["Alishan Coffee", "Brick Loft", "Award-Winning"],
        summary:
          "World-barista-champion coffee house showcasing rare high-mountain Taiwanese beans in a warmly restored brick space.",
      },
      {
        label: "Dadaocheng Dihua Street",
        neighborhood: "Datong",
        category: "Hidden Gem",
        text: "Afternoon wander down Dihua Street — baroque shophouses packed with oolong tea merchants, bamboo craft, and upstairs teahouses.",
        lat: 25.0562,
        lng: 121.5096,
        estimatedDurationMins: 90,
        vibeTags: ["Oolong Tea", "Historic Arcade", "Craft"],
        summary:
          "Historic 19th-century trading lane blending herbal apothecaries, Taiwanese tea houses, and indie ceramic studios.",
      },
      {
        label: "Raohe Night Market",
        neighborhood: "Songshan",
        category: "Dining",
        text: "Raohe Street Night Market under the glowing temple archway — pepper pork buns from clay tandoor ovens and shaved mango ice.",
        lat: 25.0509,
        lng: 121.5775,
        estimatedDurationMins: 85,
        vibeTags: ["Pepper Buns", "Neon Lanterns", "Street Food"],
        summary:
          "Iconic 600-meter night market framed by Ciyou Temple, famed for blistered clay-oven pepper buns and herbal soups.",
      },
      {
        label: "Eslite Songyan",
        neighborhood: "Xinyi",
        category: "Shopping & Craft",
        text: "Eslite Spectrum Songyan — 24-hour bookstore, Taiwanese stationery makers, and glassblowing workshops inside a tobacco factory.",
        lat: 25.0443,
        lng: 121.5612,
        estimatedDurationMins: 85,
        vibeTags: ["24h Bookstore", "Stationery", "Design Park"],
        summary:
          "Beloved round-the-clock cultural bookstore and maker collective tucked inside Songshan Cultural and Creative Park.",
      },
    ],
  },
  {
    aliases: ["bangkok", "ari", "talat noi", "thonglor"],
    cityLabel: "Bangkok",
    spots: [
      {
        label: "Mother Roaster Talat Noi",
        neighborhood: "Talat Noi",
        category: "Coffee & Tea",
        text: "Mother Roaster in Talat Noi — breezy second-floor wooden shophouse above vintage car parts pouring chilled hand-drip coffee.",
        lat: 13.7336,
        lng: 100.5133,
        estimatedDurationMins: 50,
        vibeTags: ["Shophouse", "Hand-Drip", "Riverside"],
        summary:
          "Atmospheric upstairs roastery perched above a historic auto-parts alley in Chinatown's riverside creative pocket.",
      },
      {
        label: "Jim Thompson House",
        neighborhood: "Pathum Wan",
        category: "Architecture",
        text: "Jim Thompson House — teakwood Thai pavilions tucked inside a lush tropical garden along a quiet Bangkok canal.",
        lat: 13.7492,
        lng: 100.5283,
        estimatedDurationMins: 85,
        vibeTags: ["Teak Architecture", "Tropical Garden", "Silk"],
        summary:
          "Six traditional teakwood homes assembled in a shaded koi-pond jungle right in the heart of the city.",
      },
      {
        label: "Tep Bar",
        neighborhood: "Soi Nana Chinatown",
        category: "Nightlife",
        text: "Tep Bar on Soi Nana — intimate shophouse pouring Thai herbal yadong cocktails to live traditional saw-u strings.",
        lat: 13.7393,
        lng: 100.5139,
        estimatedDurationMins: 80,
        vibeTags: ["Live Music", "Thai Botanicals", "Shophouse"],
        summary:
          "Soulful Chinatown cultural bar pairing live classical Thai percussion with inventive herbal infusions.",
      },
    ],
  },
  {
    aliases: ["melbourne", "fitzroy", "collingwood"],
    cityLabel: "Melbourne",
    spots: [
      {
        label: "Patricia Coffee Brewers",
        neighborhood: "CBD",
        category: "Coffee & Tea",
        text: "Patricia Coffee Brewers tucked on Little Bourke — standing-room-only brass espresso bar serving crisp white, black, or filter.",
        lat: -37.8147,
        lng: 144.9598,
        estimatedDurationMins: 30,
        vibeTags: ["Standing Bar", "Laneway", "Classic"],
        summary:
          "Quintessential Melbourne standing espresso room known for warm service, tiled floors, and dialed-in seasonal roasts.",
      },
      {
        label: "Gertrude Street Fitzroy",
        neighborhood: "Fitzroy",
        category: "Shopping & Craft",
        text: "Afternoon stroll down Gertrude Street for independent bookshops, Australian ceramics, and wine bars like Marion.",
        lat: -37.8062,
        lng: 144.9794,
        estimatedDurationMins: 95,
        vibeTags: ["Indie Boutiques", "Wine Bars", "Leafy Street"],
        summary:
          "Creative village strip lined with Victorian terraces housing galleries, bakeries, and Melbourne's favorite dining rooms.",
      },
      {
        label: "NGV International",
        neighborhood: "Southbank",
        category: "Culture & Art",
        text: "National Gallery of Victoria — waterwall entrance, stained-glass Great Hall ceiling, and standout design exhibitions.",
        lat: -37.8226,
        lng: 144.9689,
        estimatedDurationMins: 110,
        vibeTags: ["Stained Glass", "Waterwall", "Design"],
        summary:
          "Australia's oldest public art gallery anchored by a kaleidoscopic stained-glass ceiling and serene sculpture courtyard.",
      },
    ],
  },
  {
    aliases: ["montreal", "mile end", "plateau"],
    cityLabel: "Montreal",
    spots: [
      {
        label: "St-Viateur Bagel",
        neighborhood: "Mile End",
        category: "Dining",
        text: "St-Viateur Bagel on Rue Saint-Viateur — warm sesame wood-fired Montreal bagels pulled straight from the glowing oven.",
        lat: 45.5227,
        lng: -73.6019,
        estimatedDurationMins: 30,
        vibeTags: ["Wood-Fired", "Sesame Bagel", "24/7 Icon"],
        summary:
          "1957 Mile End bakery hand-rolling honey-boiled bagels and baking them crisp in a blazing wood oven.",
      },
      {
        label: "Café Olimpico",
        neighborhood: "Mile End",
        category: "Coffee & Tea",
        text: "Café Olimpico in Mile End — retro Italian espresso counter with sidewalk benches and neighborhood chatter.",
        lat: 45.5236,
        lng: -73.6004,
        estimatedDurationMins: 40,
        vibeTags: ["Old-School Italian", "Mile End", "Terrace"],
        summary:
          "Beloved 1970 Montreal coffee hangout buzzing with creatives, silky cappuccinos, and leafy street benches.",
      },
      {
        label: "Buvette Chez Simone",
        neighborhood: "Plateau",
        category: "Nightlife",
        text: "Buvette Chez Simone on Avenue du Parc — glowing neighborhood wine bar with roast chicken, charcuterie, and lively French pours.",
        lat: 45.5186,
        lng: -73.5917,
        estimatedDurationMins: 85,
        vibeTags: ["Wine Bar", "Plateau", "Warm Glow"],
        summary:
          "Quintessential Montreal buvette pairing an adventurous natural wine list with comforting bistro plates.",
      },
    ],
  },
  {
    aliases: ["berlin", "mitte", "kreuzberg", "neukolln"],
    cityLabel: "Berlin",
    spots: [
      {
        label: "Bonanza Coffee Roasters",
        neighborhood: "Kreuzberg",
        category: "Coffee & Tea",
        text: "Bonanza Coffee Roasters in a leafy Kreuzberg courtyard — airy glass-walled roastery pouring crisp light-roast filter.",
        lat: 52.5015,
        lng: 13.4184,
        estimatedDurationMins: 45,
        vibeTags: ["Courtyard", "Light Roast", "Minimalist"],
        summary:
          "Pioneering Berlin specialty roastery tucked inside a quiet historic industrial backyard.",
      },
      {
        label: "Do You Read Me?!",
        neighborhood: "Mitte",
        category: "Shopping & Craft",
        text: "Do You Read Me?! on Auguststraße — curated haven of independent global art, architecture, and photography magazines.",
        lat: 52.5269,
        lng: 13.3948,
        estimatedDurationMins: 45,
        vibeTags: ["Print Zines", "Design", "Gallery Street"],
        summary:
          "Iconic Mitte reading room stocked with rare small-press periodicals and architectural monographs.",
      },
      {
        label: "ORA Bar & Restaurant",
        neighborhood: "Kreuzberg",
        category: "Dining",
        text: "ORA on Oranienplatz — candlelit 19th-century apothecary with original wood drawers serving seasonal dishes and natural wine.",
        lat: 52.5023,
        lng: 13.4163,
        estimatedDurationMins: 95,
        vibeTags: ["Old Apothecary", "Candlelit", "Natural Wine"],
        summary:
          "Atmospheric former pharmacy turned all-day wine bar and seasonal kitchen lined with antique wooden cabinets.",
      },
    ],
  },
  {
    aliases: ["singapore", "tiong bahru", "kampong glam"],
    cityLabel: "Singapore",
    spots: [
      {
        label: "Tiong Bahru Bakery & Lanes",
        neighborhood: "Tiong Bahru",
        category: "Coffee & Tea",
        text: "Morning kouign-amann at Tiong Bahru Bakery followed by a walk past curved Art Deco flats and BooksActually-style indie shops.",
        lat: 1.2852,
        lng: 103.8323,
        estimatedDurationMins: 65,
        vibeTags: ["Art Deco Flats", "Kouign-Amann", "Morning"],
        summary:
          "Leafy heritage estate of streamlined 1930s flats anchored by flaky pastries, indie shops, and a beloved hawker market.",
      },
      {
        label: "National Gallery Singapore",
        neighborhood: "Civic District",
        category: "Architecture",
        text: "National Gallery Singapore — soaring golden tree-like canopy linking the former Supreme Court and City Hall with Southeast Asian art.",
        lat: 1.2902,
        lng: 103.8515,
        estimatedDurationMins: 120,
        vibeTags: ["Heritage & Modern", "Southeast Asian Art", "Rooftop"],
        summary:
          "Monumental neoclassical landmarks united by a dramatic filigreed atrium housing the world's largest Southeast Asian art collection.",
      },
      {
        label: "Maxwell Food Centre",
        neighborhood: "Chinatown",
        category: "Dining",
        text: "Lunch at Maxwell Food Centre — silky Tian Tian Hainanese chicken rice, fresh sugarcane juice, and crispy oyster cake.",
        lat: 1.2803,
        lng: 103.8448,
        estimatedDurationMins: 60,
        vibeTags: ["Hawker Icon", "Chicken Rice", "Local"],
        summary:
          "Bustling open-air hawker pavilion serving classic Singaporean dishes steps from Chinatown's painted shophouses.",
      },
    ],
  },
];

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Find the matching curated city bank for a given destination string.
 */
export function findCitySpotBank(destination: string): CitySpotBank | null {
  const norm = normalizeText(destination);
  if (!norm) return null;

  for (const bank of CURATED_CITY_SPOT_BANKS) {
    if (
      bank.aliases.some(
        (alias) => norm.includes(normalizeText(alias)) || normalizeText(alias).includes(norm)
      )
    ) {
      return bank;
    }
  }
  return null;
}

/**
 * Match a raw text query against all curated city spots (used by fallbackExtractPearl so
 * clicking any Try chip resolves accurately even offline or without Gemini).
 */
export function findCuratedSpotMatch(
  text: string,
  cityHint?: string
): SpotSuggestion | null {
  const normText = normalizeText(text);
  if (!normText) return null;

  const preferredBank = cityHint ? findCitySpotBank(cityHint) : null;
  const orderedBanks = preferredBank
    ? [
        preferredBank,
        ...CURATED_CITY_SPOT_BANKS.filter((b) => b !== preferredBank),
      ]
    : CURATED_CITY_SPOT_BANKS;

  for (const bank of orderedBanks) {
    for (const spot of bank.spots) {
      const normLabel = normalizeText(spot.label);
      if (normLabel.length >= 4 && normText.includes(normLabel)) {
        return spot;
      }
    }
  }
  return null;
}

/**
 * Dynamically pick 3 realistic, non-duplicate spot suggestions tailored to the
 * destination, neighborhoods, trip brief instructions, and already-saved pearls.
 */
export function getDynamicSpotSuggestions(params: {
  projectBrief: ProjectBrief;
  existingPearls: Pearl[];
  livePool?: SpotSuggestion[];
  offset?: number;
  count?: number;
}): {
  suggestions: SpotSuggestion[];
  hasMore: boolean;
  needsLiveDiscovery: boolean;
} {
  const {
    projectBrief,
    existingPearls,
    livePool = [],
    offset = 0,
    count = 3,
  } = params;

  const existingNormalized = existingPearls.map((p) => normalizeText(p.name));
  const isAlreadySaved = (candidateLabel: string) => {
    const normCand = normalizeText(candidateLabel);
    if (!normCand) return false;
    return existingNormalized.some(
      (ex) =>
        ex === normCand ||
        (ex.length >= 5 && normCand.includes(ex)) ||
        (normCand.length >= 5 && ex.includes(normCand))
    );
  };

  const bank = findCitySpotBank(projectBrief.destination);
  const rawPool: SpotSuggestion[] = [
    ...livePool,
    ...(bank ? bank.spots : []),
  ];

  // Deduplicate by normalized label & remove already-saved pearls
  const seen = new Set<string>();
  const available: SpotSuggestion[] = [];
  for (const spot of rawPool) {
    const key = normalizeText(spot.label);
    if (!key || seen.has(key) || isAlreadySaved(spot.label)) continue;
    seen.add(key);
    available.push(spot);
  }

  // Score by neighborhood & trip vibe relevance
  const areaTokens = normalizeText(projectBrief.placesToGo || "")
    .split(" ")
    .filter((w) => w.length >= 4);
  const vibeText = normalizeText(
    `${projectBrief.instructions || ""} ${projectBrief.name || ""}`
  );

  const scored = available.map((spot, idx) => {
    let score = 0;
    const spotNorm = normalizeText(
      `${spot.label} ${spot.neighborhood} ${spot.category} ${spot.text} ${(spot.vibeTags || []).join(" ")}`
    );

    for (const token of areaTokens) {
      if (spotNorm.includes(token)) score += 4;
    }

    const vibeKeywords: [string[], string[]][] = [
      [["coffee", "espresso", "cafe", "matcha", "bakery", "croissant"], ["coffee", "tea", "bakery"]],
      [["wine", "cocktail", "night", "bar", "mezcal", "vinyl"], ["nightlife", "wine", "bar"]],
      [["book", "stationery", "craft", "ceramic", "design", "vintage"], ["shopping", "craft", "book"]],
      [["architecture", "museum", "gallery", "art"], ["architecture", "culture", "art"]],
      [["garden", "park", "walk", "nature", "stroll"], ["nature", "park"]],
      [["taco", "ramen", "seafood", "market", "dinner", "food"], ["dining", "market"]],
    ];

    for (const [briefKeys, spotKeys] of vibeKeywords) {
      if (
        briefKeys.some((k) => vibeText.includes(k)) &&
        spotKeys.some((k) => spotNorm.includes(k))
      ) {
        score += 2;
      }
    }

    return { spot, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);

  // Rotate through scored candidates based on user shuffle offset while encouraging category variety
  const ordered = scored.map((s) => s.spot);
  if (ordered.length > 0) {
    const startIdx = ((offset % ordered.length) + ordered.length) % ordered.length;
    const rotated = [
      ...ordered.slice(startIdx),
      ...ordered.slice(0, startIdx),
    ];

    // Prefer diverse categories in the visible slice
    const chosen: SpotSuggestion[] = [];
    const usedCategories = new Set<string>();
    for (const spot of rotated) {
      if (chosen.length >= count) break;
      const cat = String(spot.category).toLowerCase();
      if (!usedCategories.has(cat)) {
        chosen.push(spot);
        usedCategories.add(cat);
      }
    }
    for (const spot of rotated) {
      if (chosen.length >= count) break;
      if (!chosen.includes(spot)) chosen.push(spot);
    }

    return {
      suggestions: chosen,
      hasMore: ordered.length > count,
      needsLiveDiscovery: !bank && livePool.length === 0,
    };
  }

  // Fallback for an unknown destination before live discovery returns
  const cleanCity =
    projectBrief.destination.split(",")[0]?.trim() || "this city";
  const firstArea =
    projectBrief.placesToGo
      ?.split(",")
      .map((s) => s.trim())
      .filter(Boolean)[0] || cleanCity;

  return {
    suggestions: [
      {
        label: `Morning cafe in ${firstArea}`,
        neighborhood: firstArea,
        category: "Coffee & Tea",
        text: `Best local specialty coffee shop & bakery in ${firstArea}, ${cleanCity} for a slow morning start.`,
      },
      {
        label: `${cleanCity} design & books`,
        neighborhood: cleanCity,
        category: "Shopping & Craft",
        text: `Independent bookstore, stationery, or local craft studio in ${cleanCity} worth lingering in.`,
      },
      {
        label: `Dinner spot in ${firstArea}`,
        neighborhood: firstArea,
        category: "Dining",
        text: `Favorite neighborhood bistro or wine bar in ${firstArea}, ${cleanCity} for an unhurried evening meal.`,
      },
    ],
    hasMore: false,
    needsLiveDiscovery: true,
  };
}
