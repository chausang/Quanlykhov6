
import React from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  ClipboardCheck, 
  MoveRight, 
  ListTree, 
  Truck, 
  Warehouse as WarehouseIcon, 
  MapPin, 
  BarChart3, 
  AlertTriangle,
  Building2,
  Layers,
  Monitor,
  History,
  Wrench,
  PcCase,
  Trash2
} from 'lucide-react';
import { User, Warehouse, Product, Category, InventoryItem, Equipment, AssetStatus, MaintenanceRecord, UserRole, Role, Permission } from './types';

export const PERMISSIONS: Permission[] = [
  // Inventory
  { id: 'inv_view', name: 'Xem tồn kho', module: 'inventory', action: 'view' },
  { id: 'inv_create', name: 'Nhập/Xuất kho', module: 'inventory', action: 'create' },
  { id: 'inv_edit', name: 'Sửa vật tư', module: 'inventory', action: 'edit' },
  { id: 'inv_delete', name: 'Xóa vật tư', module: 'inventory', action: 'delete' },
  
  // Maintenance
  { id: 'maint_view', name: 'Xem bảo trì', module: 'maintenance', action: 'view' },
  { id: 'maint_update', name: 'Cập nhật trạng thái bảo trì', module: 'maintenance', action: 'edit' },
  { id: 'maint_manage', name: 'Quản lý bảo trì (Full)', module: 'maintenance', action: 'manage' },
  
  // Assets
  { id: 'asset_view', name: 'Xem tài sản', module: 'assets', action: 'view' },
  { id: 'asset_manage', name: 'Quản lý tài sản', module: 'assets', action: 'manage' },
  
  // Reports
  { id: 'report_view', name: 'Xem báo cáo', module: 'reports', action: 'view' },
  
  // Settings & Users
  { id: 'settings_manage', name: 'Quản lý cài đặt', module: 'settings', action: 'manage' },
  { id: 'users_manage', name: 'Quản lý người dùng', module: 'users', action: 'manage' },
];

export const DEFAULT_ROLES: Role[] = [
  {
    id: 'role_admin',
    name: 'Administrator',
    type: UserRole.ADMIN,
    permissions: PERMISSIONS.map(p => p.id)
  },
  {
    id: 'role_inv_manager',
    name: 'Inventory Manager',
    type: UserRole.INVENTORY_MANAGER,
    permissions: ['inv_view', 'inv_create', 'inv_edit', 'inv_delete', 'asset_view', 'report_view']
  },
  {
    id: 'role_technician',
    name: 'Technician',
    type: UserRole.TECHNICIAN,
    permissions: ['maint_view', 'maint_update', 'asset_view']
  },
  {
    id: 'role_readonly',
    name: 'Read-only User',
    type: UserRole.READ_ONLY,
    permissions: ['inv_view', 'asset_view', 'maint_view', 'report_view']
  }
];

export const MENU_ITEMS = [
  { group: 'TỔNG QUAN KHO', items: [
    { id: 'dashboard', label: 'Dashboard Kho', icon: <LayoutDashboard size={20} /> },
    { id: 'inventory-overview', label: 'Tổng quan tồn kho', icon: <Package size={20} />, badge: 2 },
  ]},
  { group: 'NGHIỆP VỤ KHO', items: [
    { id: 'import', label: 'Phiếu nhập kho', icon: <ArrowDownCircle size={20} /> },
    { id: 'export', label: 'Phiếu xuất kho', icon: <ArrowUpCircle size={20} /> },
    { id: 'stock-card', label: 'Thẻ kho', icon: <History size={20} /> },
    { id: 'audit', label: 'Kiểm kho điều chỉnh', icon: <ClipboardCheck size={20} /> },
    { id: 'transfer', label: 'Chuyển kho', icon: <MoveRight size={20} /> },
    { id: 'cancelled-receipts', label: 'Danh sách phiếu hủy', icon: <Trash2 size={20} /> },
  ]},
  { group: 'KỸ THUẬT & BẢO TRÌ', items: [
    { id: 'maintenance', label: 'Bảo trì - Sửa chữa', icon: <Wrench size={20} /> },
    { id: 'reclaimed', label: 'Thiết bị thu hồi', icon: <History size={20} /> },
  ]},
  { group: 'DANH MỤC', items: [
    { id: 'categories', label: 'Nhóm danh mục', icon: <ListTree size={20} /> },
    { id: 'products', label: 'Vật tư', icon: <Package size={20} /> },
    { id: 'computers', label: 'Máy tính', icon: <PcCase size={20} /> },
    { id: 'equipments', label: 'Thiết bị', icon: <Monitor size={20} /> },
    { id: 'suppliers', label: 'Nhà cung cấp', icon: <Truck size={20} /> },
    { id: 'departments', label: 'Khoa / Phòng', icon: <Building2 size={20} /> },
    { id: 'export-types', label: 'Loại xuất kho', icon: <Layers size={20} /> },
    { id: 'condition-types', label: 'Loại tình trạng', icon: <ClipboardCheck size={20} /> },
    { id: 'processing-statuses', label: 'Trạng thái xử lý', icon: <History size={20} /> },
  ]},
  { group: 'QUẢN LÝ VỊ TRÍ', items: [
    { id: 'warehouses', label: 'Kho hàng', icon: <WarehouseIcon size={20} /> },
    { id: 'zones', label: 'Khu vực kho', icon: <MapPin size={20} /> },
    { id: 'department-zones', label: 'Khu vực khoa phòng', icon: <Building2 size={20} /> },
  ]},
  { group: 'BÁO CÁO', items: [
    { id: 'reports', label: 'Báo cáo kho', icon: <BarChart3 size={20} /> },
    { id: 'alerts', label: 'Cảnh báo tồn kho', icon: <AlertTriangle size={20} /> },
  ]},
];

export const CATEGORIES_DATA = [
  { id: 'cat_1', name: 'Điện tử', icon: '💻', color: 'blue', note: 'Thiết bị điện tử, máy tính, điện thoại', warehouseId: 'w1', createdAt: '2023-10-15' },
  { id: 'cat_2', name: 'Thời trang', icon: '👕', color: 'indigo', note: 'Quần áo, phụ kiện thời trang', warehouseId: 'w1', createdAt: '2023-10-20' },
  { id: 'cat_3', name: 'Gia dụng', icon: '🏠', color: 'teal', note: 'Đồ dùng nhà bếp, nội thất', warehouseId: 'w1', createdAt: '2023-11-01' },
  { id: 'cat_4', name: 'Thực phẩm', icon: '🍲', color: 'orange', note: 'Hàng tiêu dùng nhanh, thực phẩm đóng gói', warehouseId: 'w2', createdAt: '2023-11-05' },
  { id: 'cat_5', name: 'Sách & VPP', icon: '📚', color: 'pink', note: 'Văn phòng phẩm và sách giáo khoa', warehouseId: 'w2', createdAt: '2023-11-12' },
  { id: 'cat_6', name: 'Mỹ phẩm', icon: '💄', color: 'rose', note: 'Sản phẩm chăm sóc sắc đẹp', warehouseId: 'w1', createdAt: '2023-12-01' },
];

// Added INITIAL constants for store.ts compatibility
export const INITIAL_USERS: User[] = [
  { id: 'u1', username: 'admin', password: '123', fullName: 'Administrator', roleId: 'role_admin', department: 'IT', status: 'active' },
  { id: 'u2', username: 'inv_mgr', password: '123', fullName: 'Inventory Manager', roleId: 'role_inv_manager', department: 'Warehouse', status: 'active' },
  { id: 'u3', username: 'tech', password: '123', fullName: 'Technician', roleId: 'role_technician', department: 'Technical', status: 'active' },
  { id: 'u4', username: 'viewer', password: '123', fullName: 'Read-only User', roleId: 'role_readonly', department: 'Management', status: 'active' },
];

export const INITIAL_WAREHOUSES: Warehouse[] = [
  { id: 'wh1', name: 'Kho Chính', address: 'Phòng 101', location: 'Phòng 101', area: '50m2', manager: 'Admin' },
];

export const INITIAL_MATERIALS: Product[] = [
  { id: 'm1', name: 'Chuột Logitech B100', categoryId: 'cat_1', sku: 'MOU-L-B100', unit: 'Cái', quantity: 10, minThreshold: 5, minStock: 5, price: 100000, salePrice: 150000, warehouseId: 'wh1', status: 'active' }
];

export const INITIAL_CATEGORIES: Category[] = CATEGORIES_DATA;

export const INITIAL_INVENTORY: InventoryItem[] = [
  { warehouseId: 'wh1', materialId: 'm1', quantity: 10 }
];

export const INITIAL_ASSETS: Equipment[] = [
  { 
    id: 'a1', 
    productId: 'm1', 
    name: 'Laptop Dell Latitude', 
    type: 'Laptop', 
    serial: 'DELL123', 
    brand: 'Dell', 
    model: 'Latitude 5420', 
    location: 'P. Hành chính', 
    purchaseDate: '2023-01-01', 
    warrantyUntil: '2025-01-01', 
    status: AssetStatus.IN_USE, 
    sku: 'LAP-001', 
    unit: 'Cái', 
    quantity: 1, 
    minThreshold: 0, 
    minStock: 0, 
    price: 20000000, 
    salePrice: 0, 
    warehouseId: 'wh1', 
    installedComponents: [], 
    code: 'LAP-001' 
  }
];

export const INITIAL_MAINTENANCE: MaintenanceRecord[] = [];
