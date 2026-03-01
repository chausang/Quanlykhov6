import React, { useState, useRef } from 'react';
import { AppSettings, Category, SubCategory, Product, Equipment, Computer, Warehouse, Zone, Supplier, Department, ExportType, Transaction, MaintenanceRecord, EquipmentType, AssetComponent, AssetAssignment, ConditionType, ProcessingStatus } from '../types';
import { MENU_ITEMS } from '../constants';
import { 
  Layout, 
  Type, 
  CheckCircle2, 
  Megaphone, 
  Copyright, 
  RotateCcw, 
  ShieldCheck, 
  Edit3, 
  RefreshCcw, 
  X, 
  AlertTriangle,
  Database,
  Download,
  Upload,
  FileJson,
  FileCode,
  Info
} from 'lucide-react';

interface SettingsProps {
  settings: AppSettings;
  onSettingsChange: (newSettings: AppSettings) => void;
  onOpenUsers?: () => void;
  data: {
    categories: Category[];
    setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
    subCategories: SubCategory[];
    setSubCategories: React.Dispatch<React.SetStateAction<SubCategory[]>>;
    products: Product[];
    setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
    equipments: Equipment[];
    setEquipments: React.Dispatch<React.SetStateAction<Equipment[]>>;
    computers: Computer[];
    setComputers: React.Dispatch<React.SetStateAction<Computer[]>>;
    warehouses: Warehouse[];
    setWarehouses: React.Dispatch<React.SetStateAction<Warehouse[]>>;
    zones: Zone[];
    setZones: React.Dispatch<React.SetStateAction<Zone[]>>;
    suppliers: Supplier[];
    setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
    departments: Department[];
    setDepartments: React.Dispatch<React.SetStateAction<Department[]>>;
    exportTypes: ExportType[];
    setExportTypes: React.Dispatch<React.SetStateAction<ExportType[]>>;
    conditionTypes: ConditionType[];
    setConditionTypes: React.Dispatch<React.SetStateAction<ConditionType[]>>;
    processingStatuses: ProcessingStatus[];
    setProcessingStatuses: React.Dispatch<React.SetStateAction<ProcessingStatus[]>>;
    transactions: Transaction[];
    setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
    maintenanceRecords: MaintenanceRecord[];
    setMaintenanceRecords: React.Dispatch<React.SetStateAction<MaintenanceRecord[]>>;
    equipmentTypes: EquipmentType[];
    setEquipmentTypes: React.Dispatch<React.SetStateAction<EquipmentType[]>>;
    assetComponents: AssetComponent[];
    setAssetComponents: React.Dispatch<React.SetStateAction<AssetComponent[]>>;
    assetAssignments: AssetAssignment[];
    setAssetAssignments: React.Dispatch<React.SetStateAction<AssetAssignment[]>>;
  };
}

const Settings: React.FC<SettingsProps> = ({ settings, onSettingsChange, data, onOpenUsers }) => {
  const [isRestoreInfoModalOpen, setIsRestoreInfoModalOpen] = useState(false);
  const [isRestoreMenuModalOpen, setIsRestoreMenuModalOpen] = useState(false);
  
  // Import/Export States
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [resultMessage, setResultMessage] = useState({ title: '', success: 0, skipped: 0, detail: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importType, setImportType] = useState<'json' | 'sql'>('json');

  const toggleItemVisibility = (itemId: string) => {
    const isVisible = settings.visibleItemIds.includes(itemId);
    const newItems = isVisible
      ? settings.visibleItemIds.filter(id => id !== itemId)
      : [...settings.visibleItemIds, itemId];
    
    onSettingsChange({ ...settings, visibleItemIds: newItems });
  };

  const handleGroupLabelChange = (originalName: string, newLabel: string) => {
    onSettingsChange({
      ...settings,
      customGroupLabels: {
        ...(settings.customGroupLabels || {}),
        [originalName]: newLabel
      }
    });
  };

  const handleItemLabelChange = (itemId: string, newLabel: string) => {
    onSettingsChange({
      ...settings,
      customItemLabels: {
        ...(settings.customItemLabels || {}),
        [itemId]: newLabel
      }
    });
  };

  const confirmRestoreInfo = () => {
    onSettingsChange({
      ...settings,
      programName: 'EasyKhoPro',
      slogan: 'GIẢI PHÁP QUẢN LÝ KHO THÔNG MINH',
      brandName: 'BV ĐK Châu Đốc - Phòng CNTT\nTổ Phần cứng',
      zoomLevel: 1
    });
    setIsRestoreInfoModalOpen(false);
  };

  const confirmRestoreMenu = () => {
    onSettingsChange({
      ...settings,
      visibleItemIds: MENU_ITEMS.flatMap(group => group.items.map(item => item.id)),
      customGroupLabels: {},
      customItemLabels: {},
      zoomLevel: 1
    });
    setIsRestoreMenuModalOpen(false);
  };

  // --- LOGIC EXPORT/IMPORT ---

  const downloadFile = (content: string, fileName: string, contentType: string) => {
    const a = document.createElement("a");
    const file = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportToJson = () => {
    const exportData = {
      categories: data.categories,
      subCategories: data.subCategories,
      products: data.products,
      equipments: data.equipments,
      computers: data.computers,
      warehouses: data.warehouses,
      zones: data.zones,
      suppliers: data.suppliers,
      departments: data.departments,
      exportTypes: data.exportTypes,
      conditionTypes: data.conditionTypes,
      processingStatuses: data.processingStatuses,
      transactions: data.transactions,
      maintenanceRecords: data.maintenanceRecords,
      equipmentTypes: data.equipmentTypes,
      assetComponents: data.assetComponents,
      assetAssignments: data.assetAssignments,
      timestamp: new Date().toISOString()
    };
    downloadFile(JSON.stringify(exportData, null, 2), `EasyKhoPro_Backup_${new Date().getTime()}.json`, "application/json");
  };

  const exportToSql = () => {
    let sql = `-- EasyKhoPro Database Dump\n-- Generated at: ${new Date().toLocaleString()}\n\n`;
    
    const generateInsert = (tableName: string, items: any[]) => {
      if (items.length === 0) return "";
      let tableSql = `-- Table: ${tableName}\n`;
      items.forEach(item => {
        const columns = Object.keys(item).join(", ");
        const values = Object.values(item).map(val => {
          if (val === null || val === undefined) return "NULL";
          if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
          if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
          return val;
        }).join(", ");
        tableSql += `INSERT INTO ${tableName} (${columns}) VALUES (${values});\n`;
      });
      return tableSql + "\n";
    };

    sql += generateInsert("categories", data.categories);
    sql += generateInsert("sub_categories", data.subCategories);
    sql += generateInsert("products", data.products);
    sql += generateInsert("equipments", data.equipments);
    sql += generateInsert("computers", data.computers);
    sql += generateInsert("warehouses", data.warehouses);
    sql += generateInsert("zones", data.zones);
    sql += generateInsert("suppliers", data.suppliers);
    sql += generateInsert("departments", data.departments);
    sql += generateInsert("export_types", data.exportTypes);
    sql += generateInsert("condition_types", data.conditionTypes);
    sql += generateInsert("processing_statuses", data.processingStatuses);
    sql += generateInsert("transactions", data.transactions);
    sql += generateInsert("maintenance_records", data.maintenanceRecords);
    sql += generateInsert("equipment_types", data.equipmentTypes);
    sql += generateInsert("asset_components", data.assetComponents);
    sql += generateInsert("asset_assignments", data.assetAssignments);

    downloadFile(sql, `EasyKhoPro_Backup_${new Date().getTime()}.sql`, "text/plain");
  };

  const processImportData = (incomingData: any) => {
    let success = 0;
    let skipped = 0;

    const mergeCollection = <T extends { id: string | number }>(
      current: T[], 
      incoming: T[] | undefined, 
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      if (!incoming || !Array.isArray(incoming)) return;
      
      const currentIds = new Set(current.map(i => String(i.id)));
      const itemsToAdd: T[] = [];

      incoming.forEach(item => {
        if (!item || !item.id) return;
        if (!currentIds.has(String(item.id))) {
          itemsToAdd.push(item);
          success++;
        } else {
          skipped++;
        }
      });

      if (itemsToAdd.length > 0) {
        setter(prev => [...prev, ...itemsToAdd]);
      }
    };

    // Thực hiện merge cho tất cả các bảng (hỗ trợ cả camelCase, snake_case, số ít/số nhiều từ file SQL)
    mergeCollection(data.categories, incomingData.categories || incomingData.category, data.setCategories);
    mergeCollection(data.subCategories, incomingData.sub_categories || incomingData.sub_category || incomingData.subCategories, data.setSubCategories);
    mergeCollection(data.products, incomingData.products || incomingData.product, data.setProducts);
    mergeCollection(data.equipments, incomingData.equipments || incomingData.equipment, data.setEquipments);
    mergeCollection(data.computers, incomingData.computers || incomingData.computer, data.setComputers);
    mergeCollection(data.warehouses, incomingData.warehouses || incomingData.warehouse, data.setWarehouses);
    mergeCollection(data.zones, incomingData.zones || incomingData.zone, data.setZones);
    mergeCollection(data.suppliers, incomingData.suppliers || incomingData.supplier, data.setSuppliers);
    mergeCollection(data.departments, incomingData.departments || incomingData.department, data.setDepartments);
    mergeCollection(data.exportTypes, incomingData.export_types || incomingData.export_type || incomingData.exportTypes, data.setExportTypes);
    mergeCollection(data.conditionTypes, incomingData.condition_types || incomingData.condition_type || incomingData.conditionTypes, data.setConditionTypes);
    mergeCollection(data.processingStatuses, incomingData.processing_statuses || incomingData.processing_status || incomingData.processingStatuses, data.setProcessingStatuses);
    mergeCollection(data.transactions, incomingData.transactions || incomingData.transaction, data.setTransactions);
    mergeCollection(data.maintenanceRecords, incomingData.maintenance_records || incomingData.maintenance_record || incomingData.maintenanceRecords, data.setMaintenanceRecords);
    mergeCollection(data.equipmentTypes, incomingData.equipment_types || incomingData.equipment_type || incomingData.equipmentTypes, data.setEquipmentTypes);
    mergeCollection(data.assetComponents, incomingData.asset_components || incomingData.asset_component || incomingData.assetComponents, data.setAssetComponents);
    mergeCollection(data.assetAssignments, incomingData.asset_assignments || incomingData.asset_assignment || incomingData.assetAssignments, data.setAssetAssignments);

    setResultMessage({
      title: 'Hoàn tất nhập dữ liệu',
      success,
      skipped,
      detail: `Hệ thống đã xử lý xong. Có ${success} bản ghi mới được thêm và ${skipped} bản ghi bị bỏ qua do đã tồn tại mã ID.`
    });
    setIsResultModalOpen(true);
  };

  const parseSqlContent = (content: string) => {
    const data: any = {};
    const lines = content.split('\n');
    
    // Regex để trích xuất tên bảng, cột và giá trị (hỗ trợ nháy kép, nháy đơn, nháy ngược quanh tên bảng/cột)
    const insertRegex = /INSERT INTO ["`]?(\w+)["`]? \((.*?)\) VALUES \((.*?)\);/i;

    lines.forEach(line => {
      const match = line.match(insertRegex);
      if (match) {
        const tableName = match[1];
        const columns = match[2].split(',').map(c => c.trim().replace(/["'`]/g, ''));
        const valuesStr = match[3];
        
        // Tách các giá trị (xử lý dấu phẩy bên trong chuỗi và nháy đơn thoát '')
        const values: any[] = [];
        let currentVal = '';
        let inQuotes = false;
        
        for (let i = 0; i < valuesStr.length; i++) {
          const char = valuesStr[i];
          if (char === "'") {
            // Kiểm tra xem có phải nháy đơn thoát '' không
            if (inQuotes && valuesStr[i+1] === "'") {
              currentVal += "''";
              i++; // bỏ qua nháy tiếp theo
              continue;
            }
            inQuotes = !inQuotes;
          } else if (char === "," && !inQuotes) {
            values.push(cleanValue(currentVal));
            currentVal = '';
            continue;
          }
          currentVal += char;
        }
        values.push(cleanValue(currentVal));

        // Tạo object bản ghi
        const record: any = {};
        columns.forEach((col, idx) => {
          record[col] = values[idx];
        });

        if (!data[tableName]) data[tableName] = [];
        data[tableName].push(record);
      }
    });

    return data;
  };

  const cleanValue = (val: string) => {
    val = val.trim();
    if (val === 'NULL') return null;
    if (val.startsWith("'") && val.endsWith("'")) {
      val = val.substring(1, val.length - 1).replace(/''/g, "'");
      // Thử parse JSON nếu là object stringified
      if (val.startsWith('{') || val.startsWith('[')) {
        try { return JSON.parse(val); } catch (e) { return val; }
      }
      return val;
    }
    if (!isNaN(Number(val))) return Number(val);
    return val;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      try {
        if (importType === 'json') {
          const json = JSON.parse(content);
          processImportData(json);
        } else {
          const sqlData = parseSqlContent(content);
          processImportData(sqlData);
        }
      } catch (err) {
        console.error("Import Error:", err);
        alert("Lỗi khi xử lý file. Vui lòng đảm bảo file đúng định dạng đã xuất từ hệ thống.");
      }
    };
    reader.readAsText(file);
    // Reset input để có thể chọn lại cùng 1 file
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const triggerImport = (type: 'json' | 'sql') => {
    setImportType(type);
    // Cần một timeout nhỏ để state importType cập nhật xong accept attribute trước khi click
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 0);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      
      {/* User Management Quick Access */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Quản lý người dùng & Phân quyền</h2>
              <p className="text-xs text-slate-400">Thiết lập tài khoản truy cập và quyền hạn chi tiết cho từng vai trò</p>
            </div>
          </div>
          <button 
            onClick={onOpenUsers}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            <ShieldCheck size={14} />
            Quản lý ngay
          </button>
        </div>
      </div>

      {/* Data Management Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <Database size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800">Quản lý & Sao lưu dữ liệu</h2>
            <p className="text-xs text-slate-400">Xuất nhập toàn bộ cơ sở dữ liệu hệ thống (Vật tư, Thiết bị, Giao dịch...)</p>
          </div>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Export Section */}
            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Download size={14} /> Xuất dữ liệu (Export)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={exportToJson}
                  className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-indigo-50 hover:border-indigo-200 transition-all group"
                >
                  <FileJson size={24} className="text-slate-400 group-hover:text-indigo-600 mb-2" />
                  <span className="text-xs font-bold text-slate-600 group-hover:text-indigo-700">Định dạng JSON</span>
                </button>
                <button 
                  onClick={exportToSql}
                  className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-slate-200 rounded-2xl hover:bg-indigo-50 hover:border-indigo-200 transition-all group"
                >
                  <FileCode size={24} className="text-slate-400 group-hover:text-indigo-600 mb-2" />
                  <span className="text-xs font-bold text-slate-600 group-hover:text-indigo-700">Định dạng SQL</span>
                </button>
              </div>
            </div>

            {/* Import Section */}
            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Upload size={14} /> Nhập dữ liệu (Import)
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => triggerImport('json')}
                  className="flex flex-col items-center justify-center p-4 bg-white border-2 border-dashed border-slate-200 rounded-2xl hover:bg-emerald-50 hover:border-emerald-300 transition-all group"
                >
                  <FileJson size={24} className="text-slate-300 group-hover:text-emerald-500 mb-2" />
                  <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-700">Nhập từ JSON</span>
                </button>
                <button 
                  onClick={() => triggerImport('sql')}
                  className="flex flex-col items-center justify-center p-4 bg-white border-2 border-dashed border-slate-200 rounded-2xl hover:bg-emerald-50 hover:border-emerald-300 transition-all group"
                >
                  <FileCode size={24} className="text-slate-300 group-hover:text-emerald-500 mb-2" />
                  <span className="text-xs font-bold text-slate-500 group-hover:text-emerald-700">Nhập từ SQL</span>
                </button>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept={importType === 'json' ? ".json" : ".sql"} 
                onChange={handleFileChange} 
              />
            </div>
          </div>

          <div className="mt-6 p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
            <Info size={18} className="text-amber-500 mt-0.5" />
            <p className="text-[11px] text-amber-700 leading-relaxed italic">
              <strong>Cơ chế kiểm soát:</strong> Khi nhập dữ liệu, hệ thống sẽ tự động kiểm tra mã định danh (ID) của các bản ghi. Nếu mã ID đã tồn tại trong ứng dụng, hệ thống sẽ <strong>tự động bỏ qua</strong> bản ghi đó để bảo toàn dữ liệu hiện có.
            </p>
          </div>
        </div>
      </div>

      {/* Brand Info Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Type size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Thông tin chương trình</h2>
              <p className="text-xs text-slate-400">Tùy chỉnh tên thương hiệu và slogan hiển thị trên hệ thống</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={() => setIsRestoreInfoModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 hover:bg-amber-100 rounded-xl text-xs font-bold transition-all shadow-sm"
              title="Khôi phục Tên, Slogan và Footer về mặc định"
            >
              <RefreshCcw size={14} />
              Khôi phục thông tin
            </button>
          </div>
        </div>
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                <Type size={14} className="text-slate-400" />
                Tên chương trình (Brand Name)
              </label>
              <input 
                type="text" 
                value={settings.programName}
                onChange={(e) => onSettingsChange({ ...settings, programName: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="Ví dụ: EasyKhoPro"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                <Megaphone size={14} className="text-slate-400" />
                Slogan
              </label>
              <input 
                type="text" 
                value={settings.slogan}
                onChange={(e) => onSettingsChange({ ...settings, slogan: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="Ví dụ: GIẢI PHÁP QUẢN LÝ KHO THÔNG MINH"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-2">
              <Copyright size={14} className="text-slate-400" />
              Tên thương hiệu phía dưới (Footer Brand)
            </label>
            <textarea 
              rows={2}
              value={settings.brandName}
              onChange={(e) => onSettingsChange({ ...settings, brandName: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
              placeholder="Ví dụ: BV ĐK Châu Đốc..."
            />
          </div>

          <div className="pt-4 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Layout size={14} className="text-slate-400" />
              Độ phân giải / Tỉ lệ hiển thị (Zoom Level)
            </label>
            <div className="flex items-center gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-200">
              <div className="flex-1 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-slate-700">Tỉ lệ: {Math.round((settings.zoomLevel || 1) * 100)}%</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Kéo để điều chỉnh</span>
                </div>
                <input 
                  type="range" 
                  min="0.5" 
                  max="1.5" 
                  step="0.05" 
                  value={settings.zoomLevel || 1}
                  onChange={(e) => onSettingsChange({ ...settings, zoomLevel: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[10px] font-bold text-slate-400">
                  <span>50% (Nhỏ)</span>
                  <span>100% (Mặc định)</span>
                  <span>150% (Lớn)</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <button 
                  onClick={() => onSettingsChange({ ...settings, zoomLevel: 1 })}
                  className="px-4 py-2 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all shadow-sm"
                >
                  Đặt lại 100%
                </button>
                <p className="text-[10px] text-slate-400 italic text-center">Phù hợp với nhiều màn hình</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Menu Settings */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 px-2">
          <div className="p-2 bg-indigo-600 text-white rounded-lg">
            <Layout size={18} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Tùy chỉnh chức năng & Tên hiển thị</h3>
            <p className="text-xs text-slate-400">Thay đổi tên nhóm, tên tab và bật/tắt hiển thị trên Sidebar</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {MENU_ITEMS.map((group) => (
            <div key={group.group} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1 max-w-md">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">TÊN NHÓM CHỨC NĂNG</label>
                   <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5 shadow-sm focus-within:ring-2 focus-within:ring-indigo-500 transition-all">
                      <Edit3 size={14} className="text-slate-400" />
                      <input 
                        type="text" 
                        value={settings.customGroupLabels?.[group.group] || group.group}
                        onChange={(e) => handleGroupLabelChange(group.group, e.target.value)}
                        className="bg-transparent text-sm font-bold text-slate-700 outline-none w-full"
                        placeholder={group.group}
                      />
                   </div>
                </div>
                <div className="flex items-center gap-2">
                   <span className="text-[10px] font-bold text-slate-400 bg-white border border-slate-200 rounded-full px-3 py-1 shadow-sm">
                     {group.items.filter(i => settings.visibleItemIds.includes(i.id)).length} / {group.items.length} tab đang bật
                   </span>
                </div>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.items.map((item) => {
                  const isVisible = settings.visibleItemIds.includes(item.id);
                  return (
                    <div 
                      key={item.id}
                      className={`group p-4 rounded-xl border-2 transition-all flex flex-col gap-3 ${
                        isVisible
                          ? 'border-indigo-100 bg-indigo-50/20'
                          : 'border-slate-50 bg-slate-50/30 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg transition-colors ${isVisible ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                              {item.icon}
                            </div>
                            <div 
                              onClick={() => toggleItemVisibility(item.id)}
                              className="cursor-pointer"
                            >
                               <span className={`text-xs font-bold ${isVisible ? 'text-slate-700' : 'text-slate-400'}`}>
                                {isVisible ? 'Hiển thị' : 'Đã ẩn'}
                              </span>
                            </div>
                         </div>
                         <div 
                            onClick={() => toggleItemVisibility(item.id)}
                            className={`w-5 h-5 rounded-full flex items-center justify-center cursor-pointer transition-all ${
                              isVisible ? 'bg-indigo-600 text-white scale-100 shadow-md' : 'bg-slate-200 text-transparent scale-90'
                            }`}
                          >
                            <CheckCircle2 size={14} />
                         </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">TÊN TAB HIỂN THỊ</label>
                        <input 
                          type="text" 
                          value={settings.customItemLabels?.[item.id] || item.label}
                          onChange={(e) => handleItemLabelChange(item.id, e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                          placeholder={item.label}
                          disabled={!isVisible}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-end items-center gap-4 pt-4 no-print border-t border-slate-100">
        <button 
          onClick={() => setIsRestoreMenuModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 rounded-2xl text-sm font-bold transition-all active:scale-95 group shadow-sm w-full sm:w-auto justify-center"
          title="Khôi phục cấu hình chức năng & tên hiển thị về mặc định"
        >
          <RotateCcw size={18} className="group-hover:rotate-[-45deg] transition-transform" />
          KHÔI PHỤC CHỨC NĂNG & HIỂN THỊ
        </button>
        <button className="flex items-center gap-2 px-10 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-black shadow-xl shadow-indigo-100 transition-all active:scale-95 group w-full sm:w-auto justify-center">
          <ShieldCheck size={20} className="group-hover:scale-110 transition-transform" />
          LƯU CẤU HÌNH HỆ THỐNG
        </button>
      </div>

      {/* Restore Info Confirmation Modal */}
      {isRestoreInfoModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-amber-100 text-amber-500">
                <RefreshCcw size={40} className="animate-spin-slow" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Khôi phục thông tin?</h3>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                Bạn có chắc chắn muốn khôi phục Tên thương hiệu, Slogan và Footer về mặc định ban đầu không?
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmRestoreInfo} 
                  className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-amber-100 transition-all active:scale-95"
                >
                  Xác nhận khôi phục
                </button>
                <button 
                  onClick={() => setIsRestoreInfoModalOpen(false)} 
                  className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all"
                >
                  Hủy bỏ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Restore Menu Confirmation Modal */}
      {isRestoreMenuModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-indigo-100 text-indigo-600">
                <RotateCcw size={40} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Khôi phục chức năng?</h3>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                Thao tác này sẽ đặt lại toàn bộ danh sách chức năng hiển thị và tên các Tab về mặc định. Bạn có muốn tiếp tục?
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={confirmRestoreMenu} 
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95"
                >
                  Đồng ý khôi phục
                </button>
                <button 
                  onClick={() => setIsRestoreMenuModalOpen(false)} 
                  className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all"
                >
                  Quay lại
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Result Notification Modal */}
      {isResultModalOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${resultMessage.success > 0 ? 'bg-emerald-100 text-emerald-500' : 'bg-amber-100 text-amber-500'}`}>
                {resultMessage.success > 0 ? <CheckCircle2 size={40} /> : <Info size={40} />}
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">{resultMessage.title}</h3>
              <div className="text-sm text-slate-500 mb-8 space-y-2">
                <p className="leading-relaxed">{resultMessage.detail}</p>
                <div className="grid grid-cols-2 gap-2 pt-4">
                  <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                    <p className="text-[10px] font-black text-emerald-600 uppercase">Thành công</p>
                    <p className="text-xl font-black text-emerald-700">{resultMessage.success}</p>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-100">
                    <p className="text-[10px] font-black text-amber-600 uppercase">Bỏ qua</p>
                    <p className="text-xl font-black text-amber-700">{resultMessage.skipped}</p>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsResultModalOpen(false)} 
                className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
              >
                Đóng thông báo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;