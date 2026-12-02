export interface InventoryRow {
  id: string;
  product_id: string;
  warehouse_id: string;
  batch_number: string;
  quantity_on_hand: number;
  unit_landed_cost: number;
  expiry_date?: string | null;
}

export interface WarehouseRow {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  capacity?: number;
}

export interface ProductSummary {
  id: string;
  sku: string;
  name: string;
  min_stock: number;
  purchase_cost: number;
  selling_price?: number;
  unit?: string;
}

export interface MovementRow {
  id: string;
  product_id: string;
  warehouse_id: string;
  batch_number: string;
  movement_type: string;
  quantity_delta: number;
  quantity_after: number;
  notes: string;
  created_at: string;
}

export interface InventorySamplePayload {
  warehouses: WarehouseRow[];
  products: ProductSummary[];
  inventory: InventoryRow[];
  movements: MovementRow[];
}

export const SAMPLE_INVENTORY_DATA: InventorySamplePayload = {
  warehouses: [
    {
      id: "wh-banani",
      name: "Banani Flagship Vault",
      code: "WH-DHK-01",
      address: "Road 11, Banani, Dhaka",
      capacity: 450,
    },
    {
      id: "wh-cargo",
      name: "Dhaka Air Cargo Hub",
      code: "WH-DAC-02",
      address: "Uttara Sector 7 Customs Bond",
      capacity: 600,
    },
    {
      id: "wh-ctg",
      name: "Chattogram Express Depot",
      code: "WH-CTG-03",
      address: "GEC Circle, Chattogram",
      capacity: 250,
    },
  ],
  products: [
    {
      id: "prod-khamrah",
      sku: "AUR-KHM-100",
      name: "Lattafa Khamrah EDP 100ml",
      min_stock: 25,
      purchase_cost: 2250,
      selling_price: 4500,
      unit: "bottle",
    },
    {
      id: "prod-cdnim",
      sku: "AUR-CDNIM-105",
      name: "Armaf Club de Nuit Intense Man 105ml",
      min_stock: 24,
      purchase_cost: 2400,
      selling_price: 4800,
      unit: "bottle",
    },
    {
      id: "prod-hawas",
      sku: "AUR-HAW-100",
      name: "Rasasi Hawas for Men EDP 100ml",
      min_stock: 20,
      purchase_cost: 3100,
      selling_price: 6000,
      unit: "bottle",
    },
    {
      id: "prod-aog",
      sku: "AUR-AOG-60",
      name: "Al Haramain Amber Oud Gold 60ml",
      min_stock: 18,
      purchase_cost: 3200,
      selling_price: 6200,
      unit: "bottle",
    },
    {
      id: "prod-br540",
      sku: "AUR-BR540-70",
      name: "MFK Baccarat Rouge 540 Extrait 70ml",
      min_stock: 6,
      purchase_cost: 34500,
      selling_price: 49500,
      unit: "bottle",
    },
    {
      id: "prod-oudglory",
      sku: "AUR-BAO-100",
      name: "Bade'e Al Oud (Oud for Glory) 100ml",
      min_stock: 20,
      purchase_cost: 2100,
      selling_price: 4200,
      unit: "bottle",
    },
    {
      id: "prod-royaloud",
      sku: "AUR-RO-50",
      name: "Vintage Royal Oud Heritage 50ml",
      min_stock: 10,
      purchase_cost: 4100,
      selling_price: 7800,
      unit: "bottle",
    },
    {
      id: "prod-attar",
      sku: "AUR-DAH-12",
      name: "Cambodian Dehn Al Oud Pure Oil 12ml",
      min_stock: 15,
      purchase_cost: 5200,
      selling_price: 9500,
      unit: "tola",
    },
    {
      id: "prod-bakhoor",
      sku: "AUR-BKH-40",
      name: "Riyadh Royal Bakhoor Chips 40g",
      min_stock: 15,
      purchase_cost: 1150,
      selling_price: 2400,
      unit: "jar",
    },
  ],
  inventory: [
    {
      id: "inv-1",
      product_id: "prod-khamrah",
      warehouse_id: "wh-banani",
      batch_number: "BCH-DXB-2611",
      quantity_on_hand: 14,
      unit_landed_cost: 2280,
      expiry_date: "2028-11-30",
    },
    {
      id: "inv-2",
      product_id: "prod-khamrah",
      warehouse_id: "wh-cargo",
      batch_number: "BCH-DXB-2610",
      quantity_on_hand: 86,
      unit_landed_cost: 2240,
      expiry_date: "2028-10-31",
    },
    {
      id: "inv-3",
      product_id: "prod-cdnim",
      warehouse_id: "wh-banani",
      batch_number: "BCH-UAE-2609",
      quantity_on_hand: 48,
      unit_landed_cost: 2420,
      expiry_date: "2029-03-31",
    },
    {
      id: "inv-4",
      product_id: "prod-hawas",
      warehouse_id: "wh-banani",
      batch_number: "BCH-KSA-2608",
      quantity_on_hand: 8,
      unit_landed_cost: 3150,
      expiry_date: "2028-08-30",
    },
    {
      id: "inv-5",
      product_id: "prod-aog",
      warehouse_id: "wh-cargo",
      batch_number: "BCH-KSA-2611",
      quantity_on_hand: 62,
      unit_landed_cost: 3220,
      expiry_date: "2029-01-31",
    },
    {
      id: "inv-6",
      product_id: "prod-br540",
      warehouse_id: "wh-banani",
      batch_number: "BCH-PAR-2605",
      quantity_on_hand: 9,
      unit_landed_cost: 34800,
      expiry_date: "2029-05-31",
    },
    {
      id: "inv-7",
      product_id: "prod-oudglory",
      warehouse_id: "wh-ctg",
      batch_number: "BCH-DXB-2607",
      quantity_on_hand: 54,
      unit_landed_cost: 2120,
      expiry_date: "2028-07-31",
    },
    {
      id: "inv-8",
      product_id: "prod-royaloud",
      warehouse_id: "wh-ctg",
      batch_number: "BCH-KSA-2403",
      quantity_on_hand: 18,
      unit_landed_cost: 4150,
      expiry_date: "2027-02-15",
    },
    {
      id: "inv-9",
      product_id: "prod-attar",
      warehouse_id: "wh-banani",
      batch_number: "BCH-RYD-2611",
      quantity_on_hand: 0,
      unit_landed_cost: 5250,
      expiry_date: "2030-11-30",
    },
    {
      id: "inv-10",
      product_id: "prod-bakhoor",
      warehouse_id: "wh-cargo",
      batch_number: "BCH-JED-2501",
      quantity_on_hand: 72,
      unit_landed_cost: 1180,
      expiry_date: "2027-01-20",
    },
  ],
  movements: [
    {
      id: "mov-1",
      product_id: "prod-khamrah",
      warehouse_id: "wh-cargo",
      batch_number: "BCH-DXB-2610",
      movement_type: "stock_in",
      quantity_delta: 50,
      quantity_after: 86,
      notes: "Air cargo batch cleared from Dubai Hub (AWB #772-914)",
      created_at: "2026-12-01T14:25:00Z",
    },
    {
      id: "mov-2",
      product_id: "prod-hawas",
      warehouse_id: "wh-banani",
      batch_number: "BCH-KSA-2608",
      movement_type: "stock_out",
      quantity_delta: -6,
      quantity_after: 8,
      notes: "Banani flagship boutique counter & Facebook Live orders",
      created_at: "2026-12-01T11:40:00Z",
    },
    {
      id: "mov-3",
      product_id: "prod-aog",
      warehouse_id: "wh-cargo",
      batch_number: "BCH-KSA-2611",
      movement_type: "transfer_out",
      quantity_delta: -12,
      quantity_after: 62,
      notes: "Dispatched to Banani Flagship Vault for weekend showcase",
      created_at: "2026-11-30T17:10:00Z",
    },
    {
      id: "mov-4",
      product_id: "prod-br540",
      warehouse_id: "wh-banani",
      batch_number: "BCH-PAR-2605",
      movement_type: "stock_in",
      quantity_delta: 4,
      quantity_after: 9,
      notes: "Grasse Paris courier consignment verified intact",
      created_at: "2026-11-29T15:05:00Z",
    },
    {
      id: "mov-5",
      product_id: "prod-attar",
      warehouse_id: "wh-banani",
      batch_number: "BCH-RYD-2611",
      movement_type: "stock_out",
      quantity_delta: -5,
      quantity_after: 0,
      notes: "VIP corporate gift box fulfillment — reorder triggered",
      created_at: "2026-11-28T19:30:00Z",
    },
    {
      id: "mov-6",
      product_id: "prod-cdnim",
      warehouse_id: "wh-banani",
      batch_number: "BCH-UAE-2609",
      movement_type: "adjustment",
      quantity_delta: 2,
      quantity_after: 48,
      notes: "Cycle count reconciliation — shelf audit passed",
      created_at: "2026-11-27T10:15:00Z",
    },
  ],
};
