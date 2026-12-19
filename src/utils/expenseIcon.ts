type IconResult = { icon: string };

export type ExpenseCategory = {
  id: string;
  icon: string;
  keywords: string[];
};

// Order matters. If a description matches more than one category, the earlier one wins.
// Specific things (transport, stays, pets, medicines) come before generic ones (food, shopping, fees).
const CATEGORIES: ExpenseCategory[] = [
  // Getting around
  { id: 'food-delivery', icon: 'food-takeout-box', keywords: ['swiggy', 'zomato', 'food delivery', 'deliveroo', 'uber eats', 'doordash', 'takeaway'] },
  { id: 'cab', icon: 'taxi', keywords: ['cab', 'taxi', 'uber', 'ola', 'rapido', 'lyft', 'auto', 'rickshaw', 'tuk tuk', 'shared cab', 'driver', 'chauffeur', 'limo'] },
  { id: 'buses', icon: 'bus', keywords: ['bus', 'coach', 'redbus', 'volvo', 'shuttle', 'airport shuttle', 'airport transfer', 'van', 'minibus', 'jeep'] },
  { id: 'trains', icon: 'train', keywords: ['train', 'railway', 'rail', 'irctc', 'metro', 'subway', 'tram', 'light rail'] },
  { id: 'ferries', icon: 'ferry', keywords: ['ferry', 'boat', 'cruise', 'ship', 'speedboat', 'houseboat', 'yacht'] },
  { id: 'cable-cars', icon: 'gondola', keywords: ['cable car', 'gondola', 'funicular', 'ropeway', 'chairlift'] },
  { id: 'flights', icon: 'airplane', keywords: ['flight', 'flights', 'airfare', 'airline', 'airport', 'boarding pass', 'business class', 'economy class', 'first class', 'indigo', 'air india', 'spicejet', 'vistara', 'akasa', 'goair', 'airasia'] },
  { id: 'bicycles', icon: 'bicycle', keywords: ['bicycle', 'bicycle rental', 'cycle', 'bike rental', 'scooter', 'scooter rental', 'e-bike', 'moped'] },
  { id: 'car-rental', icon: 'car-key', keywords: ['car rental', 'rental car', 'self drive', 'zoomcar', 'revv'] },

  // Vehicle
  { id: 'fuel', icon: 'gas-station', keywords: ['fuel', 'petrol', 'diesel', 'cng', 'gas station', 'gas pump', 'indian oil', 'bpcl', 'hpcl', 'shell'] },
  { id: 'parking', icon: 'parking', keywords: ['parking', 'toll', 'fastag', 'valet'] },
  { id: 'vehicle-maintenance', icon: 'car-wrench', keywords: ['car service', 'bike service', 'oil change', 'mechanic', 'garage', 'tyre', 'tire', 'puncture', 'car wash', 'car detailing', 'car battery', 'brake', 'service center'] },
  { id: 'vehicle-paperwork', icon: 'file-document-outline', keywords: ['pucc', 'rto', 'registration', 'driving license', 'road tax'] },

  // Stays
  { id: 'hotels', icon: 'bed', keywords: ['hotel', 'resort', 'stay', 'room', 'oyo', 'motel', 'inn', 'lodge', 'guesthouse', 'suite', 'marriott', 'taj', 'itc', 'hilton', 'hyatt'] },
  { id: 'hostels', icon: 'bunk-bed', keywords: ['hostel', 'dorm', 'bunk', 'backpackers'] },
  { id: 'airbnb', icon: 'home-variant', keywords: ['airbnb', 'air bnb', 'air b&b', 'homestay', 'vacation rental', 'villa', 'cottage', 'serviced apartment'] },
  { id: 'camping', icon: 'tent', keywords: ['camping', 'campsite', 'camp', 'tent', 'glamping'] },
  { id: 'long-term-stays', icon: 'key-variant', keywords: ['pg', 'paying guest', 'co-living', 'security deposit', 'token amount', 'brokerage'] },

  // Travel admin & extras
  { id: 'visa', icon: 'passport', keywords: ['visa', 'visa fee', 'passport', 'passport photo', 'permit', 'embassy', 'consulate', 'oci', 'eta'] },
  { id: 'forex-insurance', icon: 'currency-usd', keywords: ['forex', 'currency exchange', 'currency', 'exchange rate'] },
  { id: 'travel-bookings', icon: 'earth', keywords: ['booking', 'booking.com', 'agoda', 'makemytrip', 'goibibo', 'cleartrip', 'expedia', 'trivago', 'travel agent', 'tour operator', 'holiday package'] },
  { id: 'travel-extras', icon: 'bag-suitcase', keywords: ['sim card', 'esim', 'roaming', 'travel adapter', 'lounge', 'airport lounge', 'porter', 'luggage', 'baggage', 'excess baggage', 'backpack', 'suitcase'] },

  // Experiences & entertainment
  { id: 'adventure', icon: 'hiking', keywords: ['rafting', 'paragliding', 'scuba', 'diving', 'snorkeling', 'surfing', 'kayak', 'trek', 'hike', 'safari', 'zipline', 'bungee', 'adventure', 'activity', 'go kart', 'karting'] },
  { id: 'attractions', icon: 'binoculars', keywords: ['museum', 'zoo', 'aquarium', 'amusement park', 'theme park', 'water park', 'entry', 'entry fee', 'tour', 'sightseeing', 'guide', 'monument'] },
  { id: 'games-sports', icon: 'soccer', keywords: ['cricket', 'football', 'golf', 'tennis', 'badminton', 'bowling', 'arcade', 'gaming zone', 'escape room', 'paintball', 'trampoline', 'pool table', 'sports'] },
  { id: 'gaming', icon: 'gamepad-variant', keywords: ['game', 'gaming', 'steam', 'playstation', 'xbox', 'in app purchase', 'top up'] },
  { id: 'pets', icon: 'paw', keywords: ['pet', 'pets', 'vet', 'veterinary', 'dog', 'cat', 'pet food', 'kennel', 'pet grooming'] },
  { id: 'kids', icon: 'baby-carriage', keywords: ['school fee', 'school', 'daycare', 'creche', 'nanny', 'babysitter', 'toys', 'diapers', 'baby food', 'kids', 'playschool', 'school bag', 'uniform'] },

  // Health
  { id: 'doctor', icon: 'hospital-box', keywords: ['doctor', 'hospital', 'clinic', 'consultation', 'checkup', 'surgery', 'physician', 'specialist', 'opd'] },
  { id: 'dental-eye', icon: 'tooth', keywords: ['dentist', 'dental', 'tooth', 'eye', 'optician', 'glasses', 'spectacles', 'contact lens', 'ophthalmologist'] },
  { id: 'medicines', icon: 'pill', keywords: ['medicine', 'medicines', 'medical', 'pharmacy', 'chemist', 'tablets', 'syrup', 'prescription', 'netmeds', '1mg', 'pharmeasy', 'apollo pharmacy', 'medplus'] },
  { id: 'tests', icon: 'test-tube', keywords: ['lab', 'blood test', 'test', 'x ray', 'scan', 'mri', 'ct scan', 'ultrasound', 'pathology'] },
  { id: 'therapy', icon: 'hand-heart', keywords: ['physio', 'physiotherapy', 'ayurveda', 'homeopathy', 'therapy', 'counselling', 'chiropractor', 'acupuncture'] },
  { id: 'vaccines', icon: 'needle', keywords: ['vaccine', 'vaccination', 'immunization', 'shot', 'jab'] },

  // Entertainment tickets (after transport, so "train ticket" or "bus ticket" use the transport icon)
  { id: 'tickets', icon: 'ticket', keywords: ['tickets', 'ticket', 'movie', 'cinema', 'concert', 'show', 'theatre', 'play', 'comedy', 'match', 'stadium', 'bookmyshow'] },

  // Food & drink
  { id: 'restaurants', icon: 'silverware-fork-knife', keywords: ['food', 'dinner', 'lunch', 'breakfast', 'brunch', 'meal', 'dining', 'restaurant', 'dhaba', 'thali', 'buffet', 'biryani', 'dosa', 'sushi', 'tip', 'tips', 'mcdonalds', 'kfc', 'dominos'] },
  { id: 'cafe', icon: 'coffee', keywords: ['cafe', 'coffee', 'chai', 'tea', 'latte', 'cappuccino', 'espresso', 'starbucks'] },
  { id: 'snacks', icon: 'cookie', keywords: ['snacks', 'chips', 'chocolate', 'sweets', 'mithai', 'ice cream', 'dessert', 'bakery', 'pastry'] },
  { id: 'drinks', icon: 'glass-cocktail', keywords: ['drinks', 'bar', 'pub', 'beer', 'wine', 'cocktail', 'whisky', 'vodka', 'rum', 'liquor', 'alcohol', 'nightclub'] },
  { id: 'groceries', icon: 'basket', keywords: ['grocery', 'groceries', 'supermarket', 'mart', 'dmart', 'kirana', 'vegetables', 'veggies', 'fruits', 'milk', 'provisions', 'bigbasket', 'blinkit', 'zepto', 'instamart'] },

  // Personal care & fitness
  { id: 'haircut', icon: 'content-cut', keywords: ['haircut', 'barber', 'salon', 'grooming', 'manicure', 'pedicure', 'waxing', 'hair color'] },
  { id: 'spa', icon: 'spa', keywords: ['spa', 'massage', 'wellness', 'sauna', 'facial', 'ayurvedic massage'] },
  { id: 'cosmetics', icon: 'lipstick', keywords: ['cosmetics', 'makeup', 'skincare', 'perfume', 'sunscreen', 'shampoo', 'soap', 'razor', 'toiletries', 'deodorant'] },
  { id: 'gym', icon: 'dumbbell', keywords: ['gym', 'fitness', 'yoga', 'pilates', 'zumba', 'personal trainer', 'membership', 'supplements', 'protein'] },

  // Home & bills
  { id: 'rent', icon: 'home-outline', keywords: ['rent', 'house rent', 'flat rent'] },
  { id: 'electricity-water', icon: 'lightning-bolt', keywords: ['electricity', 'electric bill', 'power bill', 'water bill', 'water', 'water tanker', 'sewage'] },
  { id: 'cooking-gas', icon: 'fire', keywords: ['lpg', 'cooking gas', 'gas cylinder', 'gas bill', 'cylinder', 'indane', 'hp gas', 'bharat gas'] },
  { id: 'internet-phone', icon: 'router-wireless', keywords: ['wifi', 'internet', 'broadband', 'fiber', 'dth', 'cable tv', 'recharge', 'mobile recharge', 'prepaid', 'postpaid', 'data pack', 'phone bill'] },
  { id: 'society', icon: 'office-building', keywords: ['maintenance', 'society', 'sinking fund', 'property tax', 'house tax', 'garbage', 'dustbin', 'sanitation'] },
  { id: 'home-services', icon: 'hammer-wrench', keywords: ['plumber', 'electrician', 'carpenter', 'painter', 'locksmith', 'pest control', 'repair', 'handyman', 'gardener', 'mali', 'cleaning', 'housekeeping', 'maid', 'domestic help', 'cook', 'dhobi', 'laundry', 'ironing', 'dry cleaning'] },

  // Subscriptions, software, gifts & events
  { id: 'subscriptions', icon: 'youtube-subscription', keywords: ['netflix', 'prime', 'hotstar', 'spotify', 'youtube premium', 'apple music', 'audible', 'kindle', 'subscription', 'icloud', 'google one', 'chatgpt', 'canva', 'newspaper', 'magazine'] },
  { id: 'software', icon: 'application', keywords: ['software', 'app', 'software license', 'domain', 'hosting', 'cloud', 'aws', 'github', 'google workspace', 'saas', 'dropbox'] },
  { id: 'gifts', icon: 'gift', keywords: ['gift', 'present', 'return gift', 'flowers', 'bouquet', 'greeting card', 'gift card'] },
  { id: 'celebrations', icon: 'party-popper', keywords: ['birthday', 'wedding', 'engagement', 'anniversary', 'party', 'celebration', 'decorations', 'catering', 'bachelor', 'bachelorette', 'reception', 'festival'] },
  { id: 'religious', icon: 'temple-hindu', keywords: ['temple', 'church', 'mosque', 'gurdwara', 'puja', 'pooja', 'prasad', 'offering', 'donation', 'charity', 'dakshina', 'tithe', 'zakat', 'ngo'] },

  // Learning & work
  { id: 'courses', icon: 'school', keywords: ['course', 'class', 'tuition', 'coaching', 'udemy', 'coursera', 'exam fee', 'admission', 'application fee', 'certification', 'training', 'library', 'books', 'textbook', 'study material'] },
  { id: 'office', icon: 'briefcase', keywords: ['office', 'coworking', 'conference', 'seminar', 'workshop', 'printer', 'desk', 'office supplies', 'stationery', 'pen', 'notebook', 'printing', 'xerox', 'photocopy'] },

  // Money
  { id: 'insurance', icon: 'shield-check', keywords: ['insurance', 'premium', 'travel insurance', 'health insurance', 'life insurance', 'car insurance', 'bike insurance', 'home insurance', 'policy'] },
  { id: 'bank-cash', icon: 'bank', keywords: ['atm', 'cash', 'withdrawal', 'transfer', 'upi', 'neft', 'imps', 'bank charges', 'card fee', 'annual fee', 'overdraft'] },
  { id: 'loans', icon: 'hand-coin', keywords: ['emi', 'loan', 'interest', 'credit card bill', 'repayment', 'installment'] },
  { id: 'investments', icon: 'chart-line', keywords: ['investment', 'sip', 'mutual fund', 'stocks', 'shares', 'gold'] },
  { id: 'fines', icon: 'alert-octagon', keywords: ['fine', 'penalty', 'challan', 'traffic fine', 'speeding', 'late fee'] },
  { id: 'taxes', icon: 'scale-balance', keywords: ['tax', 'gst', 'income tax', 'stamp duty', 'government fee', 'license fee', 'registration fee', 'fee', 'fees', 'service charge', 'convenience fee', 'processing fee'] },

  // Shopping & household goods
  { id: 'electronics', icon: 'laptop', keywords: ['phone', 'mobile phone', 'laptop', 'earphones', 'headphones', 'earbuds', 'charger', 'camera', 'gadget', 'electronics', 'tv', 'speaker', 'smartwatch'] },
  { id: 'clothing', icon: 'tshirt-crew', keywords: ['clothes', 'clothing', 'shirt', 't shirt', 'jeans', 'dress', 'shoes', 'sneakers', 'sandals', 'jacket', 'tailor', 'boutique'] },
  { id: 'home-goods', icon: 'sofa', keywords: ['furniture', 'decor', 'kitchenware', 'utensils', 'cookware', 'bedsheet', 'pillow', 'mattress', 'curtains', 'lamp', 'towel', 'sofa', 'bed'] },
  { id: 'appliances', icon: 'fridge', keywords: ['appliance', 'fridge', 'washing machine', 'microwave', 'geyser', 'fan', 'ac', 'air conditioner', 'inverter', 'iron'] },
  { id: 'shopping', icon: 'shopping', keywords: ['shopping', 'mall', 'amazon', 'flipkart', 'myntra', 'meesho', 'ajio', 'online order', 'purchase', 'store', 'courier', 'shipping', 'postage', 'parcel'] },

  // Catch-alls
  { id: 'damage', icon: 'alert-circle-outline', keywords: ['damage', 'broken', 'lost', 'replacement', 'compensation'] },
  { id: 'other', icon: 'dots-horizontal', keywords: ['misc', 'miscellaneous', 'other', 'sundries', 'extras', 'random'] },
];

// Human-readable names, shown in the category picker and the stats screen.
const LABELS: Record<string, string> = {
  'food-delivery': 'Food delivery',
  cab: 'Cab & ride-hailing',
  buses: 'Buses & shuttles',
  trains: 'Trains & metro',
  ferries: 'Ferries & boats',
  'cable-cars': 'Cable cars',
  flights: 'Flights',
  bicycles: 'Bicycles & scooters',
  'car-rental': 'Car rental',
  fuel: 'Fuel',
  parking: 'Parking & tolls',
  'vehicle-maintenance': 'Vehicle maintenance',
  'vehicle-paperwork': 'Vehicle paperwork',
  hotels: 'Hotels',
  hostels: 'Hostels',
  airbnb: 'Airbnb & homestays',
  camping: 'Camping',
  'long-term-stays': 'Long-term stays',
  visa: 'Visa & documents',
  'forex-insurance': 'Forex & currency exchange',
  'travel-bookings': 'Travel bookings',
  'travel-extras': 'Travel extras',
  adventure: 'Adventure activities',
  attractions: 'Attractions',
  'games-sports': 'Games & sports',
  gaming: 'Gaming & in-app',
  pets: 'Pets',
  kids: 'Kids & babies',
  doctor: 'Doctor & hospital',
  'dental-eye': 'Dental & eye',
  medicines: 'Medicines',
  tests: 'Tests & scans',
  therapy: 'Therapy',
  vaccines: 'Vaccines',
  tickets: 'Tickets & shows',
  restaurants: 'Restaurants & meals',
  cafe: 'Cafe & tea',
  snacks: 'Snacks & sweets',
  drinks: 'Drinks & nightlife',
  groceries: 'Groceries',
  haircut: 'Haircut & salon',
  spa: 'Spa & massage',
  cosmetics: 'Cosmetics & toiletries',
  gym: 'Gym & fitness',
  rent: 'Rent',
  'electricity-water': 'Electricity & water',
  'cooking-gas': 'Cooking gas',
  'internet-phone': 'Internet & phone',
  society: 'Society & municipal',
  'home-services': 'Home services & repairs',
  subscriptions: 'Subscriptions',
  software: 'Software & hosting',
  gifts: 'Gifts & flowers',
  celebrations: 'Celebrations',
  religious: 'Religious & donations',
  courses: 'Courses & learning',
  office: 'Office & work',
  insurance: 'Insurance',
  'bank-cash': 'Bank & cash',
  loans: 'Loans & EMI',
  investments: 'Investments',
  fines: 'Fines & penalties',
  taxes: 'Taxes & govt fees',
  electronics: 'Electronics & gadgets',
  clothing: 'Clothing & footwear',
  'home-goods': 'Home goods',
  appliances: 'Appliances',
  shopping: 'Shopping',
  damage: 'Damage & loss',
  other: 'Other',
};

export type ExpenseCategoryInfo = { id: string; label: string; icon: string };

// Every category in display order, used by the picker and the stats screen.
export const EXPENSE_CATEGORIES: ExpenseCategoryInfo[] = CATEGORIES.map((c) => ({
  id: c.id,
  label: LABELS[c.id] ?? c.id,
  icon: c.icon,
}));

export const DEFAULT_CATEGORY_ID = 'other';

export function getCategoryInfo(id: string | null | undefined): ExpenseCategoryInfo {
  return (
    EXPENSE_CATEGORIES.find((c) => c.id === id) ??
    EXPENSE_CATEGORIES.find((c) => c.id === DEFAULT_CATEGORY_ID)!
  );
}

// Lowercase, drop apostrophes, turn punctuation and hyphens into spaces, keep "&" for "b&b".
function normalize(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9&]+/g, ' ')
    .trim();
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

type CompiledCategory = { id: string; icon: string; pattern: RegExp };

// Built once. Each pattern needs a space (or the string edge) on both sides of the keyword,
// so "bus" does not match "business", and "rent" does not match "current" or "rental".
// An optional "s" or "es" lets plurals match ("buses", "tips").
const COMPILED: CompiledCategory[] = CATEGORIES.map((category) => {
  const alternatives = category.keywords
    .map((keyword) => escapeRegex(normalize(keyword)))
    .join('|');
  return {
    id: category.id,
    icon: category.icon,
    pattern: new RegExp(` (?:${alternatives})(?:s|es)? `),
  };
});

// Best guess for a description. Returns null when nothing matches.
export function getExpenseCategory(description: string): ExpenseCategoryInfo | null {
  const padded = ` ${normalize(description)} `;
  if (padded.trim() === '') return null;
  const match = COMPILED.find((category) => category.pattern.test(padded));
  return match ? getCategoryInfo(match.id) : null;
}

export function getExpenseIcon(description: string): IconResult {
  return { icon: getExpenseCategory(description)?.icon ?? 'receipt' };
}
