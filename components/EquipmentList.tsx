
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Monitor, Plus, Search, Edit2, Trash2, Eye, FileSpreadsheet, Printer, 
  ChevronRight, Box, User, Building2, MapPin, Calendar, ShieldCheck, 
  Settings2, ArrowLeft, Save, X, Hammer, Database, Layers, Package,
  Trash, ArrowRight, CornerDownRight, RotateCcw, AlertCircle, CheckCircle2,
  Info, History, Clock, PlusCircle, ArrowDownCircle, Copy, FileUp, FileDown, Upload, QrCode
} from 'lucide-react';
import { Equipment, Product, Warehouse, Department, AssetStatus, AssetComponent, AssetAssignment, Transaction, TransactionType, MaintenanceRecord, EquipmentType, Category, ConditionType } from '../types';
import * as XLSX from 'xlsx';

interface EquipmentListProps {
  equipments: Equipment[];
  setEquipments: React.Dispatch<React.SetStateAction<Equipment[]>>;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  warehouses: Warehouse[];
  departments: Department[];
  assetComponents: AssetComponent[];
  setAssetComponents: React.Dispatch<React.SetStateAction<AssetComponent[]>>;
  assetAssignments: AssetAssignment[];
  setAssetAssignments: React.Dispatch<React.SetStateAction<AssetAssignment[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  maintenanceRecords: MaintenanceRecord[];
  equipmentTypes: EquipmentType[];
  setEquipmentTypes: React.Dispatch<React.SetStateAction<EquipmentType[]>>;
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  conditionTypes: ConditionType[];
  onGenerateCode?: (value: string, label?: string) => void;
}

const EquipmentList: React.FC<EquipmentListProps> = ({ 
  equipments, setEquipments, products, setProducts, warehouses, departments, 
  assetComponents, setAssetComponents, assetAssignments, setAssetAssignments, setTransactions,
  maintenanceRecords, equipmentTypes, setEquipmentTypes, categories, setCategories, conditionTypes,
  onGenerateCode
}) => {
  const [view, setView] = useState<'list' | 'components' | 'assignments' | 'maintenance-log'>('list');
  const [selectedAsset, setSelectedAsset] = useState<Equipment | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');

  // Form Modals
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignTab, setAssignTab] = useState<'assign' | 'recover'>('assign');
  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);
  const [isNewTypeModalOpen, setIsNewTypeModalOpen] = useState(false);
  const [isDuplicateAlertOpen, setIsDuplicateAlertOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Equipment | null>(null);
  const [successModal, setSuccessModal] = useState(false);
  const [errorModal, setErrorModal] = useState<{ show: boolean; title: string; message: string }>({ show: false, title: '', message: '' });

  // Import States
  const [isImportSummaryOpen, setIsImportSummaryOpen] = useState(false);
  const [importSummary, setImportSummary] = useState({ success: 0, failed: 0 });
  const importFileInputRef = useRef<HTMLInputElement>(null);

  // Form States
  const [assetForm, setAssetForm] = useState<Partial<Equipment>>({});
  const [assignForm, setAssignForm] = useState({ 
    recipient: '', 
    departmentId: '', 
    assignedDate: new Date().toISOString().split('T')[0], 
    note: '',
    selectedMaterials: [] as { id: string; name: string; quantity: number; unit: string; warehouseId: string }[]
  });
  const [tempMatId, setTempMatId] = useState('');
  const [tempMatQty, setTempMatQty] = useState(1);
  const [recoveryForm, setRecoveryForm] = useState({ warehouseId: '', returnedDate: new Date().toISOString().split('T')[0], note: '' });
  const [compForm, setCompForm] = useState({ productId: '', quantity: 1, performer: 'Admin', note: '' });
  const [newTypeForm, setNewTypeForm] = useState({ id: '', name: '', note: '' });

  // Theo dõi sự thay đổi của Loại thiết bị để gợi ý thuộc tính
  useEffect(() => {
    if (assetForm.type) {
      const selectedType = equipmentTypes.find(t => t.name === assetForm.type);
      if (selectedType && selectedType.attributes && selectedType.attributes.length > 0) {
        const currentFields = assetForm.customFields || [];
        const newFields = [...currentFields];
        
        selectedType.attributes.forEach(attr => {
          if (!newFields.some(f => f.label === attr)) {
            newFields.push({ label: attr, value: '' });
          }
        });
        
        if (newFields.length !== currentFields.length) {
          setAssetForm(prev => ({ ...prev, customFields: newFields }));
        }
      }
    }
  }, [assetForm.type, equipmentTypes]);

  const filteredEquipments = useMemo(() => {
    return equipments.filter(e => {
      const matchesSearch = e.name.toLowerCase().includes(searchTerm.toLowerCase()) || e.sku.toLowerCase().includes(searchTerm.toLowerCase()) || e.serial.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
      const matchesDept = deptFilter === 'all' || e.departmentId === deptFilter;
      return matchesSearch && matchesStatus && matchesDept;
    });
  }, [equipments, searchTerm, statusFilter, deptFilter]);

  const getStatusStyle = (status: AssetStatus | string) => {
    const dynamicType = conditionTypes.find(t => t.id === status || t.name === status);
    if (dynamicType) return 'bg-indigo-100 text-indigo-600';

    switch (status) {
      case AssetStatus.IN_STOCK: return 'bg-emerald-100 text-emerald-600';
      case AssetStatus.IN_USE: return 'bg-blue-100 text-blue-600';
      case AssetStatus.MAINTENANCE: return 'bg-amber-100 text-amber-600';
      case AssetStatus.SCRAPPED: return 'bg-rose-100 text-rose-600';
      default: return 'bg-slate-100 text-slate-500';
    }
  };

  const getStatusLabel = (status: AssetStatus | string) => {
    const dynamicType = conditionTypes.find(t => t.id === status || t.name === status);
    if (dynamicType) return dynamicType.name.toUpperCase();

    switch (status) {
      case AssetStatus.IN_STOCK: return 'TRONG KHO';
      case AssetStatus.IN_USE: return 'ĐANG SỬ DỤNG';
      case AssetStatus.MAINTENANCE: return 'BẢO TRÌ';
      case AssetStatus.SCRAPPED: return 'THANH LÝ';
      default: return String(status).toUpperCase();
    }
  };

  const handleOpenAddAsset = () => {
    setEditingAsset(null);
    setAssetForm({
      sku: `AST-${Math.floor(Math.random() * 9000) + 1000}`,
      status: AssetStatus.IN_STOCK,
      warehouseId: warehouses[0]?.id || '',
      purchaseDate: new Date().toISOString().split('T')[0],
      warrantyUntil: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
      productId: '',
      customFields: []
    });
    setIsAssetModalOpen(true);
  };

  const handleCopyAsset = (asset: Equipment) => {
    setEditingAsset(null);
    setAssetForm({
      ...asset,
      id: undefined,
      sku: `${asset.sku}-COPY`,
      status: AssetStatus.IN_STOCK,
      assignedTo: '',
      departmentId: '',
      createdAt: new Date().toLocaleDateString('vi-VN')
    });
    setIsAssetModalOpen(true);
  };

  const handleSaveAsset = () => {
    if (!assetForm.sku || !assetForm.name || !assetForm.type) return;

    // Kiểm tra trùng mã
    const isDuplicate = equipments.some(e => 
      e.sku.toLowerCase() === assetForm.sku?.toLowerCase() && 
      (editingAsset ? e.id !== editingAsset.id : true)
    );

    if (isDuplicate) {
      setIsDuplicateAlertOpen(true);
      return;
    }

    if (editingAsset) {
      setEquipments(prev => prev.map(e => e.id === editingAsset.id ? { ...e, ...assetForm } as Equipment : e));
    } else {
      const newAsset: Equipment = {
        ...assetForm,
        id: `e_${Math.random().toString(36).substr(2, 9)}`,
        quantity: 1,
        price: assetForm.price || 0,
        salePrice: assetForm.price || 0,
        createdAt: new Date().toLocaleDateString('vi-VN')
      } as Equipment;
      setEquipments(prev => [...prev, newAsset]);
    }
    setIsAssetModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleAddCustomField = () => {
    setAssetForm({
      ...assetForm,
      customFields: [...(assetForm.customFields || []), { label: '', value: '' }]
    });
  };

  const handleRemoveCustomField = (index: number) => {
    const newFields = [...(assetForm.customFields || [])];
    newFields.splice(index, 1);
    setAssetForm({ ...assetForm, customFields: newFields });
  };

  const handleUpdateCustomField = (index: number, field: 'label' | 'value', value: string) => {
    const newFields = [...(assetForm.customFields || [])];
    newFields[index][field] = value;
    setAssetForm({ ...assetForm, customFields: newFields });
  };

  const handleSaveNewType = () => {
    if (!newTypeForm.name) return;
    const typeId = `TYPE_${Math.floor(Math.random() * 900) + 100}`;
    const newType: EquipmentType = {
      id: typeId,
      name: newTypeForm.name,
      note: newTypeForm.note
    };
    setEquipmentTypes(prev => [...prev, newType]);
    setAssetForm(prev => ({ ...prev, type: newTypeForm.name }));
    setIsNewTypeModalOpen(false);
    setNewTypeForm({ id: '', name: '', note: '' });
  };

  const handleAssign = () => {
    if (!selectedAsset || !assignForm.recipient || !assignForm.departmentId) return;

    const deptName = departments.find(d => d.id === assignForm.departmentId)?.name || 'N/A';
    const newAssignment: AssetAssignment = {
      id: `as_${Math.random().toString(36).substr(2, 9)}`,
      equipmentId: selectedAsset.id,
      recipient: assignForm.recipient,
      departmentId: assignForm.departmentId,
      departmentName: deptName,
      assignedDate: assignForm.assignedDate,
      status: 'ACTIVE',
      note: assignForm.note
    };

    // 1. Tạo bản ghi cấp phát
    setAssetAssignments(prev => [newAssignment, ...prev]);

    // 2. Cập nhật trạng thái thiết bị
    setEquipments(prev => prev.map(e => e.id === selectedAsset.id ? { 
      ...e, 
      status: AssetStatus.IN_USE, 
      assignedTo: assignForm.recipient, 
      departmentId: assignForm.departmentId 
    } : e));

    // 3. Tạo phiếu xuất kho tự động
    const newTransactions: Transaction[] = [];
    const updatedProducts = [...products];
    const pxCode = `PX-AST-${selectedAsset.sku}`;

    // 3.1. Xuất bản thân thiết bị
    newTransactions.push({
      id: `t_${Math.random().toString(36).substr(2, 9)}`,
      type: TransactionType.EXPORT,
      date: new Date().toISOString(),
      productId: selectedAsset.id,
      quantity: 1,
      note: `${pxCode}: Xuất cấp phát thiết bị ${selectedAsset.name} cho ${deptName}`,
      user: assignForm.recipient,
      departmentId: assignForm.departmentId,
      warehouseId: selectedAsset.warehouseId || 'WH002',
      price: 0
    });

    // 3.2. Xuất các vật tư đi kèm
    assignForm.selectedMaterials.forEach(mat => {
      const pIdx = updatedProducts.findIndex(p => p.id === mat.id);
      if (pIdx > -1 && updatedProducts[pIdx].quantity >= mat.quantity) {
        updatedProducts[pIdx].quantity -= mat.quantity;
        newTransactions.push({
          id: `t_${Math.random().toString(36).substr(2, 9)}`,
          type: TransactionType.EXPORT,
          date: new Date().toISOString(),
          productId: mat.id,
          quantity: mat.quantity,
          note: `${pxCode}: Xuất vật tư đi kèm [${mat.name}] cho thiết bị ${selectedAsset.name}`,
          user: assignForm.recipient,
          departmentId: assignForm.departmentId,
          warehouseId: mat.warehouseId,
          price: 0
        });
      }
    });

    if (newTransactions.length > 0) {
      setProducts(updatedProducts);
      setTransactions(prev => [...prev, ...newTransactions]);
    }

    setIsAssignModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleRecover = () => {
    if (!selectedAsset || !recoveryForm.warehouseId) return;

    // 1. Cập nhật bản ghi cấp phát
    setAssetAssignments(prev => prev.map(as => 
      as.equipmentId === selectedAsset.id && as.status === 'ACTIVE' 
        ? { ...as, status: 'RETURNED' as const, returnedDate: recoveryForm.returnedDate, note: `${as.note} | Thu hồi: ${recoveryForm.note}` } 
        : as
    ));

    // 2. Cập nhật thiết bị
    setEquipments(prev => prev.map(e => e.id === selectedAsset.id ? {
      ...e,
      status: AssetStatus.IN_STOCK,
      assignedTo: '',
      departmentId: '',
      previousDepartment: departments.find(d => d.id === selectedAsset.departmentId)?.name || selectedAsset.department,
      previousDepartmentId: selectedAsset.departmentId,
      warehouseId: recoveryForm.warehouseId
    } : e));

    // 3. Ghi nhận giao dịch nhập lại kho
    setTransactions(prev => [...prev, {
      id: `t_${Math.random().toString(36).substr(2, 9)}`,
      type: TransactionType.IMPORT,
      date: new Date().toISOString(),
      productId: selectedAsset.id,
      quantity: 1,
      note: `THU HỒI: Thu hồi thiết bị từ ${selectedAsset.assignedTo}. Lý do: ${recoveryForm.note}`,
      user: 'Hệ thống',
      warehouseId: recoveryForm.warehouseId
    }]);

    setIsAssignModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleAttachComponent = () => {
    if (!selectedAsset || !compForm.productId) return;

    const product = products.find(p => p.id === compForm.productId);
    if (!product || product.quantity < compForm.quantity) {
      alert("Sản phẩm trong kho không đủ số lượng!");
      return;
    }

    const newComp: AssetComponent = {
      id: `ac_${Math.random().toString(36).substr(2, 9)}`,
      equipmentId: selectedAsset.id,
      productId: product.id,
      sku: product.sku,
      name: product.name,
      quantity: compForm.quantity,
      unit: product.unit,
      installDate: new Date().toISOString().split('T')[0],
      performer: compForm.performer,
      note: compForm.note
    };

    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, quantity: p.quantity - compForm.quantity } : p));
    setTransactions(prev => [...prev, {
      id: `t_${Math.random().toString(36).substr(2, 9)}`,
      type: TransactionType.EXPORT,
      date: new Date().toISOString(),
      productId: product.id,
      quantity: compForm.quantity,
      note: `Gắn linh kiện cho ${selectedAsset.name} (${selectedAsset.sku})`,
      user: compForm.performer,
      warehouseId: product.warehouseId
    }]);

    setAssetComponents(prev => [...prev, newComp]);
    setIsComponentModalOpen(false);
  };

  const handleRemoveComponent = (comp: AssetComponent, action: 'warehouse' | 'scrap') => {
    if (!selectedAsset) return;

    if (action === 'warehouse') {
      setProducts(prev => prev.map(p => p.id === comp.productId ? { ...p, quantity: p.quantity + comp.quantity } : p));
      setTransactions(prev => [...prev, {
        id: `t_${Math.random().toString(36).substr(2, 9)}`,
        type: TransactionType.IMPORT,
        date: new Date().toISOString(),
        productId: comp.productId,
        quantity: comp.quantity,
        note: `Tháo linh kiện từ ${selectedAsset.name} trả về kho`,
        user: 'Admin',
        warehouseId: products.find(p => p.id === comp.productId)?.warehouseId
      }]);
    }

    setAssetComponents(prev => prev.filter(c => c.id !== comp.id));
  };

  const handleExportExcel = () => {
    const data = filteredEquipments.map(e => ({
      "Mã tài sản": e.sku,
      "Tên thiết bị": e.name,
      "Loại": e.type,
      "Serial": e.serial,
      "Hãng": e.brand,
      "Model": e.model,
      "Tình trạng": getStatusLabel(e.status),
      "Người dùng": e.assignedTo || '-',
      "Phòng ban": departments.find(d => d.id === e.departmentId)?.name || '-',
      "Vị trí": e.location || '-',
      "Ngày mua": e.purchaseDate,
      "Bảo hành đến": e.warrantyUntil
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Assets");
    XLSX.writeFile(wb, "DanhSachThietBi.xlsx");
  };

  const handleDownloadSample = () => {
    const headers = [
      "Tên thiết bị", "Mã tài sản", "Loại", "Serial", "Hãng", "Model", 
      "Tình trạng", "Phòng ban", "Vị trí", "Ngày mua", "Bảo hành đến", "Giá"
    ];
    const sampleData = [
      ["Máy tính PC Khoa Nội", "AST-001", "Máy tính", "SN-123456", "Dell", "Optiplex 7090", "TRONG KHO", "Khoa Nội", "Phòng 202", "2024-01-01", "2025-01-01", "15000000"]
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "MauThietBi");
    XLSX.writeFile(wb, "MauImport_ThietBi.xlsx");
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws) as any[];

        let success = 0;
        let failed = 0;
        const newAssets = [...equipments];

        data.forEach((row) => {
          try {
            const name = row["Tên thiết bị"] || row["name"];
            if (!name) { failed++; return; }

            let sku = String(row["Mã tài sản"] || row["sku"] || "").trim();
            if (!sku) sku = `AST-${Math.floor(1000 + Math.random() * 9000)}`;

            if (newAssets.some(e => e.sku.toLowerCase() === sku.toLowerCase())) {
              failed++; return;
            }

            const deptName = row["Phòng ban"] || row["department"] || "";
            const dept = departments.find(d => d.name.toLowerCase() === String(deptName).toLowerCase());

            const statusStr = String(row["Tình trạng"] || row["Trạng thái"] || "").toUpperCase();
            let status = AssetStatus.IN_STOCK;
            if (statusStr.includes("SỬ DỤNG") || statusStr.includes("IN_USE")) status = AssetStatus.IN_USE;
            else if (statusStr.includes("BẢO TRÌ") || statusStr.includes("MAINTENANCE")) status = AssetStatus.MAINTENANCE;
            else if (statusStr.includes("THANH LÝ") || statusStr.includes("SCRAPPED")) status = AssetStatus.SCRAPPED;

            const asset: Equipment = {
              id: `e_${Math.random().toString(36).substr(2, 9)}`,
              productId: '',
              sku,
              name: String(name),
              type: String(row["Loại"] || row["type"] || "Thiết bị"),
              serial: String(row["Serial"] || row["serial"] || ""),
              brand: String(row["Hãng"] || row["brand"] || ""),
              model: String(row["Model"] || row["model"] || ""),
              status,
              departmentId: dept?.id || '',
              assignedTo: row["Người dùng"] || '',
              location: String(row["Vị trí"] || row["location"] || ""),
              purchaseDate: String(row["Ngày mua"] || ""),
              warrantyUntil: String(row["Bảo hành đến"] || ""),
              price: Number(row["Giá"] || 0),
              quantity: 1,
              unit: 'Cái',
              minThreshold: 0,
              minStock: 0,
              warehouseId: warehouses[0]?.id || 'WH002',
              salePrice: 0,
              createdAt: new Date().toLocaleDateString('vi-VN')
            };

            newAssets.push(asset);
            success++;
          } catch (err) {
            failed++;
          }
        });

        if (success > 0) {
          setEquipments(newAssets);
        }
        setImportSummary({ success, failed });
        setIsImportSummaryOpen(true);
      } catch (err) {
        alert("Lỗi khi đọc file Excel. Vui lòng kiểm tra định dạng.");
      }
      if (importFileInputRef.current) importFileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      {/* Header & Main Toolbar */}
      {view === 'list' ? (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
            <h2 className="text-2xl font-bold text-slate-800">Quản lý Thiết bị & Tài sản</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={handleDownloadSample} className="flex items-center gap-2 px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-medium transition-all">
                <FileDown size={18} /> Tải mẫu Excel
              </button>
              <button 
                onClick={() => importFileInputRef.current?.click()}
                className="flex items-center gap-2 px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium transition-all"
              >
                <FileUp size={18} /> Import Excel
                <input 
                  type="file" 
                  ref={importFileInputRef} 
                  className="hidden" 
                  accept=".xlsx, .xls" 
                  onChange={handleImportExcel} 
                />
              </button>
              <button onClick={handleExportExcel} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-all"><FileSpreadsheet size={18} /> Xuất Excel</button>
              <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-all"><Printer size={18} /> In danh sách</button>
              <button onClick={handleOpenAddAsset} className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95"><Plus size={18} /> Thêm thiết bị mới</button>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-4">
            <div className="relative group flex-1 w-full">
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Tìm theo tên, SKU hoặc Serial thiết bị..." 
                className="w-full pl-12 pr-6 py-3.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="all">TẤT CẢ TÌNH TRẠNG</option>
                {conditionTypes.length > 0 ? (
                  conditionTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.name.toUpperCase()}</option>
                  ))
                ) : (
                  Object.values(AssetStatus).map(s => <option key={s} value={s}>{getStatusLabel(s)}</option>)
                )}
              </select>
              <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="all">TẤT CẢ PHÒNG BAN</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>

          {/* Asset List Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-5">Mã TS / SKU</th>
                    <th className="px-6 py-5">Tên thiết bị / Hãng</th>
                    <th className="px-6 py-5">Serial / Model</th>
                    <th className="px-6 py-5">Tình trạng</th>
                    <th className="px-6 py-5">Người dùng / Vị trí</th>
                    <th className="px-6 py-5 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredEquipments.length > 0 ? filteredEquipments.map(e => (
                    <tr key={e.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-indigo-600 font-mono tracking-tight">{e.sku}</span>
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-sm font-bold text-slate-700">{e.name}</p>
                        <p className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">{e.brand} - {e.type}</p>
                      </td>
                      <td className="px-6 py-5 text-xs text-slate-500 font-medium">
                         <p>S/N: <span className="text-slate-800 font-mono font-bold">{e.serial}</span></p>
                         <p>Model: {e.model}</p>
                      </td>
                      <td className="px-6 py-5">
                         <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${getStatusStyle(e.status)}`}>
                            {getStatusLabel(e.status)}
                         </span>
                      </td>
                      <td className="px-6 py-5">
                         {e.assignedTo ? (
                           <div className="flex items-center gap-2">
                             <div className="w-7 h-7 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-[10px] uppercase">{e.assignedTo.charAt(0)}</div>
                             <div>
                               <p className="text-xs font-bold text-slate-700">{e.assignedTo}</p>
                               <p className="text-[9px] text-slate-400">{departments.find(d => d.id === e.departmentId)?.name}</p>
                             </div>
                           </div>
                         ) : (
                           <span className="text-[10px] font-bold text-slate-300 italic uppercase">Chưa cấp phát</span>
                         )}
                         <p className="text-[9px] text-slate-400 mt-1 flex items-center gap-1"><MapPin size={10}/> {e.location || 'N/A'}</p>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-center gap-2">
                           <button onClick={() => { setSelectedAsset(e); setView('maintenance-log'); }} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Nhật ký sửa chữa"><Eye size={16}/></button>
                           {onGenerateCode && (
                             <button 
                               onClick={() => onGenerateCode(e.sku, e.name)} 
                               className="p-1.5 bg-slate-50 hover:bg-amber-50 text-slate-400 hover:text-amber-600 rounded-lg transition-all border border-slate-100" 
                               title="Tạo mã Barcode/QR"
                             >
                               <QrCode size={16} />
                             </button>
                           )}
                           <button onClick={() => { setSelectedAsset(e); setView('components'); }} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Cấu hình linh kiện"><Settings2 size={16}/></button>
                           <button onClick={() => { 
                             setSelectedAsset(e); 
                             setAssignTab(e.status === AssetStatus.IN_USE ? 'recover' : 'assign');
                             setAssignForm({...assignForm, departmentId: e.departmentId || ''}); 
                             setRecoveryForm({ warehouseId: e.warehouseId, returnedDate: new Date().toISOString().split('T')[0], note: '' });
                             setIsAssignModalOpen(true); 
                           }} className="p-1.5 bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition-all border border-slate-100" title="Cấp phát / Thu hồi"><User size={16}/></button>
                           <button onClick={() => handleCopyAsset(e)} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Copy thiết bị"><Copy size={16}/></button>
                           <button onClick={() => { setEditingAsset(e); setAssetForm(e); setIsAssetModalOpen(true); }} className="p-1.5 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-all border border-slate-100" title="Sửa thông tin"><Edit2 size={16}/></button>
                           <button className="p-1.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-all border border-slate-100" title="Xóa"><Trash2 size={16}/></button>
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={6} className="py-20 text-center text-slate-300 italic font-medium">Không tìm thấy thiết bị phù hợp</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : view === 'components' && selectedAsset ? (
        /* ASSET COMPONENTS VIEW */
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
           <div className="flex items-center gap-4 text-slate-400 text-sm no-print">
              <button onClick={() => setView('list')} className="hover:text-indigo-600 transition-colors">Danh sách thiết bị</button>
              <ChevronRight size={16} />
              <span className="font-bold text-slate-800">Linh kiện trong: {selectedAsset.name} ({selectedAsset.sku})</span>
           </div>

           <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Asset Info Summary */}
              <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
                    <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100 mx-auto mb-6">
                       <Monitor size={32} />
                    </div>
                    <div className="text-center">
                       <h3 className="text-xl font-bold text-slate-800">{selectedAsset.name}</h3>
                       <p className="text-xs font-black text-indigo-600 font-mono mt-1 tracking-widest">{selectedAsset.sku}</p>
                    </div>

                    <div className="space-y-3 pt-6 border-t border-slate-50">
                       <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-bold uppercase">Serial:</span>
                          <span className="font-mono font-bold text-slate-700">{selectedAsset.serial}</span>
                       </div>
                       <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-bold uppercase">Hãng/Model:</span>
                          <span className="font-bold text-slate-700">{selectedAsset.brand} - {selectedAsset.model}</span>
                       </div>
                       <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-bold uppercase">Vị trí:</span>
                          <span className="font-bold text-slate-700">{selectedAsset.location}</span>
                       </div>
                    </div>
                 </div>

                 <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-4">Ghi chú hệ thống</h4>
                    <p className="text-sm italic leading-relaxed">Thiết bị đang được quản lý bởi {selectedAsset.assignedTo || 'kho IT'}. Các thay đổi về cấu hình sẽ được ghi lại trong nhật ký kỹ thuật.</p>
                 </div>
              </div>

              {/* Components List */}
              <div className="lg:col-span-2 space-y-6">
                 <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full">
                    <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                       <div className="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
                          <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Linh kiện đang gắn ({assetComponents.filter(c => c.equipmentId === selectedAsset.id).length})</h3>
                       </div>
                       <button onClick={() => setIsComponentModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg active:scale-95">
                          <Plus size={16} /> Gắn linh kiện từ kho
                       </button>
                    </div>

                    <div className="flex-1 overflow-x-auto">
                       <table className="w-full text-left">
                          <thead>
                             <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                <th className="px-6 py-4">Linh kiện / SKU</th>
                                <th className="px-6 py-4 text-center">Số lượng</th>
                                <th className="px-6 py-4">Ngày lắp</th>
                                <th className="px-6 py-4">Người lắp</th>
                                <th className="px-6 py-4 text-center">Thao tác</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                             {assetComponents.filter(c => c.equipmentId === selectedAsset.id).map(comp => (
                               <tr key={comp.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-6 py-4">
                                     <p className="text-sm font-bold text-slate-700">{comp.name}</p>
                                     <p className="text-[10px] text-slate-400 font-mono">{comp.sku}</p>
                                  </td>
                                  <td className="px-6 py-4 text-center font-black text-indigo-600">{comp.quantity} {comp.unit}</td>
                                  <td className="px-6 py-4 text-xs text-slate-500">{comp.installDate}</td>
                                  <td className="px-6 py-4 text-xs font-bold text-slate-700">{comp.performer}</td>
                                  <td className="px-6 py-4">
                                     <div className="flex items-center justify-center gap-2">
                                        <button onClick={() => handleRemoveComponent(comp, 'warehouse')} className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors" title="Tháo về kho"><RotateCcw size={16}/></button>
                                        <button onClick={() => handleRemoveComponent(comp, 'scrap')} className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors" title="Tháo bỏ / Hỏng"><Trash2 size={16}/></button>
                                     </div>
                                  </td>
                               </tr>
                             ))}
                             {assetComponents.filter(c => c.equipmentId === selectedAsset.id).length === 0 && (
                               <tr><td colSpan={5} className="py-20 text-center text-slate-300 italic">Thiết bị chưa được khai báo cấu hình linh kiện bên trong</td></tr>
                             )}
                          </tbody>
                       </table>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      ) : view === 'maintenance-log' && selectedAsset ? (
        /* MAINTENANCE LOG VIEW */
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
           <div className="flex items-center gap-4 text-slate-400 text-sm no-print">
              <button onClick={() => setView('list')} className="hover:text-indigo-600 transition-colors">Danh sách thiết bị</button>
              <ChevronRight size={16} />
              <span className="font-bold text-slate-800">Nhật ký sửa chữa: {selectedAsset.name} ({selectedAsset.sku})</span>
           </div>

           <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full min-h-[500px]">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                 <div className="flex items-center gap-2 border-l-4 border-rose-500 pl-3">
                    <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Lịch sử bảo trì & Sửa chữa</h3>
                 </div>
                 <div className="flex gap-2">
                    <button onClick={() => setView('list')} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all"><ArrowLeft size={16} /> Quay lại</button>
                 </div>
              </div>

              <div className="flex-1 overflow-x-auto">
                 <table className="w-full text-left">
                    <thead>
                       <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                          <th className="px-6 py-4">Mã Phiếu</th>
                          <th className="px-6 py-4">Ngày</th>
                          <th className="px-6 py-4">Loại</th>
                          <th className="px-6 py-4">Nội dung / Lỗi</th>
                          <th className="px-6 py-4">Đơn vị thực hiện</th>
                          <th className="px-6 py-4">Tình trạng</th>
                          <th className="px-6 py-4 text-right">Chi phí</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                       {maintenanceRecords.filter(r => r.equipmentId === selectedAsset.id).map(record => (
                         <tr key={record.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4 font-mono font-bold text-indigo-600">{record.id}</td>
                            <td className="px-6 py-4 text-sm text-slate-500">{record.reportedDate}</td>
                            <td className="px-6 py-4">
                               <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${record.type === 'preventive' ? 'bg-amber-100 text-amber-600' : 'bg-rose-50 text-rose-500'}`}>
                                  {record.type === 'preventive' ? 'Bảo trì' : 'Sửa chữa'}
                               </span>
                            </td>
                            <td className="px-6 py-4 text-sm font-medium text-slate-700 max-w-xs truncate" title={record.errorDescription}>
                               {record.errorDescription}
                            </td>
                            <td className="px-6 py-4 text-sm text-slate-600">{record.repairUnit}</td>
                            <td className="px-6 py-4">
                               <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${record.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                                  {record.status === 'completed' ? 'Hoàn thành' : 'Đang xử lý'}
                               </span>
                            </td>
                            <td className="px-6 py-4 text-right font-black text-slate-800">{record.cost.toLocaleString()} đ</td>
                         </tr>
                       ))}
                       {maintenanceRecords.filter(r => r.equipmentId === selectedAsset.id).length === 0 && (
                         <tr><td colSpan={7} className="py-20 text-center text-slate-300 italic">Thiết bị này chưa có lịch sử sửa chữa hoặc bảo trì</td></tr>
                       )}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>
      ) : null}

      {/* ASSET FORM MODAL */}
      {isAssetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-white rounded-[2.5rem] w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 my-8">
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><Box size={24}/></div>
                <h3 className="text-xl font-bold text-slate-800">{editingAsset ? 'Cập nhật thiết bị' : (assetForm.sku?.includes('-COPY') ? 'Copy thiết bị' : 'Khai báo thiết bị mới')}</h3>
              </div>
              <button onClick={() => setIsAssetModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><X size={24} /></button>
            </div>

            <div className="p-10 space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                   <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Info size={14}/> Thông tin cơ bản</h4>
                   <div className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Loại thiết bị *</label>
                        <div className="flex gap-2">
                           <select 
                              value={assetForm.type} 
                              onChange={e => setAssetForm({...assetForm, type: e.target.value})} 
                              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold cursor-pointer focus:ring-2 focus:ring-indigo-500 outline-none"
                           >
                              <option value="">-- Chọn loại thiết bị --</option>
                              {equipmentTypes.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                           </select>
                           <button 
                             type="button"
                             onClick={() => setIsNewTypeModalOpen(true)}
                             className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-all border border-indigo-100 shadow-sm"
                             title="Thêm loại thiết bị mới vào danh mục"
                           >
                             <Plus size={20} />
                           </button>
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Tên thiết bị *</label>
                        <input type="text" value={assetForm.name} onChange={e => setAssetForm({...assetForm, name: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" placeholder="VD: Máy tính PC Khoa Nội" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Mã TS / SKU *</label>
                            <input type="text" value={assetForm.sku} onChange={e => setAssetForm({...assetForm, sku: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold" />
                         </div>
                         <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Số Serial (S/N)</label>
                            <input type="text" value={assetForm.serial} onChange={e => setAssetForm({...assetForm, serial: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold" placeholder="Nhập S/N..." />
                         </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Hãng sản xuất</label>
                            <input type="text" value={assetForm.brand} onChange={e => setAssetForm({...assetForm, brand: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                         </div>
                         <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Model</label>
                            <input type="text" value={assetForm.model} onChange={e => setAssetForm({...assetForm, model: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                         </div>
                      </div>
                   </div>
                </div>

                <div className="space-y-6">
                   <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><MapPin size={14}/> Tình trạng & Vị trí</h4>
                   <div className="space-y-4">
                      <div>
                         <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Tình trạng hiện tại</label>
                         <select value={assetForm.status} onChange={e => setAssetForm({...assetForm, status: e.target.value as AssetStatus})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none cursor-pointer">
                            {conditionTypes.length > 0 ? (
                              conditionTypes.map(t => (
                                <option key={t.id} value={t.id}>{t.name.toUpperCase()}</option>
                              ))
                            ) : (
                              Object.values(AssetStatus).map(s => <option key={s} value={s}>{getStatusLabel(s)}</option>)
                            )}
                         </select>
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Kho lưu trữ / Vị trí</label>
                         <select value={assetForm.warehouseId} onChange={e => setAssetForm({...assetForm, warehouseId: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none cursor-pointer">
                            {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                         </select>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Ngày mua</label>
                            <input type="date" value={assetForm.purchaseDate} onChange={e => setAssetForm({...assetForm, purchaseDate: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                         </div>
                         <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Bảo hành đến</label>
                            <input type="date" value={assetForm.warrantyUntil} onChange={e => setAssetForm({...assetForm, warrantyUntil: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                         </div>
                      </div>
                      <div>
                         <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Vị trí chi tiết</label>
                         <input type="text" value={assetForm.location} onChange={e => setAssetForm({...assetForm, location: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" placeholder="VD: Tòa nhà A - Phòng 202" />
                      </div>
                   </div>
                </div>
              </div>

              {/* THÔNG TIN BỔ SUNG (THEO LOẠI THIẾT BỊ) */}
              <div className="pt-8 border-t border-slate-100">
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <PlusCircle size={16} className="text-indigo-500" /> THÔNG TIN THIẾT BỊ {assetForm.type ? `(${assetForm.type.toUpperCase()})` : ''}
                  </h4>
                  <button 
                    onClick={handleAddCustomField}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-black hover:bg-indigo-100 transition-all border border-indigo-100 shadow-sm"
                  >
                    <Plus size={16} /> THÊM TRƯỜNG THÔNG TIN
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {assetForm.customFields?.map((field, index) => (
                    <div key={index} className="flex gap-3 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 animate-in zoom-in-95 duration-200 group">
                      <div className="flex-1 space-y-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase">{field.label || 'Tên thuộc tính'}</label>
                        <div className="flex gap-2">
                           <input 
                            type="text" 
                            value={field.label}
                            placeholder="Tên cột (VD: CPU...)"
                            onChange={(e) => handleUpdateCustomField(index, 'label', e.target.value)}
                            className="w-1/3 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                          />
                          <input 
                            type="text" 
                            value={field.value}
                            placeholder="Giá trị..."
                            onChange={(e) => handleUpdateCustomField(index, 'value', e.target.value)}
                            className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-medium focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                          />
                        </div>
                      </div>
                      <button 
                        onClick={() => handleRemoveCustomField(index)}
                        className="self-end p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                        title="Xóa thuộc tính"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {(!assetForm.customFields || assetForm.customFields.length === 0) && (
                    <div className="col-span-full flex flex-col items-center justify-center py-12 bg-slate-50/50 border border-dashed border-slate-200 rounded-[2rem] opacity-50">
                       <Database size={40} className="text-slate-300 mb-3" />
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Vui lòng chọn Loại thiết bị hoặc bấm "Thêm trường" để khai báo đặc tính kỹ thuật</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="px-10 py-8 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0">
               <button onClick={() => setIsAssetModalOpen(false)} className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-sm font-bold hover:bg-slate-100 transition-all">Hủy bỏ</button>
               <button onClick={handleSaveAsset} className="flex items-center gap-2 px-12 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-black shadow-xl shadow-indigo-100 active:scale-95 transition-all"><Save size={20} /> {editingAsset ? 'CẬP NHẬT' : 'XÁC NHẬN LƯU'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNMENT & RECOVERY MODAL */}
      {isAssignModalOpen && selectedAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white rounded-[2.5rem] w-full max-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className={`p-8 border-b border-slate-100 flex items-center gap-4 text-white ${assignTab === 'assign' ? 'bg-indigo-600' : 'bg-emerald-600'}`}>
                 <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                   {assignTab === 'assign' ? <User size={24}/> : <ArrowDownCircle size={24}/>}
                 </div>
                 <h3 className="text-xl font-bold uppercase tracking-tight">
                   {assignTab === 'assign' ? 'Bàn giao thiết bị' : 'Thu hồi về kho'}
                 </h3>
              </div>

              {/* Tab Switcher */}
              <div className="px-8 pt-6">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button 
                    onClick={() => setAssignTab('assign')}
                    disabled={selectedAsset.status === AssetStatus.IN_USE}
                    className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${assignTab === 'assign' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 opacity-50'}`}
                  >
                    CẤP PHÁT MỚI
                  </button>
                  <button 
                    onClick={() => setAssignTab('recover')}
                    disabled={selectedAsset.status !== AssetStatus.IN_USE}
                    className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${assignTab === 'recover' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400 opacity-50'}`}
                  >
                    THU HỒI THIẾT BỊ
                  </button>
                </div>
              </div>

              <div className="p-8 space-y-6">
                 {assignTab === 'assign' ? (
                   /* ASSIGN FORM */
                   <>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Thiết bị cấp phát:</p>
                        <p className="text-sm font-bold text-slate-800">{selectedAsset.name}</p>
                        <p className="text-xs text-indigo-600 font-mono">{selectedAsset.sku}</p>
                    </div>
                    <div className="space-y-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Người nhận bàn giao *</label>
                          <input type="text" value={assignForm.recipient} onChange={e => setAssignForm({...assignForm, recipient: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Họ và tên..." />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Phòng ban sử dụng *</label>
                          <select value={assignForm.departmentId} onChange={e => setAssignForm({...assignForm, departmentId: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none cursor-pointer">
                              <option value="">-- Chọn phòng ban --</option>
                              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Ngày bàn giao</label>
                          <input type="date" value={assignForm.assignedDate} onChange={e => setAssignForm({...assignForm, assignedDate: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Ghi chú cấp phát</label>
                          <textarea rows={3} value={assignForm.note} onChange={e => setAssignForm({...assignForm, note: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none shadow-inner" placeholder="..." />
                        </div>

                        {/* Phần chọn vật tư đi kèm */}
                        <div className="pt-4 border-t border-slate-100">
                          <label className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block mb-3">Vật tư đi kèm từ kho (Nếu có)</label>
                          <div className="flex gap-2 mb-3">
                            <div className="flex-1">
                              <select 
                                value={tempMatId} 
                                onChange={e => setTempMatId(e.target.value)}
                                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                              >
                                <option value="">-- Chọn vật tư --</option>
                                {products.filter(p => p.quantity > 0).map(p => (
                                  <option key={p.id} value={p.id}>{p.name} (Tồn: {p.quantity})</option>
                                ))}
                              </select>
                            </div>
                            <div className="w-24">
                              <input 
                                type="number" 
                                min="1" 
                                value={tempMatQty} 
                                onChange={e => setTempMatQty(parseInt(e.target.value) || 1)}
                                className="w-full px-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            </div>
                            <button 
                              type="button"
                              onClick={() => {
                                if (!tempMatId) return;
                                const prod = products.find(p => p.id === tempMatId);
                                if (prod) {
                                  setAssignForm({
                                    ...assignForm,
                                    selectedMaterials: [...assignForm.selectedMaterials, { id: prod.id, name: prod.name, quantity: tempMatQty, unit: prod.unit, warehouseId: prod.warehouseId }]
                                  });
                                  setTempMatId('');
                                  setTempMatQty(1);
                                }
                              }}
                              className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-all"
                            >
                              <Plus size={20} />
                            </button>
                          </div>

                          {assignForm.selectedMaterials.length > 0 && (
                            <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar p-1">
                              {assignForm.selectedMaterials.map((mat, idx) => (
                                <div key={idx} className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold text-slate-700">{mat.name}</span>
                                    <span className="text-[10px] text-slate-400">{mat.quantity} {mat.unit}</span>
                                  </div>
                                  <button 
                                    onClick={() => setAssignForm({ ...assignForm, selectedMaterials: assignForm.selectedMaterials.filter((_, i) => i !== idx) })}
                                    className="text-rose-400 hover:text-rose-600"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                    </div>
                    <div className="flex gap-3 pt-4">
                        <button onClick={() => setIsAssignModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-bold hover:bg-slate-50">Hủy</button>
                        <button onClick={handleAssign} className="flex-[1.5] py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-black shadow-lg shadow-indigo-100">XÁC NHẬN CẤP PHÁT</button>
                    </div>
                   </>
                 ) : (
                   /* RECOVERY FORM */
                   <>
                    <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                        <p className="text-[10px] font-bold text-emerald-400 uppercase mb-1">Thiết bị đang thu hồi:</p>
                        <p className="text-sm font-bold text-slate-800">{selectedAsset.name}</p>
                        <div className="flex justify-between mt-1">
                          <p className="text-xs text-emerald-600 font-mono">{selectedAsset.sku}</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Người dùng: {selectedAsset.assignedTo}</p>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Nhập về kho *</label>
                          <select value={recoveryForm.warehouseId} onChange={e => setRecoveryForm({...recoveryForm, warehouseId: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                              <option value="">-- Chọn kho nhập --</option>
                              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Ngày thu hồi</label>
                          <input type="date" value={recoveryForm.returnedDate} onChange={e => setRecoveryForm({...recoveryForm, returnedDate: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Lý do / Tình trạng khi thu hồi</label>
                          <textarea rows={3} value={recoveryForm.note} onChange={e => setRecoveryForm({...recoveryForm, note: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none shadow-inner" placeholder="VD: Hết nhu cầu sử dụng, máy cũ hỏng..." />
                        </div>
                    </div>
                    <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-center gap-3">
                       <AlertCircle size={18} className="text-amber-500 shrink-0" />
                       <p className="text-[10px] text-amber-700 leading-relaxed italic font-medium">Thiết bị sẽ được xóa thông tin người dùng và ghi nhận nhập kho lại.</p>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button onClick={() => setIsAssignModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-bold hover:bg-slate-50">Hủy</button>
                        <button onClick={handleRecover} className="flex-[1.5] py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-sm font-black shadow-lg shadow-emerald-100">XÁC NHẬN THU HỒI</button>
                    </div>
                   </>
                 )}
              </div>
           </div>
        </div>
      )}

      {/* COMPONENT MODAL */}
      {isComponentModalOpen && selectedAsset && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white rounded-[2.5rem] w-full max-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-8 border-b border-slate-100 flex items-center gap-4 bg-indigo-600 text-white">
                 <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md"><Plus size={24}/></div>
                 <h3 className="text-xl font-bold uppercase tracking-tight">Gắn linh kiện từ kho</h3>
              </div>
              <div className="p-8 space-y-6">
                 <div className="space-y-4">
                    <div>
                       <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Chọn vật tư trong kho *</label>
                       <select value={compForm.productId} onChange={e => setCompForm({...compForm, productId: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer">
                          <option value="">-- Tìm vật tư --</option>
                          {products.map(p => <option key={p.id} value={p.id}>{p.sku} - {p.name} (Tồn: {p.quantity})</option>)}
                       </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Số lượng gắn</label>
                          <input type="number" min="1" value={compForm.quantity} onChange={e => setCompForm({...compForm, quantity: Number(e.target.value)})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                       </div>
                       <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Người lắp đặt</label>
                          <input type="text" value={compForm.performer} onChange={e => setCompForm({...compForm, performer: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold" />
                       </div>
                    </div>
                    <div>
                       <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Ghi chú kỹ thuật</label>
                       <textarea rows={2} value={compForm.note} onChange={e => setCompForm({...compForm, note: e.target.value})} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none" placeholder="..." />
                    </div>
                 </div>
                 <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 flex items-center gap-3">
                    <AlertCircle size={18} className="text-indigo-600 shrink-0" />
                    <p className="text-[10px] text-indigo-700 leading-relaxed italic">Hành động này sẽ tự động trừ tồn kho vật tư và tạo phiếu xuất kho nội bộ.</p>
                 </div>
                 <div className="flex gap-3 pt-2">
                    <button onClick={() => setIsComponentModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-bold hover:bg-slate-50">Hủy bỏ</button>
                    <button onClick={handleAttachComponent} className="flex-[1.5] py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-black shadow-lg">XÁC NHẬN GẮN</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* NEW TYPE MODAL (QUICK ADD EQUIPMENT TYPE) */}
      {isNewTypeModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white rounded-3xl w-full max-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-50/30">
                 <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Monitor className="text-indigo-600" size={20} />
                    Thêm loại thiết bị mới
                 </h3>
                 <button onClick={() => setIsNewTypeModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-4">
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tên loại thiết bị *</label>
                    <input 
                      type="text" 
                      value={newTypeForm.name} 
                      onChange={(e) => setNewTypeForm({...newTypeForm, name: e.target.value})} 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500" 
                      placeholder="VD: Máy POS, Thiết bị mạng..."
                    />
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Ghi chú</label>
                    <textarea 
                      rows={2} 
                      value={newTypeForm.note} 
                      onChange={(e) => setNewTypeForm({...newTypeForm, note: e.target.value})} 
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none" 
                      placeholder="Thông tin mô tả..."
                    />
                 </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                 <button onClick={() => setIsNewTypeModalOpen(false)} className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600">Hủy bỏ</button>
                 <button onClick={handleSaveNewType} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg">Xác nhận</button>
              </div>
           </div>
        </div>
      )}

      {/* ERROR MODAL */}
      {errorModal.show && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} /></div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">{errorModal.title}</h3>
            <p className="text-sm text-slate-500 mb-8 whitespace-pre-line leading-relaxed">{errorModal.message}</p>
            <button onClick={() => setErrorModal({ ...errorModal, show: false })} className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95 uppercase tracking-widest">Tôi đã hiểu</button>
          </div>
        </div>
      )}

      {/* DUPLICATE SKU MODAL */}
      {isDuplicateAlertOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Lỗi: Trùng mã thiết bị</h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              Mã thiết bị (SKU) <span className="font-mono font-bold text-rose-600">"{assetForm.sku}"</span> đã tồn tại trong hệ thống. Vui lòng kiểm tra lại hoặc sử dụng mã khác.
            </p>
            <button 
              onClick={() => setIsDuplicateAlertOpen(false)} 
              className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95 uppercase tracking-widest"
            >
              Tôi đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* MODAL TÓM TẮT IMPORT */}
      {isImportSummaryOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${importSummary.failed === 0 ? 'bg-emerald-100 text-emerald-500' : 'bg-amber-100 text-amber-500'}`}>
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Kết quả Import</h3>
            <div className="space-y-2 mb-6">
              <p className="text-sm font-medium text-emerald-600">Thành công: <span className="font-black">{importSummary.success}</span></p>
              <p className="text-sm font-medium text-rose-500">Thất bại/Bỏ qua: <span className="font-black">{importSummary.failed}</span></p>
              <p className="text-xs text-slate-400 italic mt-2">Gợi ý: Kiểm tra trùng mã tài sản hoặc tên mặt hàng bị trống.</p>
            </div>
            <button 
              onClick={() => setIsImportSummaryOpen(false)} 
              className="w-full py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95"
            >
              Đóng thông báo
            </button>
          </div>
        </div>
      )}

      {/* Success Notification Modal */}
      {successModal && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-10 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
              <CheckCircle2 size={48} />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Thành công!</h3>
            <p className="text-sm text-slate-500">Thông tin đã được cập nhật đồng bộ hệ thống.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default EquipmentList;
