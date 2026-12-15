import type { Category, Neighbourhood, BeerProfile } from "./types";

export const BRAND = {
  name: "Bangalore Snehita",
  nameKn: "ಬೆಂಗಳೂರು ಸ್ನೇಹಿತ",
  tagline: "Your City. Your Friend. Your Insider.",
  city: "Bengaluru",
  cityCenter: { lat: 12.9716, lng: 77.5946 },
  timezone: "Asia/Kolkata",
} as const;

export const CATEGORIES: Category[] = [
  { slug: "restaurants", name: "Restaurants", emoji: "🍛", description: "Sit-down meals across cuisines" },
  { slug: "breweries", name: "Breweries", emoji: "🍺", description: "Microbreweries and brewpubs (21+ in Karnataka)" },
  { slug: "cafes", name: "Cafes", emoji: "☕", description: "Filter coffee to specialty pour-overs" },
  { slug: "nightlife", name: "Nightlife", emoji: "🌙", description: "Bars, live music and late evenings" },
  { slug: "street-food", name: "Street food", emoji: "🥟", description: "Thindi beedis and roadside classics" },
  { slug: "shopping", name: "Shopping", emoji: "🛍️", description: "Markets, malls and bookstores" },
  { slug: "parks", name: "Parks", emoji: "🌳", description: "Gardens, lakes and green lungs" },
  { slug: "attractions", name: "Attractions", emoji: "🏛️", description: "Landmarks, heritage and culture" },
  { slug: "date-spots", name: "Date spots", emoji: "💜", description: "Good for two" },
  { slug: "work-cafes", name: "Work-friendly", emoji: "💻", description: "Wi-Fi, plugs and patience" },
  { slug: "fitness", name: "Fitness", emoji: "🏃", description: "Gyms, runs and studios" },
  { slug: "entertainment", name: "Entertainment", emoji: "🎭", description: "Comedy, theatre and games" },
  { slug: "hidden-gems", name: "Hidden gems", emoji: "💎", description: "What locals don't post about" },
];

export const BEER_PROFILES: { slug: BeerProfile; label: string; hint: string }[] = [
  { slug: "light", label: "Light", hint: "Easy, low bitterness" },
  { slug: "crisp", label: "Crisp", hint: "Clean, refreshing finish" },
  { slug: "fruity", label: "Fruity", hint: "Banana, citrus or fruit notes" },
  { slug: "hoppy", label: "Hoppy", hint: "Aromatic, piney or citrusy hops" },
  { slug: "bitter", label: "Bitter", hint: "Assertive bitterness" },
  { slug: "malty", label: "Malty", hint: "Caramel, bread, toffee" },
  { slug: "strong", label: "Strong", hint: "Higher ABV" },
  { slug: "seasonal", label: "Seasonal", hint: "Limited runs" },
];

const n = (
  slug: string,
  name: string,
  lat: number,
  lng: number,
  tagline: string,
  description: string,
  vibes: string[],
  metroStations: string[],
  nameKn?: string,
): Neighbourhood => ({
  id: `nb_${slug}`,
  slug,
  name,
  nameKn,
  lat,
  lng,
  tagline,
  description,
  vibes,
  metroStations,
  isDemo: false,
});

/** Neighbourhood centroids are approximate and used for distance ranking only. */
export const NEIGHBOURHOODS: Neighbourhood[] = [
  n("indiranagar", "Indiranagar", 12.9719, 77.6412, "Pubs, cafes and 100 Feet Road", "One of the city's busiest food and nightlife districts, centred on 100 Feet Road and 12th Main.", ["nightlife", "breweries", "cafes", "boutiques"], ["Indiranagar"], "ಇಂದಿರಾನಗರ"),
  n("koramangala", "Koramangala", 12.9352, 77.6245, "Startup land with serious food", "Blocks packed with restaurants, cafes and late-night options; the startup heartland.", ["food", "startups", "cafes", "nightlife"], [], "ಕೋರಮಂಗಲ"),
  n("hsr-layout", "HSR Layout", 12.9116, 77.6474, "Planned sectors, lakes and cafes", "Residential sectors with a growing cafe scene and Agara Lake nearby.", ["residential", "cafes", "lakes"], [], "ಎಚ್‌ಎಸ್‌ಆರ್ ಲೇಔಟ್"),
  n("whitefield", "Whitefield", 12.9698, 77.75, "Tech parks and big malls", "The eastern IT corridor with tech parks, malls and breweries; traffic-heavy at peak hours.", ["tech", "malls", "breweries"], ["Whitefield (Kadugodi)"], "ವೈಟ್‌ಫೀಲ್ಡ್"),
  n("mg-road", "MG Road", 12.9756, 77.6066, "The old heart of the Cantonment", "Boulevard, metro and the gateway to Brigade Road, Residency Road and Cubbon Park.", ["heritage", "shopping", "metro"], ["MG Road", "Trinity"], "ಎಂ.ಜಿ. ರಸ್ತೆ"),
  n("church-street", "Church Street", 12.9752, 77.6046, "Books, bars and cobblestones", "A walkable street of bookstores, pubs and late-night eats off MG Road.", ["books", "pubs", "walkable"], ["MG Road"], "ಚರ್ಚ್ ಸ್ಟ್ರೀಟ್"),
  n("basavanagudi", "Basavanagudi", 12.9416, 77.5736, "Old Bengaluru, dosa and temples", "One of the oldest neighbourhoods: Gandhi Bazaar, Bull Temple and legendary tiffin rooms.", ["heritage", "tiffin", "temples"], ["National College", "Lalbagh"], "ಬಸವನಗುಡಿ"),
  n("jayanagar", "Jayanagar", 12.9299, 77.5823, "Leafy blocks and 4th Block bustle", "Tree-lined residential blocks with a classic shopping complex and strong local food.", ["residential", "shopping", "food"], ["Jayanagar", "South End Circle"], "ಜಯನಗರ"),
  n("jp-nagar", "JP Nagar", 12.9063, 77.5857, "Residential south with easy eats", "Residential phases with neighbourhood restaurants and access to the southern lakes.", ["residential", "family"], ["JP Nagar"], "ಜೆ.ಪಿ. ನಗರ"),
  n("electronic-city", "Electronic City", 12.8452, 77.6602, "The southern tech hub", "Large tech campuses connected by the elevated expressway.", ["tech"], [], "ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ"),
  n("marathahalli", "Marathahalli", 12.9569, 77.7011, "Outer Ring Road junction", "A busy ORR junction between the tech corridors with plenty of everyday options.", ["tech", "everyday"], [], "ಮಾರತ್ತಹಳ್ಳಿ"),
  n("bellandur", "Bellandur", 12.9304, 77.6784, "ORR offices and lakeside living", "Office parks along the Outer Ring Road and residential towers.", ["tech", "residential"], [], "ಬೆಳ್ಳಂದೂರು"),
  n("banashankari", "Banashankari", 12.9255, 77.5468, "Temple town of the south-west", "Named after the Banashankari temple; residential with local eateries.", ["temples", "residential"], ["Banashankari"], "ಬನಶಂಕರಿ"),
  n("malleshwaram", "Malleshwaram", 13.0031, 77.5643, "Heritage lanes and filter coffee", "Old Bengaluru charm: 8th Cross market, temples, Sankey Tank and iconic breakfast spots.", ["heritage", "breakfast", "markets"], ["Mantri Square Sampige Road", "Malleshwaram"], "ಮಲ್ಲೇಶ್ವರಂ"),
  n("rajajinagar", "Rajajinagar", 12.991, 77.552, "West Bengaluru's busy blocks", "Residential and commercial blocks, home to ISKCON's hilltop temple.", ["temples", "residential"], ["Rajajinagar"], "ರಾಜಾಜಿನಗರ"),
  n("vasanth-nagar", "Vasanth Nagar", 12.9915, 77.5935, "Palace grounds and leafy avenues", "Central-north neighbourhood around Bangalore Palace and its grounds.", ["heritage", "events"], [], "ವಸಂತನಗರ"),
  n("hebbal", "Hebbal", 13.0358, 77.597, "Lake, flyover and the airport road", "North Bengaluru's junction towards the airport, with Hebbal Lake.", ["lakes", "airport-road"], [], "ಹೆಬ್ಬಾಳ"),
  n("yelahanka", "Yelahanka", 13.1007, 77.5963, "Spacious north near the airport", "An old town turned suburb, home to the Air Force station and quieter layouts.", ["suburb", "airport-road"], [], "ಯಲಹಂಕ"),
];

export function neighbourhoodBySlug(slug?: string | null) {
  if (!slug) return undefined;
  return NEIGHBOURHOODS.find((nb) => nb.slug === slug);
}

export function categoryBySlug(slug?: string | null) {
  return CATEGORIES.find((c) => c.slug === slug);
}
