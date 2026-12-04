import type { IndustryProfileKey } from "@/context/WorkspaceContext";

export interface SampleSaleRow {
  id: string;
  customer_id: string | null;
  invoice_number: string;
  sale_date: string;
  channel: string;
  payment_method: string;
  payment_status: "paid" | "partial" | "unpaid";
  order_status: "pending" | "confirmed" | "processing" | "shipped" | "completed" | "cancelled" | "returned";
  subtotal: number;
  discount_total: number;
  tax_total: number;
  grand_total: number;
  paid_amount: number;
  notes?: string;
  tracking_code?: string;
}

export interface SampleSaleItemRow {
  id: string;
  sale_id: string;
  product_name_snapshot: string;
  sku_snapshot: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  line_total: number;
}

export interface SampleProductOpt {
  id: string;
  sku: string;
  name: string;
  selling_price: number;
  purchase_cost?: number;
}

export interface SampleWarehouseOpt {
  id: string;
  name: string;
  code?: string;
}

export interface SampleCustomerRow {
  id: string;
  customer_code: string;
  full_name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  customer_type: "retail" | "wholesale";
  segment: "new" | "regular" | "vip" | "inactive" | "wholesale";
  total_orders: number;
  total_purchase_value: number;
  outstanding_balance: number;
  last_purchase_at: string | null;
  follow_up_at: string | null;
  notes: string;
  created_at: string;
}

export interface SampleInvoiceRow {
  id: string;
  invoice_type: "sales" | "purchase" | "proforma" | "credit_note";
  invoice_number: string;
  counterparty_name: string;
  counterparty_contact: string;
  issue_date: string;
  due_date: string | null;
  payment_status: "paid" | "partial" | "unpaid";
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total_amount: number;
  terms_and_conditions: string;
}

export interface SampleInvoiceItemRow {
  id: string;
  invoice_id: string;
  description: string;
  sku: string;
  quantity: number;
  unit_price: number;
  discount: number;
  tax: number;
  line_total: number;
}

export interface SampleBusinessSettings {
  business_name: string;
  address_line: string;
  city: string;
  contact_email: string;
  contact_phone: string;
}

export interface SalesCrmSampleBundle {
  sales: SampleSaleRow[];
  saleItems: SampleSaleItemRow[];
  products: SampleProductOpt[];
  warehouses: SampleWarehouseOpt[];
  customers: SampleCustomerRow[];
  invoices: SampleInvoiceRow[];
  invoiceItems: SampleInvoiceItemRow[];
  businessSettings: SampleBusinessSettings;
}

const SHARED_CUSTOMERS: SampleCustomerRow[] = [
  {
    id: "cust-1",
    customer_code: "CUS-1041",
    full_name: "Tanvir Rahman",
    phone: "+8801711223344",
    email: "tanvir.rahman@example.com",
    address: "Road 11, Banani",
    city: "Dhaka",
    customer_type: "retail",
    segment: "vip",
    total_orders: 11,
    total_purchase_value: 148600,
    outstanding_balance: 0,
    last_purchase_at: "2026-12-03",
    follow_up_at: "2026-12-10",
    notes: "Prefers express same-day courier and premium gift wrapping.",
    created_at: "2026-03-14",
  },
  {
    id: "cust-2",
    customer_code: "CUS-1042",
    full_name: "Nusrat Jahan",
    phone: "+8801812334455",
    email: "nusrat.jahan@example.com",
    address: "Gulshan Avenue, House 24",
    city: "Dhaka",
    customer_type: "retail",
    segment: "vip",
    total_orders: 8,
    total_purchase_value: 112400,
    outstanding_balance: 4500,
    last_purchase_at: "2026-12-02",
    follow_up_at: "2026-12-06",
    notes: "Partial payment balance scheduled via bank transfer this week.",
    created_at: "2026-04-08",
  },
  {
    id: "cust-3",
    customer_code: "CUS-1043",
    full_name: "Apex Retail Partners Ltd.",
    phone: "+8801911556677",
    email: "procurement@apexretail.example.com",
    address: "Agrabad Commercial Area",
    city: "Chattogram",
    customer_type: "wholesale",
    segment: "wholesale",
    total_orders: 14,
    total_purchase_value: 486000,
    outstanding_balance: 42500,
    last_purchase_at: "2026-12-01",
    follow_up_at: "2026-12-07",
    notes: "Net-15 wholesale account; monthly corporate replenishment.",
    created_at: "2026-01-22",
  },
  {
    id: "cust-4",
    customer_code: "CUS-1044",
    full_name: "Farhan Ahmed",
    phone: "+8801715889900",
    email: "farhan.ahmed@example.com",
    address: "Sector 7, Uttara",
    city: "Dhaka",
    customer_type: "retail",
    segment: "regular",
    total_orders: 5,
    total_purchase_value: 46200,
    outstanding_balance: 0,
    last_purchase_at: "2026-11-30",
    follow_up_at: null,
    notes: "Orders primarily via WhatsApp catalog.",
    created_at: "2026-06-11",
  },
  {
    id: "cust-5",
    customer_code: "CUS-1045",
    full_name: "Sadia Islam",
    phone: "+8801610778899",
    email: "sadia.islam@example.com",
    address: "Dhanmondi 27, Satmasjid Rd",
    city: "Dhaka",
    customer_type: "retail",
    segment: "new",
    total_orders: 2,
    total_purchase_value: 17900,
    outstanding_balance: 0,
    last_purchase_at: "2026-12-04",
    follow_up_at: "2026-12-12",
    notes: "First-time website buyer; send loyalty welcome coupon.",
    created_at: "2026-11-25",
  },
  {
    id: "cust-6",
    customer_code: "CUS-1046",
    full_name: "Mehedi Hasan",
    phone: "+8801722990011",
    email: "mehedi.hasan@example.com",
    address: "Zindabazar Main Road",
    city: "Sylhet",
    customer_type: "retail",
    segment: "regular",
    total_orders: 4,
    total_purchase_value: 31800,
    outstanding_balance: 3200,
    last_purchase_at: "2026-11-28",
    follow_up_at: "2026-12-08",
    notes: "COD courier delivery to Sylhet; check delivery confirmation.",
    created_at: "2026-07-19",
  },
  {
    id: "cust-7",
    customer_code: "CUS-1047",
    full_name: "Zarin Tasnim",
    phone: "+8801844551122",
    email: "zarin.tasnim@example.com",
    address: "Mirpur DOHS, Ave 4",
    city: "Dhaka",
    customer_type: "retail",
    segment: "inactive",
    total_orders: 3,
    total_purchase_value: 22400,
    outstanding_balance: 0,
    last_purchase_at: "2026-08-15",
    follow_up_at: "2026-12-09",
    notes: "No order in 90+ days — ideal for win-back campaign.",
    created_at: "2026-02-10",
  },
  {
    id: "cust-8",
    customer_code: "CUS-1048",
    full_name: "Nordic Studio Corporate",
    phone: "+8801755443322",
    email: "orders@nordicstudio.example.com",
    address: "Tejgaon Industrial Link Rd",
    city: "Dhaka",
    customer_type: "wholesale",
    segment: "wholesale",
    total_orders: 7,
    total_purchase_value: 264000,
    outstanding_balance: 18000,
    last_purchase_at: "2026-12-02",
    follow_up_at: "2026-12-11",
    notes: "Corporate gifting & office supply partner.",
    created_at: "2026-05-03",
  },
];

const INDUSTRY_CONFIGS: Record<
  IndustryProfileKey,
  {
    businessSettings: SampleBusinessSettings;
    warehouses: SampleWarehouseOpt[];
    products: SampleProductOpt[];
    invoicePrefix: string;
    terms: string;
  }
> = {
  universal: {
    businessSettings: {
      business_name: "Aurora Commerce (Demo)",
      address_line: "Level 8, Horizon Tower, Banani",
      city: "Dhaka 1213, Bangladesh",
      contact_email: "billing@auroracommerce.demo",
      contact_phone: "+880 1700-000101",
    },
    warehouses: [
      { id: "wh-1", name: "Central Flagship Store", code: "CFS-01" },
      { id: "wh-2", name: "North Fulfillment Hub", code: "NFH-02" },
      { id: "wh-3", name: "Port City Depot", code: "PCD-03" },
    ],
    products: [
      { id: "p-u1", sku: "COM-AUD-01", name: "AeroPulse ANC Wireless Headphones", selling_price: 12900, purchase_cost: 6800 },
      { id: "p-u2", sku: "COM-KEY-75", name: "Keystone K75 Aluminum Mechanical Keyboard", selling_price: 9800, purchase_cost: 5400 },
      { id: "p-u3", sku: "COM-BAG-24", name: "Nomad Full-Grain Leather Weekender Bag", selling_price: 14500, purchase_cost: 7200 },
      { id: "p-u4", sku: "COM-APP-09", name: "Nordic Tailored Linen Overshirt", selling_price: 4200, purchase_cost: 1950 },
      { id: "p-u5", sku: "COM-HOM-12", name: "Ember Smart Temperature Ceramic Mug", selling_price: 5400, purchase_cost: 2700 },
      { id: "p-u6", sku: "COM-PWR-100", name: "VoltCore 100W GaN 4-Port Fast Charger", selling_price: 4600, purchase_cost: 2300 },
    ],
    invoicePrefix: "INV",
    terms: "Items eligible for 7-day exchange or warranty service with original invoice.",
  },
  electronics: {
    businessSettings: {
      business_name: "Aurora Tech & Devices (Demo)",
      address_line: "Suite 402, Tech Plaza, Gulshan-1",
      city: "Dhaka 1212, Bangladesh",
      contact_email: "sales@auroratech.demo",
      contact_phone: "+880 1700-000202",
    },
    warehouses: [
      { id: "wh-e1", name: "Tech Experience Lounge", code: "TEL-01" },
      { id: "wh-e2", name: "ESD Climate Warehouse", code: "ESD-02" },
    ],
    products: [
      { id: "p-e1", sku: "AUD-AERO-PRO", name: "AeroPulse Pro ANC Studio Headphones", selling_price: 13500, purchase_cost: 7800 },
      { id: "p-e2", sku: "INP-KCR-75P", name: "Keycraft Mechanical 75% CNC Keyboard", selling_price: 10800, purchase_cost: 6200 },
      { id: "p-e3", sku: "DSP-LUM-27U", name: "LumenView 27\" 4K Color-Accurate Display", selling_price: 38500, purchase_cost: 26500 },
      { id: "p-e4", sku: "PWR-VOLT-140", name: "VoltCore 140W GaN Desktop Station", selling_price: 5600, purchase_cost: 3100 },
      { id: "p-e5", sku: "DCK-NEX-TB4", name: "NexDock Thunderbolt 4 12-in-1 Hub", selling_price: 11200, purchase_cost: 6800 },
    ],
    invoicePrefix: "TECH",
    terms: "Official 12-month hardware replacement warranty; serial verified at dispatch.",
  },
  fashion: {
    businessSettings: {
      business_name: "Aurora Apparel Studio (Demo)",
      address_line: "House 18, Road 12, Banani Atelier",
      city: "Dhaka 1213, Bangladesh",
      contact_email: "atelier@auroraapparel.demo",
      contact_phone: "+880 1700-000303",
    },
    warehouses: [
      { id: "wh-f1", name: "Flagship Boutique Showroom", code: "FBS-01" },
      { id: "wh-f2", name: "Garment Dispatch Vault", code: "GDV-02" },
    ],
    products: [
      { id: "p-f1", sku: "OUT-NOM-OVR", name: "Tailored Belgian Linen Overshirt", selling_price: 4500, purchase_cost: 2050 },
      { id: "p-f2", sku: "KNT-VRG-MRN", name: "Merino Extra-Fine Ribbed Crewneck", selling_price: 5200, purchase_cost: 2450 },
      { id: "p-f3", sku: "BAG-LMG-TOT", name: "Structured Calfskin Work Tote", selling_price: 12800, purchase_cost: 6400 },
      { id: "p-f4", sku: "FTW-KOR-LFR", name: "Minimalist Suede Penny Loafer", selling_price: 7600, purchase_cost: 3800 },
      { id: "p-f5", sku: "SET-CUR-TRV", name: "Cashmere Travel Wrap Gift Set", selling_price: 8900, purchase_cost: 4100 },
    ],
    invoicePrefix: "ATEL",
    terms: "Unworn items with original tags eligible for 14-day size exchange or store credit.",
  },
  perfume: {
    businessSettings: {
      business_name: "Aurora Scents Studio (Demo)",
      address_line: "Suite 3B, Fragrance Arcade, Banani",
      city: "Dhaka 1213, Bangladesh",
      contact_email: "concierge@aurorascents.demo",
      contact_phone: "+880 1700-000404",
    },
    warehouses: [
      { id: "wh-p1", name: "Dhaka Flagship Lounge", code: "DFL-01" },
      { id: "wh-p2", name: "Climate-Controlled Vault", code: "CCV-02" },
    ],
    products: [
      { id: "p-p1", sku: "ARB-LAT-100", name: "Lattafa Khamrah EDP 100ml", selling_price: 3800, purchase_cost: 2100 },
      { id: "p-p2", sku: "DES-DIO-100", name: "Dior Sauvage Elixir 100ml", selling_price: 18500, purchase_cost: 12600 },
      { id: "p-p3", sku: "NIC-MFK-070", name: "MFK Baccarat Rouge 540 Extrait 70ml", selling_price: 34000, purchase_cost: 23800 },
      { id: "p-p4", sku: "ARB-AFN-100", name: "Afnan Supremacy Not Only Intense 100ml", selling_price: 4400, purchase_cost: 2550 },
      { id: "p-p5", sku: "OUD-RAS-100", name: "Rasasi Hawas Ice for Him 100ml", selling_price: 4200, purchase_cost: 2400 },
    ],
    invoicePrefix: "SCNT",
    terms: "100% authentic sealed retail stock. Opened fragrance bottles are non-returnable.",
  },
};

export function getSalesCrmSampleForIndustry(
  industry: IndustryProfileKey = "universal"
): SalesCrmSampleBundle {
  const cfg = INDUSTRY_CONFIGS[industry] ?? INDUSTRY_CONFIGS.universal;
  const [p1, p2, p3, p4, p5] = cfg.products;

  const sales: SampleSaleRow[] = [
    {
      id: "sale-1",
      customer_id: "cust-1",
      invoice_number: `${cfg.invoicePrefix}-2026-4108`,
      sale_date: "2026-12-04",
      channel: "Showroom",
      payment_method: "Card",
      payment_status: "paid",
      order_status: "completed",
      subtotal: p1.selling_price + p4.selling_price,
      discount_total: 500,
      tax_total: 0,
      grand_total: p1.selling_price + p4.selling_price - 500,
      paid_amount: p1.selling_price + p4.selling_price - 500,
      notes: "VIP walk-in checkout with complimentary gift sleeve.",
      tracking_code: "POS-COUNTER-01",
    },
    {
      id: "sale-2",
      customer_id: "cust-2",
      invoice_number: `${cfg.invoicePrefix}-2026-4107`,
      sale_date: "2026-12-04",
      channel: "Website",
      payment_method: "Bank Transfer",
      payment_status: "partial",
      order_status: "shipped",
      subtotal: p2.selling_price + p5.selling_price,
      discount_total: 0,
      tax_total: 0,
      grand_total: p2.selling_price + p5.selling_price,
      paid_amount: Math.max(0, p2.selling_price + p5.selling_price - 4500),
      notes: "Dispatched via Steadfast Express; remaining balance on delivery.",
      tracking_code: "STF-889241",
    },
    {
      id: "sale-3",
      customer_id: "cust-3",
      invoice_number: `${cfg.invoicePrefix}-2026-4106`,
      sale_date: "2026-12-03",
      channel: "Wholesale",
      payment_method: "Bank Transfer",
      payment_status: "partial",
      order_status: "processing",
      subtotal: p1.selling_price * 4 + p2.selling_price * 3,
      discount_total: 4000,
      tax_total: 0,
      grand_total: p1.selling_price * 4 + p2.selling_price * 3 - 4000,
      paid_amount: Math.max(0, p1.selling_price * 4 + p2.selling_price * 3 - 4000 - 25000),
      notes: "B2B carton packing in progress at fulfillment hub.",
      tracking_code: "B2B-CARGO-19",
    },
    {
      id: "sale-4",
      customer_id: "cust-5",
      invoice_number: `${cfg.invoicePrefix}-2026-4105`,
      sale_date: "2026-12-03",
      channel: "Facebook Shop",
      payment_method: "bKash",
      payment_status: "paid",
      order_status: "confirmed",
      subtotal: p3.selling_price,
      discount_total: 0,
      tax_total: 0,
      grand_total: p3.selling_price,
      paid_amount: p3.selling_price,
      notes: "Prepaid via bKash Merchant; ready for morning courier pickup.",
      tracking_code: "PTH-442190",
    },
    {
      id: "sale-5",
      customer_id: "cust-4",
      invoice_number: `${cfg.invoicePrefix}-2026-4104`,
      sale_date: "2026-12-02",
      channel: "WhatsApp",
      payment_method: "Cash",
      payment_status: "unpaid",
      order_status: "pending",
      subtotal: p4.selling_price * 2,
      discount_total: 200,
      tax_total: 0,
      grand_total: p4.selling_price * 2 - 200,
      paid_amount: 0,
      notes: "Cash on Delivery confirmed via WhatsApp chat.",
      tracking_code: "COD-PENDING",
    },
    {
      id: "sale-6",
      customer_id: "cust-8",
      invoice_number: `${cfg.invoicePrefix}-2026-4103`,
      sale_date: "2026-12-01",
      channel: "Wholesale",
      payment_method: "Bank Transfer",
      payment_status: "paid",
      order_status: "completed",
      subtotal: p5.selling_price * 5,
      discount_total: 1500,
      tax_total: 0,
      grand_total: p5.selling_price * 5 - 1500,
      paid_amount: p5.selling_price * 5 - 1500,
      notes: "Corporate team order delivered & signed.",
      tracking_code: "CORP-DLV-08",
    },
    {
      id: "sale-7",
      customer_id: "cust-6",
      invoice_number: `${cfg.invoicePrefix}-2026-4102`,
      sale_date: "2026-11-29",
      channel: "Website",
      payment_method: "bKash",
      payment_status: "paid",
      order_status: "returned",
      subtotal: p2.selling_price,
      discount_total: 0,
      tax_total: 0,
      grand_total: p2.selling_price,
      paid_amount: p2.selling_price,
      notes: "Customer exchanged for another variant; stock restocked.",
      tracking_code: "RTN-2091",
    },
  ];

  const saleItems: SampleSaleItemRow[] = [
    {
      id: "si-1",
      sale_id: "sale-1",
      product_name_snapshot: p1.name,
      sku_snapshot: p1.sku,
      quantity: 1,
      unit_price: p1.selling_price,
      discount_amount: 500,
      line_total: p1.selling_price - 500,
    },
    {
      id: "si-2",
      sale_id: "sale-1",
      product_name_snapshot: p4.name,
      sku_snapshot: p4.sku,
      quantity: 1,
      unit_price: p4.selling_price,
      discount_amount: 0,
      line_total: p4.selling_price,
    },
    {
      id: "si-3",
      sale_id: "sale-2",
      product_name_snapshot: p2.name,
      sku_snapshot: p2.sku,
      quantity: 1,
      unit_price: p2.selling_price,
      discount_amount: 0,
      line_total: p2.selling_price,
    },
    {
      id: "si-4",
      sale_id: "sale-2",
      product_name_snapshot: p5.name,
      sku_snapshot: p5.sku,
      quantity: 1,
      unit_price: p5.selling_price,
      discount_amount: 0,
      line_total: p5.selling_price,
    },
    {
      id: "si-5",
      sale_id: "sale-3",
      product_name_snapshot: p1.name,
      sku_snapshot: p1.sku,
      quantity: 4,
      unit_price: p1.selling_price,
      discount_amount: 2500,
      line_total: p1.selling_price * 4 - 2500,
    },
    {
      id: "si-6",
      sale_id: "sale-3",
      product_name_snapshot: p2.name,
      sku_snapshot: p2.sku,
      quantity: 3,
      unit_price: p2.selling_price,
      discount_amount: 1500,
      line_total: p2.selling_price * 3 - 1500,
    },
    {
      id: "si-7",
      sale_id: "sale-4",
      product_name_snapshot: p3.name,
      sku_snapshot: p3.sku,
      quantity: 1,
      unit_price: p3.selling_price,
      discount_amount: 0,
      line_total: p3.selling_price,
    },
    {
      id: "si-8",
      sale_id: "sale-5",
      product_name_snapshot: p4.name,
      sku_snapshot: p4.sku,
      quantity: 2,
      unit_price: p4.selling_price,
      discount_amount: 200,
      line_total: p4.selling_price * 2 - 200,
    },
    {
      id: "si-9",
      sale_id: "sale-6",
      product_name_snapshot: p5.name,
      sku_snapshot: p5.sku,
      quantity: 5,
      unit_price: p5.selling_price,
      discount_amount: 1500,
      line_total: p5.selling_price * 5 - 1500,
    },
    {
      id: "si-10",
      sale_id: "sale-7",
      product_name_snapshot: p2.name,
      sku_snapshot: p2.sku,
      quantity: 1,
      unit_price: p2.selling_price,
      discount_amount: 0,
      line_total: p2.selling_price,
    },
  ];

  const invoices: SampleInvoiceRow[] = [
    {
      id: "inv-1",
      invoice_type: "sales",
      invoice_number: `${cfg.invoicePrefix}-2026-4108`,
      counterparty_name: "Tanvir Rahman",
      counterparty_contact: "+8801711223344 · Banani, Dhaka",
      issue_date: "2026-12-04",
      due_date: "2026-12-04",
      payment_status: "paid",
      subtotal: p1.selling_price + p4.selling_price,
      discount_total: 500,
      tax_total: 0,
      total_amount: p1.selling_price + p4.selling_price - 500,
      terms_and_conditions: cfg.terms,
    },
    {
      id: "inv-2",
      invoice_type: "proforma",
      invoice_number: "PRO-2026-0812",
      counterparty_name: "Apex Retail Partners Ltd.",
      counterparty_contact: "procurement@apexretail.example.com",
      issue_date: "2026-12-03",
      due_date: "2026-12-18",
      payment_status: "unpaid",
      subtotal: p1.selling_price * 6 + p3.selling_price * 2,
      discount_total: 6500,
      tax_total: 0,
      total_amount: p1.selling_price * 6 + p3.selling_price * 2 - 6500,
      terms_and_conditions: "Proforma quote valid for 15 days. 50% advance to confirm batch reservation.",
    },
    {
      id: "inv-3",
      invoice_type: "sales",
      invoice_number: `${cfg.invoicePrefix}-2026-4106`,
      counterparty_name: "Apex Retail Partners Ltd.",
      counterparty_contact: "+8801911556677 · Chattogram",
      issue_date: "2026-12-03",
      due_date: "2026-12-10",
      payment_status: "partial",
      subtotal: p1.selling_price * 4 + p2.selling_price * 3,
      discount_total: 4000,
      tax_total: 0,
      total_amount: p1.selling_price * 4 + p2.selling_price * 3 - 4000,
      terms_and_conditions: cfg.terms,
    },
    {
      id: "inv-4",
      invoice_type: "purchase",
      invoice_number: "PUR-2026-0309",
      counterparty_name: "Global Direct Distribution Co.",
      counterparty_contact: "exports@globaldirect.example.com",
      issue_date: "2026-11-28",
      due_date: "2026-12-12",
      payment_status: "paid",
      subtotal: (p1.purchase_cost ?? 3000) * 15,
      discount_total: 0,
      tax_total: 4500,
      total_amount: (p1.purchase_cost ?? 3000) * 15 + 4500,
      terms_and_conditions: "Supplier commercial invoice settled via wire transfer.",
    },
    {
      id: "inv-5",
      invoice_type: "credit_note",
      invoice_number: "CN-2026-0044",
      counterparty_name: "Mehedi Hasan",
      counterparty_contact: "+8801722990011 · Sylhet",
      issue_date: "2026-11-29",
      due_date: null,
      payment_status: "paid",
      subtotal: p2.selling_price,
      discount_total: 0,
      tax_total: 0,
      total_amount: p2.selling_price,
      terms_and_conditions: "Credit note issued for verified return; redeemable on next order.",
    },
  ];

  const invoiceItems: SampleInvoiceItemRow[] = [
    {
      id: "ii-1",
      invoice_id: "inv-1",
      description: p1.name,
      sku: p1.sku,
      quantity: 1,
      unit_price: p1.selling_price,
      discount: 500,
      tax: 0,
      line_total: p1.selling_price - 500,
    },
    {
      id: "ii-2",
      invoice_id: "inv-1",
      description: p4.name,
      sku: p4.sku,
      quantity: 1,
      unit_price: p4.selling_price,
      discount: 0,
      tax: 0,
      line_total: p4.selling_price,
    },
    {
      id: "ii-3",
      invoice_id: "inv-2",
      description: p1.name,
      sku: p1.sku,
      quantity: 6,
      unit_price: p1.selling_price,
      discount: 4500,
      tax: 0,
      line_total: p1.selling_price * 6 - 4500,
    },
    {
      id: "ii-4",
      invoice_id: "inv-2",
      description: p3.name,
      sku: p3.sku,
      quantity: 2,
      unit_price: p3.selling_price,
      discount: 2000,
      tax: 0,
      line_total: p3.selling_price * 2 - 2000,
    },
    {
      id: "ii-5",
      invoice_id: "inv-3",
      description: p1.name,
      sku: p1.sku,
      quantity: 4,
      unit_price: p1.selling_price,
      discount: 2500,
      tax: 0,
      line_total: p1.selling_price * 4 - 2500,
    },
    {
      id: "ii-6",
      invoice_id: "inv-3",
      description: p2.name,
      sku: p2.sku,
      quantity: 3,
      unit_price: p2.selling_price,
      discount: 1500,
      tax: 0,
      line_total: p2.selling_price * 3 - 1500,
    },
    {
      id: "ii-7",
      invoice_id: "inv-4",
      description: `${p1.name} (Wholesale Carton)`,
      sku: p1.sku,
      quantity: 15,
      unit_price: p1.purchase_cost ?? 3000,
      discount: 0,
      tax: 4500,
      line_total: (p1.purchase_cost ?? 3000) * 15 + 4500,
    },
    {
      id: "ii-8",
      invoice_id: "inv-5",
      description: `Return Credit — ${p2.name}`,
      sku: p2.sku,
      quantity: 1,
      unit_price: p2.selling_price,
      discount: 0,
      tax: 0,
      line_total: p2.selling_price,
    },
  ];

  return {
    sales,
    saleItems,
    products: cfg.products,
    warehouses: cfg.warehouses,
    customers: SHARED_CUSTOMERS,
    invoices,
    invoiceItems,
    businessSettings: cfg.businessSettings,
  };
}
