export type RoleKey =
  | "owner"
  | "admin"
  | "manager"
  | "accountant"
  | "inventory_manager"
  | "salesperson"
  | "viewer";

export type PermissionKey =
  | "dashboard.read"
  | "products.read"
  | "products.write"
  | "categories.manage"
  | "inventory.read"
  | "inventory.write"
  | "sales.read"
  | "sales.write"
  | "customers.read"
  | "customers.write"
  | "suppliers.read"
  | "suppliers.write"
  | "purchases.read"
  | "purchases.write"
  | "finance.read"
  | "finance.write"
  | "settings.manage"
  | "members.manage"
  | "audit.read";

export const ROLE_LABELS: Record<RoleKey, string> = {
  owner: "Owner",
  admin: "Administrator",
  manager: "Manager",
  accountant: "Accountant",
  inventory_manager: "Inventory Manager",
  salesperson: "Salesperson",
  viewer: "Viewer",
};

const ALL_PERMISSIONS: PermissionKey[] = [
  "dashboard.read",
  "products.read",
  "products.write",
  "categories.manage",
  "inventory.read",
  "inventory.write",
  "sales.read",
  "sales.write",
  "customers.read",
  "customers.write",
  "suppliers.read",
  "suppliers.write",
  "purchases.read",
  "purchases.write",
  "finance.read",
  "finance.write",
  "settings.manage",
  "members.manage",
  "audit.read",
];

export const ROLE_PERMISSIONS: Record<RoleKey, PermissionKey[]> = {
  owner: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS,
  manager: [
    "dashboard.read",
    "products.read",
    "products.write",
    "categories.manage",
    "inventory.read",
    "inventory.write",
    "sales.read",
    "sales.write",
    "customers.read",
    "customers.write",
    "suppliers.read",
    "suppliers.write",
    "purchases.read",
    "purchases.write",
    "finance.read",
    "audit.read",
  ],
  accountant: [
    "dashboard.read",
    "sales.read",
    "purchases.read",
    "suppliers.read",
    "finance.read",
    "finance.write",
    "audit.read",
  ],
  inventory_manager: [
    "dashboard.read",
    "products.read",
    "products.write",
    "categories.manage",
    "inventory.read",
    "inventory.write",
    "suppliers.read",
    "purchases.read",
    "purchases.write",
  ],
  salesperson: [
    "dashboard.read",
    "products.read",
    "inventory.read",
    "sales.read",
    "sales.write",
    "customers.read",
    "customers.write",
  ],
  viewer: ["dashboard.read", "products.read", "inventory.read", "sales.read"],
};

export const ROUTE_REQUIRED_PERMISSION: Record<string, PermissionKey> = {
  "/": "dashboard.read",
  "/analytics": "dashboard.read",
  "/inventory": "inventory.read",
  "/products": "products.read",
  "/categories-brands": "categories.manage",
  "/sales": "sales.read",
  "/orders": "sales.read",
  "/customers": "customers.read",
  "/suppliers": "suppliers.read",
  "/purchases": "purchases.read",
  "/import-management": "purchases.read",
  "/shipping-logistics": "purchases.read",
  "/finance": "finance.read",
  "/expenses": "finance.read",
  "/marketing-ads": "dashboard.read",
  "/reports": "dashboard.read",
  "/ai-assistant": "dashboard.read",
  "/settings": "settings.manage",
};

export interface RolePortalMeta {
  key: RoleKey;
  label: string;
  portalName: string;
  scope: string;
  isFullControl: boolean;
  isReadOnly: boolean;
  routes: string[];
}

const ALL_MODULE_ROUTES: string[] = Object.keys(ROUTE_REQUIRED_PERMISSION);

export const ROLE_PORTALS: Record<RoleKey, RolePortalMeta> = {
  owner: {
    key: "owner",
    label: "Owner",
    portalName: "Owner Command Portal",
    scope: "Full Organization, Billing & Team Control",
    isFullControl: true,
    isReadOnly: false,
    routes: ALL_MODULE_ROUTES,
  },
  admin: {
    key: "admin",
    label: "Administrator",
    portalName: "Admin Control Portal",
    scope: "Full Operations, Modules & Team Governance",
    isFullControl: true,
    isReadOnly: false,
    routes: ALL_MODULE_ROUTES,
  },
  manager: {
    key: "manager",
    label: "Manager",
    portalName: "Operations Manager Portal",
    scope: "Daily Operations, Supply, Sales & Approvals",
    isFullControl: false,
    isReadOnly: false,
    routes: [
      "/",
      "/analytics",
      "/inventory",
      "/products",
      "/categories-brands",
      "/sales",
      "/orders",
      "/customers",
      "/suppliers",
      "/purchases",
      "/import-management",
      "/shipping-logistics",
      "/finance",
      "/marketing-ads",
      "/reports",
      "/ai-assistant",
    ],
  },
  accountant: {
    key: "accountant",
    label: "Accountant",
    portalName: "Finance & Audit Portal",
    scope: "Treasury, P&L, Expenses, Tax & Ledgers",
    isFullControl: false,
    isReadOnly: false,
    routes: [
      "/",
      "/analytics",
      "/sales",
      "/purchases",
      "/suppliers",
      "/finance",
      "/expenses",
      "/reports",
      "/ai-assistant",
    ],
  },
  inventory_manager: {
    key: "inventory_manager",
    label: "Inventory Manager",
    portalName: "Warehouse & Supply Portal",
    scope: "Multi-Vault Stock, Catalog, POs, Import & Freight",
    isFullControl: false,
    isReadOnly: false,
    routes: [
      "/",
      "/inventory",
      "/products",
      "/categories-brands",
      "/suppliers",
      "/purchases",
      "/import-management",
      "/shipping-logistics",
      "/reports",
    ],
  },
  salesperson: {
    key: "salesperson",
    label: "Sales Staff",
    portalName: "Sales & POS Portal",
    scope: "Quick POS, Orders, Invoicing & Customer CRM",
    isFullControl: false,
    isReadOnly: false,
    routes: ["/", "/sales", "/orders", "/customers", "/products", "/inventory"],
  },
  viewer: {
    key: "viewer",
    label: "Viewer",
    portalName: "Executive Read-Only Portal",
    scope: "Read-Only KPIs, Analytics & Audit Reports",
    isFullControl: false,
    isReadOnly: true,
    routes: ["/", "/analytics", "/products", "/inventory", "/sales", "/reports"],
  },
};

export const ASSIGNABLE_ROLES: RoleKey[] = [
  "admin",
  "manager",
  "accountant",
  "inventory_manager",
  "salesperson",
  "viewer",
];

export function hasPermission(
  role: RoleKey,
  permission: PermissionKey,
  customPermissions: string[] = []
): boolean {
  if (role === "owner" || role === "admin") return true;
  if (customPermissions.includes(permission)) return true;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canAccessRoute(
  role: RoleKey,
  pathname: string,
  customPermissions: string[] = []
): boolean {
  if (role === "owner" || role === "admin") return true;
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const required = ROUTE_REQUIRED_PERMISSION[clean];
  if (!required) return true;
  if (customPermissions.includes(required)) return true;
  const portal = ROLE_PORTALS[role];
  if (!portal) return false;
  return portal.routes.includes(clean) && hasPermission(role, required, customPermissions);
}
