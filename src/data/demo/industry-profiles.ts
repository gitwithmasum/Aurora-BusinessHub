import type { IndustryProfileKey } from "@/context/WorkspaceContext";
import {
  SAMPLE_ANALYTICS_PAYLOAD,
  type AnalyticsPayload,
} from "./analytics-sample";
import {
  ATTRIBUTE_QUICK_PRESETS as PERFUME_ATTRIBUTE_PRESETS,
  SAMPLE_CATEGORIES_BRANDS as PERFUME_CATEGORIES_BRANDS,
  type CategoriesBrandsSamplePayload,
} from "./categories-brands-sample";
import {
  SAMPLE_INVENTORY_DATA as PERFUME_INVENTORY_DATA,
  type InventorySamplePayload,
} from "./inventory-sample";
import {
  SAMPLE_PRODUCTS_DATA as PERFUME_PRODUCTS_DATA,
  type ProductsSamplePayload,
} from "./products-sample";

export interface AttributePresetDef {
  key: string;
  label: string;
  dataType: "text" | "number" | "select" | "boolean" | "date";
  unit: string;
  options: string;
  required: boolean;
}

const UNIVERSAL_ATTRIBUTE_PRESETS: AttributePresetDef[] = [
  {
    key: "variant_size",
    label: "Size / Capacity",
    dataType: "text",
    unit: "",
    options: "",
    required: true,
  },
  {
    key: "color_finish",
    label: "Color / Finish",
    dataType: "select",
    unit: "",
    options: "Obsidian Black, Silver, Ivory, Navy, Warm Sand",
    required: false,
  },
  {
    key: "warranty_months",
    label: "Warranty",
    dataType: "number",
    unit: "months",
    options: "",
    required: false,
  },
  {
    key: "net_weight_g",
    label: "Net Weight",
    dataType: "number",
    unit: "g",
    options: "",
    required: false,
  },
  {
    key: "origin_country",
    label: "Country of Origin",
    dataType: "select",
    unit: "",
    options: "Bangladesh, Japan, Germany, USA, South Korea",
    required: false,
  },
];

const ELECTRONICS_ATTRIBUTE_PRESETS: AttributePresetDef[] = [
  {
    key: "model_code",
    label: "Model Number",
    dataType: "text",
    unit: "",
    options: "",
    required: true,
  },
  {
    key: "warranty_months",
    label: "Warranty Period",
    dataType: "number",
    unit: "months",
    options: "",
    required: true,
  },
  {
    key: "connectivity",
    label: "Connectivity",
    dataType: "select",
    unit: "",
    options: "USB-C, Bluetooth 5.3, Wi-Fi 6E, MagSafe, Wired",
    required: false,
  },
  {
    key: "power_watts",
    label: "Power Output",
    dataType: "number",
    unit: "W",
    options: "",
    required: false,
  },
  {
    key: "official_seal",
    label: "Official Warranty Seal",
    dataType: "boolean",
    unit: "",
    options: "",
    required: false,
  },
];

const FASHION_ATTRIBUTE_PRESETS: AttributePresetDef[] = [
  {
    key: "apparel_size",
    label: "Size",
    dataType: "select",
    unit: "",
    options: "XS, S, M, L, XL, XXL",
    required: true,
  },
  {
    key: "fabric_material",
    label: "Material / Fabric",
    dataType: "select",
    unit: "",
    options: "100% Organic Cotton, Belgian Linen, Merino Wool, Full-Grain Leather",
    required: true,
  },
  {
    key: "season_drop",
    label: "Season Drop",
    dataType: "select",
    unit: "",
    options: "Spring / Summer, Autumn / Winter, Core Essential, Limited Capsule",
    required: false,
  },
  {
    key: "colorway",
    label: "Colorway",
    dataType: "text",
    unit: "",
    options: "",
    required: false,
  },
  {
    key: "machine_washable",
    label: "Machine Washable",
    dataType: "boolean",
    unit: "",
    options: "",
    required: false,
  },
];

const UNIVERSAL_INVENTORY: InventorySamplePayload = {
  warehouses: [
    {
      id: "wh-central",
      name: "Central Flagship Store",
      code: "WH-MAIN-01",
      address: "Gulshan Avenue, Dhaka",
      capacity: 500,
    },
    {
      id: "wh-fulfillment",
      name: "North Fulfillment Hub",
      code: "WH-HUB-02",
      address: "Uttara Logistics Park",
      capacity: 750,
    },
    {
      id: "wh-regional",
      name: "Port City Depot",
      code: "WH-CTG-03",
      address: "Agrabad Commercial Area",
      capacity: 300,
    },
  ],
  products: [
    {
      id: "u-prod-1",
      sku: "COM-AUD-01",
      name: "AeroPulse ANC Wireless Headphones",
      min_stock: 20,
      purchase_cost: 6800,
      selling_price: 12900,
      unit: "unit",
    },
    {
      id: "u-prod-2",
      sku: "COM-KEY-75",
      name: "Keystone K75 Aluminum Mechanical Keyboard",
      min_stock: 15,
      purchase_cost: 5400,
      selling_price: 9800,
      unit: "unit",
    },
    {
      id: "u-prod-3",
      sku: "COM-BAG-24",
      name: "Nomad Full-Grain Leather Weekender Bag",
      min_stock: 12,
      purchase_cost: 7200,
      selling_price: 14500,
      unit: "pcs",
    },
    {
      id: "u-prod-4",
      sku: "COM-APP-04",
      name: "Nordic Tailored Linen Overshirt",
      min_stock: 25,
      purchase_cost: 1650,
      selling_price: 3600,
      unit: "pcs",
    },
    {
      id: "u-prod-5",
      sku: "COM-HOM-12",
      name: "Ember Smart Temperature Ceramic Mug",
      min_stock: 18,
      purchase_cost: 2900,
      selling_price: 5500,
      unit: "unit",
    },
    {
      id: "u-prod-6",
      sku: "COM-WEL-08",
      name: "Kyoto Ceremonial Organic Matcha Tin 100g",
      min_stock: 20,
      purchase_cost: 1250,
      selling_price: 2650,
      unit: "tin",
    },
    {
      id: "u-prod-7",
      sku: "COM-PWR-100",
      name: "VoltCore 100W GaN 4-Port Fast Charger",
      min_stock: 30,
      purchase_cost: 2100,
      selling_price: 4200,
      unit: "unit",
    },
    {
      id: "u-prod-8",
      sku: "COM-SKN-50",
      name: "Botanica Hydrating Barrier Serum 50ml",
      min_stock: 16,
      purchase_cost: 1400,
      selling_price: 3100,
      unit: "bottle",
    },
  ],
  inventory: [
    {
      id: "u-inv-1",
      product_id: "u-prod-1",
      warehouse_id: "wh-central",
      batch_number: "LOT-2611-A",
      quantity_on_hand: 12,
      unit_landed_cost: 6850,
      expiry_date: null,
    },
    {
      id: "u-inv-2",
      product_id: "u-prod-1",
      warehouse_id: "wh-fulfillment",
      batch_number: "LOT-2610-B",
      quantity_on_hand: 64,
      unit_landed_cost: 6800,
      expiry_date: null,
    },
    {
      id: "u-inv-3",
      product_id: "u-prod-2",
      warehouse_id: "wh-central",
      batch_number: "LOT-2611-K",
      quantity_on_hand: 34,
      unit_landed_cost: 5420,
      expiry_date: null,
    },
    {
      id: "u-inv-4",
      product_id: "u-prod-3",
      warehouse_id: "wh-central",
      batch_number: "LOT-2609-L",
      quantity_on_hand: 7,
      unit_landed_cost: 7250,
      expiry_date: null,
    },
    {
      id: "u-inv-5",
      product_id: "u-prod-4",
      warehouse_id: "wh-fulfillment",
      batch_number: "LOT-SS26-04",
      quantity_on_hand: 92,
      unit_landed_cost: 1680,
      expiry_date: null,
    },
    {
      id: "u-inv-6",
      product_id: "u-prod-5",
      warehouse_id: "wh-regional",
      batch_number: "LOT-2610-H",
      quantity_on_hand: 41,
      unit_landed_cost: 2940,
      expiry_date: null,
    },
    {
      id: "u-inv-7",
      product_id: "u-prod-6",
      warehouse_id: "wh-central",
      batch_number: "LOT-JP-2602",
      quantity_on_hand: 28,
      unit_landed_cost: 1280,
      expiry_date: "2027-01-25",
    },
    {
      id: "u-inv-8",
      product_id: "u-prod-7",
      warehouse_id: "wh-fulfillment",
      batch_number: "LOT-2611-P",
      quantity_on_hand: 118,
      unit_landed_cost: 2120,
      expiry_date: null,
    },
    {
      id: "u-inv-9",
      product_id: "u-prod-8",
      warehouse_id: "wh-regional",
      batch_number: "LOT-KR-2601",
      quantity_on_hand: 0,
      unit_landed_cost: 1430,
      expiry_date: "2027-02-18",
    },
  ],
  movements: [
    {
      id: "u-mov-1",
      product_id: "u-prod-7",
      warehouse_id: "wh-fulfillment",
      batch_number: "LOT-2611-P",
      movement_type: "stock_in",
      quantity_delta: 60,
      quantity_after: 118,
      notes: "Supplier PO #412 received & quality checked",
      created_at: "2026-12-01T14:25:00Z",
    },
    {
      id: "u-mov-2",
      product_id: "u-prod-1",
      warehouse_id: "wh-central",
      batch_number: "LOT-2611-A",
      movement_type: "stock_out",
      quantity_delta: -8,
      quantity_after: 12,
      notes: "Flagship store & e-commerce weekend sales",
      created_at: "2026-12-01T11:40:00Z",
    },
    {
      id: "u-mov-3",
      product_id: "u-prod-4",
      warehouse_id: "wh-fulfillment",
      batch_number: "LOT-SS26-04",
      movement_type: "transfer_out",
      quantity_delta: -18,
      quantity_after: 92,
      notes: "Dispatched replenishment batch to Central Flagship Store",
      created_at: "2026-11-30T17:10:00Z",
    },
    {
      id: "u-mov-4",
      product_id: "u-prod-2",
      warehouse_id: "wh-central",
      batch_number: "LOT-2611-K",
      movement_type: "stock_in",
      quantity_delta: 15,
      quantity_after: 34,
      notes: "Direct vendor consignment cleared & barcoded",
      created_at: "2026-11-29T15:05:00Z",
    },
    {
      id: "u-mov-5",
      product_id: "u-prod-8",
      warehouse_id: "wh-regional",
      batch_number: "LOT-KR-2601",
      movement_type: "stock_out",
      quantity_delta: -9,
      quantity_after: 0,
      notes: "Wholesale partner fulfillment — reorder alert active",
      created_at: "2026-11-28T19:30:00Z",
    },
  ],
};

const UNIVERSAL_PRODUCTS: ProductsSamplePayload = {
  categories: [
    { id: "ucat-elec", slug: "electronics", name: "Electronics & Audio" },
    { id: "ucat-apparel", slug: "fashion-apparel", name: "Apparel & Accessories" },
    { id: "ucat-home", slug: "home-lifestyle", name: "Home & Lifestyle" },
    { id: "ucat-wellness", slug: "wellness-care", name: "Wellness & Pantry" },
  ],
  brands: [
    { id: "ubr-aero", name: "AeroPulse Tech" },
    { id: "ubr-keystone", name: "Keystone Labs" },
    { id: "ubr-nomad", name: "Nomad Atelier" },
    { id: "ubr-nordic", name: "Nordic Loom" },
    { id: "ubr-volt", name: "VoltCore" },
    { id: "ubr-botanica", name: "Botanica Seoul" },
  ],
  suppliers: [
    { id: "usup-1", name: "Pacific Tech Distributors", supplier_code: "SUP-TEC-01" },
    { id: "usup-2", name: "Dhaka Export Textile Mill", supplier_code: "SUP-TEX-02" },
    { id: "usup-3", name: "Osaka Artisan Supply Co.", supplier_code: "SUP-OSK-03" },
    { id: "usup-4", name: "Seoul DermLab Export", supplier_code: "SUP-SEL-04" },
  ],
  attributes: [
    {
      id: "uattr-war",
      category_id: "ucat-elec",
      key: "warranty_months",
      label: "Warranty",
      data_type: "number",
      options: [],
      unit: "mo",
      is_required: true,
    },
    {
      id: "uattr-conn",
      category_id: "ucat-elec",
      key: "connectivity",
      label: "Connectivity",
      data_type: "select",
      options: ["Bluetooth 5.3", "USB-C Wired", "Tri-Mode Wireless", "GaN PD 3.1"],
      unit: null,
      is_required: false,
    },
    {
      id: "uattr-mat",
      category_id: "ucat-apparel",
      key: "material",
      label: "Material",
      data_type: "select",
      options: ["Belgian Linen", "Full-Grain Leather", "Organic Cotton", "Merino Wool"],
      unit: null,
      is_required: true,
    },
    {
      id: "uattr-size",
      category_id: "ucat-apparel",
      key: "size_range",
      label: "Size",
      data_type: "text",
      options: [],
      unit: null,
      is_required: false,
    },
    {
      id: "uattr-cap",
      category_id: "ucat-home",
      key: "capacity_ml",
      label: "Capacity",
      data_type: "number",
      options: [],
      unit: "ml",
      is_required: false,
    },
    {
      id: "uattr-wt",
      category_id: "ucat-wellness",
      key: "net_weight",
      label: "Net Content",
      data_type: "text",
      options: [],
      unit: null,
      is_required: true,
    },
  ],
  products: [
    {
      id: "u-prod-1",
      sku: "COM-AUD-01",
      barcode: "8809123400101",
      name: "AeroPulse ANC Wireless Headphones",
      category_id: "ucat-elec",
      brand_id: "ubr-aero",
      default_supplier_id: "usup-1",
      supplier_invoice_ref: "PO-2026-411",
      image_path: null,
      description: "Hybrid active noise-cancelling over-ear studio headphones with 48-hour battery life.",
      unit: "unit",
      purchase_cost: 6800,
      selling_price: 12900,
      min_stock: 20,
      status: "active",
      notes: "Flagship electronics bestseller across showroom & online store.",
    },
    {
      id: "u-prod-2",
      sku: "COM-KEY-75",
      barcode: "8809123400202",
      name: "Keystone K75 Aluminum Mechanical Keyboard",
      category_id: "ucat-elec",
      brand_id: "ubr-keystone",
      default_supplier_id: "usup-1",
      supplier_invoice_ref: "PO-2026-412",
      image_path: null,
      description: "CNC-machined 75% hot-swappable gasket mount mechanical keyboard with macOS & Windows layout.",
      unit: "unit",
      purchase_cost: 5400,
      selling_price: 9800,
      min_stock: 15,
      status: "active",
      notes: "Popular among developers and studio creatives.",
    },
    {
      id: "u-prod-3",
      sku: "COM-BAG-24",
      barcode: "8809123400303",
      name: "Nomad Full-Grain Leather Weekender Bag",
      category_id: "ucat-apparel",
      brand_id: "ubr-nomad",
      default_supplier_id: "usup-2",
      supplier_invoice_ref: "PO-2026-398",
      image_path: null,
      description: "Hand-stitched cabin-sized weekender duffle with padded 16-inch laptop compartment.",
      unit: "pcs",
      purchase_cost: 7200,
      selling_price: 14500,
      min_stock: 12,
      status: "active",
      notes: "High-margin corporate & travel gifting SKU.",
    },
    {
      id: "u-prod-4",
      sku: "COM-APP-04",
      barcode: "8809123400404",
      name: "Nordic Tailored Linen Overshirt",
      category_id: "ucat-apparel",
      brand_id: "ubr-nordic",
      default_supplier_id: "usup-2",
      supplier_invoice_ref: "PO-2026-405",
      image_path: null,
      description: "Breathable 100% European flax linen overshirt with minimalist concealed placket.",
      unit: "pcs",
      purchase_cost: 1650,
      selling_price: 3600,
      min_stock: 25,
      status: "active",
      notes: "Core apparel bestseller with 54% gross margin.",
    },
    {
      id: "u-prod-5",
      sku: "COM-HOM-12",
      barcode: "8809123400505",
      name: "Ember Smart Temperature Ceramic Mug",
      category_id: "ucat-home",
      brand_id: "ubr-volt",
      default_supplier_id: "usup-1",
      supplier_invoice_ref: "PO-2026-409",
      image_path: null,
      description: "App-controlled smart desk mug keeping coffee or tea at exact preferred temperature.",
      unit: "unit",
      purchase_cost: 2900,
      selling_price: 5500,
      min_stock: 18,
      status: "active",
      notes: "Strong seasonal & holiday demand.",
    },
    {
      id: "u-prod-6",
      sku: "COM-WEL-08",
      barcode: "8809123400606",
      name: "Kyoto Ceremonial Organic Matcha Tin 100g",
      category_id: "ucat-wellness",
      brand_id: "ubr-botanica",
      default_supplier_id: "usup-3",
      supplier_invoice_ref: "PO-2026-390",
      image_path: null,
      description: "First-harvest stone-ground ceremonial grade green tea sealed in UV-protective tin.",
      unit: "tin",
      purchase_cost: 1250,
      selling_price: 2650,
      min_stock: 20,
      status: "active",
      notes: "High repeat monthly subscription cadence.",
    },
    {
      id: "u-prod-7",
      sku: "COM-PWR-100",
      barcode: "8809123400707",
      name: "VoltCore 100W GaN 4-Port Fast Charger",
      category_id: "ucat-elec",
      brand_id: "ubr-volt",
      default_supplier_id: "usup-1",
      supplier_invoice_ref: "PO-2026-412",
      image_path: null,
      description: "Ultra-compact Gallium Nitride 100W power adapter powering laptops, tablets, and phones simultaneously.",
      unit: "unit",
      purchase_cost: 2100,
      selling_price: 4200,
      min_stock: 30,
      status: "active",
      notes: "Highest velocity electronics accessory.",
    },
    {
      id: "u-prod-8",
      sku: "COM-SKN-50",
      barcode: "8809123400808",
      name: "Botanica Hydrating Barrier Serum 50ml",
      category_id: "ucat-wellness",
      brand_id: "ubr-botanica",
      default_supplier_id: "usup-4",
      supplier_invoice_ref: "PO-2026-402",
      image_path: null,
      description: "Dermatologist-tested ceramide & hyaluronic acid daily repair serum for sensitive skin.",
      unit: "bottle",
      purchase_cost: 1400,
      selling_price: 3100,
      min_stock: 16,
      status: "draft",
      notes: "Awaiting fresh restock shipment.",
    },
  ],
  attributeValues: [
    { product_id: "u-prod-1", attribute_id: "uattr-war", value_text: null, value_number: 18, value_boolean: null },
    { product_id: "u-prod-1", attribute_id: "uattr-conn", value_text: "Bluetooth 5.3", value_number: null, value_boolean: null },
    { product_id: "u-prod-2", attribute_id: "uattr-war", value_text: null, value_number: 12, value_boolean: null },
    { product_id: "u-prod-2", attribute_id: "uattr-conn", value_text: "Tri-Mode Wireless", value_number: null, value_boolean: null },
    { product_id: "u-prod-3", attribute_id: "uattr-mat", value_text: "Full-Grain Leather", value_number: null, value_boolean: null },
    { product_id: "u-prod-3", attribute_id: "uattr-size", value_text: "42L Cabin", value_number: null, value_boolean: null },
    { product_id: "u-prod-4", attribute_id: "uattr-mat", value_text: "Belgian Linen", value_number: null, value_boolean: null },
    { product_id: "u-prod-4", attribute_id: "uattr-size", value_text: "S – XXL", value_number: null, value_boolean: null },
    { product_id: "u-prod-5", attribute_id: "uattr-cap", value_text: null, value_number: 350, value_boolean: null },
    { product_id: "u-prod-6", attribute_id: "uattr-wt", value_text: "100g Tin", value_number: null, value_boolean: null },
    { product_id: "u-prod-7", attribute_id: "uattr-war", value_text: null, value_number: 24, value_boolean: null },
    { product_id: "u-prod-7", attribute_id: "uattr-conn", value_text: "GaN PD 3.1", value_number: null, value_boolean: null },
    { product_id: "u-prod-8", attribute_id: "uattr-wt", value_text: "50ml Dropper", value_number: null, value_boolean: null },
  ],
};

const UNIVERSAL_CATEGORIES_BRANDS: CategoriesBrandsSamplePayload = {
  brands: [
    {
      id: "ubr-aero",
      name: "AeroPulse Tech",
      country_of_origin: "Japan",
      description: "Precision personal audio and noise-cancelling studio hardware built for modern professionals.",
      logo_path: null,
      skuCount: 14,
      avgMarginPct: 47,
    },
    {
      id: "ubr-keystone",
      name: "Keystone Labs",
      country_of_origin: "Taiwan",
      description: "Minimalist aluminum desk peripherals, hot-swappable keyboards, and ergonomic accessories.",
      logo_path: null,
      skuCount: 11,
      avgMarginPct: 45,
    },
    {
      id: "ubr-nomad",
      name: "Nomad Atelier",
      country_of_origin: "Bangladesh",
      description: "Export-grade leather travel goods, structured backpacks, and everyday carry essentials.",
      logo_path: null,
      skuCount: 16,
      avgMarginPct: 50,
    },
    {
      id: "ubr-nordic",
      name: "Nordic Loom",
      country_of_origin: "Bangladesh",
      description: "Contemporary sustainable apparel crafted from European flax linen and combed organic cotton.",
      logo_path: null,
      skuCount: 22,
      avgMarginPct: 54,
    },
    {
      id: "ubr-volt",
      name: "VoltCore",
      country_of_origin: "Germany",
      description: "High-efficiency GaN chargers, smart desktop hardware, and universal travel power kits.",
      logo_path: null,
      skuCount: 19,
      avgMarginPct: 49,
    },
    {
      id: "ubr-botanica",
      name: "Botanica Seoul",
      country_of_origin: "South Korea",
      description: "Clean-formulation skincare serums and ceremonial wellness pantry staples.",
      logo_path: null,
      skuCount: 12,
      avgMarginPct: 53,
    },
  ],
  categories: [
    {
      id: "ucat-elec",
      slug: "electronics-audio",
      name: "Electronics & Audio",
      description: "Warranty-tracked consumer electronics, audio hardware, and power accessories.",
      is_system_preset: true,
    },
    {
      id: "ucat-apparel",
      slug: "apparel-accessories",
      name: "Apparel & Accessories",
      description: "Seasonal clothing collections, bags, footwear, and size/fabric-tracked retail goods.",
      is_system_preset: true,
    },
    {
      id: "ucat-home",
      slug: "home-lifestyle",
      name: "Home & Lifestyle",
      description: "Smart drinkware, minimalist workspace objects, and curated interior essentials.",
      is_system_preset: true,
    },
    {
      id: "ucat-wellness",
      slug: "wellness-pantry",
      name: "Wellness & Pantry",
      description: "Batch-and-expiry tracked skincare, specialty beverages, and organic consumables.",
      is_system_preset: false,
    },
  ],
  attributes: [
    {
      id: "uattr-war",
      category_id: "ucat-elec",
      key: "warranty_months",
      label: "Warranty Period",
      data_type: "number",
      unit: "months",
      is_required: true,
    },
    {
      id: "uattr-conn",
      category_id: "ucat-elec",
      key: "connectivity",
      label: "Connectivity",
      data_type: "select",
      options: ["Bluetooth 5.3", "USB-C Wired", "Tri-Mode Wireless", "GaN PD 3.1"],
      unit: null,
      is_required: false,
    },
    {
      id: "uattr-serial",
      category_id: "ucat-elec",
      key: "serial_tracked",
      label: "Serial / IMEI Tracked",
      data_type: "boolean",
      unit: null,
      is_required: false,
    },
    {
      id: "uattr-mat",
      category_id: "ucat-apparel",
      key: "material",
      label: "Primary Material",
      data_type: "select",
      options: ["Belgian Linen", "Full-Grain Leather", "Organic Cotton", "Merino Wool"],
      unit: null,
      is_required: true,
    },
    {
      id: "uattr-size",
      category_id: "ucat-apparel",
      key: "size_range",
      label: "Size Specification",
      data_type: "text",
      unit: null,
      is_required: true,
    },
    {
      id: "uattr-cap",
      category_id: "ucat-home",
      key: "capacity_ml",
      label: "Capacity",
      data_type: "number",
      unit: "ml",
      is_required: false,
    },
    {
      id: "uattr-finish",
      category_id: "ucat-home",
      key: "color_finish",
      label: "Finish",
      data_type: "select",
      options: ["Matte Black", "Brushed Aluminum", "Warm Ceramic", "Walnut"],
      unit: null,
      is_required: false,
    },
    {
      id: "uattr-wt",
      category_id: "ucat-wellness",
      key: "net_content",
      label: "Net Weight / Volume",
      data_type: "text",
      unit: null,
      is_required: true,
    },
    {
      id: "uattr-shelf",
      category_id: "ucat-wellness",
      key: "shelf_life_months",
      label: "Shelf Life",
      data_type: "number",
      unit: "months",
      is_required: true,
    },
  ],
  brandProducts: [
    { brandId: "ubr-aero", sku: "COM-AUD-01", name: "AeroPulse ANC Wireless Headphones", sellingPrice: 12900, marginPct: 47 },
    { brandId: "ubr-keystone", sku: "COM-KEY-75", name: "Keystone K75 Aluminum Mechanical Keyboard", sellingPrice: 9800, marginPct: 45 },
    { brandId: "ubr-nomad", sku: "COM-BAG-24", name: "Nomad Full-Grain Leather Weekender Bag", sellingPrice: 14500, marginPct: 50 },
    { brandId: "ubr-nordic", sku: "COM-APP-04", name: "Nordic Tailored Linen Overshirt", sellingPrice: 3600, marginPct: 54 },
    { brandId: "ubr-volt", sku: "COM-PWR-100", name: "VoltCore 100W GaN 4-Port Fast Charger", sellingPrice: 4200, marginPct: 50 },
    { brandId: "ubr-volt", sku: "COM-HOM-12", name: "Ember Smart Temperature Ceramic Mug", sellingPrice: 5500, marginPct: 47 },
    { brandId: "ubr-botanica", sku: "COM-WEL-08", name: "Kyoto Ceremonial Organic Matcha Tin 100g", sellingPrice: 2650, marginPct: 53 },
    { brandId: "ubr-botanica", sku: "COM-SKN-50", name: "Botanica Hydrating Barrier Serum 50ml", sellingPrice: 3100, marginPct: 55 },
  ],
};

const UNIVERSAL_ANALYTICS: AnalyticsPayload = {
  ...SAMPLE_ANALYTICS_PAYLOAD,
  analytics: {
    ...SAMPLE_ANALYTICS_PAYLOAD.analytics,
    expenseAnalysis: [
      { name: "Logistics & Freight", value: 165000 },
      { name: "Digital Marketing & Ads", value: 125000 },
      { name: "Storefront & Warehouse Rent", value: 85000 },
      { name: "Team Payroll & Incentives", value: 55000 },
      { name: "Packaging & Last-Mile Delivery", value: 35000 },
    ],
    supplierPerformance: [
      {
        id: "usup-1",
        name: "Pacific Tech Distributors",
        leadTimeDays: 7,
        rating: 4.9,
        verificationStatus: "verified",
        purchaseReceipts: 34,
        totalSpend: 2450000,
      },
      {
        id: "usup-2",
        name: "Dhaka Export Textile Mill",
        leadTimeDays: 5,
        rating: 4.8,
        verificationStatus: "verified",
        purchaseReceipts: 28,
        totalSpend: 1980000,
      },
      {
        id: "usup-3",
        name: "Osaka Artisan Supply Co.",
        leadTimeDays: 10,
        rating: 4.9,
        verificationStatus: "verified",
        purchaseReceipts: 19,
        totalSpend: 1420000,
      },
      {
        id: "usup-4",
        name: "Seoul DermLab Export",
        leadTimeDays: 9,
        rating: 4.7,
        verificationStatus: "verified",
        purchaseReceipts: 12,
        totalSpend: 1150000,
      },
    ],
  },
  monthly: {
    ...SAMPLE_ANALYTICS_PAYLOAD.monthly,
    current: {
      ...SAMPLE_ANALYTICS_PAYLOAD.monthly.current,
      bestSellingBrand: "AeroPulse Tech",
      bestSellingProduct: "AeroPulse ANC Wireless Headphones",
    },
  },
  stockAlerts: [
    {
      productId: "u-prod-1",
      sku: "COM-AUD-01",
      name: "AeroPulse ANC Wireless Headphones",
      onHand: 12,
      minStock: 20,
      unitsSoldWindow: 64,
      avgDailyDemand: 2.1,
      suggestedReorderQty: 40,
      conditions: ["fast_moving", "reorder_required", "low_stock"],
      earliestExpiry: null,
    },
    {
      productId: "u-prod-3",
      sku: "COM-BAG-24",
      name: "Nomad Full-Grain Leather Weekender Bag",
      onHand: 7,
      minStock: 12,
      unitsSoldWindow: 38,
      avgDailyDemand: 1.3,
      suggestedReorderQty: 25,
      conditions: ["fast_moving", "low_stock", "reorder_required"],
      earliestExpiry: null,
    },
    {
      productId: "u-prod-7",
      sku: "COM-PWR-100",
      name: "VoltCore 100W GaN 4-Port Fast Charger",
      onHand: 18,
      minStock: 30,
      unitsSoldWindow: 72,
      avgDailyDemand: 2.4,
      suggestedReorderQty: 50,
      conditions: ["fast_moving", "reorder_required"],
      earliestExpiry: null,
    },
    {
      productId: "u-prod-8",
      sku: "COM-SKN-50",
      name: "Botanica Hydrating Barrier Serum 50ml",
      onHand: 0,
      minStock: 16,
      unitsSoldWindow: 41,
      avgDailyDemand: 1.4,
      suggestedReorderQty: 35,
      conditions: ["fast_moving", "low_stock", "reorder_required"],
      earliestExpiry: "2027-02-18",
    },
    {
      productId: "u-prod-old-1",
      sku: "COM-DSK-09",
      name: "Classic Brass Desk Lamp (Season 24)",
      onHand: 22,
      minStock: 5,
      unitsSoldWindow: 1,
      avgDailyDemand: 0.03,
      suggestedReorderQty: 0,
      conditions: ["slow_moving", "overstocked"],
      earliestExpiry: null,
    },
    {
      productId: "u-prod-old-2",
      sku: "COM-TRV-04",
      name: "Canvas Passport Folio (Archive Color)",
      onHand: 29,
      minStock: 6,
      unitsSoldWindow: 2,
      avgDailyDemand: 0.06,
      suggestedReorderQty: 0,
      conditions: ["slow_moving"],
      earliestExpiry: null,
    },
  ],
  perfume: {
    bestSellingPerfumes: [
      {
        productId: "u-prod-1",
        sku: "COM-AUD-01",
        name: "AeroPulse ANC Wireless Headphones",
        brand: "AeroPulse Tech",
        volumeMl: "Studio ANC",
        unitsSold: 64,
        revenue: 825600,
        profit: 390400,
      },
      {
        productId: "u-prod-2",
        sku: "COM-KEY-75",
        name: "Keystone K75 Aluminum Keyboard",
        brand: "Keystone Labs",
        volumeMl: "75% CNC",
        unitsSold: 52,
        revenue: 509600,
        profit: 228800,
      },
      {
        productId: "u-prod-3",
        sku: "COM-BAG-24",
        name: "Nomad Leather Weekender Bag",
        brand: "Nomad Atelier",
        volumeMl: "42L Cabin",
        unitsSold: 38,
        revenue: 551000,
        profit: 277400,
      },
      {
        productId: "u-prod-4",
        sku: "COM-APP-04",
        name: "Nordic Tailored Linen Overshirt",
        brand: "Nordic Loom",
        volumeMl: "S–XXL",
        unitsSold: 86,
        revenue: 309600,
        profit: 167700,
      },
      {
        productId: "u-prod-7",
        sku: "COM-PWR-100",
        name: "VoltCore 100W GaN Fast Charger",
        brand: "VoltCore",
        volumeMl: "100W PD",
        unitsSold: 72,
        revenue: 302400,
        profit: 151200,
      },
    ],
    mostProfitablePerfumes: [
      { name: "AeroPulse ANC Headphones", brand: "AeroPulse Tech", profit: 390400, unitsSold: 64 },
      { name: "Nomad Leather Weekender Bag", brand: "Nomad Atelier", profit: 277400, unitsSold: 38 },
      { name: "Keystone K75 Mechanical Keyboard", brand: "Keystone Labs", profit: 228800, unitsSold: 52 },
      { name: "Nordic Tailored Linen Overshirt", brand: "Nordic Loom", profit: 167700, unitsSold: 86 },
      { name: "VoltCore 100W GaN Charger", brand: "VoltCore", profit: 151200, unitsSold: 72 },
    ],
    highestRevenueProducts: [
      { name: "AeroPulse ANC Headphones", brand: "AeroPulse Tech", revenue: 825600 },
      { name: "Nomad Leather Weekender Bag", brand: "Nomad Atelier", revenue: 551000 },
      { name: "Keystone K75 Keyboard", brand: "Keystone Labs", revenue: 509600 },
      { name: "Nordic Linen Overshirt", brand: "Nordic Loom", revenue: 309600 },
    ],
    repeatPurchaseProducts: [
      { name: "Kyoto Ceremonial Matcha Tin", orderCount: 78, repeatCustomerCount: 54 },
      { name: "VoltCore 100W GaN Charger", orderCount: 72, repeatCustomerCount: 41 },
      { name: "Nordic Linen Overshirt", orderCount: 86, repeatCustomerCount: 49 },
    ],
    bestSellingBrands: [
      { name: "AeroPulse Tech", units: 112, revenue: 980000 },
      { name: "Nomad Atelier", units: 68, revenue: 690000 },
      { name: "Keystone Labs", units: 84, revenue: 615000 },
      { name: "Nordic Loom", units: 145, revenue: 465000 },
      { name: "VoltCore", units: 132, revenue: 420000 },
    ],
    bestSellingVolumes: [
      { name: "Standard Retail Unit", units: 285, revenue: 1540000 },
      { name: "Pro / Studio Edition", units: 120, revenue: 890000 },
      { name: "Gift / Bundle Pack", units: 92, revenue: 415000 },
    ],
    fragranceFamilies: [
      { name: "Electronics & Audio", units: 188, revenue: 1340000 },
      { name: "Apparel & Carry", units: 154, revenue: 860000 },
      { name: "Home & Workspace", units: 118, revenue: 385000 },
      { name: "Wellness & Pantry", units: 182, revenue: 260000 },
    ],
    customerPreferences: {
      topConcentrations: [
        { name: "Electronics & Audio", units: 188 },
        { name: "Wellness & Pantry", units: 182 },
        { name: "Apparel & Carry", units: 154 },
        { name: "Home & Workspace", units: 118 },
      ],
      topChannels: [
        { channel: "Flagship Showroom", units: 230 },
        { channel: "Website E-Commerce", units: 185 },
        { channel: "Social Commerce", units: 142 },
        { channel: "WhatsApp Direct", units: 85 },
      ],
    },
    slowMovingPerfumes: [
      { sku: "COM-DSK-09", name: "Classic Brass Desk Lamp (Season 24)", brand: "VoltCore" },
      { sku: "COM-TRV-04", name: "Canvas Passport Folio (Archive)", brand: "Nomad Atelier" },
    ],
    seasonalTrends: SAMPLE_ANALYTICS_PAYLOAD.perfume.seasonalTrends,
  },
  dimensions: {
    categories: UNIVERSAL_PRODUCTS.categories.map((c) => ({ id: c.id, name: c.name })),
    brands: UNIVERSAL_PRODUCTS.brands.map((b) => ({ id: b.id, name: b.name })),
    products: UNIVERSAL_PRODUCTS.products.slice(0, 5).map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
    })),
    suppliers: UNIVERSAL_PRODUCTS.suppliers.map((s) => ({ id: s.id, name: s.name })),
  },
};

function filterByCategoryIds<T extends { category_id: string }>(
  items: T[],
  ids: string[]
): T[] {
  const set = new Set(ids);
  return items.filter((i) => set.has(i.category_id));
}

export function getInventorySampleForIndustry(
  industry: IndustryProfileKey
): InventorySamplePayload {
  if (industry === "perfume") return PERFUME_INVENTORY_DATA;
  if (industry === "electronics") {
    const prodIds = new Set(["u-prod-1", "u-prod-2", "u-prod-5", "u-prod-7"]);
    return {
      warehouses: UNIVERSAL_INVENTORY.warehouses,
      products: UNIVERSAL_INVENTORY.products.filter((p) => prodIds.has(p.id)),
      inventory: UNIVERSAL_INVENTORY.inventory.filter((i) => prodIds.has(i.product_id)),
      movements: UNIVERSAL_INVENTORY.movements.filter((m) => prodIds.has(m.product_id)),
    };
  }
  if (industry === "fashion") {
    const prodIds = new Set(["u-prod-3", "u-prod-4", "u-prod-8"]);
    return {
      warehouses: UNIVERSAL_INVENTORY.warehouses,
      products: UNIVERSAL_INVENTORY.products.filter((p) => prodIds.has(p.id)),
      inventory: UNIVERSAL_INVENTORY.inventory.filter((i) => prodIds.has(i.product_id)),
      movements: UNIVERSAL_INVENTORY.movements.filter((m) => prodIds.has(m.product_id)),
    };
  }
  return UNIVERSAL_INVENTORY;
}

export function getProductsSampleForIndustry(
  industry: IndustryProfileKey
): ProductsSamplePayload {
  if (industry === "perfume") return PERFUME_PRODUCTS_DATA;
  if (industry === "electronics") {
    const catIds = ["ucat-elec", "ucat-home"];
    const prods = filterByCategoryIds(UNIVERSAL_PRODUCTS.products, catIds);
    const prodIds = new Set(prods.map((p) => p.id));
    return {
      ...UNIVERSAL_PRODUCTS,
      categories: UNIVERSAL_PRODUCTS.categories.filter((c) => catIds.includes(c.id)),
      attributes: filterByCategoryIds(UNIVERSAL_PRODUCTS.attributes, catIds),
      products: prods,
      attributeValues: UNIVERSAL_PRODUCTS.attributeValues.filter((v) =>
        prodIds.has(v.product_id)
      ),
    };
  }
  if (industry === "fashion") {
    const catIds = ["ucat-apparel", "ucat-wellness"];
    const prods = filterByCategoryIds(UNIVERSAL_PRODUCTS.products, catIds);
    const prodIds = new Set(prods.map((p) => p.id));
    return {
      ...UNIVERSAL_PRODUCTS,
      categories: UNIVERSAL_PRODUCTS.categories.filter((c) => catIds.includes(c.id)),
      attributes: filterByCategoryIds(UNIVERSAL_PRODUCTS.attributes, catIds),
      products: prods,
      attributeValues: UNIVERSAL_PRODUCTS.attributeValues.filter((v) =>
        prodIds.has(v.product_id)
      ),
    };
  }
  return UNIVERSAL_PRODUCTS;
}

export function getCategoriesBrandsSampleForIndustry(
  industry: IndustryProfileKey
): CategoriesBrandsSamplePayload & { presets: AttributePresetDef[] } {
  if (industry === "perfume") {
    return { ...PERFUME_CATEGORIES_BRANDS, presets: PERFUME_ATTRIBUTE_PRESETS };
  }
  if (industry === "electronics") {
    const catIds = ["ucat-elec", "ucat-home"];
    const brandIds = new Set(["ubr-aero", "ubr-keystone", "ubr-volt"]);
    return {
      brands: UNIVERSAL_CATEGORIES_BRANDS.brands.filter((b) => brandIds.has(b.id)),
      categories: UNIVERSAL_CATEGORIES_BRANDS.categories.filter((c) =>
        catIds.includes(c.id)
      ),
      attributes: UNIVERSAL_CATEGORIES_BRANDS.attributes.filter((a) =>
        catIds.includes(a.category_id)
      ),
      brandProducts: UNIVERSAL_CATEGORIES_BRANDS.brandProducts.filter((bp) =>
        brandIds.has(bp.brandId)
      ),
      presets: ELECTRONICS_ATTRIBUTE_PRESETS,
    };
  }
  if (industry === "fashion") {
    const catIds = ["ucat-apparel", "ucat-wellness"];
    const brandIds = new Set(["ubr-nomad", "ubr-nordic", "ubr-botanica"]);
    return {
      brands: UNIVERSAL_CATEGORIES_BRANDS.brands.filter((b) => brandIds.has(b.id)),
      categories: UNIVERSAL_CATEGORIES_BRANDS.categories.filter((c) =>
        catIds.includes(c.id)
      ),
      attributes: UNIVERSAL_CATEGORIES_BRANDS.attributes.filter((a) =>
        catIds.includes(a.category_id)
      ),
      brandProducts: UNIVERSAL_CATEGORIES_BRANDS.brandProducts.filter((bp) =>
        brandIds.has(bp.brandId)
      ),
      presets: FASHION_ATTRIBUTE_PRESETS,
    };
  }
  return { ...UNIVERSAL_CATEGORIES_BRANDS, presets: UNIVERSAL_ATTRIBUTE_PRESETS };
}

export function getAnalyticsSampleForIndustry(
  industry: IndustryProfileKey
): AnalyticsPayload {
  if (industry === "perfume") return SAMPLE_ANALYTICS_PAYLOAD;
  return UNIVERSAL_ANALYTICS;
}
