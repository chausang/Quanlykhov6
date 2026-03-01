
export enum TransactionType {
  IMPORT = 'IMPORT',
  EXPORT = 'EXPORT',
  ADJUST = 'ADJUST',
  TRANSFER = 'TRANSFER',
  MAINTENANCE = 'MAINTENANCE',
  // Added IN and OUT for compatibility with store and views
  IN = 'IMPORT',
  OUT = 'EXPORT'
}

export enum AssetStatus {
  IN_STOCK = 'IN_STOCK',
  IN_USE = 'IN_USE',
  MAINTENANCE = 'MAINTENANCE',
  SCRAPPED = 'SCRAPPED',
  // Added statuses used in Assets.tsx
  AVAILABLE = 'IN_STOCK',
  UNDER_REPAIR = 'MAINTENANCE',
  RETIRED = 'SCRAPPED'
}

export enum UserRole {
  ADMIN = 'ADMIN',
  INVENTORY_MANAGER = 'INVENTORY_MANAGER',
  TECHNICIAN = 'TECHNICIAN',
  READ_ONLY = 'READ_ONLY'
}

export interface Permission {
  id: string;
  name: string;
  module: 'inventory' | 'maintenance' | 'assets' | 'settings' | 'reports' | 'users';
  action: 'view' | 'create' | 'edit' | 'delete' | 'manage';
}

export interface Role {
  id: string;
  name: string;
  type: UserRole;
  permissions: string[]; // List of permission IDs
}

export interface User {
  id: string;
  username: string;
  password?: string;
  fullName: string;
  roleId: string;
  department: string;
  status: 'active' | 'inactive';
}

export interface InventoryItem {
  warehouseId: string;
  materialId: string;
  quantity: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  note?: string;
  warehouseId?: string;
  createdAt?: string;
}

export interface SubCategory {
  id: string;
  name: string;
  parentId: string;
  note: string;
}

export interface EquipmentType {
  id: string;
  name: string;
  note: string;
  attributes?: string[];
}

export interface Product {
  id: string;
  name: string;
  categoryId: string; // Có thể chứa ID của Category hoặc SubCategory
  sku: string;
  unit: string;
  quantity: number;
  minThreshold: number;
  // Added minStock for compatibility with constants.tsx
  minStock: number;
  price: number; 
  salePrice: number; 
  warehouseId: string;
  expiryDate?: string; 
  status: 'active' | 'inactive'; 
  departmentId?: string; 
  zoneId?: string;
  note?: string; 
  createdAt?: string;
  // Added isComponent for compatibility with Inventory.tsx
  isComponent?: boolean;
  // Flags for unified handling
  isComputer?: boolean;
  isEquipment?: boolean;
}

export interface Computer {
  id: string;
  managementCode: string; // MÃ QUẢN LÝ
  department: string;     // KHOA/ PHÒNG
  departmentId?: string;  // ID Khoa phòng
  assignedTo?: string;    // Người dùng (Người nhận cấp phát)
  assignmentDate?: string;// NGÀY CẤP PHÁT
  realRoom: string;       // PHÒNG THỰC TẾ
  pcName: string;         // TÊN MÁY
  pcType: string;         // LOẠI MÁY (Máy bộ / Lắp ráp)
  model: string;          // MODEL
  serial: string;         // SERIAL
  cpu: string;            // CPU
  os: string;             // HĐH
  hdd: string;            // HDD
  ssd: string;            // SSD
  ram: string;            // RAM
  monitor: string;        // MÀN HÌNH
  monitorModel: string;   // MODEL MH
  monitorSerial: string;  // SERIAL MH
  keyboard: string;       // BÀN PHÍM
  mouse: string;          // CHUỘT
  printer: string;        // MÁY IN
  scanner: string;        // MÁY QUÉT
  vga: string;            // VGA
  capture: string;        // CAPTURE
  mac: string;            // MAC
  note: string;           // GHI CHÚ
  createdAt?: string;
  status?: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'RECLAIMED';
  warehouseId?: string;   // ID Kho lưu trữ
  zoneId?: string;        // ID Khu vực/Phòng
  // Reclamation fields
  reclaimWarehouseId?: string;
  reclaimReason?: string;
  reclaimDate?: string;
  reclaimReportStatus?: 'chưa gởi' | 'đã gởi';
  reclaimReportDate?: string;
  // Reclamation fields for tracking old unit
  previousDepartment?: string;
  previousDepartmentId?: string;
  // Maintenance fields added for unified Technical management
  maintenanceSchedule?: 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'none';
  maintenanceTasks?: string[];
  lastMaintenance?: string;
  nextMaintenance?: string;
  maintenanceInCharge?: string;
}

export interface Equipment extends Omit<Product, 'categoryId' | 'status'> {
  productId: string; 
  type: string;
  serial: string;
  brand: string;
  model: string;
  location: string;
  purchaseDate: string;
  warrantyUntil: string;
  status: AssetStatus;
  assignedTo?: string;
  departmentId?: string;
  customFields?: { label: string; value: string }[];
  maintenanceSchedule?: 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'none';
  maintenanceTasks?: string[];
  lastMaintenance?: string;
  nextMaintenance?: string;
  maintenanceInCharge?: string;
  // Added fields for Assets view compatibility
  code?: string;
  userId?: string;
  department?: string;
  previousDepartment?: string;
  previousDepartmentId?: string;
  installedComponents?: { materialId: string; installedAt: string }[];
}

export interface AssetComponent {
  id: string;
  equipmentId: string;
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unit: string;
  installDate: string;
  performer: string;
  note: string;
}

export interface AssetAssignment {
  id: string;
  equipmentId?: string;
  productId?: string;
  recipient: string;
  departmentId: string;
  departmentName: string;
  assignedDate: string;
  returnedDate?: string;
  status: 'ACTIVE' | 'RETURNED';
  note: string;
  quantity?: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  date: string;
  productId: string;
  quantity: number;
  note: string;
  user: string;
  supplierId?: string; 
  warehouseId?: string;
  price?: number;
  exportTypeId?: string; 
  departmentId?: string; 
  // Added for compatibility with store.ts and views
  materialId?: string;
  fromWarehouseId?: string;
  toWarehouseId?: string;
  createdBy?: string;
}

export interface ReplacementPart {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unit: string;
  oldPartAction: string; // Changed from enum to string to support "Giữ lại" + text
}

// Updated RepairStatus to include values used in Maintenance.tsx
export type RepairStatus = 'waiting' | 'repairing' | 'completed' | 'unrepairable' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  type: 'repair' | 'preventive';
  reportedDate: string;
  reporter: string;
  errorDescription: string;
  repairUnit: string;
  status: RepairStatus;
  cost: number;
  completionDate?: string;
  parts: ReplacementPart[];
  note: string;
  // Added fields used in Maintenance.tsx
  assetId?: string;
  title?: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  replacedMaterials?: any[];
  createdAt?: string;
  locked?: boolean;
  unlockReason?: string;
  history?: {
    timestamp: string;
    user: string;
    action: string;
    details: string;
  }[];
}

export interface Warehouse {
  id: string;
  name: string;
  address: string;
  area: string;
  manager: string;
  createdAt?: string;
  // Added location for compatibility with constants.tsx
  location?: string;
}

export interface Zone {
  id: string;
  code: string;
  name: string;
  warehouseId?: string;
  departmentId?: string;
  categoryIds?: string[];
  capacity: number;
  currentItems: number;
  note: string;
  status: 'active' | 'inactive';
  lastUpdated: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  taxCode: string;
  note?: string;
  createdAt?: string;
}

export interface Department {
  id: string;
  name: string;
  note?: string;
  createdAt?: string;
}

export interface ExportType {
  id: string;
  name: string;
  note?: string;
  createdAt?: string;
}

export interface ConditionType {
  id: string;
  name: string;
  note?: string;
  createdAt?: string;
}

export interface ProcessingStatus {
  id: string;
  name: string;
  note?: string;
  createdAt?: string;
}

export interface DashboardStats {
  totalProducts: number;
  inventoryValue: number;
  lowStockCount: number;
  dailyTransactions: number;
  changeTrends: {
    products: number;
    value: number;
  };
}

export interface AppSettings {
  programName: string;
  slogan: string;
  brandName: string;
  visibleItemIds: string[]; 
  customGroupLabels?: Record<string, string>; 
  customItemLabels?: Record<string, string>;  
  zoomLevel?: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  action: string;
  details: string;
}

export interface CancelledReceipt {
  id: string;
  receiptCode: string;
  receiptType: 'IMPORT' | 'EXPORT';
  reason: string;
  cancelledDate: string;
  cancelledBy: string;
  note: string;
}

// Compatibility aliases for store.ts
export type Material = Product;
export type MaterialCategory = Category;
export type ITAsset = Equipment;
export type MaintenanceTicket = MaintenanceRecord;
