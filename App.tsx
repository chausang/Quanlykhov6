
import React, { useState, useMemo, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import InventoryList from './components/InventoryList';
import ComputerManagement from './components/ComputerManagement';
// Added missing import for EquipmentList to fix line 210 error
import EquipmentList from './components/EquipmentList';
import InventoryOverview from './components/InventoryOverview';
import Settings from './components/Settings';
import CategoryManagement from './components/CategoryManagement';
import StockImport from './components/StockImport';
import StockExport from './components/StockExport';
import StockCard from './components/StockCard';
import StockTransfer from './components/StockTransfer';
import StockAudit from './components/StockAudit';
import WarehouseManagement from './components/WarehouseManagement';
import ZoneManagement from './components/ZoneManagement';
import DepartmentZoneManagement from './components/DepartmentZoneManagement';
import SupplierManagement from './components/SupplierManagement';
import DepartmentManagement from './components/DepartmentManagement';
import ExportTypeManagement from './components/ExportTypeManagement';
import ConditionTypeManagement from './components/ConditionTypeManagement';
import ProcessingStatusManagement from './components/ProcessingStatusManagement';
import ReportManagement from './components/ReportManagement';
import InventoryAlerts from './components/InventoryAlerts';
import MaintenanceRepair from './components/MaintenanceRepair';
import ReclaimedList from './components/ReclaimedList';
import UserManagement from './components/UserManagement';
import CancelledReceipts from './components/CancelledReceipts';
import { Product, Transaction, Category, SubCategory, EquipmentType, AppSettings, Warehouse, Zone, Supplier, Department, ExportType, Equipment, MaintenanceRecord, AssetStatus, AssetComponent, AssetAssignment, Computer, ConditionType, ProcessingStatus, User, Role, UserRole, CancelledReceipt } from './types';
import { MENU_ITEMS, INITIAL_USERS, DEFAULT_ROLES } from './constants';
import { Search, Package, ArrowDownCircle, ArrowUpCircle, User as UserIcon, LogOut, ShieldCheck, AlertTriangle, Key, Scan, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import Scanner from './components/Scanner';
import CodeGenerator from './components/CodeGenerator';

// Khai báo kiểu cho Electron API được expose từ preload
declare global {
  interface Window {
    electronAPI: {
      saveData: (table: string, items: any[]) => Promise<any>;
      loadData: (table: string) => Promise<any[]>;
      saveSettings: (settings: any) => Promise<any>;
      loadSettings: () => Promise<any>;
    }
  }
}

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  // User & Role State
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [roles, setRoles] = useState<Role[]>(DEFAULT_ROLES);
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[0]);
  const [showUserSwitcher, setShowUserSwitcher] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState<{ isOpen: boolean; targetUser?: User }>({ isOpen: false });
  const [loginCredentials, setLoginCredentials] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');

  // App Settings State
  const [settings, setSettings] = useState<AppSettings>({
    programName: 'QLKho',
    slogan: 'GIẢI PHÁP QUẢN LÝ KHO THÔNG MINH',
    brandName: 'BV ĐK Châu Đốc - Phòng CNTT\nTổ Phần cứng',
    visibleItemIds: MENU_ITEMS.flatMap(group => group.items.map(item => item.id)),
    customGroupLabels: {},
    customItemLabels: {},
    zoomLevel: 1
  });

  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
  const [computers, setComputers] = useState<Computer[]>([]);
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [exportTypes, setExportTypes] = useState<ExportType[]>([]);
  const [conditionTypes, setConditionTypes] = useState<ConditionType[]>([]);
  const [processingStatuses, setProcessingStatuses] = useState<ProcessingStatus[]>([]);
  const [cancelledReceipts, setCancelledReceipts] = useState<CancelledReceipt[]>([]);
  
  // Những state khác (đơn giản hóa cho ví dụ SQLite)
  const [zones, setZones] = useState<Zone[]>([]);
  const [equipmentTypes, setEquipmentTypes] = useState<EquipmentType[]>([]);
  const [assetComponents, setAssetComponents] = useState<AssetComponent[]>([]);
  const [assetAssignments, setAssetAssignments] = useState<AssetAssignment[]>([]);

  // Scanner & Code Generator State
  const [showScanner, setShowScanner] = useState(false);
  const [showCodeGenerator, setShowCodeGenerator] = useState<{ isOpen: boolean; value: string; label?: string }>({ isOpen: false, value: '' });

  const handleScan = (decodedText: string) => {
    // Search for the item in unified products
    const foundItem = allUnifiedProducts.find(p => 
      p.sku === decodedText || 
      (p as any).serial === decodedText || 
      (p as any).managementCode === decodedText ||
      (p as any).code === decodedText
    );
    
    if (foundItem) {
      // Navigate to the appropriate tab
      if (foundItem.isComputer) {
        setActiveTab('computers');
      } else if (foundItem.isEquipment) {
        setActiveTab('equipments');
      } else {
        setActiveTab('products');
      }
      setSearchQuery(foundItem.sku || (foundItem as any).managementCode || decodedText);
    } else {
      alert(`Không tìm thấy tài sản với mã: ${decodedText}`);
    }
  };

  const openCodeGenerator = (value: string, label?: string) => {
    setShowCodeGenerator({ isOpen: true, value, label });
  };

  // --- LOGIC PERMISSIONS ---
  const currentUserRole = useMemo(() => roles.find(r => r.id === currentUser.roleId), [currentUser, roles]);
  
  const hasPermission = (permissionId: string) => {
    if (!currentUserRole) return false;
    if (currentUserRole.type === UserRole.ADMIN) return true;
    return currentUserRole.permissions.includes(permissionId);
  };

  const canAccessTab = (tabId: string) => {
    switch (tabId) {
      case 'dashboard':
      case 'inventory-overview':
      case 'stock-card':
      case 'cancelled-receipts':
        return hasPermission('inv_view');
      case 'import':
      case 'export':
      case 'audit':
      case 'transfer':
        return hasPermission('inv_create');
      case 'maintenance':
      case 'reclaimed':
        return hasPermission('maint_view');
      case 'categories':
      case 'products':
      case 'computers':
      case 'equipments':
      case 'suppliers':
      case 'departments':
      case 'export-types':
      case 'condition-types':
      case 'processing-statuses':
      case 'warehouses':
      case 'zones':
      case 'department-zones':
        return hasPermission('inv_view') || hasPermission('asset_view');
      case 'reports':
      case 'alerts':
        return hasPermission('report_view');
      case 'settings':
        return hasPermission('settings_manage');
      case 'users':
        return hasPermission('users_manage');
      default:
        return true;
    }
  };

  // --- LOGIC SQLite: LOAD DATA ON MOUNT ---
  useEffect(() => {
    async function loadAllData() {
      if (window.electronAPI) {
        try {
          const [
            savedSettings,
            dbCategories,
            dbWarehouses,
            dbProducts,
            dbDepartments,
            dbTransactions,
            dbMaintenance,
            dbSuppliers,
            dbComputers,
            dbEquipments,
            dbSubCategories,
            dbZones,
            dbExportTypes,
            dbConditionTypes,
            dbProcessingStatuses,
            dbEquipmentTypes,
            dbAssetComponents,
            dbAssetAssignments,
            dbCancelledReceipts,
            dbUsers,
            dbRoles
          ] = await Promise.all([
            window.electronAPI.loadSettings(),
            window.electronAPI.loadData('categories'),
            window.electronAPI.loadData('warehouses'),
            window.electronAPI.loadData('products'),
            window.electronAPI.loadData('departments'),
            window.electronAPI.loadData('transactions'),
            window.electronAPI.loadData('maintenance_records'),
            window.electronAPI.loadData('suppliers'),
            window.electronAPI.loadData('computers'),
            window.electronAPI.loadData('equipments'),
            window.electronAPI.loadData('sub_categories'),
            window.electronAPI.loadData('zones'),
            window.electronAPI.loadData('export_types'),
            window.electronAPI.loadData('condition_types'),
            window.electronAPI.loadData('processing_statuses'),
            window.electronAPI.loadData('equipment_types'),
            window.electronAPI.loadData('asset_components'),
            window.electronAPI.loadData('asset_assignments'),
            window.electronAPI.loadData('cancelled_receipts'),
            window.electronAPI.loadData('users'),
            window.electronAPI.loadData('roles')
          ]);

          if (savedSettings) setSettings(savedSettings);
          setCategories(dbCategories.length ? dbCategories : []);
          setWarehouses(dbWarehouses.length ? dbWarehouses : []);
          setProducts(dbProducts.length ? dbProducts : []);
          setDepartments(dbDepartments.length ? dbDepartments : []);
          setTransactions(dbTransactions.length ? dbTransactions : []);
          setMaintenanceRecords(dbMaintenance.length ? dbMaintenance : []);
          setSuppliers(dbSuppliers.length ? dbSuppliers : []);
          setComputers(dbComputers.length ? dbComputers : []);
          setEquipments(dbEquipments.length ? dbEquipments : []);
          setSubCategories(dbSubCategories.length ? dbSubCategories : []);
          setZones(dbZones.length ? dbZones : []);
          setExportTypes(dbExportTypes.length ? dbExportTypes : []);
          setConditionTypes(dbConditionTypes.length ? dbConditionTypes : []);
          setProcessingStatuses(dbProcessingStatuses.length ? dbProcessingStatuses : []);
          setEquipmentTypes(dbEquipmentTypes.length ? dbEquipmentTypes : []);
          setAssetComponents(dbAssetComponents.length ? dbAssetComponents : []);
          setAssetAssignments(dbAssetAssignments.length ? dbAssetAssignments : []);
          setCancelledReceipts(dbCancelledReceipts.length ? dbCancelledReceipts : []);
          if (dbUsers.length) setUsers(dbUsers);
          if (dbRoles.length) setRoles(dbRoles);
        } catch (err) {
          console.error("Lỗi khi nạp dữ liệu từ SQLite:", err);
        }
      }
      setIsLoading(false);
    }
    loadAllData();
  }, []);

  // --- LOGIC SQLite: AUTO SAVE ON CHANGE ---
  useEffect(() => {
    if (!isLoading && window.electronAPI) {
      window.electronAPI.saveData('products', products);
      window.electronAPI.saveData('categories', categories);
      window.electronAPI.saveData('transactions', transactions);
      window.electronAPI.saveData('departments', departments);
      window.electronAPI.saveData('warehouses', warehouses);
      window.electronAPI.saveData('maintenance_records', maintenanceRecords);
      window.electronAPI.saveData('computers', computers);
      window.electronAPI.saveData('equipments', equipments);
      window.electronAPI.saveData('suppliers', suppliers);
      window.electronAPI.saveData('sub_categories', subCategories);
      window.electronAPI.saveData('zones', zones);
      window.electronAPI.saveData('export_types', exportTypes);
      window.electronAPI.saveData('condition_types', conditionTypes);
      window.electronAPI.saveData('processing_statuses', processingStatuses);
      window.electronAPI.saveData('equipment_types', equipmentTypes);
      window.electronAPI.saveData('asset_components', assetComponents);
      window.electronAPI.saveData('asset_assignments', assetAssignments);
      window.electronAPI.saveData('cancelled_receipts', cancelledReceipts);
      window.electronAPI.saveData('users', users);
      window.electronAPI.saveData('roles', roles);
      window.electronAPI.saveSettings(settings);
    }
  }, [products, categories, transactions, departments, warehouses, maintenanceRecords, computers, equipments, suppliers, subCategories, zones, exportTypes, equipmentTypes, assetComponents, assetAssignments, settings, isLoading, cancelledReceipts, conditionTypes, processingStatuses, users, roles]);

  // --- LOGIC UNIFIED INVENTORY ---
  const COMPUTER_CAT_ID = 'cat_computer_managed';
  const EQUIPMENT_CAT_ID = 'cat_equipment_managed';
  const categoriesWithPC = useMemo(() => [
    ...categories,
    { id: COMPUTER_CAT_ID, name: 'Hệ thống Máy tính', icon: '🖥️', color: 'indigo', note: 'Các máy tính trong tab Quản lý Máy tính' },
    { id: EQUIPMENT_CAT_ID, name: 'Thiết bị y tế/khác', icon: '🏥', color: 'emerald', note: 'Các thiết bị trong tab Quản lý Thiết bị' }
  ], [categories]);

  const allUnifiedProducts = useMemo(() => {
    const mappedComputers = computers.map(c => ({
      ...c,
      id: c.id,
      name: c.pcName,
      sku: c.managementCode,
      brand: 'Máy tính', 
      type: c.pcType,   
      categoryId: COMPUTER_CAT_ID,
      quantity: 1,
      unit: 'Bộ',
      minThreshold: 0,
      minStock: 0,
      price: 0,
      salePrice: 0,
      status: 'active' as any,
      warehouseId: c.warehouseId || 'WH002',
      isComputer: true
    }));

    const mappedEquipments = equipments.map(e => ({
      ...e,
      categoryId: EQUIPMENT_CAT_ID,
      isEquipment: true
    }));

    return [...products, ...mappedEquipments, ...mappedComputers] as Product[];
  }, [products, equipments, computers]);

  const unifiedSetProducts = (updater: React.SetStateAction<Product[]>) => {
    const newItems = typeof updater === 'function' ? updater(allUnifiedProducts) : updater;
    const nextProducts: Product[] = [];
    const nextEquipments: Equipment[] = [];
    const nextComputers: Computer[] = [];

    newItems.forEach((item: any) => {
      if (item.isComputer) {
        const original = computers.find(c => c.id === item.id);
        nextComputers.push({ ...(original || {}), ...item, pcName: item.name, managementCode: item.sku } as Computer);
      } else if (item.isEquipment) {
        nextEquipments.push(item as Equipment);
      } else {
        nextProducts.push(item as Product);
      }
    });

    setProducts(nextProducts);
    setEquipments(nextEquipments);
    setComputers(nextComputers);
  };

  const dashboardStats = useMemo(() => {
    const totalQty = products.reduce((acc, p) => acc + p.quantity, 0) + equipments.reduce((acc, e) => acc + e.quantity, 0) + computers.length;
    const totalValue = products.reduce((acc, p) => acc + (p.quantity * p.price), 0) + equipments.reduce((acc, e) => acc + (e.quantity * e.price), 0);
    const lowStock = products.filter(p => p.quantity <= p.minThreshold).length;
    const dailyCount = transactions.filter(t => new Date(t.date).toDateString() === new Date().toDateString()).length;

    return {
      totalProducts: totalQty,
      inventoryValue: totalValue,
      lowStockCount: lowStock,
      dailyTransactions: dailyCount,
      changeTrends: { products: 12, value: 8 }
    };
  }, [products, equipments, computers, transactions]);

  const renderContent = () => {
    if (isLoading) return <div className="flex items-center justify-center h-full text-slate-400">Đang khởi tạo cơ sở dữ liệu SQLite...</div>;
    
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard stats={dashboardStats} products={allUnifiedProducts} transactions={transactions} categories={categoriesWithPC} maintenanceRecords={maintenanceRecords} />;
      case 'inventory-overview':
        // Fix: Pass missing transactions and departments props to InventoryOverview
        return <InventoryOverview products={allUnifiedProducts} categories={categoriesWithPC} subCategories={subCategories} warehouses={warehouses} transactions={transactions} departments={departments} />;
      case 'products':
        return <InventoryList products={products} setProducts={setProducts} categories={categories} subCategories={subCategories} warehouses={warehouses} transactions={transactions} setTransactions={setTransactions} departments={departments} onGenerateCode={openCodeGenerator} />;
      case 'computers':
        return <ComputerManagement computers={computers} setComputers={setComputers} departments={departments} categories={categories} subCategories={subCategories} products={products} setProducts={setProducts} equipments={equipments} transactions={transactions} setTransactions={setTransactions} warehouses={warehouses} conditionTypes={conditionTypes} assetComponents={assetComponents} setAssetComponents={setAssetComponents} maintenanceRecords={maintenanceRecords} onGenerateCode={openCodeGenerator} />;
      case 'equipments':
        // Fix: Use EquipmentList which is now imported above
        return <EquipmentList equipments={equipments} setEquipments={setEquipments} products={products} setProducts={setProducts} warehouses={warehouses} departments={departments} assetComponents={assetComponents} setAssetComponents={setAssetComponents} assetAssignments={assetAssignments} setAssetAssignments={setAssetAssignments} setTransactions={setTransactions} maintenanceRecords={maintenanceRecords} equipmentTypes={equipmentTypes} setEquipmentTypes={setEquipmentTypes} categories={categories} setCategories={setCategories} conditionTypes={conditionTypes} onGenerateCode={openCodeGenerator} />;
      case 'categories':
        return <CategoryManagement 
          categories={categories} 
          setCategories={setCategories} 
          subCategories={subCategories} 
          setSubCategories={setSubCategories} 
          equipmentTypes={equipmentTypes} 
          setEquipmentTypes={setEquipmentTypes} 
          products={products} 
          setProducts={setProducts}
          equipments={equipments}
          setEquipments={setEquipments}
          computers={computers}
          setComputers={setComputers}
          transactions={transactions}
          setTransactions={setTransactions}
          warehouses={warehouses} 
        />;
      case 'suppliers':
        return <SupplierManagement suppliers={suppliers} setSuppliers={setSuppliers} transactions={transactions} setTransactions={setTransactions} warehouses={warehouses} />;
      case 'departments':
        return <DepartmentManagement departments={departments} setDepartments={setDepartments} products={allUnifiedProducts} />;
      case 'export-types':
        return <ExportTypeManagement exportTypes={exportTypes} setExportTypes={setExportTypes} transactions={transactions} />;
      case 'condition-types':
        return <ConditionTypeManagement conditionTypes={conditionTypes} setConditionTypes={setConditionTypes} />;
      case 'processing-statuses':
        return <ProcessingStatusManagement processingStatuses={processingStatuses} setProcessingStatuses={setProcessingStatuses} />;
      case 'import':
        return <StockImport categories={categoriesWithPC} subCategories={subCategories} products={allUnifiedProducts} setProducts={unifiedSetProducts} setTransactions={setTransactions} transactions={transactions} suppliers={suppliers} warehouses={warehouses} setCancelledReceipts={setCancelledReceipts} currentUser={currentUser} />;
      case 'export':
        return <StockExport categories={categoriesWithPC} subCategories={subCategories} products={allUnifiedProducts} setProducts={unifiedSetProducts} setTransactions={setTransactions} transactions={transactions} warehouses={warehouses} departments={departments} exportTypes={exportTypes} setCancelledReceipts={setCancelledReceipts} currentUser={currentUser} />;
      case 'maintenance':
        const technicalAssets = allUnifiedProducts.filter(p => p.isEquipment || p.isComputer) as any as Equipment[];
        return <MaintenanceRepair equipments={technicalAssets} setEquipments={unifiedSetProducts as any} products={products} setProducts={setProducts} records={maintenanceRecords} setRecords={setMaintenanceRecords} transactions={transactions} setTransactions={setTransactions} warehouses={warehouses} departments={departments} processingStatuses={processingStatuses} />;
      case 'reclaimed':
        return <ReclaimedList computers={computers} equipments={equipments} products={products} warehouses={warehouses} departments={departments} />;
      // Added missing case for 'transfer' tab
      case 'transfer':
        return <StockTransfer products={allUnifiedProducts} setProducts={unifiedSetProducts} setTransactions={setTransactions} transactions={transactions} warehouses={warehouses} />;
      // Added missing case for 'stock-card' tab
      case 'stock-card':
        return <StockCard products={allUnifiedProducts} transactions={transactions} warehouses={warehouses} suppliers={suppliers} categories={categoriesWithPC} subCategories={subCategories} />;
      // Added missing case for 'audit' tab
      case 'audit':
        return <StockAudit products={allUnifiedProducts} setProducts={unifiedSetProducts} setTransactions={setTransactions} transactions={transactions} warehouses={warehouses} />;
      case 'cancelled-receipts':
        return <CancelledReceipts cancelledReceipts={cancelledReceipts} />;
      // Added missing case for 'alerts' tab
      case 'alerts':
        return <InventoryAlerts products={allUnifiedProducts} />;
      case 'warehouses':
        return <WarehouseManagement warehouses={warehouses} setWarehouses={setWarehouses} products={allUnifiedProducts} setProducts={unifiedSetProducts} setCategories={setCategories} />;
      case 'zones':
        return <ZoneManagement zones={zones} setZones={setZones} warehouses={warehouses} categories={categoriesWithPC} />;
      case 'department-zones':
        return <DepartmentZoneManagement zones={zones} setZones={setZones} departments={departments} categories={categoriesWithPC} products={allUnifiedProducts} setProducts={unifiedSetProducts} />;
      case 'reports':
        return <ReportManagement products={allUnifiedProducts} transactions={transactions} categories={categoriesWithPC} subCategories={subCategories} equipmentTypes={equipmentTypes} suppliers={suppliers} warehouses={warehouses} />;
      case 'settings':
        return <Settings settings={settings} onSettingsChange={setSettings} data={{ categories, setCategories, subCategories, setSubCategories, products, setProducts, equipments, setEquipments, computers, setComputers, warehouses, setWarehouses, zones, setZones, suppliers, setSuppliers, departments, setDepartments, exportTypes, setExportTypes, conditionTypes, setConditionTypes, processingStatuses, setProcessingStatuses, transactions, setTransactions, maintenanceRecords, setMaintenanceRecords, equipmentTypes, setEquipmentTypes, assetComponents, setAssetComponents, assetAssignments, setAssetAssignments }} onOpenUsers={() => setActiveTab('users')} />;
      case 'users':
        return <UserManagement 
          users={users} 
          roles={roles} 
          onUpdateUsers={setUsers} 
          onUpdateRoles={setRoles} 
          onSelectUser={(user) => {
            setLoginCredentials({ username: user.username, password: '' });
            setShowLoginModal({ isOpen: true, targetUser: user });
          }} 
        />;
      default:
        return <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400"><Package size={64} className="mb-4 opacity-20" /><h2 className="text-xl font-medium">Tính năng đang phát triển</h2></div>;
    }
  };

  const getActiveTabTitle = () => {
    const item = MENU_ITEMS.flatMap(g => g.items).find(i => i.id === activeTab);
    return item?.label || activeTab;
  };

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const user = users.find(u => u.username === loginCredentials.username && (u.password || '123') === loginCredentials.password);
    if (user) {
      setCurrentUser(user);
      setShowLoginModal({ isOpen: false });
      setLoginCredentials({ username: '', password: '' });
      setLoginError('');
      setActiveTab('dashboard');
    } else {
      setLoginError('Tên đăng nhập hoặc mật khẩu không chính xác!');
    }
  };

  const handleZoomIn = () => {
    setSettings(prev => ({ ...prev, zoomLevel: Math.min((prev.zoomLevel || 1) + 0.1, 2) }));
  };

  const handleZoomOut = () => {
    setSettings(prev => ({ ...prev, zoomLevel: Math.max((prev.zoomLevel || 1) - 0.1, 0.5) }));
  };

  const handleResetZoom = () => {
    setSettings(prev => ({ ...prev, zoomLevel: 1 }));
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden" style={{ zoom: settings.zoomLevel || 1 }}>
      {showLoginModal.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md p-8 rounded-3xl shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mb-4 shadow-inner">
                <ShieldCheck size={32} />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">Xác thực người dùng</h2>
              <p className="text-slate-500 text-sm mt-1">Vui lòng nhập thông tin để chuyển tài khoản</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Tên đăng nhập</label>
                <div className="relative">
                  <UserIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    autoFocus
                    value={loginCredentials.username}
                    onChange={e => setLoginCredentials({ ...loginCredentials, username: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Nhập username..."
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5 ml-1">Mật khẩu</label>
                <div className="relative">
                  <Key size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={loginCredentials.password}
                    onChange={e => setLoginCredentials({ ...loginCredentials, password: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              {loginError && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2 text-rose-600 text-sm animate-shake">
                  <AlertTriangle size={16} />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowLoginModal({ isOpen: false });
                    setLoginCredentials({ username: '', password: '' });
                    setLoginError('');
                  }}
                  className="flex-1 px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
                >
                  Đăng nhập
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        settings={settings} 
        currentUser={currentUser}
        roles={roles}
      />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4 flex-1">
            <h1 className="text-xl font-bold text-slate-800 capitalize">{getActiveTabTitle()}</h1>
            <div className="hidden md:flex relative w-64">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Tìm kiếm nhanh..." className="w-full pl-10 pr-10 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              <button 
                onClick={() => setShowScanner(true)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-indigo-600 transition-colors"
                title="Quét mã Barcode/QR"
              >
                <Scan size={18} />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-100 rounded-lg p-1 mr-2">
              <button 
                onClick={handleZoomOut}
                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-md transition-all"
                title="Thu nhỏ (Zoom Out)"
              >
                <ZoomOut size={16} />
              </button>
              <div className="px-2 text-[10px] font-bold text-slate-400 min-w-[40px] text-center">
                {Math.round((settings.zoomLevel || 1) * 100)}%
              </div>
              <button 
                onClick={handleZoomIn}
                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-white rounded-md transition-all"
                title="Phóng to (Zoom In)"
              >
                <ZoomIn size={16} />
              </button>
              <button 
                onClick={handleResetZoom}
                className="p-1.5 ml-1 text-slate-400 hover:text-slate-600 hover:bg-white rounded-md transition-all border-l border-slate-200"
                title="Đặt lại (Reset Zoom)"
              >
                <Maximize size={14} />
              </button>
            </div>
            <button onClick={() => setActiveTab('import')} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"><ArrowDownCircle size={18} /> <span className="hidden sm:inline">Nhập Kho</span></button>
            <button onClick={() => setActiveTab('export')} className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 transition-colors"><ArrowUpCircle size={18} /> <span className="hidden sm:inline">Xuất Kho</span></button>
            <div className="h-8 w-[1px] bg-slate-200 mx-2"></div>
            
            {/* User Switcher for Demo */}
            <div className="relative">
              <button 
                onClick={() => setShowUserSwitcher(!showUserSwitcher)}
                className="flex items-center gap-3 pl-3 pr-1 py-1 bg-slate-50 border border-slate-200 rounded-full hover:bg-slate-100 transition-all group"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-bold text-slate-900 leading-none">{currentUser.fullName}</p>
                  <p className="text-[10px] text-slate-500 font-medium uppercase tracking-tighter">{currentUserRole?.name}</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm ring-2 ring-white">
                  {currentUser.fullName.charAt(0)}
                </div>
              </button>

              {showUserSwitcher && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Chuyển đổi vai trò (Demo)</p>
                    <div className="space-y-1">
                      {users.map(user => (
                        <button
                          key={user.id}
                          onClick={() => {
                            setLoginCredentials({ username: user.username, password: '' });
                            setShowLoginModal({ isOpen: true, targetUser: user });
                            setShowUserSwitcher(false);
                          }}
                          className={`w-full flex items-center gap-3 p-2 rounded-xl transition-all text-left ${
                            currentUser.id === user.id ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100' : 'hover:bg-white hover:shadow-sm'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            currentUser.id === user.id ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {user.fullName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-bold leading-none">{user.fullName}</p>
                            <p className="text-[9px] opacity-70 uppercase">{roles.find(r => r.id === user.roleId)?.name}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="p-2">
                    <button className="w-full flex items-center gap-2 p-2 text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-medium transition-colors">
                      <LogOut size={14} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-8">
           {renderContent()}
        </div>
      </main>

      {/* Barcode/QR Scanner */}
      {showScanner && (
        <Scanner 
          onScan={handleScan} 
          onClose={() => setShowScanner(false)} 
        />
      )}

      {/* Barcode/QR Generator */}
      {showCodeGenerator.isOpen && (
        <CodeGenerator 
          value={showCodeGenerator.value} 
          label={showCodeGenerator.label}
          onClose={() => setShowCodeGenerator({ ...showCodeGenerator, isOpen: false })} 
        />
      )}
    </div>
  );
};

export default App;
