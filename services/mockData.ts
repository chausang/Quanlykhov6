
// Fix: Import correct types from types.ts
import { Department, Product, Equipment, MaintenanceRecord, AssetStatus } from '../types';

// Fix: Updated INITIAL_KHOA to use Department type
export const INITIAL_KHOA: Department[] = [
  { id: 'K01', name: 'Khoa Nội' },
  { id: 'K02', name: 'Khoa Ngoại' },
  { id: 'K03', name: 'Phòng Kỹ thuật' },
];

// Fix: Updated INITIAL_VATTU to use Product type
export const INITIAL_VATTU: Product[] = [
  // Added missing minStock property
  { id: 'p_vt01', sku: 'VT01', name: 'Mực máy in HP', price: 450000, salePrice: 450000, quantity: 10, minThreshold: 2, minStock: 2, categoryId: 'cat_1', unit: 'Cái', warehouseId: 'WH002', status: 'active' },
  { id: 'p_vt02', sku: 'VT02', name: 'Trống (Drum) HP 12A', price: 250000, salePrice: 250000, quantity: 5, minThreshold: 1, minStock: 1, categoryId: 'cat_1', unit: 'Cái', warehouseId: 'WH002', status: 'active' },
  { id: 'p_vt03', sku: 'VT03', name: 'Gạt mực', price: 80000, salePrice: 80000, quantity: 20, minThreshold: 5, minStock: 5, categoryId: 'cat_1', unit: 'Cái', warehouseId: 'WH002', status: 'active' },
  { id: 'p_vt04', sku: 'VT04', name: 'Lô sấy', price: 600000, salePrice: 600000, quantity: 2, minThreshold: 1, minStock: 1, categoryId: 'cat_1', unit: 'Cái', warehouseId: 'WH002', status: 'active' },
];

// Fix: Updated INITIAL_THIETBI to use Equipment type and added missing 'type' property
export const INITIAL_THIETBI: Equipment[] = [
  // Added missing minStock property
  { id: 'e1', productId: 'p_vt01', type: 'Máy in', serial: 'S123456', name: 'Máy in HP LaserJet 1020', brand: 'HP', model: 'LJ1020', departmentId: 'K01', status: AssetStatus.IN_USE, purchaseDate: '2023-01-15', sku: 'PRK01001', unit: 'Cái', quantity: 1, minThreshold: 1, minStock: 1, price: 3000000, salePrice: 0, warehouseId: 'WH002', location: 'Tầng 1', warrantyUntil: '2024-01-15' },
  { id: 'e2', productId: 'p_vt01', type: 'Máy in', serial: 'S123457', name: 'Máy in Canon LBP2900', brand: 'Canon', model: 'LBP2900', departmentId: 'K01', status: AssetStatus.IN_STOCK, purchaseDate: '2022-05-20', sku: 'PRK01002', unit: 'Cái', quantity: 1, minThreshold: 1, minStock: 1, price: 4000000, salePrice: 0, warehouseId: 'WH002', location: 'Kho', warrantyUntil: '2023-05-20' },
  { id: 'e3', productId: 'p_vt01', type: 'Máy in', serial: 'S223456', name: 'Máy in Brother MFC-L2701D', brand: 'Brother', model: 'L2701D', departmentId: 'K02', status: AssetStatus.IN_USE, purchaseDate: '2023-06-10', sku: 'PRK02001', unit: 'Cái', quantity: 1, minThreshold: 1, minStock: 1, price: 5000000, salePrice: 0, warehouseId: 'WH002', location: 'Tầng 2', warrantyUntil: '2024-06-10' },
];

// Fix: Updated INITIAL_SUACHUA to use MaintenanceRecord type
export const INITIAL_SUACHUA: MaintenanceRecord[] = [
  { id: 'MR001', equipmentId: 'e1', reportedDate: '2023-11-20', type: 'repair', reporter: 'Admin', errorDescription: 'Thay mực định kỳ', repairUnit: 'Nội bộ', status: 'completed', cost: 900000, parts: [], note: '' },
  { id: 'MR002', equipmentId: 'e2', reportedDate: '2023-12-05', type: 'repair', reporter: 'Admin', errorDescription: 'Thay trống do bản in mờ', repairUnit: 'Nội bộ', status: 'completed', cost: 250000, parts: [], note: '' },
];
