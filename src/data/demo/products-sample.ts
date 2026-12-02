export interface ProductRow {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  category_id: string;
  brand_id: string | null;
  default_supplier_id: string | null;
  supplier_invoice_ref: string;
  image_path: string | null;
  description: string;
  unit: string;
  purchase_cost: number;
  selling_price: number;
  min_stock: number;
  status: "active" | "draft" | "archived";
  notes: string;
}

export interface CategoryRow {
  id: string;
  slug: string;
  name: string;
}

export interface AttributeDef {
  id: string;
  category_id: string;
  key: string;
  label: string;
  data_type: "text" | "number" | "select" | "boolean" | "date";
  options: string[];
  unit: string | null;
  is_required: boolean;
}

export interface BrandRow {
  id: string;
  name: string;
}

export interface SupplierRow {
  id: string;
  name: string;
  supplier_code: string;
}

export interface AttrValueRow {
  product_id: string;
  attribute_id: string;
  value_text: string | null;
  value_number: number | null;
  value_boolean: boolean | null;
}

export interface ProductsSamplePayload {
  products: ProductRow[];
  categories: CategoryRow[];
  attributes: AttributeDef[];
  brands: BrandRow[];
  suppliers: SupplierRow[];
  attributeValues: AttrValueRow[];
}

export const SAMPLE_PRODUCTS_DATA: ProductsSamplePayload = {
  categories: [
    { id: "cat-edp", slug: "edp", name: "Eau de Parfum" },
    { id: "cat-extrait", slug: "extrait", name: "Extrait de Parfum" },
    { id: "cat-attar", slug: "attar-oil", name: "Pure Attar Oil" },
    { id: "cat-bakhoor", slug: "bakhoor", name: "Bakhoor & Incense" },
  ],
  brands: [
    { id: "br-lattafa", name: "Lattafa Perfumes" },
    { id: "br-armaf", name: "Armaf Parfums" },
    { id: "br-rasasi", name: "Rasasi" },
    { id: "br-haramain", name: "Al Haramain" },
    { id: "br-mfk", name: "Maison Francis Kurkdjian" },
    { id: "br-aurora", name: "Aurora Heritage" },
  ],
  suppliers: [
    { id: "sup-dxb", name: "Gulf Fragrance Hub Dubai", supplier_code: "SUP-DXB-01" },
    { id: "sup-shj", name: "Lattafa Perfumes Ind. LLC", supplier_code: "SUP-SHJ-02" },
    { id: "sup-ryd", name: "Al Rasasi Parfums Riyadh", supplier_code: "SUP-RYD-03" },
    { id: "sup-par", name: "Grasse Essences Lab Paris", supplier_code: "SUP-PAR-04" },
  ],
  attributes: [
    {
      id: "attr-vol",
      category_id: "cat-edp",
      key: "volume_ml",
      label: "Volume",
      data_type: "number",
      options: [],
      unit: "ml",
      is_required: true,
    },
    {
      id: "attr-fam",
      category_id: "cat-edp",
      key: "fragrance_family",
      label: "Fragrance Family",
      data_type: "select",
      options: ["Warm Spicy Gourmand", "Fresh Smoky Woody", "Aquatic Fruity", "Rich Oriental Oud", "Amber Floral"],
      unit: null,
      is_required: false,
    },
    {
      id: "attr-origin",
      category_id: "cat-edp",
      key: "origin",
      label: "Origin",
      data_type: "select",
      options: ["UAE", "Saudi Arabia", "France", "Oman"],
      unit: null,
      is_required: false,
    },
    {
      id: "attr-ext-vol",
      category_id: "cat-extrait",
      key: "volume_ml",
      label: "Volume",
      data_type: "number",
      options: [],
      unit: "ml",
      is_required: true,
    },
    {
      id: "attr-ext-fam",
      category_id: "cat-extrait",
      key: "fragrance_family",
      label: "Fragrance Family",
      data_type: "select",
      options: ["Amber Floral", "Fruity Musk Amber", "Imperial Oud", "Leather Saffron"],
      unit: null,
      is_required: false,
    },
    {
      id: "attr-attar-vol",
      category_id: "cat-attar",
      key: "volume_ml",
      label: "Tola Volume",
      data_type: "number",
      options: [],
      unit: "ml",
      is_required: true,
    },
    {
      id: "attr-bakhoor-wt",
      category_id: "cat-bakhoor",
      key: "weight_g",
      label: "Net Weight",
      data_type: "number",
      options: [],
      unit: "g",
      is_required: true,
    },
  ],
  products: [
    {
      id: "prod-khamrah",
      sku: "AUR-KHM-100",
      barcode: "6291108737194",
      name: "Lattafa Khamrah EDP 100ml",
      category_id: "cat-edp",
      brand_id: "br-lattafa",
      default_supplier_id: "sup-shj",
      supplier_invoice_ref: "INV-SHJ-2611",
      image_path: null,
      description: "Warm cinnamon, nutmeg, dates, praline, and roasted tonka bean luxury gourmand EDP.",
      unit: "bottle",
      purchase_cost: 2250,
      selling_price: 4500,
      min_stock: 25,
      status: "active",
      notes: "Flagship bestseller across Banani Showroom & Facebook Live.",
    },
    {
      id: "prod-cdnim",
      sku: "AUR-CDNIM-105",
      barcode: "6294015102314",
      name: "Armaf Club de Nuit Intense Man 105ml",
      category_id: "cat-edp",
      brand_id: "br-armaf",
      default_supplier_id: "sup-dxb",
      supplier_invoice_ref: "INV-DXB-2609",
      image_path: null,
      description: "Iconic smoky birch, crisp lemon, pineapple, and dark musk masculine signature scent.",
      unit: "bottle",
      purchase_cost: 2400,
      selling_price: 4800,
      min_stock: 24,
      status: "active",
      notes: "Consistent high repeat-purchase rate.",
    },
    {
      id: "prod-hawas",
      sku: "AUR-HAW-100",
      barcode: "614514331019",
      name: "Rasasi Hawas for Men EDP 100ml",
      category_id: "cat-edp",
      brand_id: "br-rasasi",
      default_supplier_id: "sup-ryd",
      supplier_invoice_ref: "INV-RYD-2608",
      image_path: null,
      description: "Fresh aquatic bergamot, sweet plum, cinnamon bark, and marine ambergris trail.",
      unit: "bottle",
      purchase_cost: 3100,
      selling_price: 6000,
      min_stock: 20,
      status: "active",
      notes: "Top summer & year-round performer.",
    },
    {
      id: "prod-aog",
      sku: "AUR-AOG-60",
      barcode: "6291100131426",
      name: "Al Haramain Amber Oud Gold 60ml",
      category_id: "cat-extrait",
      brand_id: "br-haramain",
      default_supplier_id: "sup-ryd",
      supplier_invoice_ref: "INV-RYD-2611",
      image_path: null,
      description: "Sweet melon, pineapple, golden amber, and creamy Madagascar vanilla extrait.",
      unit: "bottle",
      purchase_cost: 3200,
      selling_price: 6200,
      min_stock: 18,
      status: "active",
      notes: "Unisex VIP gifting favorite.",
    },
    {
      id: "prod-br540",
      sku: "AUR-BR540-70",
      barcode: "3700559605905",
      name: "MFK Baccarat Rouge 540 Extrait 70ml",
      category_id: "cat-extrait",
      brand_id: "br-mfk",
      default_supplier_id: "sup-par",
      supplier_invoice_ref: "INV-PAR-2605",
      image_path: null,
      description: "Grandiflorum jasmine, saffron, bitter almond, cedarwood, and ambergris extrait.",
      unit: "bottle",
      purchase_cost: 34500,
      selling_price: 49500,
      min_stock: 6,
      status: "active",
      notes: "Ultra-niche collector flagship — air courier insured.",
    },
    {
      id: "prod-oudglory",
      sku: "AUR-BAO-100",
      barcode: "6291107459165",
      name: "Bade'e Al Oud (Oud for Glory) 100ml",
      category_id: "cat-edp",
      brand_id: "br-lattafa",
      default_supplier_id: "sup-shj",
      supplier_invoice_ref: "INV-SHJ-2607",
      image_path: null,
      description: "Rich saffron, lavender, dark agarwood, and patchouli royal oriental composition.",
      unit: "bottle",
      purchase_cost: 2100,
      selling_price: 4200,
      min_stock: 20,
      status: "active",
      notes: "Strong winter evening bestseller.",
    },
    {
      id: "prod-attar",
      sku: "AUR-DAH-12",
      barcode: "6281092441012",
      name: "Cambodian Dehn Al Oud Pure Oil 12ml",
      category_id: "cat-attar",
      brand_id: "br-aurora",
      default_supplier_id: "sup-ryd",
      supplier_invoice_ref: "INV-RYD-2610",
      image_path: null,
      description: "Aged 100% pure artisanal Cambodian agarwood oil in crystal tola applicator.",
      unit: "tola",
      purchase_cost: 5200,
      selling_price: 9500,
      min_stock: 15,
      status: "active",
      notes: "Zero-alcohol pure attar collection.",
    },
    {
      id: "prod-bakhoor",
      sku: "AUR-BKH-40",
      barcode: "6281092449040",
      name: "Riyadh Royal Bakhoor Chips 40g",
      category_id: "cat-bakhoor",
      brand_id: "br-aurora",
      default_supplier_id: "sup-ryd",
      supplier_invoice_ref: "INV-RYD-2501",
      image_path: null,
      description: "Oud wood chips steeped in musk, sandalwood, and Taif rose oil.",
      unit: "jar",
      purchase_cost: 1150,
      selling_price: 2400,
      min_stock: 15,
      status: "active",
      notes: "High-margin showroom add-on.",
    },
    {
      id: "prod-decant-set",
      sku: "AUR-DSC-5X10",
      barcode: "6281092449911",
      name: "Aurora Winter Discovery Set (5×10ml)",
      category_id: "cat-edp",
      brand_id: "br-aurora",
      default_supplier_id: "sup-dxb",
      supplier_invoice_ref: "DRAFT-2612",
      image_path: null,
      description: "Curated miniature atomizer gift box featuring 5 top winter gourmand & oud releases.",
      unit: "box",
      purchase_cost: 1950,
      selling_price: 4400,
      min_stock: 10,
      status: "draft",
      notes: "Preparing luxury magnetic gift box packaging.",
    },
    {
      id: "prod-vintage-ro",
      sku: "AUR-RO-50",
      barcode: "6281092440050",
      name: "Vintage Royal Oud Heritage 50ml",
      category_id: "cat-edp",
      brand_id: "br-aurora",
      default_supplier_id: "sup-ryd",
      supplier_invoice_ref: "INV-RYD-2403",
      image_path: null,
      description: "Limited archival traditional cologne batch — phased out for new 100ml reserve.",
      unit: "bottle",
      purchase_cost: 4100,
      selling_price: 7800,
      min_stock: 10,
      status: "archived",
      notes: "Clearance only.",
    },
  ],
  attributeValues: [
    { product_id: "prod-khamrah", attribute_id: "attr-vol", value_text: null, value_number: 100, value_boolean: null },
    { product_id: "prod-khamrah", attribute_id: "attr-fam", value_text: "Warm Spicy Gourmand", value_number: null, value_boolean: null },
    { product_id: "prod-khamrah", attribute_id: "attr-origin", value_text: "UAE", value_number: null, value_boolean: null },
    { product_id: "prod-cdnim", attribute_id: "attr-vol", value_text: null, value_number: 105, value_boolean: null },
    { product_id: "prod-cdnim", attribute_id: "attr-fam", value_text: "Fresh Smoky Woody", value_number: null, value_boolean: null },
    { product_id: "prod-cdnim", attribute_id: "attr-origin", value_text: "UAE", value_number: null, value_boolean: null },
    { product_id: "prod-hawas", attribute_id: "attr-vol", value_text: null, value_number: 100, value_boolean: null },
    { product_id: "prod-hawas", attribute_id: "attr-fam", value_text: "Aquatic Fruity", value_number: null, value_boolean: null },
    { product_id: "prod-hawas", attribute_id: "attr-origin", value_text: "UAE", value_number: null, value_boolean: null },
    { product_id: "prod-aog", attribute_id: "attr-ext-vol", value_text: null, value_number: 60, value_boolean: null },
    { product_id: "prod-aog", attribute_id: "attr-ext-fam", value_text: "Fruity Musk Amber", value_number: null, value_boolean: null },
    { product_id: "prod-br540", attribute_id: "attr-ext-vol", value_text: null, value_number: 70, value_boolean: null },
    { product_id: "prod-br540", attribute_id: "attr-ext-fam", value_text: "Amber Floral", value_number: null, value_boolean: null },
    { product_id: "prod-oudglory", attribute_id: "attr-vol", value_text: null, value_number: 100, value_boolean: null },
    { product_id: "prod-oudglory", attribute_id: "attr-fam", value_text: "Rich Oriental Oud", value_number: null, value_boolean: null },
    { product_id: "prod-oudglory", attribute_id: "attr-origin", value_text: "UAE", value_number: null, value_boolean: null },
    { product_id: "prod-attar", attribute_id: "attr-attar-vol", value_text: null, value_number: 12, value_boolean: null },
    { product_id: "prod-bakhoor", attribute_id: "attr-bakhoor-wt", value_text: null, value_number: 40, value_boolean: null },
    { product_id: "prod-decant-set", attribute_id: "attr-vol", value_text: null, value_number: 50, value_boolean: null },
    { product_id: "prod-decant-set", attribute_id: "attr-fam", value_text: "Warm Spicy Gourmand", value_number: null, value_boolean: null },
    { product_id: "prod-vintage-ro", attribute_id: "attr-vol", value_text: null, value_number: 50, value_boolean: null },
    { product_id: "prod-vintage-ro", attribute_id: "attr-origin", value_text: "Saudi Arabia", value_number: null, value_boolean: null },
  ],
};
