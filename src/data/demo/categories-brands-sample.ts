export interface BrandRow {
  id: string;
  name: string;
  country_of_origin: string | null;
  description: string;
  logo_path: string | null;
  skuCount?: number;
  avgMarginPct?: number;
}

export interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  is_system_preset?: boolean;
}

export interface AttributeRow {
  id: string;
  category_id: string;
  key: string;
  label: string;
  data_type: "text" | "number" | "select" | "boolean" | "date";
  options?: string[];
  unit: string | null;
  is_required: boolean;
}

export interface BrandProductPreview {
  brandId: string;
  sku: string;
  name: string;
  sellingPrice: number;
  marginPct: number;
}

export interface CategoriesBrandsSamplePayload {
  brands: BrandRow[];
  categories: CategoryRow[];
  attributes: AttributeRow[];
  brandProducts: BrandProductPreview[];
}

export const ATTRIBUTE_QUICK_PRESETS: {
  key: string;
  label: string;
  dataType: "text" | "number" | "select" | "boolean" | "date";
  unit: string;
  options: string;
  required: boolean;
}[] = [
  {
    key: "concentration",
    label: "Concentration",
    dataType: "select",
    unit: "",
    options: "Extrait de Parfum, Eau de Parfum, Eau de Toilette, Pure Oil",
    required: true,
  },
  {
    key: "longevity_hrs",
    label: "Longevity",
    dataType: "number",
    unit: "hrs",
    options: "",
    required: false,
  },
  {
    key: "season",
    label: "Best Season",
    dataType: "select",
    unit: "",
    options: "Winter, Summer, All-Season, Evening / Festive",
    required: false,
  },
  {
    key: "alcohol_free",
    label: "Alcohol-Free",
    dataType: "boolean",
    unit: "",
    options: "",
    required: false,
  },
  {
    key: "gender_profile",
    label: "Gender Profile",
    dataType: "select",
    unit: "",
    options: "Unisex, Masculine, Feminine",
    required: false,
  },
];

export const SAMPLE_CATEGORIES_BRANDS: CategoriesBrandsSamplePayload = {
  brands: [
    {
      id: "br-lattafa",
      name: "Lattafa Perfumes",
      country_of_origin: "UAE",
      description:
        "Dubai-headquartered Arabian perfumery house famed for high-projection gourmand, oud, and amber luxury releases.",
      logo_path: null,
      skuCount: 18,
      avgMarginPct: 51,
    },
    {
      id: "br-armaf",
      name: "Armaf Parfums",
      country_of_origin: "UAE",
      description:
        "Sterling Parfums flagship line delivering modern designer-inspired signatures with exceptional sillage.",
      logo_path: null,
      skuCount: 14,
      avgMarginPct: 49,
    },
    {
      id: "br-rasasi",
      name: "Rasasi",
      country_of_origin: "UAE",
      description:
        "Heritage Dubai fragrance house blending oriental oud craftsmanship with crisp contemporary aquatic accords.",
      logo_path: null,
      skuCount: 11,
      avgMarginPct: 48,
    },
    {
      id: "br-haramain",
      name: "Al Haramain",
      country_of_origin: "Saudi Arabia",
      description:
        "Founded in Makkah & UAE; celebrated for concentrated extraits, pure attar oils, and artisanal bakhoor.",
      logo_path: null,
      skuCount: 12,
      avgMarginPct: 49,
    },
    {
      id: "br-mfk",
      name: "Maison Francis Kurkdjian",
      country_of_origin: "France",
      description:
        "Parisian haute parfumerie atelier crafting iconic collector extraits including Baccarat Rouge 540.",
      logo_path: null,
      skuCount: 5,
      avgMarginPct: 32,
    },
    {
      id: "br-amouage",
      name: "Amouage",
      country_of_origin: "Oman",
      description:
        "Royal Omani high perfumery utilizing rare frankincense, myrrh, rockrose, and aged agarwood.",
      logo_path: null,
      skuCount: 4,
      avgMarginPct: 36,
    },
    {
      id: "br-aurora",
      name: "Aurora Heritage",
      country_of_origin: "Saudi Arabia",
      description:
        "In-house private reserve collection of Cambodian Dehn Al Oud oils, Riyadh bakhoor, and curated discovery sets.",
      logo_path: null,
      skuCount: 9,
      avgMarginPct: 54,
    },
  ],
  categories: [
    {
      id: "cat-edp",
      slug: "eau-de-parfum",
      name: "Eau de Parfum",
      description: "15%–20% fragrance oil concentration luxury sprays designed for 8–12 hour longevity.",
      is_system_preset: true,
    },
    {
      id: "cat-extrait",
      slug: "extrait-de-parfum",
      name: "Extrait de Parfum",
      description: "High-concentration 25%–40% collector extraits with rich projection and low evaporation.",
      is_system_preset: true,
    },
    {
      id: "cat-attar",
      slug: "pure-attar-oil",
      name: "Pure Attar Oil",
      description: "Zero-alcohol concentrated mukhallat and aged Cambodian/Indian Dehn Al Oud tola oils.",
      is_system_preset: true,
    },
    {
      id: "cat-bakhoor",
      slug: "bakhoor-incense",
      name: "Bakhoor & Incense",
      description: "Traditional Arabian agarwood chips steeped in sandalwood, musk, and Taif rose.",
      is_system_preset: false,
    },
    {
      id: "cat-gift",
      slug: "discovery-gift-sets",
      name: "Discovery & Gift Sets",
      description: "Curated miniature atomizer boxes and VIP corporate luxury fragrance hampers.",
      is_system_preset: false,
    },
  ],
  attributes: [
    {
      id: "attr-edp-vol",
      category_id: "cat-edp",
      key: "volume_ml",
      label: "Bottle Volume",
      data_type: "number",
      unit: "ml",
      is_required: true,
    },
    {
      id: "attr-edp-fam",
      category_id: "cat-edp",
      key: "fragrance_family",
      label: "Fragrance Family",
      data_type: "select",
      options: ["Warm Spicy Gourmand", "Fresh Smoky Woody", "Aquatic Fruity", "Rich Oriental Oud"],
      unit: null,
      is_required: true,
    },
    {
      id: "attr-edp-origin",
      category_id: "cat-edp",
      key: "origin_country",
      label: "Country of Origin",
      data_type: "select",
      options: ["UAE", "Saudi Arabia", "France", "Oman"],
      unit: null,
      is_required: false,
    },
    {
      id: "attr-edp-gender",
      category_id: "cat-edp",
      key: "gender_profile",
      label: "Gender Profile",
      data_type: "select",
      options: ["Unisex", "Masculine", "Feminine"],
      unit: null,
      is_required: false,
    },
    {
      id: "attr-ext-vol",
      category_id: "cat-extrait",
      key: "volume_ml",
      label: "Bottle Volume",
      data_type: "number",
      unit: "ml",
      is_required: true,
    },
    {
      id: "attr-ext-oil",
      category_id: "cat-extrait",
      key: "oil_concentration_pct",
      label: "Oil Concentration",
      data_type: "number",
      unit: "%",
      is_required: true,
    },
    {
      id: "attr-ext-fam",
      category_id: "cat-extrait",
      key: "fragrance_family",
      label: "Accord Family",
      data_type: "select",
      options: ["Amber Floral", "Fruity Musk Amber", "Imperial Oud", "Saffron Leather"],
      unit: null,
      is_required: false,
    },
    {
      id: "attr-attar-vol",
      category_id: "cat-attar",
      key: "tola_ml",
      label: "Tola Volume",
      data_type: "number",
      unit: "ml",
      is_required: true,
    },
    {
      id: "attr-attar-pure",
      category_id: "cat-attar",
      key: "alcohol_free",
      label: "100% Alcohol-Free",
      data_type: "boolean",
      unit: null,
      is_required: true,
    },
    {
      id: "attr-attar-age",
      category_id: "cat-attar",
      key: "aging_years",
      label: "Maturation Age",
      data_type: "number",
      unit: "yrs",
      is_required: false,
    },
    {
      id: "attr-bkh-wt",
      category_id: "cat-bakhoor",
      key: "net_weight_g",
      label: "Net Weight",
      data_type: "number",
      unit: "g",
      is_required: true,
    },
    {
      id: "attr-bkh-wood",
      category_id: "cat-bakhoor",
      key: "wood_grade",
      label: "Oud Wood Grade",
      data_type: "select",
      options: "Super King, Double Super, Royal Chips".split(", "),
      unit: null,
      is_required: false,
    },
    {
      id: "attr-gift-pcs",
      category_id: "cat-gift",
      key: "pieces_count",
      label: "Vials in Box",
      data_type: "number",
      unit: "pcs",
      is_required: true,
    },
  ],
  brandProducts: [
    { brandId: "br-lattafa", sku: "AUR-KHM-100", name: "Lattafa Khamrah EDP 100ml", sellingPrice: 4500, marginPct: 50 },
    { brandId: "br-lattafa", sku: "AUR-BAO-100", name: "Bade'e Al Oud (Oud for Glory) 100ml", sellingPrice: 4200, marginPct: 50 },
    { brandId: "br-armaf", sku: "AUR-CDNIM-105", name: "Armaf Club de Nuit Intense Man 105ml", sellingPrice: 4800, marginPct: 50 },
    { brandId: "br-rasasi", sku: "AUR-HAW-100", name: "Rasasi Hawas for Men EDP 100ml", sellingPrice: 6000, marginPct: 48 },
    { brandId: "br-haramain", sku: "AUR-AOG-60", name: "Al Haramain Amber Oud Gold 60ml", sellingPrice: 6200, marginPct: 48 },
    { brandId: "br-mfk", sku: "AUR-BR540-70", name: "MFK Baccarat Rouge 540 Extrait 70ml", sellingPrice: 49500, marginPct: 30 },
    { brandId: "br-aurora", sku: "AUR-DAH-12", name: "Cambodian Dehn Al Oud Pure Oil 12ml", sellingPrice: 9500, marginPct: 45 },
    { brandId: "br-aurora", sku: "AUR-BKH-40", name: "Riyadh Royal Bakhoor Chips 40g", sellingPrice: 2400, marginPct: 52 },
    { brandId: "br-aurora", sku: "AUR-DSC-5X10", name: "Aurora Winter Discovery Set (5×10ml)", sellingPrice: 4400, marginPct: 56 },
  ],
};
