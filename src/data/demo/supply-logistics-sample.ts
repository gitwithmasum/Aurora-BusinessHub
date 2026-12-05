import type { IndustryProfileKey } from "@/context/WorkspaceContext";
import type { ImportItemInput, ShippingMethod } from "@/lib/finance/calculations";

export interface SampleSupplierRow {
  id: string;
  supplier_code: string;
  name: string;
  country: string;
  city: string;
  address: string;
  contact_person: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  registration_reference: string;
  brands_supplied: string[];
  product_categories: string[];
  moq: number;
  wholesale_price_hint: number | null;
  retail_price_hint: number | null;
  currency: string;
  lead_time_days: number;
  payment_terms: string;
  export_capable: boolean;
  verification_status: "unverified" | "pending_review" | "verified";
  partnership_status: "prospect" | "active" | "paused" | "archived";
  rating: number | null;
  remarks: string;
  is_demo: boolean;
  incoterm?: string;
}

export interface SampleSupplierQuote {
  id: string;
  supplier_id: string;
  product_label: string;
  currency: string;
  wholesale_price: number;
  quoted_at: string;
}

export interface SampleSupplierDoc {
  id: string;
  supplier_id: string;
  title: string;
  document_type: string;
  storage_path: string;
  created_at: string;
}

export interface SamplePoRow {
  id: string;
  supplier_id: string;
  po_number: string;
  status: "draft" | "submitted" | "approved" | "partially_received" | "received" | "cancelled";
  purchase_date: string;
  expected_delivery: string | null;
  currency: string;
  exchange_rate: number;
  shipping_cost: number;
  additional_costs: number;
  total_amount: number;
  payment_terms: string;
  notes: string;
  incoterm?: string;
}

export interface SamplePoItemRow {
  id: string;
  po_id: string;
  product_id: string;
  product_name_snapshot: string;
  sku_snapshot: string;
  quantity_ordered: number;
  quantity_received: number;
  unit_price: number;
}

export interface SampleImportScenario {
  id: string;
  title: string;
  origin_country: string;
  destination_country: string;
  fx_currency: string;
  exchange_rate: number;
  total_landed_cost_bdt: number;
  total_import_cost_bdt: number;
  created_at: string;
  incoterm?: string;
}

export interface SampleTaxConfig {
  id: string;
  name: string;
  hs_code: string;
  product_description: string;
  country_of_origin: string;
  effective_date: string;
  customs_duty_pct: number;
  regulatory_duty_pct: number;
  supplementary_duty_pct: number;
  vat_pct: number;
  advance_tax_pct: number;
  other_tax_pct: number;
  is_verified_by_user: boolean;
}

export interface SampleShipmentRow {
  id: string;
  title: string;
  origin_country: string;
  destination_country: string;
  shipping_method: ShippingMethod;
  carrier_name: string;
  packages_count: number;
  gross_weight_kg: number;
  volumetric_weight_kg: number;
  chargeable_weight_kg: number;
  total_shipping_cost: number;
  cost_per_unit: number;
  unit_count: number;
  estimated_delivery_days: string;
  dg_review_required: boolean;
  dg_carrier_confirmed: boolean;
  incoterm?: string;
  created_at: string;
}

export interface SupplyLogisticsSampleBundle {
  suppliers: SampleSupplierRow[];
  priceHistory: SampleSupplierQuote[];
  documents: SampleSupplierDoc[];
  purchaseOrders: SamplePoRow[];
  poItems: SamplePoItemRow[];
  products: { id: string; sku: string; name: string; purchase_cost: number }[];
  warehouses: { id: string; name: string; code: string }[];
  defaultImportTitle: string;
  defaultOriginCountry: string;
  defaultFxCurrency: string;
  defaultFxRate: number;
  defaultImportItems: ImportItemInput[];
  savedScenarios: SampleImportScenario[];
  taxConfigurations: SampleTaxConfig[];
  defaultShipment: {
    title: string;
    originCountry: string;
    destinationCountry: string;
    carrierName: string;
    shippingMethod: ShippingMethod;
    packagesCount: number;
    grossWeightKg: number;
    lengthCm: number;
    widthCm: number;
    heightCm: number;
    freightRatePerKg: number;
    unitCount: number;
    containsDg: boolean;
  };
  savedShipments: SampleShipmentRow[];
}

export function getSupplyLogisticsSampleForIndustry(
  industry: IndustryProfileKey = "universal"
): SupplyLogisticsSampleBundle {
  if (industry === "electronics") {
    return {
      suppliers: [
        {
          id: "sup-e1",
          supplier_code: "SUP-SZ-401",
          name: "Shenzhen Acoustic Dynamics Ltd.",
          country: "China",
          city: "Shenzhen",
          address: "Nanshan High-Tech Industrial Park, Bldg 14",
          contact_person: "Wei Lin",
          phone: "+86 755 8600 4412",
          whatsapp: "+8613800138001",
          email: "export@szacoustics.demo",
          website: "https://szacoustics.example.com",
          registration_reference: "CN-EXP-91440300",
          brands_supplied: ["AeroPulse", "VoltCore"],
          product_categories: ["Audio & Wearables", "Power & Charging"],
          moq: 50,
          wholesale_price_hint: 58,
          retail_price_hint: 115,
          currency: "USD",
          lead_time_days: 12,
          payment_terms: "30% Deposit / 70% Before Dispatch",
          export_capable: true,
          verification_status: "verified",
          partnership_status: "active",
          rating: 4.9,
          remarks: "ISO-9001 certified OEM with UN38.3 battery compliance packs.",
          is_demo: true,
          incoterm: "FOB",
        },
        {
          id: "sup-e2",
          supplier_code: "SUP-TW-402",
          name: "Taipei Precision Input Corp.",
          country: "Taiwan",
          city: "Taipei",
          address: "Neihu Technology Park, Sec 2",
          contact_person: "Kevin Chen",
          phone: "+886 2 2659 8810",
          whatsapp: "+886912345678",
          email: "b2b@taipeiinput.demo",
          website: "https://taipeiinput.example.com",
          registration_reference: "TW-B2B-2849102",
          brands_supplied: ["Keycraft", "NexDock"],
          product_categories: ["Workstation & Input", "Displays & Docks"],
          moq: 30,
          wholesale_price_hint: 49,
          retail_price_hint: 95,
          currency: "USD",
          lead_time_days: 10,
          payment_terms: "Net 15 (Wire / LC)",
          export_capable: true,
          verification_status: "verified",
          partnership_status: "active",
          rating: 4.8,
          remarks: "CNC aluminum chassis & Thunderbolt controller distributor.",
          is_demo: true,
          incoterm: "CIF",
        },
        {
          id: "sup-e3",
          supplier_code: "SUP-KR-403",
          name: "Seoul Display Optics Co.",
          country: "South Korea",
          city: "Seoul",
          address: "Gasan Digital Complex, Geumcheon-gu",
          contact_person: "Jisoo Park",
          phone: "+82 2 6011 9920",
          whatsapp: "+821055443322",
          email: "global@seouloptics.demo",
          website: "https://seouloptics.example.com",
          registration_reference: "KR-TRD-1198602",
          brands_supplied: ["LumenView"],
          product_categories: ["Displays & Docks"],
          moq: 15,
          wholesale_price_hint: 215,
          retail_price_hint: 330,
          currency: "USD",
          lead_time_days: 14,
          payment_terms: "LC at Sight",
          export_capable: true,
          verification_status: "pending_review",
          partnership_status: "prospect",
          rating: 4.7,
          remarks: "Factory-calibrated 4K IPS panels; awaiting warranty SLA addendum.",
          is_demo: true,
          incoterm: "FOB",
        },
      ],
      priceHistory: [
        { id: "pq-e1", supplier_id: "sup-e1", product_label: "AeroPulse Pro ANC Headphones", currency: "USD", wholesale_price: 58, quoted_at: "2026-12-01" },
        { id: "pq-e2", supplier_id: "sup-e1", product_label: "VoltCore 140W GaN Station", currency: "USD", wholesale_price: 26, quoted_at: "2026-11-24" },
        { id: "pq-e3", supplier_id: "sup-e2", product_label: "Keycraft Mechanical 75% CNC", currency: "USD", wholesale_price: 49, quoted_at: "2026-11-28" },
      ],
      documents: [
        { id: "doc-e1", supplier_id: "sup-e1", title: "UN38.3 Lithium Battery Test Summary", document_type: "compliance", storage_path: "demo/un383.pdf", created_at: "2026-11-10" },
        { id: "doc-e2", supplier_id: "sup-e1", title: "ISO 9001:2015 Quality Certificate", document_type: "license", storage_path: "demo/iso9001.pdf", created_at: "2026-10-15" },
        { id: "doc-e3", supplier_id: "sup-e2", title: "Authorized Regional Distributor Letter", document_type: "authorization", storage_path: "demo/auth.pdf", created_at: "2026-11-02" },
      ],
      products: [
        { id: "p-e1", sku: "AUD-AERO-PRO", name: "AeroPulse Pro ANC Studio Headphones", purchase_cost: 58 },
        { id: "p-e2", sku: "INP-KCR-75P", name: "Keycraft Mechanical 75% CNC Keyboard", purchase_cost: 49 },
        { id: "p-e3", sku: "DSP-LUM-27U", name: "LumenView 27\" 4K Studio Display", purchase_cost: 215 },
        { id: "p-e4", sku: "PWR-VOLT-140", name: "VoltCore 140W GaN Desktop Station", purchase_cost: 26 },
      ],
      warehouses: [
        { id: "wh-e1", name: "Tech Experience Lounge", code: "TEL-01" },
        { id: "wh-e2", name: "ESD Climate Warehouse", code: "ESD-02" },
      ],
      purchaseOrders: [
        {
          id: "po-e1",
          supplier_id: "sup-e1",
          po_number: "PO-2026-8804",
          status: "approved",
          purchase_date: "2026-12-02",
          expected_delivery: "2026-12-14",
          currency: "USD",
          exchange_rate: 120,
          shipping_cost: 420,
          additional_costs: 120,
          total_amount: 4720,
          payment_terms: "30/70 TT",
          notes: "Q4 audio & GaN charger replenishment batch.",
          incoterm: "FOB",
        },
        {
          id: "po-e2",
          supplier_id: "sup-e2",
          po_number: "PO-2026-8803",
          status: "partially_received",
          purchase_date: "2026-11-24",
          expected_delivery: "2026-12-06",
          currency: "USD",
          exchange_rate: 120,
          shipping_cost: 280,
          additional_costs: 60,
          total_amount: 2790,
          payment_terms: "Net 15",
          notes: "First 30 keyboards arrived; 20 units clearing air cargo.",
          incoterm: "CIF",
        },
      ],
      poItems: [
        { id: "poi-e1", po_id: "po-e1", product_id: "p-e1", product_name_snapshot: "AeroPulse Pro ANC Studio Headphones", sku_snapshot: "AUD-AERO-PRO", quantity_ordered: 50, quantity_received: 0, unit_price: 58 },
        { id: "poi-e2", po_id: "po-e1", product_id: "p-e4", product_name_snapshot: "VoltCore 140W GaN Desktop Station", sku_snapshot: "PWR-VOLT-140", quantity_ordered: 50, quantity_received: 0, unit_price: 26 },
        { id: "poi-e3", po_id: "po-e2", product_id: "p-e2", product_name_snapshot: "Keycraft Mechanical 75% CNC Keyboard", sku_snapshot: "INP-KCR-75P", quantity_ordered: 50, quantity_received: 30, unit_price: 49 },
      ],
      defaultImportTitle: "Shenzhen → Dhaka Audio & GaN Consignment",
      defaultOriginCountry: "China",
      defaultFxCurrency: "USD",
      defaultFxRate: 120,
      defaultImportItems: [
        { sku: "AUD-AERO-PRO", productName: "AeroPulse Pro ANC Headphones", brandName: "AeroPulse", quantity: 40, unitPurchasePriceForeign: 58 },
        { sku: "PWR-VOLT-140", productName: "VoltCore 140W GaN Station", brandName: "VoltCore", quantity: 50, unitPurchasePriceForeign: 26 },
      ],
      savedScenarios: [
        { id: "sc-e1", title: "Shenzhen Q4 Audio Air Cargo", origin_country: "China", destination_country: "Bangladesh", fx_currency: "USD", exchange_rate: 120, total_landed_cost_bdt: 512400, total_import_cost_bdt: 78000, created_at: "2026-12-01", incoterm: "FOB" },
        { id: "sc-e2", title: "Taipei Mechanical Keyboard Batch", origin_country: "Taiwan", destination_country: "Bangladesh", fx_currency: "USD", exchange_rate: 120, total_landed_cost_bdt: 348200, total_import_cost_bdt: 54200, created_at: "2026-11-24", incoterm: "CIF" },
      ],
      taxConfigurations: [
        { id: "tx-e1", name: "Wireless Audio Equipment (User Est.)", hs_code: "8518.30", product_description: "Headphones and earphones", country_of_origin: "China", effective_date: "2026-12-01", customs_duty_pct: 25, regulatory_duty_pct: 3, supplementary_duty_pct: 0, vat_pct: 15, advance_tax_pct: 5, other_tax_pct: 0, is_verified_by_user: false },
      ],
      defaultShipment: {
        title: "Shenzhen → Dhaka Tech Air Freight",
        originCountry: "China",
        destinationCountry: "Bangladesh",
        carrierName: "DHL Global Forwarding",
        shippingMethod: "air_freight",
        packagesCount: 4,
        grossWeightKg: 42,
        lengthCm: 52,
        widthCm: 40,
        heightCm: 34,
        freightRatePerKg: 820,
        unitCount: 90,
        containsDg: true,
      },
      savedShipments: [
        { id: "sh-e1", title: "Shenzhen → Dhaka Tech Air Freight", origin_country: "China", destination_country: "Bangladesh", shipping_method: "air_freight", carrier_name: "DHL Global Forwarding", packages_count: 4, gross_weight_kg: 42, volumetric_weight_kg: 47.147, chargeable_weight_kg: 47.147, total_shipping_cost: 46860, cost_per_unit: 520.67, unit_count: 90, estimated_delivery_days: "5–9 days (airport-to-airport)", dg_review_required: true, dg_carrier_confirmed: true, incoterm: "FOB", created_at: "2026-12-02" },
        { id: "sh-e2", title: "Taipei → Dhaka Express Courier", origin_country: "Taiwan", destination_country: "Bangladesh", shipping_method: "courier", carrier_name: "FedEx Priority", packages_count: 2, gross_weight_kg: 19, volumetric_weight_kg: 21.6, chargeable_weight_kg: 21.6, total_shipping_cost: 29400, cost_per_unit: 980, unit_count: 30, estimated_delivery_days: "3–6 business days", dg_review_required: false, dg_carrier_confirmed: true, incoterm: "CIF", created_at: "2026-11-26" },
      ],
    };
  }

  if (industry === "fashion") {
    return {
      suppliers: [
        {
          id: "sup-f1",
          supplier_code: "SUP-IT-501",
          name: "Milano Tessuti & Pelle S.r.l.",
          country: "Italy",
          city: "Milan",
          address: "Via Tortona 31, Zona Design",
          contact_person: "Marco Conti",
          phone: "+39 02 8900 4410",
          whatsapp: "+393481122334",
          email: "export@milanotessuti.demo",
          website: "https://milanotessuti.example.com",
          registration_reference: "IT-VAT-0984122096",
          brands_supplied: ["Loom & Grain", "Kora Footwear"],
          product_categories: ["Bags & Leather", "Footwear"],
          moq: 20,
          wholesale_price_hint: 52,
          retail_price_hint: 110,
          currency: "EUR",
          lead_time_days: 15,
          payment_terms: "40% Deposit / 60% BL",
          export_capable: true,
          verification_status: "verified",
          partnership_status: "active",
          rating: 4.9,
          remarks: "LWG Gold-certified tannery & artisan leather goods workshop.",
          is_demo: true,
          incoterm: "EXW",
        },
        {
          id: "sup-f2",
          supplier_code: "SUP-TR-502",
          name: "Anatolia Fine Looms Textile A.S.",
          country: "Turkey",
          city: "Istanbul",
          address: "Osmanbey Textile Center, Block C",
          contact_person: "Elif Yilmaz",
          phone: "+90 212 248 9912",
          whatsapp: "+905321122334",
          email: "sales@anatolialooms.demo",
          website: "https://anatolialooms.example.com",
          registration_reference: "TR-EXP-4402819",
          brands_supplied: ["Nomad Atelier", "Verge Studio"],
          product_categories: ["Outerwear & Tailoring", "Knitwear & Essentials"],
          moq: 40,
          wholesale_price_hint: 18,
          retail_price_hint: 42,
          currency: "EUR",
          lead_time_days: 11,
          payment_terms: "Net 30",
          export_capable: true,
          verification_status: "verified",
          partnership_status: "active",
          rating: 4.8,
          remarks: "OEKO-TEX certified linen & merino wool apparel production.",
          is_demo: true,
          incoterm: "FOB",
        },
      ],
      priceHistory: [
        { id: "pq-f1", supplier_id: "sup-f1", product_label: "Structured Calfskin Work Tote", currency: "EUR", wholesale_price: 52, quoted_at: "2026-12-01" },
        { id: "pq-f2", supplier_id: "sup-f2", product_label: "Tailored Belgian Linen Overshirt", currency: "EUR", wholesale_price: 18, quoted_at: "2026-11-29" },
      ],
      documents: [
        { id: "doc-f1", supplier_id: "sup-f1", title: "EUR.1 Certificate of Origin Template", document_type: "compliance", storage_path: "demo/eur1.pdf", created_at: "2026-11-12" },
        { id: "doc-f2", supplier_id: "sup-f2", title: "OEKO-TEX Standard 100 Textile Cert", document_type: "license", storage_path: "demo/oeko.pdf", created_at: "2026-10-22" },
      ],
      products: [
        { id: "p-f1", sku: "OUT-NOM-OVR", name: "Tailored Belgian Linen Overshirt", purchase_cost: 18 },
        { id: "p-f2", sku: "KNT-VRG-MRN", name: "Merino Extra-Fine Ribbed Crewneck", purchase_cost: 22 },
        { id: "p-f3", sku: "BAG-LMG-TOT", name: "Structured Calfskin Work Tote", purchase_cost: 52 },
      ],
      warehouses: [
        { id: "wh-f1", name: "Flagship Boutique Showroom", code: "FBS-01" },
        { id: "wh-f2", name: "Garment Dispatch Vault", code: "GDV-02" },
      ],
      purchaseOrders: [
        {
          id: "po-f1",
          supplier_id: "sup-f2",
          po_number: "PO-2026-7201",
          status: "approved",
          purchase_date: "2026-12-01",
          expected_delivery: "2026-12-12",
          currency: "EUR",
          exchange_rate: 129,
          shipping_cost: 340,
          additional_costs: 90,
          total_amount: 2430,
          payment_terms: "Net 30",
          notes: "Winter knitwear & tailored overshirt capsule restock.",
          incoterm: "FOB",
        },
      ],
      poItems: [
        { id: "poi-f1", po_id: "po-f1", product_id: "p-f1", product_name_snapshot: "Tailored Belgian Linen Overshirt", sku_snapshot: "OUT-NOM-OVR", quantity_ordered: 60, quantity_received: 0, unit_price: 18 },
        { id: "poi-f2", po_id: "po-f1", product_id: "p-f2", product_name_snapshot: "Merino Extra-Fine Ribbed Crewneck", sku_snapshot: "KNT-VRG-MRN", quantity_ordered: 40, quantity_received: 0, unit_price: 22 },
      ],
      defaultImportTitle: "Istanbul → Dhaka Seasonal Apparel Consignment",
      defaultOriginCountry: "Turkey",
      defaultFxCurrency: "EUR",
      defaultFxRate: 129,
      defaultImportItems: [
        { sku: "OUT-NOM-OVR", productName: "Tailored Belgian Linen Overshirt", brandName: "Nomad Atelier", quantity: 60, unitPurchasePriceForeign: 18 },
        { sku: "BAG-LMG-TOT", productName: "Structured Calfskin Work Tote", brandName: "Loom & Grain", quantity: 20, unitPurchasePriceForeign: 52 },
      ],
      savedScenarios: [
        { id: "sc-f1", title: "Istanbul Capsule Apparel Import", origin_country: "Turkey", destination_country: "Bangladesh", fx_currency: "EUR", exchange_rate: 129, total_landed_cost_bdt: 365400, total_import_cost_bdt: 64200, created_at: "2026-12-01", incoterm: "FOB" },
      ],
      taxConfigurations: [
        { id: "tx-f1", name: "Woven Apparel & Leather Goods (User Est.)", hs_code: "6205.90", product_description: "Tailored shirts & leather accessories", country_of_origin: "Turkey", effective_date: "2026-12-01", customs_duty_pct: 25, regulatory_duty_pct: 3, supplementary_duty_pct: 20, vat_pct: 15, advance_tax_pct: 5, other_tax_pct: 0, is_verified_by_user: false },
      ],
      defaultShipment: {
        title: "Istanbul → Dhaka Garment Air Cargo",
        originCountry: "Turkey",
        destinationCountry: "Bangladesh",
        carrierName: "Turkish Cargo",
        shippingMethod: "air_freight",
        packagesCount: 5,
        grossWeightKg: 54,
        lengthCm: 60,
        widthCm: 42,
        heightCm: 36,
        freightRatePerKg: 760,
        unitCount: 100,
        containsDg: false,
      },
      savedShipments: [
        { id: "sh-f1", title: "Istanbul → Dhaka Garment Air Cargo", origin_country: "Turkey", destination_country: "Bangladesh", shipping_method: "air_freight", carrier_name: "Turkish Cargo", packages_count: 5, gross_weight_kg: 54, volumetric_weight_kg: 75.6, chargeable_weight_kg: 75.6, total_shipping_cost: 62256, cost_per_unit: 622.56, unit_count: 100, estimated_delivery_days: "5–9 days (airport-to-airport)", dg_review_required: false, dg_carrier_confirmed: true, incoterm: "FOB", created_at: "2026-12-01" },
      ],
    };
  }

  if (industry === "perfume") {
    return {
      suppliers: [
        {
          id: "sup-p1",
          supplier_code: "SUP-KSA-101",
          name: "Al-Noor Fragrance Trading LLC",
          country: "Saudi Arabia",
          city: "Riyadh",
          address: "Olaya Commercial District, Gate 4",
          contact_person: "Tariq Al-Harbi",
          phone: "+966 11 400 8821",
          whatsapp: "+966501122334",
          email: "exports@alnoorfragrance.demo",
          website: "https://alnoorfragrance.example.com",
          registration_reference: "KSA-CR-1010482910",
          brands_supplied: ["Lattafa", "Rasasi", "Ajmal"],
          product_categories: ["Arabian Fragrances", "Oud & Attar"],
          moq: 24,
          wholesale_price_hint: 55,
          retail_price_hint: 115,
          currency: "SAR",
          lead_time_days: 10,
          payment_terms: "50% Advance / 50% BL",
          export_capable: true,
          verification_status: "verified",
          partnership_status: "active",
          rating: 4.9,
          remarks: "Authorized Arabian fragrance exporter with Class 3 DG air packing.",
          is_demo: true,
          incoterm: "FOB",
        },
        {
          id: "sup-p2",
          supplier_code: "SUP-UAE-102",
          name: "Gulf Prestige Aromas FZE",
          country: "UAE",
          city: "Dubai",
          address: "Jebel Ali Free Zone, South Zone 2",
          contact_person: "Omar Al-Mansoor",
          phone: "+971 4 881 2290",
          whatsapp: "+971504455667",
          email: "trade@gulfprestige.demo",
          website: "https://gulfprestige.example.com",
          registration_reference: "JAFZA-LIC-88412",
          brands_supplied: ["Dior", "MFK", "Afnan", "Armaf"],
          product_categories: ["Designer Fragrances", "Niche Fragrances"],
          moq: 12,
          wholesale_price_hint: 68,
          retail_price_hint: 145,
          currency: "USD",
          lead_time_days: 7,
          payment_terms: "Net 15",
          export_capable: true,
          verification_status: "verified",
          partnership_status: "active",
          rating: 4.8,
          remarks: "Temperature-controlled JAFZA bond warehouse with full MSDS documentation.",
          is_demo: true,
          incoterm: "CIF",
        },
      ],
      priceHistory: [
        { id: "pq-p1", supplier_id: "sup-p1", product_label: "Lattafa Khamrah EDP 100ml", currency: "SAR", wholesale_price: 55, quoted_at: "2026-12-01" },
        { id: "pq-p2", supplier_id: "sup-p2", product_label: "Dior Sauvage Elixir 100ml", currency: "USD", wholesale_price: 104, quoted_at: "2026-11-28" },
      ],
      documents: [
        { id: "doc-p1", supplier_id: "sup-p1", title: "IATA Class 3 Fragrance MSDS Bundle", document_type: "compliance", storage_path: "demo/msds.pdf", created_at: "2026-11-15" },
        { id: "doc-p2", supplier_id: "sup-p2", title: "JAFZA Export Trade License", document_type: "license", storage_path: "demo/jafza.pdf", created_at: "2026-10-10" },
      ],
      products: [
        { id: "p-p1", sku: "ARB-LAT-100", name: "Lattafa Khamrah EDP 100ml", purchase_cost: 55 },
        { id: "p-p2", sku: "ARB-AFN-100", name: "Afnan Supremacy NOI 100ml", purchase_cost: 68 },
        { id: "p-p3", sku: "DES-DIO-100", name: "Dior Sauvage Elixir 100ml", purchase_cost: 390 },
      ],
      warehouses: [
        { id: "wh-p1", name: "Dhaka Flagship Lounge", code: "DFL-01" },
        { id: "wh-p2", name: "Climate-Controlled Vault", code: "CCV-02" },
      ],
      purchaseOrders: [
        {
          id: "po-p1",
          supplier_id: "sup-p1",
          po_number: "PO-2026-6104",
          status: "approved",
          purchase_date: "2026-12-02",
          expected_delivery: "2026-12-12",
          currency: "SAR",
          exchange_rate: 32.5,
          shipping_cost: 480,
          additional_costs: 150,
          total_amount: 3950,
          payment_terms: "50% Advance / 50% BL",
          notes: "Winter Arabian fragrance replenishment with DG air clearance.",
          incoterm: "FOB",
        },
      ],
      poItems: [
        { id: "poi-p1", po_id: "po-p1", product_id: "p-p1", product_name_snapshot: "Lattafa Khamrah EDP 100ml", sku_snapshot: "ARB-LAT-100", quantity_ordered: 36, quantity_received: 0, unit_price: 55 },
        { id: "poi-p2", po_id: "po-p1", product_id: "p-p2", product_name_snapshot: "Afnan Supremacy NOI 100ml", sku_snapshot: "ARB-AFN-100", quantity_ordered: 20, quantity_received: 0, unit_price: 68 },
      ],
      defaultImportTitle: "Riyadh → Dhaka Fragrance Import Estimate",
      defaultOriginCountry: "Saudi Arabia",
      defaultFxCurrency: "SAR",
      defaultFxRate: 32.5,
      defaultImportItems: [
        { sku: "ARB-LAT-100", productName: "Lattafa Khamrah EDP 100ml", brandName: "Lattafa", quantity: 36, unitPurchasePriceForeign: 55 },
        { sku: "ARB-AFN-100", productName: "Afnan Supremacy NOI 100ml", brandName: "Afnan", quantity: 20, unitPurchasePriceForeign: 68 },
      ],
      savedScenarios: [
        { id: "sc-p1", title: "Riyadh Q4 Arabian Restock", origin_country: "Saudi Arabia", destination_country: "Bangladesh", fx_currency: "SAR", exchange_rate: 32.5, total_landed_cost_bdt: 168400, total_import_cost_bdt: 59850, created_at: "2026-12-01", incoterm: "FOB" },
      ],
      taxConfigurations: [
        { id: "tx-p1", name: "Perfumes & Toilet Waters (User Est.)", hs_code: "3303.00", product_description: "Alcohol-based EDP/Extrait fragrances", country_of_origin: "Saudi Arabia", effective_date: "2026-12-01", customs_duty_pct: 25, regulatory_duty_pct: 3, supplementary_duty_pct: 45, vat_pct: 15, advance_tax_pct: 5, other_tax_pct: 0, is_verified_by_user: false },
      ],
      defaultShipment: {
        title: "Riyadh → Dhaka Fragrance DG Air Freight",
        originCountry: "Saudi Arabia",
        destinationCountry: "Bangladesh",
        carrierName: "Saudia Cargo (DG)",
        shippingMethod: "air_freight",
        packagesCount: 3,
        grossWeightKg: 28,
        lengthCm: 44,
        widthCm: 36,
        heightCm: 30,
        freightRatePerKg: 950,
        unitCount: 56,
        containsDg: true,
      },
      savedShipments: [
        { id: "sh-p1", title: "Riyadh → Dhaka Fragrance DG Air Freight", origin_country: "Saudi Arabia", destination_country: "Bangladesh", shipping_method: "air_freight", carrier_name: "Saudia Cargo (DG)", packages_count: 3, gross_weight_kg: 28, volumetric_weight_kg: 23.76, chargeable_weight_kg: 28, total_shipping_cost: 35400, cost_per_unit: 632.14, unit_count: 56, estimated_delivery_days: "5–9 days (airport-to-airport)", dg_review_required: true, dg_carrier_confirmed: false, incoterm: "FOB", created_at: "2026-12-02" },
      ],
    };
  }

  // Default: Universal Commerce (Multi-Category International Trade)
  return {
    suppliers: [
      {
        id: "sup-u1",
        supplier_code: "SUP-GLB-101",
        name: "Shenzhen AeroPulse Technologies Ltd.",
        country: "China",
        city: "Shenzhen",
        address: "Bao'an Innovation District, Tower B",
        contact_person: "Daniel Zhou",
        phone: "+86 755 8810 2290",
        whatsapp: "+8613900139001",
        email: "trade@aeropulsetech.demo",
        website: "https://aeropulsetech.example.com",
        registration_reference: "CN-EXP-44030691",
        brands_supplied: ["AeroPulse", "VoltCore"],
        product_categories: ["Electronics & Audio", "Power & Accessories"],
        moq: 30,
        wholesale_price_hint: 54,
        retail_price_hint: 108,
        currency: "USD",
        lead_time_days: 11,
        payment_terms: "30% Deposit / 70% BL",
        export_capable: true,
        verification_status: "verified",
        partnership_status: "active",
        rating: 4.9,
        remarks: "Tier-1 international audio & GaN electronics manufacturer with CE/FCC/UN38.3 packs.",
        is_demo: true,
        incoterm: "FOB",
      },
      {
        id: "sup-u2",
        supplier_code: "SUP-EU-102",
        name: "Nordic Living & Homeware GmbH",
        country: "Germany",
        city: "Hamburg",
        address: "Speicherstadt Trade Quarter, Suite 12",
        contact_person: "Lukas Weber",
        phone: "+49 40 3010 8820",
        whatsapp: "+491701122334",
        email: "wholesale@nordicliving.demo",
        website: "https://nordicliving.example.com",
        registration_reference: "DE-EORI-8841029",
        brands_supplied: ["Nordic Loom", "Ember Home"],
        product_categories: ["Home & Lifestyle", "Apparel & Essentials"],
        moq: 20,
        wholesale_price_hint: 36,
        retail_price_hint: 78,
        currency: "EUR",
        lead_time_days: 14,
        payment_terms: "Net 30 (SEPA / SWIFT)",
        export_capable: true,
        verification_status: "verified",
        partnership_status: "active",
        rating: 4.8,
        remarks: "EU-certified design homeware & hospitality distributor with consolidated Hamburg port dispatch.",
        is_demo: true,
        incoterm: "CIF",
      },
      {
        id: "sup-u3",
        supplier_code: "SUP-KR-103",
        name: "Seoul Botanica Labs Co., Ltd.",
        country: "South Korea",
        city: "Seoul",
        address: "Gangnam-gu Teheran-ro 212",
        contact_person: "Min-Ji Han",
        phone: "+82 2 554 9021",
        whatsapp: "+821088776655",
        email: "export@seoulbotanica.demo",
        website: "https://seoulbotanica.example.com",
        registration_reference: "KR-CGMP-77219",
        brands_supplied: ["Botanica Seoul", "Solstice Care"],
        product_categories: ["Wellness & Pantry", "Beauty & Care"],
        moq: 50,
        wholesale_price_hint: 14,
        retail_price_hint: 32,
        currency: "USD",
        lead_time_days: 9,
        payment_terms: "50% Advance / 50% Ready",
        export_capable: true,
        verification_status: "verified",
        partnership_status: "active",
        rating: 4.7,
        remarks: "CGMP skincare & botanical formulation partner with Certificate of Free Sale.",
        is_demo: true,
        incoterm: "FOB",
      },
      {
        id: "sup-u4",
        supplier_code: "SUP-BD-104",
        name: "Nomad Craft Leather Exports Ltd.",
        country: "Bangladesh",
        city: "Dhaka",
        address: "Savar Leather Industrial Estate, Plot 19",
        contact_person: "Rafiqul Islam",
        phone: "+880 1711 889900",
        whatsapp: "+8801711889900",
        email: "orders@nomadcraft.demo",
        website: "https://nomadcraft.example.com",
        registration_reference: "BD-ERC-2603198",
        brands_supplied: ["Nomad Atelier"],
        product_categories: ["Apparel & Accessories"],
        moq: 25,
        wholesale_price_hint: 58,
        retail_price_hint: 120,
        currency: "USD",
        lead_time_days: 7,
        payment_terms: "Net 15 / Local Bank",
        export_capable: true,
        verification_status: "pending_review",
        partnership_status: "active",
        rating: 4.6,
        remarks: "Full-grain export-quality leather travel goods; quick local & global fulfillment.",
        is_demo: true,
        incoterm: "EXW",
      },
      {
        id: "sup-u5",
        supplier_code: "SUP-JP-105",
        name: "Kyoto Heritage Tea & Provisions KK",
        country: "Japan",
        city: "Kyoto",
        address: "Uji-shi, Kyoto Prefecture 611-0021",
        contact_person: "Kenji Sato",
        phone: "+81 774 22 8890",
        whatsapp: "+819011223344",
        email: "global@kyotoheritage.demo",
        website: "https://kyotoheritage.example.com",
        registration_reference: "JP-JAS-991042",
        brands_supplied: ["Kyoto Reserve"],
        product_categories: ["Wellness & Pantry"],
        moq: 40,
        wholesale_price_hint: 16,
        retail_price_hint: 36,
        currency: "USD",
        lead_time_days: 12,
        payment_terms: "TT Advance",
        export_capable: true,
        verification_status: "unverified",
        partnership_status: "prospect",
        rating: 4.9,
        remarks: "JAS organic ceremonial matcha exporter; phytosanitary cert verification pending.",
        is_demo: true,
        incoterm: "CIF",
      },
    ],
    priceHistory: [
      { id: "pq-u1", supplier_id: "sup-u1", product_label: "AeroPulse ANC Wireless Headphones", currency: "USD", wholesale_price: 54, quoted_at: "2026-12-01" },
      { id: "pq-u2", supplier_id: "sup-u1", product_label: "VoltCore 100W GaN 4-Port Charger", currency: "USD", wholesale_price: 19, quoted_at: "2026-11-26" },
      { id: "pq-u3", supplier_id: "sup-u2", product_label: "Ember Smart Temperature Ceramic Mug", currency: "EUR", wholesale_price: 21, quoted_at: "2026-11-29" },
      { id: "pq-u4", supplier_id: "sup-u3", product_label: "Botanica Hydrating Barrier Serum 50ml", currency: "USD", wholesale_price: 14, quoted_at: "2026-12-02" },
    ],
    documents: [
      { id: "doc-u1", supplier_id: "sup-u1", title: "ISO 9001 & CE Compliance Dossier", document_type: "compliance", storage_path: "demo/iso-ce.pdf", created_at: "2026-11-12" },
      { id: "doc-u2", supplier_id: "sup-u1", title: "UN38.3 Air Transport Battery Report", document_type: "safety", storage_path: "demo/un383.pdf", created_at: "2026-11-18" },
      { id: "doc-u3", supplier_id: "sup-u2", title: "EU EORI Export Registration Certificate", document_type: "license", storage_path: "demo/eori.pdf", created_at: "2026-10-25" },
      { id: "doc-u4", supplier_id: "sup-u3", title: "KFDA / CGMP Certificate of Free Sale", document_type: "authorization", storage_path: "demo/cgmp.pdf", created_at: "2026-11-20" },
    ],
    products: [
      { id: "p-u1", sku: "COM-AUD-01", name: "AeroPulse ANC Wireless Headphones", purchase_cost: 54 },
      { id: "p-u2", sku: "COM-KEY-75", name: "Keystone K75 Aluminum Mechanical Keyboard", purchase_cost: 44 },
      { id: "p-u3", sku: "COM-BAG-24", name: "Nomad Full-Grain Leather Weekender Bag", purchase_cost: 58 },
      { id: "p-u4", sku: "COM-HOM-12", name: "Ember Smart Temperature Ceramic Mug", purchase_cost: 21 },
      { id: "p-u5", sku: "COM-PWR-100", name: "VoltCore 100W GaN 4-Port Fast Charger", purchase_cost: 19 },
    ],
    warehouses: [
      { id: "wh-1", name: "Central Flagship Store", code: "CFS-01" },
      { id: "wh-2", name: "North Fulfillment Hub", code: "NFH-02" },
      { id: "wh-3", name: "Port City Depot", code: "PCD-03" },
    ],
    purchaseOrders: [
      {
        id: "po-u1",
        supplier_id: "sup-u1",
        po_number: "PO-2026-9014",
        status: "approved",
        purchase_date: "2026-12-03",
        expected_delivery: "2026-12-14",
        currency: "USD",
        exchange_rate: 120,
        shipping_cost: 380,
        additional_costs: 120,
        total_amount: 3420,
        payment_terms: "30% Deposit / 70% BL",
        notes: "Priority Q4 replenishment for audio & GaN power inventory.",
        incoterm: "FOB",
      },
      {
        id: "po-u2",
        supplier_id: "sup-u2",
        po_number: "PO-2026-9013",
        status: "partially_received",
        purchase_date: "2026-11-22",
        expected_delivery: "2026-12-06",
        currency: "EUR",
        exchange_rate: 129,
        shipping_cost: 260,
        additional_costs: 75,
        total_amount: 1595,
        payment_terms: "Net 30",
        notes: "Batch 1 (35 units) checked into North Hub; 25 units in customs clearance.",
        incoterm: "CIF",
      },
      {
        id: "po-u3",
        supplier_id: "sup-u4",
        po_number: "PO-2026-9012",
        status: "submitted",
        purchase_date: "2026-12-04",
        expected_delivery: "2026-12-11",
        currency: "USD",
        exchange_rate: 120,
        shipping_cost: 45,
        additional_costs: 0,
        total_amount: 1495,
        payment_terms: "Net 15",
        notes: "Awaiting procurement manager approval for holiday leather stock.",
        incoterm: "EXW",
      },
      {
        id: "po-u4",
        supplier_id: "sup-u3",
        po_number: "PO-2026-9011",
        status: "received",
        purchase_date: "2026-11-14",
        expected_delivery: "2026-11-24",
        currency: "USD",
        exchange_rate: 120,
        shipping_cost: 190,
        additional_costs: 60,
        total_amount: 1370,
        payment_terms: "50% Advance / 50% Ready",
        notes: "100% received & QA passed at Central Flagship Store.",
        incoterm: "FOB",
      },
    ],
    poItems: [
      { id: "poi-u1", po_id: "po-u1", product_id: "p-u1", product_name_snapshot: "AeroPulse ANC Wireless Headphones", sku_snapshot: "COM-AUD-01", quantity_ordered: 40, quantity_received: 0, unit_price: 54 },
      { id: "poi-u2", po_id: "po-u1", product_id: "p-u5", product_name_snapshot: "VoltCore 100W GaN 4-Port Fast Charger", sku_snapshot: "COM-PWR-100", quantity_ordered: 40, quantity_received: 0, unit_price: 19 },
      { id: "poi-u3", po_id: "po-u2", product_id: "p-u4", product_name_snapshot: "Ember Smart Temperature Ceramic Mug", sku_snapshot: "COM-HOM-12", quantity_ordered: 60, quantity_received: 35, unit_price: 21 },
      { id: "poi-u4", po_id: "po-u3", product_id: "p-u3", product_name_snapshot: "Nomad Full-Grain Leather Weekender Bag", sku_snapshot: "COM-BAG-24", quantity_ordered: 25, quantity_received: 0, unit_price: 58 },
      { id: "poi-u5", po_id: "po-u4", product_id: "p-u5", product_name_snapshot: "Botanica Hydrating Barrier Serum 50ml", sku_snapshot: "COM-SKN-05", quantity_ordered: 80, quantity_received: 80, unit_price: 14 },
    ],
    defaultImportTitle: "Shenzhen → Dhaka Multi-Category Import Consignment",
    defaultOriginCountry: "China",
    defaultFxCurrency: "USD",
    defaultFxRate: 120,
    defaultImportItems: [
      { sku: "COM-AUD-01", productName: "AeroPulse ANC Wireless Headphones", brandName: "AeroPulse", quantity: 30, unitPurchasePriceForeign: 54 },
      { sku: "COM-PWR-100", productName: "VoltCore 100W GaN 4-Port Charger", brandName: "VoltCore", quantity: 40, unitPurchasePriceForeign: 19 },
    ],
    savedScenarios: [
      { id: "sc-u1", title: "Shenzhen Q4 Electronics & Accessories", origin_country: "China", destination_country: "Bangladesh", fx_currency: "USD", exchange_rate: 120, total_landed_cost_bdt: 372600, total_import_cost_bdt: 87000, created_at: "2026-12-03", incoterm: "FOB" },
      { id: "sc-u2", title: "Hamburg Lifestyle Homeware Consolidation", origin_country: "Germany", destination_country: "Bangladesh", fx_currency: "EUR", exchange_rate: 129, total_landed_cost_bdt: 248900, total_import_cost_bdt: 52400, created_at: "2026-11-25", incoterm: "CIF" },
    ],
    taxConfigurations: [
      { id: "tx-u1", name: "Consumer Electronics & Audio (User Est.)", hs_code: "8518.30", product_description: "Wireless headphones & chargers", country_of_origin: "China", effective_date: "2026-12-01", customs_duty_pct: 25, regulatory_duty_pct: 3, supplementary_duty_pct: 0, vat_pct: 15, advance_tax_pct: 5, other_tax_pct: 0, is_verified_by_user: false },
      { id: "tx-u2", name: "Ceramic Homeware & Accessories (User Est.)", hs_code: "6912.00", product_description: "Smart ceramic drinkware & lifestyle goods", country_of_origin: "Germany", effective_date: "2026-11-20", customs_duty_pct: 25, regulatory_duty_pct: 3, supplementary_duty_pct: 10, vat_pct: 15, advance_tax_pct: 5, other_tax_pct: 0, is_verified_by_user: true },
    ],
    defaultShipment: {
      title: "Shenzhen → Dhaka Multi-SKU Air Freight",
      originCountry: "China",
      destinationCountry: "Bangladesh",
      carrierName: "DHL Global Forwarding",
      shippingMethod: "air_freight",
      packagesCount: 4,
      grossWeightKg: 38,
      lengthCm: 50,
      widthCm: 40,
      heightCm: 32,
      freightRatePerKg: 840,
      unitCount: 70,
      containsDg: false,
    },
    savedShipments: [
      { id: "sh-u1", title: "Shenzhen → Dhaka Multi-SKU Air Freight", origin_country: "China", destination_country: "Bangladesh", shipping_method: "air_freight", carrier_name: "DHL Global Forwarding", packages_count: 4, gross_weight_kg: 38, volumetric_weight_kg: 42.667, chargeable_weight_kg: 42.667, total_shipping_cost: 40140, cost_per_unit: 573.43, unit_count: 70, estimated_delivery_days: "5–9 days (airport-to-airport)", dg_review_required: false, dg_carrier_confirmed: true, incoterm: "FOB", created_at: "2026-12-03" },
      { id: "sh-u2", title: "Hamburg → Chattogram LCL Sea Freight", origin_country: "Germany", destination_country: "Bangladesh", shipping_method: "sea_freight", carrier_name: "Maersk LCL", packages_count: 8, gross_weight_kg: 165, volumetric_weight_kg: 140, chargeable_weight_kg: 165, total_shipping_cost: 68500, cost_per_unit: 342.5, unit_count: 200, estimated_delivery_days: "22–35 days (port-to-port)", dg_review_required: false, dg_carrier_confirmed: true, incoterm: "CIF", created_at: "2026-11-24" },
    ],
  };
}
