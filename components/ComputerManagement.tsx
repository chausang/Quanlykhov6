
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Computer, Department, Category, SubCategory, Product, Equipment, Transaction, TransactionType, Warehouse, ConditionType, AssetComponent, MaintenanceRecord } from '../types';
import * as XLSX from 'xlsx';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  FileSpreadsheet, 
  Printer, 
  X, 
  Save, 
  Monitor, 
  Cpu, 
  HardDrive, 
  MousePointer2, 
  Keyboard as KeyboardIcon, 
  Printer as PrinterIcon,
  Scan,
  Copy,
  Eye,
  UserPlus,
  RotateCcw,
  History,
  FileText,
  Building2,
  CheckCircle2,
  User,
  AlertTriangle,
  Download,
  Calendar,
  Hash,
  QrCode,
  Laptop,
  ChevronDown,
  ArrowUpCircle,
  Filter,
  FileUp,
  Upload,
  FileDown,
  ChevronRight,
  Settings2,
  PlusCircle,
  Wrench
} from 'lucide-react';

interface ComputerManagementProps {
  computers: Computer[];
  setComputers: React.Dispatch<React.SetStateAction<Computer[]>>;
  departments: Department[];
  categories: Category[];
  subCategories: SubCategory[];
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  equipments: Equipment[];
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  warehouses: Warehouse[];
  conditionTypes: ConditionType[];
  assetComponents: AssetComponent[];
  setAssetComponents: React.Dispatch<React.SetStateAction<AssetComponent[]>>;
  maintenanceRecords: MaintenanceRecord[];
  onGenerateCode?: (value: string, label?: string) => void;
}

// Component SearchableFilter cho bộ lọc ở Header (Dùng cho lọc danh sách)
const SearchableFilter = ({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  icon 
}: { 
  options: { value: string; label: string }[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string, 
  icon?: React.ReactNode
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => 
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="relative min-w-[200px]" ref={wrapperRef}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 cursor-pointer hover:border-indigo-400 transition-all shadow-sm"
      >
        <div className="flex items-center gap-2 truncate">
          {icon}
          <span className={selectedOption ? "text-slate-800" : "text-slate-400"}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown size={14} className={`text-slate-400 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                autoFocus
                type="text" 
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Gõ để tìm..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map(opt => (
                <div 
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className={`px-3 py-2 text-xs cursor-pointer hover:bg-indigo-50 transition-colors ${value === opt.value ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}
                >
                  {opt.label}
                </div>
              ))
            ) : (
              <div className="px-3 py-3 text-[10px] text-slate-400 italic text-center">Không tìm thấy</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Component SearchableCombobox chuyên dùng trong Modal khai báo (Form)
const SearchableCombobox = ({ 
  label, 
  options, 
  value, 
  onChange, 
  placeholder,
  required = false 
}: { 
  label: string,
  options: { value: string; label: string }[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string,
  required?: boolean
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => 
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="space-y-1.5 relative flex-1" ref={wrapperRef}>
      <label className="text-[10px] font-bold text-slate-500 uppercase block">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 cursor-pointer hover:border-sky-400 transition-all shadow-sm"
      >
        <span className={selectedOption ? "text-slate-800" : "text-slate-400"}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[110] w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                autoFocus
                type="text" 
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-sky-500"
                placeholder="Gõ để tìm..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto custom-scrollbar">
            {filteredOptions.length > 0 ? (
              filteredOptions.map(opt => (
                <div 
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className={`px-4 py-2 text-xs cursor-pointer hover:bg-sky-50 transition-colors border-b border-slate-50 last:border-0 ${value === opt.value ? 'bg-sky-50 text-sky-600 font-bold' : 'text-slate-600'}`}
                >
                  {opt.label}
                </div>
              ))
            ) : (
              <div className="px-4 py-3 text-xs text-slate-400 italic text-center">Không tìm thấy</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Component hỗ trợ chọn linh kiện từ danh mục có sẵn
 */
const SearchablePartInput = ({ 
  label, 
  value, 
  onChange, 
  options, 
  placeholder,
  highlight = false,
  allProducts = []
}: { 
  label: string, 
  value: string, 
  onChange: (val: string) => void, 
  options: string[], 
  placeholder?: string,
  highlight?: boolean,
  allProducts?: Product[]
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filteredOptions = useMemo(() => {
    return options.filter(opt => opt.toLowerCase().includes(search.toLowerCase())).slice(0, 50);
  }, [options, search]);

  return (
    <div className="space-y-1.5 relative group">
      <label className="text-[10px] font-bold text-slate-500 uppercase block">{label}</label>
      <div className="relative">
        <input 
          type="text" 
          value={value} 
          onChange={(e) => {
            onChange(e.target.value);
            setSearch(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          placeholder={placeholder || `Nhập hoặc chọn ${label.toLowerCase()}...`}
          className={`w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 transition-all ${highlight ? 'font-black text-indigo-600 focus:ring-indigo-500' : 'font-bold focus:ring-sky-500'}`}
        />
        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 group-hover:text-slate-400 pointer-events-none" />
      </div>

      {isOpen && filteredOptions.length > 0 && (
        <div className="absolute z-[100] w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-48 overflow-y-auto custom-scrollbar">
          {filteredOptions.map((opt, i) => {
            const linkedProduct = allProducts.find(p => p.name === opt || p.sku === opt);
            const stock = linkedProduct ? linkedProduct.quantity : null;
            
            return (
              <div 
                key={i} 
                onMouseDown={() => {
                  onChange(opt);
                  setIsOpen(false);
                }}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer border-b border-slate-50 last:border-0 flex justify-between items-center"
              >
                <span>{opt}</span>
                {stock !== null && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black ${stock > 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-500'}`}>
                    KHO: {stock}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const ComputerManagement: React.FC<ComputerManagementProps> = ({ 
  computers, 
  setComputers, 
  departments,
  categories,
  subCategories,
  products,
  setProducts,
  equipments,
  transactions,
  setTransactions,
  warehouses,
  conditionTypes,
  assetComponents,
  setAssetComponents,
  maintenanceRecords,
  onGenerateCode
}) => {
  const [view, setView] = useState<'list' | 'components'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isReclaimModalOpen, setIsReclaimModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isMaintenanceModalOpen, setIsMaintenanceModalOpen] = useState(false);
  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);
  
  const [editingComputer, setEditingComputer] = useState<Computer | null>(null);
  const [viewingComputer, setViewingComputer] = useState<Computer | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<Computer | null>(null);
  const [assigningComputer, setAssigningComputer] = useState<Computer | null>(null);
  const [reclaimingComputer, setReclaimingComputer] = useState<Computer | null>(null);
  const [historyComputer, setHistoryComputer] = useState<Computer | null>(null);
  const [maintenanceComputer, setMaintenanceComputer] = useState<Computer | null>(null);
  const [computerToDelete, setComputerToDelete] = useState<Computer | null>(null);
  const [qrComputer, setQrComputer] = useState<Computer | null>(null);
  const [successModal, setSuccessModal] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Computer>>({});
  const [assignForm, setAssignForm] = useState({
    recipient: '',
    departmentId: '',
    assignmentDate: new Date().toISOString().split('T')[0],
    note: '',
    selectedMaterials: [] as { id: string; name: string; quantity: number; unit: string; warehouseId: string }[]
  });
  const [reclaimForm, setReclaimForm] = useState({
    warehouseId: '',
    reason: '',
    date: new Date().toISOString().split('T')[0],
    reportStatus: 'chưa gởi' as 'chưa gởi' | 'đã gởi',
    reportDate: ''
  });
  const [compForm, setCompForm] = useState({ productId: '', quantity: 1, performer: 'Admin', note: '' });
  const [tempMatId, setTempMatId] = useState('');
  const [tempMatQty, setTempMatQty] = useState(1);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Danh sách các trường kỹ thuật cần theo dõi để tự động xuất kho
  const CONFIG_FIELDS = [
    'ram', 'ssd', 'hdd', 'monitor', 'monitorModel', 
    'keyboard', 'mouse', 'printer', 'scanner', 'vga', 'capture'
  ];

  // Tổng hợp danh sách gợi ý linh kiện
  const universalOptions = useMemo(() => {
    const list = new Set<string>();
    categories.forEach(c => list.add(c.name));
    subCategories.forEach(s => list.add(s.name));
    products.forEach(p => {
      list.add(p.name);
      if(p.sku) list.add(p.sku);
    });
    equipments.forEach(e => {
      list.add(e.name);
      if(e.sku) list.add(e.sku);
    });
    
    const techSuggestions = [
      '4GB DDR4', '8GB DDR4', '16GB DDR4', '32GB DDR4',
      'SSD 120GB', 'SSD 240GB', 'SSD 250GB', 'SSD 500GB', 'SSD 512GB', 'SSD 1TB',
      'HDD 500GB', 'HDD 1TB', 'HDD 2TB',
      'Windows 10 Pro', 'Windows 11 Pro', 'Windows 7', 'Linux',
      'Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9',
      'AMD Ryzen 3', 'AMD Ryzen 5', 'AMD Ryzen 7', 'AMD Ryzen 9',
      'Dell 24 inch', 'HP 22 inch', 'Samsung 27 inch', 'LG 24 inch'
    ];
    techSuggestions.forEach(s => list.add(s));

    return Array.from(list).sort();
  }, [categories, subCategories, products, equipments]);

  const filteredComputers = useMemo(() => {
    return computers.filter(c => {
      const matchesSearch = c.pcName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.managementCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.serial.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.model || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesDept = deptFilter === 'all' || c.departmentId === deptFilter;

      return matchesSearch && matchesStatus && matchesDept;
    });
  }, [computers, searchTerm, statusFilter, deptFilter]);

  const getStatusLabel = (status: string) => {
    const dynamicType = conditionTypes.find(t => t.id === status || t.name === status);
    if (dynamicType) return dynamicType.name.toUpperCase();

    switch (status) {
      case 'IN_USE': return 'ĐANG SỬ DỤNG';
      case 'MAINTENANCE': return 'ĐANG BẢO TRÌ';
      case 'RECLAIMED': return 'ĐÃ THU HỒI';
      default: return 'CHƯA CẤP PHÁT';
    }
  };

  const getStatusStyle = (status: string) => {
    const dynamicType = conditionTypes.find(t => t.id === status || t.name === status);
    if (dynamicType) return 'bg-indigo-100 text-indigo-600';

    switch (status) {
      case 'IN_USE': return 'bg-blue-100 text-blue-600';
      case 'MAINTENANCE': return 'bg-amber-100 text-amber-600';
      case 'RECLAIMED': return 'bg-rose-100 text-rose-600';
      default: return 'bg-emerald-100 text-emerald-600';
    }
  };

  const generateQrUrl = (c: Computer) => {
    const data = `PC: ${c.pcName}\nType: ${c.pcType}\nCode: ${c.managementCode}\nCPU: ${c.cpu}\nRAM: ${c.ram}\nSSD: ${c.ssd}\nHDD: ${c.hdd}\nOS: ${c.os}\nMAC: ${c.mac}\nSN: ${c.serial}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(data)}`;
  };

  const handleOpenAdd = () => {
    setEditingComputer(null);
    setFormData({
      managementCode: `MC-${Math.floor(Math.random() * 900000) + 100000}`,
      department: '',
      departmentId: '',
      realRoom: '',
      pcName: '',
      pcType: 'Máy bộ',
      model: '',
      serial: '',
      cpu: '',
      os: '',
      hdd: '',
      ssd: '',
      ram: '',
      monitor: '',
      monitorModel: '',
      monitorSerial: '',
      keyboard: '',
      mouse: '',
      printer: '',
      scanner: '',
      vga: '',
      capture: '',
      mac: '',
      note: '',
      status: 'AVAILABLE'
    });
    setIsModalOpen(true);
  };

  const handleEdit = (computer: Computer) => {
    setEditingComputer(computer);
    setFormData(computer);
    setIsModalOpen(true);
  };

  const handleCopy = (computer: Computer) => {
    setEditingComputer(null);
    setFormData({
      ...computer,
      id: undefined,
      managementCode: `MC-${Math.floor(Math.random() * 900000) + 100000}`,
      pcName: `${computer.pcName}-COPY`,
      serial: '',
      mac: '',
      assignedTo: '',
      assignmentDate: '',
      status: 'AVAILABLE',
      createdAt: new Date().toLocaleDateString('vi-VN')
    });
    setIsModalOpen(true);
  };

  const handleViewDetails = (computer: Computer) => {
    setViewingComputer(computer);
    setIsDetailModalOpen(true);
  };

  const handleOpenAddAssign = (computer: Computer) => {
    setAssigningComputer(computer);
    setAssignForm({
      recipient: computer.assignedTo || '',
      departmentId: computer.departmentId || '',
      assignmentDate: computer.assignmentDate || new Date().toISOString().split('T')[0],
      note: '',
      selectedMaterials: []
    });
    setTempMatId('');
    setTempMatQty(1);
    setIsAssignModalOpen(true);
  };

  const processAutoExport = (finalComp: Computer, extraMaterials: any[] = [], isNewAssignment: boolean = false) => {
    if (!finalComp.departmentId) return; 

    const newTransactions: Transaction[] = [];
    const updatedProducts = [...products];
    const pxCode = `PX-PC-${finalComp.managementCode}`;
    const targetDept = departments.find(d => d.id === finalComp.departmentId);
    const targetDeptName = targetDept?.name || finalComp.department;

    // 1. Xuất bản thân máy tính nếu là cấp phát mới
    if (isNewAssignment) {
      newTransactions.push({
        id: `t_${Math.random().toString(36).substr(2, 9)}`,
        type: TransactionType.EXPORT,
        date: new Date().toISOString(),
        productId: finalComp.id,
        quantity: 1,
        note: `${pxCode}: Xuất cấp phát máy tính ${finalComp.pcName} cho ${targetDeptName}`,
        user: finalComp.assignedTo || targetDeptName,
        departmentId: finalComp.departmentId,
        warehouseId: finalComp.warehouseId || 'WH002',
        price: 0
      });
    }

    // 2. Xuất các linh kiện cấu hình
    CONFIG_FIELDS.forEach(field => {
      const value = (finalComp as any)[field];
      if (!value) return;

      const linkedProductIdx = updatedProducts.findIndex(p => (p.name === value || p.sku === value) && p.quantity > 0);
      
      if (linkedProductIdx > -1) {
        const prod = updatedProducts[linkedProductIdx];
        prod.quantity -= 1;

        newTransactions.push({
          id: `t_${Math.random().toString(36).substr(2, 9)}`,
          type: TransactionType.EXPORT,
          date: new Date().toISOString(),
          productId: prod.id,
          quantity: 1,
          note: `${pxCode}: Xuất lắp đặt linh kiện [${field.toUpperCase()}] cho máy tính ${finalComp.pcName}`,
          user: finalComp.assignedTo || targetDeptName,
          departmentId: finalComp.departmentId,
          warehouseId: prod.warehouseId,
          price: 0
        });
      }
    });

    // 3. Xuất các vật tư đi kèm được chọn thêm
    extraMaterials.forEach(mat => {
      const pIdx = updatedProducts.findIndex(p => p.id === mat.id);
      if (pIdx > -1 && updatedProducts[pIdx].quantity >= mat.quantity) {
        updatedProducts[pIdx].quantity -= mat.quantity;
        newTransactions.push({
          id: `t_${Math.random().toString(36).substr(2, 9)}`,
          type: TransactionType.EXPORT,
          date: new Date().toISOString(),
          productId: mat.id,
          quantity: mat.quantity,
          note: `${pxCode}: Xuất vật tư đi kèm [${mat.name}] cho máy tính ${finalComp.pcName}`,
          user: finalComp.assignedTo || targetDeptName,
          departmentId: finalComp.departmentId,
          warehouseId: mat.warehouseId,
          price: 0
        });
      }
    });

    if (newTransactions.length > 0) {
      setProducts(updatedProducts);
      setTransactions(prev => [...prev, ...newTransactions]);
    }
  };

  const handleSave = () => {
    if (!formData.pcName) return;

    const finalManagementCode = formData.managementCode?.trim() || `MC-${Math.floor(Math.random() * 900000) + 100000}`;
    let finalCompObj: Computer;

    if (editingComputer) {
      finalCompObj = { ...editingComputer, ...formData, managementCode: finalManagementCode } as Computer;
      setComputers(prev => prev.map(c => c.id === editingComputer.id ? finalCompObj : c));
    } else {
      finalCompObj = {
        ...formData,
        managementCode: finalManagementCode,
        id: `c_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toLocaleDateString('vi-VN')
      } as Computer;
      setComputers(prev => [...prev, finalCompObj]);
    }

    const isNewAssignment = !editingComputer || (editingComputer.status !== 'IN_USE' && finalCompObj.status === 'IN_USE');
    processAutoExport(finalCompObj, [], isNewAssignment);

    setIsModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleAssignAction = () => {
    if (!assigningComputer || !assignForm.departmentId) return;

    const deptName = departments.find(d => d.id === assignForm.departmentId)?.name || '';
    
    const assignedComp: Computer = {
      ...assigningComputer,
      department: deptName,
      departmentId: assignForm.departmentId,
      assignedTo: assignForm.recipient,
      assignmentDate: assignForm.assignmentDate,
      status: 'IN_USE',
      note: assignForm.note ? `${assigningComputer.note} | Cấp phát: ${assignForm.note}` : assigningComputer.note
    };

    setComputers(prev => prev.map(c => c.id === assignedComp.id ? assignedComp : c));
    processAutoExport(assignedComp, assignForm.selectedMaterials, true);

    setIsAssignModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleOpenReclaim = (computer: Computer) => {
    setReclaimingComputer(computer);
    setReclaimForm({
      warehouseId: computer.warehouseId || '',
      reason: '',
      date: new Date().toISOString().split('T')[0],
      reportStatus: 'chưa gởi',
      reportDate: ''
    });
    setIsReclaimModalOpen(true);
  };

  const handleReclaimAction = () => {
    if (!reclaimingComputer || !reclaimForm.warehouseId) return;

    // Tự sinh mã phiếu nhập kho theo định dạng PNKYYYYMM000X
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    
    const uniqueReceipts = new Set();
    transactions.filter(t => t.type === TransactionType.IMPORT).forEach(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      if (codeMatch) uniqueReceipts.add(codeMatch[1]);
    });
    
    const nextNumber = uniqueReceipts.size + 1;
    const pnkCode = `PNK${year}${month}000${nextNumber}`;

    const updatedComputer: Computer = {
      ...reclaimingComputer,
      status: 'RECLAIMED',
      warehouseId: reclaimForm.warehouseId,
      reclaimWarehouseId: reclaimForm.warehouseId,
      reclaimReason: reclaimForm.reason,
      reclaimDate: reclaimForm.date,
      reclaimReportStatus: reclaimForm.reportStatus,
      reclaimReportDate: reclaimForm.reportDate,
      // Save previous department info
      previousDepartment: reclaimingComputer.department,
      previousDepartmentId: reclaimingComputer.departmentId,
      // Clear assignment info
      department: 'Đã thu hồi',
      departmentId: '',
      assignedTo: '',
      assignmentDate: ''
    };

    setComputers(prev => prev.map(c => c.id === updatedComputer.id ? updatedComputer : c));
    
    const newTransaction: Transaction = {
      id: `t_${Math.random().toString(36).substr(2, 9)}`,
      type: TransactionType.IMPORT, // Reclaiming is like importing back to warehouse
      date: reclaimForm.date,
      productId: reclaimingComputer.id,
      quantity: 1,
      note: `${pnkCode} (Thu hồi): Thu hồi máy tính ${reclaimingComputer.pcName}. Lý do: ${reclaimForm.reason}`,
      user: 'Hệ thống',
      warehouseId: reclaimForm.warehouseId,
      price: 0
    };
    setTransactions(prev => [...prev, newTransaction]);

    setIsReclaimModalOpen(false);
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
      note: `Gắn linh kiện cho máy tính ${selectedAsset.pcName} (${selectedAsset.managementCode})`,
      user: selectedAsset.department || compForm.performer,
      departmentId: selectedAsset.departmentId,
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
        note: `Tháo linh kiện từ máy tính ${selectedAsset.pcName} trả về kho`,
        user: 'Admin',
        warehouseId: products.find(p => p.id === comp.productId)?.warehouseId
      }]);
    }

    setAssetComponents(prev => prev.filter(c => c.id !== comp.id));
  };

  const handleRecover = (computer: Computer) => {
    if (!window.confirm(`Xác nhận thu hồi máy tính ${computer.pcName} về kho dự phòng?`)) return;

    setComputers(prev => prev.map(c => c.id === computer.id ? {
      ...c,
      department: 'Kho IT Dự Phòng',
      departmentId: '',
      assignedTo: '',
      assignmentDate: '',
      status: 'AVAILABLE'
    } : c));

    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleDeleteClick = (computer: Computer) => {
    if (computer.status === 'IN_USE') {
      setComputerToDelete(computer);
      setIsBlockedModalOpen(true);
    } else {
      if (window.confirm(`Bạn có chắc chắn muốn xóa máy tính ${computer.pcName}?`)) {
        setComputers(prev => prev.filter(c => c.id !== computer.id));
        setSuccessModal(true);
        setTimeout(() => setSuccessModal(false), 1500);
      }
    }
  };

  const handleExportExcel = (mode: 'all' | 'filtered' = 'all') => {
    const dataToExport = mode === 'all' ? computers : filteredComputers;
    const data = dataToExport.map((c, i) => ({
      "STT": i + 1,
      "TÌNH TRẠNG": getStatusLabel(c.status || 'AVAILABLE'),
      "MÃ QUẢN LÝ": c.managementCode,
      "KHOA/ PHÒNG": c.department,
      "PHÒNG THỰC TẾ": c.realRoom,
      "NGÀY CẤP PHÁT": c.assignmentDate || 'N/A',
      "TÊN MÁY": c.pcName,
      "LOẠI MÁY": c.pcType || '---',
      "MODEL": c.model,
      "SERIAL": c.serial,
      "CPU": c.cpu,
      "HĐH": c.os,
      "HDD": c.hdd,
      "SSD": c.ssd,
      "RAM": c.ram,
      "MÀN HÌNH": c.monitor,
      "MODEL MH": c.monitorModel,
      "SERIAL MH": c.monitorSerial,
      "BÀN PHÍM": c.keyboard,
      "CHUỘT": c.mouse,
      "MÁY IN": c.printer,
      "MÁY QUÉT": c.scanner,
      "VGA": c.vga,
      "CAPTURE": c.capture,
      "MAC": c.mac,
      "SỐ LẦN BẢO TRÌ": maintenanceRecords.filter(r => r.equipmentId === c.id).length,
      "GHI CHÚ": c.note
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Máy tính");
    XLSX.writeFile(wb, `DanhSachMayTinh_${mode === 'all' ? 'TatCa' : 'KetQuaLoc'}.xlsx`);
  };

  const handleExportSingleExcel = (c: Computer) => {
    const data = [
      { "DANH MỤC": "I. THÔNG TIN QUẢN LÝ", "GIÁ TRỊ": "" },
      { "DANH MỤC": "Mã quản lý", "GIÁ TRỊ": c.managementCode },
      { "DANH MỤC": "Tình trạng", "GIÁ TRỊ": getStatusLabel(c.status || 'AVAILABLE') },
      { "DANH MỤC": "Khoa / Phòng", "GIÁ TRỊ": c.department },
      { "DANH MỤC": "Phòng thực tế", "GIÁ TRỊ": c.realRoom },
      { "DANH MỤC": "Người đang dùng", "GIÁ TRỊ": c.assignedTo || '---' },
      { "DANH MỤC": "Ngày cấp phát", "GIÁ TRỊ": c.assignmentDate || '---' },
      { "DANH MỤC": "", "GIÁ TRỊ": "" },
      { "DANH MỤC": "II. CẤU HÌNH PHẦN CỨNG", "GIÁ TRỊ": "" },
      { "DANH MỤC": "Loại máy", "GIÁ TRỊ": c.pcType || '---' },
      { "DANH MỤC": "Vi xử lý (CPU)", "GIÁ TRỊ": c.cpu },
      { "DANH MỤC": "Bộ nhớ RAM", "GIÁ TRỊ": c.ram },
      { "DANH MỤC": "Ổ cứng SSD", "GIÁ TRỊ": c.ssd },
      { "DANH MỤC": "Ổ cứng HDD", "GIÁ TRỊ": c.hdd },
      { "DANH MỤC": "Card đồ họa (VGA)", "GIÁ TRỊ": c.vga },
      { "DANH MỤC": "Capture Card", "GIÁ TRỊ": c.capture || '---' },
      { "DANH MỤC": "", "GIÁ TRỊ": "" },
      { "DANH MỤC": "III. THIẾT BỊ ĐỊNH DANH", "GIÁ TRỊ": "" },
      { "DANH MỤC": "Tên máy (Host)", "GIÁ TRỊ": c.pcName },
      { "DANH MỤC": "Model máy", "GIÁ TRỊ": c.model },
      { "DANH MỤC": "Serial Number", "GIÁ TRỊ": c.serial },
      { "DANH MỤC": "Địa chỉ MAC", "GIÁ TRỊ": c.mac },
      { "DANH MỤC": "Hệ điều hành", "GIÁ TRỊ": c.os },
      { "DANH MỤC": "", "GIÁ TRỊ": "" },
      { "DANH MỤC": "IV. THIẾT BỊ NGOẠI VI", "GIÁ TRỊ": "" },
      { "DANH MỤC": "Màn hình", "GIÁ TRỊ": `${c.monitor} (${c.monitorModel})` },
      { "DANH MỤC": "S/N Màn hình", "GIÁ TRỊ": c.monitorSerial },
      { "DANH MỤC": "BÀN PHÍM", "GIÁ TRỊ": c.keyboard },
      { "DANH MỤC": "CHUỘT", "GIÁ TRỊ": c.mouse },
      { "DANH MỤC": "MÁY IN", "GIÁ TRỊ": c.printer },
      { "DANH MỤC": "MÁY QUÉT", "GIÁ TRỊ": c.scanner },
      { "DANH MỤC": "", "GIÁ TRỊ": "" },
      { "DANH MỤC": "V. GHI CHÚ HỆ THỐNG", "GIÁ TRỊ": "" },
      { "DANH MỤC": "Nội dung ghi chú", "GIÁ TRỊ": c.note || 'Không có ghi chú' },
      { "DANH MỤC": "", "GIÁ TRỊ": "" },
      { "DANH MỤC": "VI. LỊCH SỬ BẢO TRÌ & SỬA CHỮA", "GIÁ TRỊ": "" },
      ...maintenanceRecords
        .filter(r => r.equipmentId === c.id)
        .sort((a, b) => new Date(b.reportedDate).getTime() - new Date(a.reportedDate).getTime())
        .map(r => ({
          "DANH MỤC": `${new Date(r.reportedDate).toLocaleDateString('vi-VN')} - ${r.type === 'repair' ? 'Sửa chữa' : 'Bảo trì'}`,
          "GIÁ TRỊ": `${r.title || r.errorDescription} (${r.status === 'completed' || r.status === 'COMPLETED' ? 'Đã xong' : 'Đang xử lý'}) - Chi phí: ${r.cost.toLocaleString()} VNĐ`
        }))
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    const wscols = [{ wch: 30 }, { wch: 50 }];
    ws['!cols'] = wscols;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "CauHinhChiTiet");
    XLSX.writeFile(wb, `CauHinh_${c.pcName}.xlsx`);
  };

  const handleDownloadSample = () => {
    const headers = [
      "Tên máy", "Mã quản lý", "Khoa phòng", "Phòng thực tế", "Loại máy", "Model", "Serial",
      "CPU", "HĐH", "HDD", "SSD", "RAM", "MÀN HÌNH", "Model MH", "Serial MH", 
      "Bàn phím", "Chuột", "Máy in", "Máy quét", "VGA", "Capture", "MAC", "Ghi chú"
    ];
    const sampleData = [
      ["PC-KETOAN-01", "MC-001", "Phòng Kế toán", "P.101", "Máy bộ", "Dell Optiplex", "SN123", "i5-12400", "Windows 11", "1TB", "256GB", "16GB", "Dell 24", "U2422H", "SN-MON-01", "Logitech K120", "Logitech B100", "Canon 2900", "HP Scanjet", "Onboard", "None", "00:1A:2B:3C:4D:5E", "Máy mới 2024"]
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleData]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sample");
    XLSX.writeFile(wb, "MauImportMayTinh.xlsx");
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

        const newComputers = data.map((row: any) => {
          const deptName = row["Khoa phòng"] || "";
          const dept = departments.find(d => d.name.toLowerCase() === deptName.toLowerCase());
          
          return {
            id: `c_${Math.random().toString(36).substr(2, 9)}`,
            pcName: row["Tên máy"] || "Máy mới",
            managementCode: row["Mã quản lý"] || `MC-${Math.floor(Math.random() * 900000) + 100000}`,
            department: deptName,
            departmentId: dept?.id || "",
            realRoom: row["Phòng thực tế"] || "",
            pcType: row["Loại máy"] || "Máy bộ",
            model: row["Model"] || "",
            serial: row["Serial"] || "",
            cpu: row["CPU"] || "",
            os: row["HĐH"] || "",
            hdd: row["HDD"] || "",
            ssd: row["SSD"] || "",
            ram: row["RAM"] || "",
            monitor: row["MÀN HÌNH"] || "",
            monitorModel: row["Model MH"] || "",
            monitorSerial: row["Serial MH"] || "",
            keyboard: row["Bàn phím"] || "",
            mouse: row["Chuột"] || "",
            printer: row["Máy in"] || "",
            scanner: row["Máy quét"] || "",
            vga: row["VGA"] || "",
            capture: row["Capture"] || "",
            mac: row["MAC"] || "",
            note: row["Ghi chú"] || "",
            status: dept ? 'IN_USE' : 'AVAILABLE',
            createdAt: new Date().toLocaleDateString('vi-VN')
          } as Computer;
        });

        setComputers(prev => [...prev, ...newComputers]);
        setSuccessModal(true);
        setTimeout(() => setSuccessModal(false), 1500);
      } catch (err) {
        alert("Lỗi khi đọc file Excel. Vui lòng kiểm tra định dạng.");
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <h2 className="text-2xl font-bold text-slate-800">
          {view === 'list' ? 'Hệ thống Máy tính (Workstation)' : `Cấu hình linh kiện: ${selectedAsset?.pcName}`}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {view === 'list' ? (
            <>
              {/* Group 1: Import/Sample */}
              <div className="flex gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
                <button onClick={handleDownloadSample} className="flex items-center gap-2 px-3 py-1.5 hover:bg-slate-50 text-slate-500 rounded-lg text-xs font-bold transition-all" title="Tải file Excel mẫu">
                    <FileDown size={16} /> Mẫu Import
                </button>
                <label className="flex items-center gap-2 px-3 py-1.5 bg-sky-50 text-sky-600 hover:bg-sky-100 rounded-lg text-xs font-bold cursor-pointer transition-all">
                    <FileUp size={16} /> Import Excel
                    <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx, .xls" onChange={handleImportExcel} />
                </label>
              </div>

              {/* Group 2: Export */}
              <div className="relative group">
                <button className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">
                  <FileSpreadsheet size={18} /> Xuất Excel <ChevronDown size={14} />
                </button>
                <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-[100]">
                  <button onClick={() => handleExportExcel('filtered')} className="w-full text-left px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-2">
                      <Download size={14} className="text-indigo-500" /> Xuất theo kết quả lọc
                  </button>
                  <button onClick={() => handleExportExcel('all')} className="w-full text-left px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-2 border-t border-slate-100">
                      <Download size={14} className="text-emerald-500" /> Xuất toàn bộ dữ liệu
                  </button>
                </div>
              </div>

              <button onClick={handleOpenAdd} className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95">
                <Plus size={18} /> Thêm máy tính
              </button>
            </>
          ) : (
            <button onClick={() => setView('list')} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-all">
              <RotateCcw size={18} /> Quay lại danh sách
            </button>
          )}
        </div>
      </div>

      {view === 'list' ? (
        <>
          {/* Filters & Search */}
          <div className="bg-white p-4 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-4 no-print">
            <div className="flex items-center gap-2 pr-2 border-r border-slate-100">
              <Filter size={14} className="text-slate-400" />
              <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">Bộ lọc:</span>
            </div>
            
            <div className="flex-1 w-full relative group">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Tìm theo tên máy, model, mã quản lý, S/N..." 
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none shadow-inner transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm">
                <option value="all">TẤT CẢ TÌNH TRẠNG</option>
                {conditionTypes.length > 0 ? (
                  conditionTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.name.toUpperCase()}</option>
                  ))
                ) : (
                  <>
                    <option value="AVAILABLE">CHƯA CẤP PHÁT</option>
                    <option value="IN_USE">ĐANG SỬ DỤNG</option>
                    <option value="MAINTENANCE">ĐANG BẢO TRÌ</option>
                    <option value="RECLAIMED">ĐÃ THU HỒI</option>
                  </>
                )}
              </select>

              <SearchableFilter 
                placeholder="Chọn khoa phòng..."
                icon={<Building2 size={14} />}
                options={[{ value: 'all', label: 'TẤT CẢ KHOA PHÒNG' }, ...departments.map(d => ({ value: d.id, label: d.name.toUpperCase() }))]}
                value={deptFilter}
                onChange={setDeptFilter}
              />
            </div>
          </div>

          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[2800px]">
                <thead>
                  <tr className="bg-[#0ea5e9] text-white">
                    <th className="px-4 py-4 text-xs font-black uppercase text-center w-12 border-r border-sky-400/30">STT</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30 w-32 text-center">TÌNH TRẠNG</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30 w-24 text-center">MÃ QR</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">MÃ QUẢN LÝ</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">KHOA/PHÒNG</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">PHÒNG THỰC TẾ</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">TÊN MÁY</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">LOẠI MÁY</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">MODEL</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">SERIAL</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">CPU</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">HĐH</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">HDD</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">SSD</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">RAM</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">MÀN HÌNH</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">MODEL MH</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">SERIAL MH</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">BÀN PHÍM</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">CHUỘT</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">MÁY IN</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">MÁY QUÉT</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">VGA</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">CAPTURE</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">MAC</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">LỊCH SỬ BẢO TRÌ</th>
                    <th className="px-4 py-4 text-xs font-black uppercase border-r border-sky-400/30">GHI CHÚ</th>
                    <th className="px-4 py-4 text-xs font-black uppercase text-center sticky right-0 bg-[#0ea5e9]">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredComputers.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-4 py-3 text-center text-xs font-bold text-slate-400 border-r border-slate-50">{idx + 1}</td>
                      <td className="px-4 py-3 border-r border-slate-50 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${getStatusStyle(c.status || 'AVAILABLE')}`}>
                          {getStatusLabel(c.status || 'AVAILABLE')}
                        </span>
                      </td>
                      <td className="px-4 py-3 border-r border-slate-50 text-center">
                        <button 
                          onClick={() => { setQrComputer(c); setIsQrModalOpen(true); }}
                          className="p-1 bg-white border border-slate-200 rounded hover:border-indigo-400 hover:shadow-sm transition-all"
                        >
                          <img src={generateQrUrl(c)} alt="QR" className="w-8 h-8" />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs font-bold text-indigo-600 font-mono border-r border-slate-50 uppercase">{c.managementCode}</td>
                      <td className="px-4 py-3 text-sm font-bold text-slate-700 border-r border-slate-50">{c.department}</td>
                      <td className="px-4 py-3 text-sm text-slate-600 border-r border-slate-50">{c.realRoom}</td>
                      <td className="px-4 py-3 text-sm font-black text-slate-800 border-r border-slate-50">{c.pcName}</td>
                      <td className="px-4 py-3 text-xs font-bold text-amber-600 border-r border-slate-50 italic">{c.pcType || '---'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 border-r border-slate-50">{c.model}</td>
                      <td className="px-4 py-3 text-xs font-mono font-bold text-slate-600 border-r border-slate-50 uppercase">{c.serial}</td>
                      <td className="px-4 py-3 text-xs font-bold text-emerald-600 border-r border-slate-50">{c.cpu}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 border-r border-slate-50">{c.os}</td>
                      <td className="px-4 py-3 text-xs font-bold text-slate-700 border-r border-slate-50">{c.hdd}</td>
                      <td className="px-4 py-3 text-xs font-bold text-indigo-50 border-r border-slate-50">{c.ssd}</td>
                      <td className="px-4 py-3 text-xs font-black text-slate-700 border-r border-slate-50">{c.ram}</td>
                      <td className="px-4 py-3 text-sm text-slate-600 border-r border-slate-50">{c.monitor}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 border-r border-slate-50">{c.monitorModel}</td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-400 border-r border-slate-50 uppercase">{c.monitorSerial}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 border-r border-slate-50">{c.keyboard}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 border-r border-slate-50">{c.mouse}</td>
                      <td className="px-4 py-3 text-xs text-slate-600 border-r border-slate-50">{c.printer}</td>
                      <td className="px-4 py-3 text-xs text-slate-600 border-r border-slate-50">{c.scanner}</td>
                      <td className="px-4 py-3 text-[10px] font-black uppercase text-rose-500 border-r border-slate-50">{c.vga}</td>
                      <td className="px-4 py-3 text-[10px] text-slate-400 border-r border-slate-50">{c.capture}</td>
                      <td className="px-4 py-3 text-xs font-mono font-bold text-slate-600 border-r border-slate-50 uppercase">{c.mac}</td>
                      <td className="px-4 py-3 border-r border-slate-50 text-center">
                        <button 
                          onClick={() => { setMaintenanceComputer(c); setIsMaintenanceModalOpen(true); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-[10px] font-bold transition-all border border-indigo-100 shadow-sm mx-auto"
                        >
                          <Eye size={14} /> Xem ({maintenanceRecords.filter(r => r.equipmentId === c.id).length})
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs italic text-slate-400 border-r border-slate-50 max-w-xs truncate" title={c.note}>{c.note}</td>
                      <td className="px-4 py-3 sticky right-0 bg-white group-hover:bg-slate-50 transition-colors shadow-[-4px_0_10px_rgba(0,0,0,0.02)]">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => handleViewDetails(c)} className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-indigo-600 rounded-lg transition-all" title="Xem chi tiết"><Eye size={16}/></button>
                          {onGenerateCode && (
                            <button 
                              onClick={() => onGenerateCode(c.managementCode, c.pcName)} 
                              className="p-1.5 bg-slate-50 hover:bg-amber-50 text-slate-400 hover:text-amber-600 rounded-lg transition-all border border-slate-100" 
                              title="Tạo mã Barcode/QR"
                            >
                              <QrCode size={16} />
                            </button>
                          )}
                          <button onClick={() => { setSelectedAsset(c); setView('components'); }} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Cấu hình linh kiện"><Settings2 size={16}/></button>
                          <button onClick={() => handleEdit(c)} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all" title="Sửa"><Edit2 size={16}/></button>
                          <button onClick={() => handleCopy(c)} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all" title="Copy"><Copy size={16}/></button>
                          {!c.departmentId ? (
                            <button onClick={() => handleOpenAddAssign(c)} className="p-1.5 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition-all" title="Cấp phát"><UserPlus size={16}/></button>
                          ) : (
                            <button onClick={() => handleOpenReclaim(c)} className="p-1.5 hover:bg-emerald-50 text-emerald-400 hover:text-emerald-600 rounded-lg transition-all" title="Thu hồi"><RotateCcw size={16}/></button>
                          )}
                          <button onClick={() => { setHistoryComputer(c); setIsHistoryModalOpen(true); }} className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-indigo-600 rounded-lg transition-all" title="Lịch sử cấp phát"><History size={16}/></button>
                          <button onClick={() => handleDeleteClick(c)} className="p-1.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-all" title="Xóa"><Trash2 size={16}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : view === 'components' && selectedAsset ? (
        /* ASSET COMPONENTS VIEW */
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
           <div className="flex items-center gap-4 text-slate-400 text-sm no-print">
              <button onClick={() => setView('list')} className="hover:text-indigo-600 transition-colors">Danh sách máy tính</button>
              <ChevronRight size={16} />
              <span className="font-bold text-slate-800">Linh kiện trong: {selectedAsset.pcName} ({selectedAsset.managementCode})</span>
           </div>

           <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Asset Info Summary */}
              <div className="lg:col-span-1 space-y-6">
                 <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
                    <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100 mx-auto mb-6">
                       <Laptop size={32} />
                    </div>
                    <div className="text-center">
                       <h3 className="text-xl font-bold text-slate-800">{selectedAsset.pcName}</h3>
                       <p className="text-xs font-black text-indigo-600 font-mono mt-1 tracking-widest">{selectedAsset.managementCode}</p>
                    </div>

                    <div className="space-y-3 pt-6 border-t border-slate-50">
                       <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-bold uppercase">Serial:</span>
                          <span className="font-mono font-bold text-slate-700">{selectedAsset.serial}</span>
                       </div>
                       <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-bold uppercase">Loại/Model:</span>
                          <span className="font-bold text-slate-700">{selectedAsset.pcType} - {selectedAsset.model}</span>
                       </div>
                       <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-bold uppercase">Khoa phòng:</span>
                          <span className="font-bold text-slate-700">{selectedAsset.department}</span>
                       </div>
                    </div>
                 </div>

                 <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-4">Ghi chú hệ thống</h4>
                    <p className="text-sm italic leading-relaxed">Máy tính đang được quản lý bởi {selectedAsset.assignedTo || 'kho IT'}. Các thay đổi về cấu hình sẽ được ghi lại trong nhật ký kỹ thuật.</p>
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
                                <th className="px-6 py-4">Danh mục</th>
                                <th className="px-6 py-4 text-center">Số lượng</th>
                                <th className="px-6 py-4">Kho / Vị trí</th>
                                <th className="px-6 py-4">Ngày lắp</th>
                                <th className="px-6 py-4">Người lắp</th>
                                <th className="px-6 py-4">Ghi chú</th>
                                <th className="px-6 py-4 text-center">Thao tác</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                             {assetComponents.filter(c => c.equipmentId === selectedAsset.id).map(comp => {
                               const product = products.find(p => p.id === comp.productId);
                               const category = categories.find(c => c.id === product?.categoryId) || subCategories.find(s => s.id === product?.categoryId);
                               const warehouse = warehouses.find(w => w.id === product?.warehouseId);
                               return (
                               <tr key={comp.id} className="hover:bg-slate-50/50 transition-colors">
                                  <td className="px-6 py-4">
                                     <p className="text-sm font-bold text-slate-700">{comp.name}</p>
                                     <p className="text-[10px] text-slate-400 font-mono">{comp.sku}</p>
                                  </td>
                                  <td className="px-6 py-4 text-xs font-medium text-slate-600">
                                     {category?.name || '---'}
                                  </td>
                                  <td className="px-6 py-4 text-center font-black text-indigo-600">{comp.quantity} {comp.unit}</td>
                                  <td className="px-6 py-4 text-xs font-medium text-slate-600">
                                     {warehouse?.name || '---'}
                                  </td>
                                  <td className="px-6 py-4 text-xs text-slate-500">{comp.installDate}</td>
                                  <td className="px-6 py-4 text-xs font-bold text-slate-700">{comp.performer}</td>
                                  <td className="px-6 py-4 text-xs text-slate-500 max-w-[150px] truncate" title={comp.note}>{comp.note || '---'}</td>
                                  <td className="px-6 py-4">
                                     <div className="flex items-center justify-center gap-2">
                                        <button onClick={() => handleRemoveComponent(comp, 'warehouse')} className="p-1.5 text-slate-400 hover:text-emerald-600 transition-colors" title="Tháo về kho"><RotateCcw size={16}/></button>
                                        <button onClick={() => handleRemoveComponent(comp, 'scrap')} className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors" title="Tháo bỏ / Hỏng"><Trash2 size={16}/></button>
                                     </div>
                                  </td>
                               </tr>
                             )})}
                             {assetComponents.filter(c => c.equipmentId === selectedAsset.id).length === 0 && (
                               <tr><td colSpan={8} className="py-20 text-center text-slate-300 italic">Máy tính chưa được khai báo cấu hình linh kiện bên trong</td></tr>
                             )}
                          </tbody>
                       </table>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      ) : null}

      {/* COMPONENT MODAL */}
      {isComponentModalOpen && selectedAsset && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                  <PlusCircle size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Gắn linh kiện mới</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Từ kho vật tư hệ thống</p>
                </div>
              </div>
              <button onClick={() => setIsComponentModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={20} /></button>
            </div>

            <div className="p-8 space-y-6">
              <SearchableCombobox 
                label="Chọn linh kiện từ kho *" 
                placeholder="Tìm linh kiện..."
                options={products.filter(p => p.quantity > 0).map(p => ({ value: p.id, label: `${p.name} (Kho: ${p.quantity} ${p.unit})` }))}
                value={compForm.productId}
                onChange={(val) => setCompForm({ ...compForm, productId: val })}
                required
              />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase block">Số lượng *</label>
                  <input 
                    type="number" 
                    min="1"
                    value={compForm.quantity}
                    onChange={(e) => setCompForm({ ...compForm, quantity: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase block">Người thực hiện</label>
                  <input 
                    type="text" 
                    value={compForm.performer}
                    onChange={(e) => setCompForm({ ...compForm, performer: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase block">Ghi chú</label>
                <textarea 
                  rows={3}
                  value={compForm.note}
                  onChange={(e) => setCompForm({ ...compForm, note: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  placeholder="Nhập ghi chú nếu có..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button onClick={() => setIsComponentModalOpen(false)} className="flex-1 px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all">Hủy bỏ</button>
                <button onClick={handleAttachComponent} className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-95">Xác nhận gắn</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR MODAL */}
      {isQrModalOpen && qrComputer && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <QrCode className="text-indigo-600" />
                <h3 className="text-lg font-bold text-slate-800">Mã định danh QR</h3>
              </div>
              <button onClick={() => setIsQrModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-10 text-center">
               <div className="bg-slate-50 p-6 rounded-3xl inline-block border-2 border-slate-100 shadow-inner mb-6">
                  <img src={generateQrUrl(qrComputer)} alt="QR Code Large" className="w-48 h-48 mix-blend-multiply" />
               </div>
               <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">{qrComputer.pcName}</h4>
               <p className="text-xs font-black text-indigo-600 font-mono mt-1">{qrComputer.managementCode}</p>
               <div className="mt-8 flex gap-3">
                  <button onClick={() => window.print()} className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-800 text-white rounded-2xl text-sm font-bold shadow-lg hover:bg-slate-900 transition-all"><Printer size={18} /> In nhãn</button>
                  <a href={generateQrUrl(qrComputer)} download={`QR_${qrComputer.pcName}.png`} className="flex-1 flex items-center justify-center gap-2 py-3 bg-indigo-50 text-indigo-600 rounded-2xl text-sm font-bold border border-indigo-100 hover:bg-indigo-100 transition-all"><Download size={18} /> Tải ảnh</a>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* CRUD MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-white rounded-[2rem] w-full max-w-5xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 my-8">
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-sky-100 text-sky-600 rounded-2xl"><Monitor size={24}/></div>
                <h3 className="text-xl font-bold text-slate-800">{editingComputer ? 'Cập nhật cấu hình máy tính' : (formData.pcName?.includes('COPY') ? 'Clone cấu hình máy tính' : 'Khai báo máy tính mới')}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><X size={24} /></button>
            </div>

            <div className="p-10 grid grid-cols-1 md:grid-cols-3 gap-8">
               <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Building2 size={14}/> 1. Thông tin quản lý</h4>
                  <div className="space-y-4">
                     <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Mã quản lý (Tự sinh/Nhập)</label>
                        <div className="relative group">
                          <Hash size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-sky-500 transition-colors" />
                          <input type="text" value={formData.managementCode} onChange={e => setFormData({...formData, managementCode: e.target.value})} className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-indigo-600 outline-none focus:ring-2 focus:ring-sky-500" placeholder="Hệ thống tự sinh..." />
                        </div>
                     </div>
                     
                     <SearchableCombobox 
                        label="Khoa / Phòng"
                        required={false}
                        placeholder="Gõ để tìm khoa phòng..."
                        options={departments.map(d => ({ value: d.name, label: d.name }))}
                        value={formData.department || ''}
                        onChange={(val) => {
                          const dept = departments.find(d => d.name === val);
                          const newStatus = dept && formData.status === 'AVAILABLE' ? 'IN_USE' : formData.status;
                          setFormData({ ...formData, department: val, departmentId: dept?.id, status: newStatus });
                        }}
                     />

                     <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Phòng thực tế</label>
                        <input type="text" value={formData.realRoom} onChange={e => setFormData({...formData, realRoom: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-sky-500" />
                     </div>
                     <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Tên máy (PC Name) *</label>
                        <input type="text" value={formData.pcName} onChange={e => setFormData({...formData, pcName: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-indigo-600 outline-none focus:ring-2 focus:ring-indigo-500" />
                     </div>
                     <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Tình trạng</label>
                        <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500">
                           {conditionTypes.length > 0 ? (
                             conditionTypes.map(t => (
                               <option key={t.id} value={t.id}>{t.name.toUpperCase()}</option>
                             ))
                           ) : (
                             <>
                               <option value="AVAILABLE" disabled={!!formData.departmentId}>CHƯA CẤP PHÁT</option>
                               <option value="IN_USE">ĐANG SỬ DỤNG</option>
                               <option value="MAINTENANCE">ĐANG BẢO TRÌ</option>
                               <option value="RECLAIMED">ĐÃ THU HỒI</option>
                             </>
                           )}
                        </select>
                     </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Cpu size={14}/> 2. Cấu hình phần cứng</h4>
                  <div className="space-y-4">
                     <SearchablePartInput 
                       label="Loại máy (Máy bộ / Lắp ráp)" 
                       value={formData.pcType || ''} 
                       onChange={val => setFormData({...formData, pcType: val})} 
                       options={universalOptions} 
                       allProducts={products}
                     />
                     <div className="grid grid-cols-2 gap-4">
                        <SearchablePartInput 
                          label="Model máy" 
                          value={formData.model || ''} 
                          onChange={val => setFormData({...formData, model: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Số Serial</label>
                          <input type="text" value={formData.serial} onChange={e => setFormData({...formData, serial: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono uppercase outline-none focus:ring-2 focus:ring-sky-500" />
                        </div>
                     </div>
                     <SearchablePartInput 
                        label="Vi xử lý (CPU)" 
                        value={formData.cpu || ''} 
                        onChange={val => setFormData({...formData, cpu: val})} 
                        options={universalOptions} 
                        highlight={true}
                        allProducts={products}
                     />
                     <div className="grid grid-cols-3 gap-3">
                        <SearchablePartInput 
                          label="RAM" 
                          value={formData.ram || ''} 
                          onChange={val => setFormData({...formData, ram: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                        <SearchablePartInput 
                          label="SSD" 
                          value={formData.ssd || ''} 
                          onChange={val => setFormData({...formData, ssd: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                        <SearchablePartInput 
                          label="HDD" 
                          value={formData.hdd || ''} 
                          onChange={val => setFormData({...formData, hdd: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <SearchablePartInput 
                          label="Hệ điều hành" 
                          value={formData.os || ''} 
                          onChange={val => setFormData({...formData, os: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                        <SearchablePartInput 
                          label="Đồ họa (VGA)" 
                          value={formData.vga || ''} 
                          onChange={val => setFormData({...formData, vga: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                     </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><MousePointer2 size={14}/> 3. Thiết bị ngoại vi</h4>
                  <div className="space-y-4">
                     <div className="p-4 bg-slate-50 rounded-2xl space-y-3 shadow-inner">
                        <label className="text-[9px] font-black text-slate-400 uppercase">Màn hình</label>
                        <div className="space-y-2">
                           <SearchablePartInput 
                             label="Màn hình" 
                             value={formData.monitor || ''} 
                             onChange={val => setFormData({...formData, monitor: val})} 
                             options={universalOptions} 
                             allProducts={products}
                           />
                           <div className="grid grid-cols-2 gap-2">
                              <SearchablePartInput 
                                label="Model MH" 
                                value={formData.monitorModel || ''} 
                                onChange={val => setFormData({...formData, monitorModel: val})} 
                                options={universalOptions} 
                                allProducts={products}
                              />
                              <input type="text" value={formData.monitorSerial} onChange={e => setFormData({...formData, monitorSerial: e.target.value})} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] font-mono uppercase" placeholder="Serial MH..." />
                           </div>
                        </div>
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <SearchablePartInput 
                          label="Bàn phím" 
                          value={formData.keyboard || ''} 
                          onChange={val => setFormData({...formData, keyboard: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                        <SearchablePartInput 
                          label="Chuột" 
                          value={formData.mouse || ''} 
                          onChange={val => setFormData({...formData, mouse: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                        <SearchablePartInput 
                          label="Máy in" 
                          value={formData.printer || ''} 
                          onChange={val => setFormData({...formData, printer: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                        <SearchablePartInput 
                          label="Máy quét" 
                          value={formData.scanner || ''} 
                          onChange={val => setFormData({...formData, scanner: val})} 
                          options={universalOptions} 
                          allProducts={products}
                        />
                     </div>
                     <SearchablePartInput 
                        label="Capture Card" 
                        value={formData.capture || ''} 
                        onChange={val => setFormData({...formData, capture: val})} 
                        options={universalOptions} 
                        allProducts={products}
                     />
                     <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Địa chỉ MAC</label>
                        <input type="text" value={formData.mac} onChange={e => setFormData({...formData, mac: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold outline-none focus:ring-2 focus:ring-sky-500" placeholder="00:00:00:00:00:00" />
                     </div>
                  </div>
               </div>

               <div className="col-span-full pt-4 border-t border-slate-100 flex items-center gap-6">
                  <div className="flex-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ghi chú bổ sung</label>
                    <textarea rows={3} value={formData.note} onChange={e => setFormData({...formData, note: e.target.value})} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-[1.5rem] text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none shadow-inner" placeholder="..." />
                  </div>
                  {formData.departmentId && (
                    <div className="w-1/3 p-5 bg-amber-50 rounded-2xl border border-amber-100 animate-pulse">
                      <div className="flex items-center gap-2 text-amber-600 mb-2">
                        <ArrowUpCircle size={20} />
                        <h5 className="text-[11px] font-black uppercase">Chế độ Tự động Xuất kho</h5>
                      </div>
                      <p className="text-[10px] text-amber-700 font-medium leading-relaxed italic">
                        Máy tính đã thuộc <b>{formData.department}</b>. Các linh kiện khớp với tồn kho sẽ tự động tạo phiếu xuất sau khi lưu.
                      </p>
                    </div>
                  )}
               </div>
            </div>

            <div className="px-10 py-8 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0">
               <button onClick={() => setIsModalOpen(false)} className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-sm font-bold hover:bg-slate-100 transition-all">Hủy bỏ</button>
               <button onClick={handleSave} className="flex items-center gap-2 px-12 py-3 bg-[#0ea5e9] hover:bg-[#0284c7] text-white rounded-2xl text-sm font-black shadow-xl active:scale-95 transition-all"><Save size={20} /> LƯU THÔNG TIN</button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {isDetailModalOpen && viewingComputer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-white rounded-[2rem] w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 my-8">
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl"><Eye size={24}/></div>
                <h3 className="text-xl font-bold text-slate-800">Chi tiết cấu hình: {viewingComputer.pcName}</h3>
              </div>
              <button onClick={() => setIsDetailModalOpen(false)} className="p-2.5 hover:bg-slate-100 text-slate-400 rounded-xl transition-all"><X size={24}/></button>
            </div>

            <div className="p-10">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-8">
                     <div>
                        <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-4">I. THÔNG TIN QUẢN LÝ</h4>
                        <div className="space-y-3">
                           <DetailRow label="Mã quản lý" value={viewingComputer.managementCode} highlight={true} />
                           <DetailRow label="Tình trạng" value={getStatusLabel(viewingComputer.status || 'AVAILABLE')} highlight={viewingComputer.status === 'IN_USE'} />
                           <DetailRow label="Khoa / Phòng" value={viewingComputer.department} />
                           <DetailRow label="Phòng thực tế" value={viewingComputer.realRoom} />
                           <DetailRow label="Người đang dùng" value={viewingComputer.assignedTo || 'CHƯA CẤP PHÁT'} />
                           <DetailRow label="Ngày cấp phát" value={viewingComputer.assignmentDate || '---'} />
                        </div>
                     </div>
                     <div>
                        <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-4">II. CẤU HÌNH PHẦN CỨNG</h4>
                        <div className="space-y-3">
                           <DetailRow label="Loại máy" value={viewingComputer.pcType || '---'} highlight={true} />
                           <DetailRow label="Vi xử lý (CPU)" value={viewingComputer.cpu} />
                           <DetailRow label="Bộ nhớ RAM" value={viewingComputer.ram} />
                           <DetailRow label="Ổ cứng SSD" value={viewingComputer.ssd} />
                           <DetailRow label="Ổ cứng HDD" value={viewingComputer.hdd} />
                           <DetailRow label="Card đồ họa (VGA)" value={viewingComputer.vga} />
                        </div>
                     </div>
                  </div>
                  <div className="space-y-8">
                     <div>
                        <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-4">III. THIẾT BỊ ĐỊNH DANH</h4>
                        <div className="space-y-3">
                           <DetailRow label="Tên máy (Host)" value={viewingComputer.pcName} />
                           <DetailRow label="Model máy" value={viewingComputer.model} />
                           <DetailRow label="Serial Number" value={viewingComputer.serial} />
                           <DetailRow label="Địa chỉ MAC" value={viewingComputer.mac} />
                           <DetailRow label="Hệ điều hành" value={viewingComputer.os} />
                        </div>
                     </div>
                     <div>
                        <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-4">IV. THIẾT BỊ NGOẠI VI</h4>
                        <div className="space-y-3">
                           <DetailRow label="Màn hình" value={`${viewingComputer.monitor} (${viewingComputer.monitorModel})`} />
                           <DetailRow label="S/N Màn hình" value={viewingComputer.monitorSerial} />
                           <DetailRow label="BÀN PHÍM" value={viewingComputer.keyboard} />
                           <DetailRow label="CHUỘT" value={viewingComputer.mouse} />
                           <DetailRow label="MÁY IN" value={viewingComputer.printer} />
                           <DetailRow label="MÁY QUÉT" value={viewingComputer.scanner} />
                        </div>
                     </div>
                  </div>
               </div>
               <div className="mt-12 pt-8 border-t border-slate-100">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">GHI CHÚ HỆ THỐNG</h4>
                  <div className="p-6 bg-slate-50 rounded-2xl text-sm italic text-slate-600 leading-relaxed shadow-inner">
                     {viewingComputer.note || 'Không có ghi chú nào được lưu lại.'}
                  </div>
               </div>
            </div>
            <div className="px-10 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0">
               <button onClick={() => handleExportSingleExcel(viewingComputer)} className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-2xl hover:bg-emerald-700 transition-all font-bold text-sm shadow-lg shadow-emerald-100">
                  <Download size={18}/> Xuất Excel
               </button>
               <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-3 bg-slate-800 text-white rounded-2xl hover:bg-slate-900 transition-all font-bold text-sm shadow-lg shadow-slate-100">
                  <Printer size={18}/> In cấu hình
               </button>
               <button onClick={() => setIsDetailModalOpen(false)} className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-sm font-bold hover:bg-slate-100 transition-all">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN MODAL */}
      {isAssignModalOpen && assigningComputer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 bg-indigo-600 text-white flex items-center gap-4">
               <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md"><UserPlus size={24}/></div>
               <div>
                  <h3 className="text-xl font-bold uppercase tracking-tight">Cấp phát máy tính</h3>
                  <p className="text-xs text-indigo-200 font-medium">Đang xử lý: {assigningComputer.pcName}</p>
               </div>
            </div>

            <div className="p-8 space-y-6">
               <div className="space-y-4">
                  
                  <SearchableCombobox 
                    label="Đơn vị tiếp nhận"
                    required={true}
                    placeholder="Gõ để tìm khoa phòng..."
                    options={departments.map(d => ({ value: d.id, label: d.name }))}
                    value={assignForm.departmentId}
                    onChange={(val) => setAssignForm({ ...assignForm, departmentId: val })}
                  />

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ngày cấp phát *</label>
                    <div className="relative group">
                      <Calendar size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                      <input 
                        type="date" 
                        value={assignForm.assignmentDate} 
                        onChange={e => setAssignForm({...assignForm, assignmentDate: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none shadow-sm focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Người nhận máy (Không bắt buộc)</label>
                    <div className="relative group">
                       <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                       <input 
                         type="text" 
                         value={assignForm.recipient} 
                         onChange={e => setAssignForm({...assignForm, recipient: e.target.value})}
                         className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" 
                         placeholder="Họ và tên..."
                       />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ghi chú cấp phát</label>
                    <textarea 
                      rows={2} 
                      value={assignForm.note} 
                      onChange={e => setAssignForm({...assignForm, note: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none shadow-inner" 
                      placeholder="..."
                    />
                  </div>

                  {/* Phần chọn vật tư đi kèm */}
                  <div className="pt-4 border-t border-slate-100">
                    <label className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block mb-3">Vật tư đi kèm từ kho (Nếu có)</label>
                    <div className="flex gap-2 mb-3">
                      <div className="flex-1">
                        <SearchableCombobox 
                          label=""
                          placeholder="Chọn vật tư..."
                          options={products.filter(p => p.quantity > 0).map(p => ({ value: p.id, label: `${p.name} (Tồn: ${p.quantity})` }))}
                          value={tempMatId}
                          onChange={setTempMatId}
                        />
                      </div>
                      <div className="w-24">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">SL</label>
                        <input 
                          type="number" 
                          min="1" 
                          value={tempMatQty} 
                          onChange={e => setTempMatQty(parseInt(e.target.value) || 1)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500"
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
                        className="mt-5 p-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-all"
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

               <div className="flex gap-3 pt-2">
                  <button onClick={() => setIsAssignModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-bold hover:bg-slate-50 transition-all">Hủy</button>
                  <button 
                    onClick={handleAssignAction} 
                    disabled={!assignForm.departmentId}
                    className="flex-[2] py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-2xl text-sm font-black shadow-lg shadow-indigo-100 active:scale-95 transition-all"
                  >
                    XÁC NHẬN CẤP PHÁT
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* RECLAIM MODAL */}
      {isReclaimModalOpen && reclaimingComputer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 bg-rose-600 text-white flex items-center gap-4">
               <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md"><RotateCcw size={24}/></div>
               <div>
                  <h3 className="text-xl font-bold uppercase tracking-tight">Thu hồi máy tính</h3>
                  <p className="text-xs text-rose-200 font-medium">Đang xử lý: {reclaimingComputer.pcName}</p>
               </div>
            </div>

            <div className="p-8 space-y-6">
               <div className="space-y-4">
                  <SearchableCombobox 
                    label="Kho thu hồi về *"
                    required={true}
                    placeholder="Chọn kho..."
                    options={warehouses.map(w => ({ value: w.id, label: w.name }))}
                    value={reclaimForm.warehouseId}
                    onChange={(val) => setReclaimForm({ ...reclaimForm, warehouseId: val })}
                  />

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Lý do thu hồi</label>
                    <textarea 
                      value={reclaimForm.reason}
                      onChange={e => setReclaimForm({...reclaimForm, reason: e.target.value})}
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-rose-500 min-h-[80px]"
                      placeholder="Nhập lý do thu hồi..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ngày thu hồi *</label>
                      <input 
                        type="date" 
                        value={reclaimForm.date}
                        onChange={e => setReclaimForm({...reclaimForm, date: e.target.value})}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Biên bản thu hồi</label>
                      <select 
                        value={reclaimForm.reportStatus}
                        onChange={e => setReclaimForm({...reclaimForm, reportStatus: e.target.value as any})}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        <option value="chưa gởi">Chưa gởi</option>
                        <option value="đã gởi">Đã gởi</option>
                      </select>
                    </div>
                  </div>

                  {reclaimForm.reportStatus === 'đã gởi' && (
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ngày gởi biên bản</label>
                      <input 
                        type="date" 
                        value={reclaimForm.reportDate}
                        onChange={e => setReclaimForm({...reclaimForm, reportDate: e.target.value})}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>
                  )}
               </div>

               <div className="flex gap-3 pt-2">
                  <button onClick={() => setIsReclaimModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-bold hover:bg-slate-50 transition-all">Hủy</button>
                  <button 
                    onClick={handleReclaimAction} 
                    disabled={!reclaimForm.warehouseId}
                    className="flex-[2] py-3 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white rounded-2xl text-sm font-black shadow-lg shadow-rose-100 active:scale-95 transition-all"
                  >
                    XÁC NHẬN THU HỒI
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* BLOCKED MODAL */}
      {isBlockedModalOpen && computerToDelete && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Không thể xóa!</h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              Máy tính <span className="font-bold text-slate-800">"{computerToDelete.pcName}"</span> đang có trạng thái <span className="font-bold text-indigo-600">ĐANG SỬ DỤNG</span>. 
              Vui lòng thực hiện <span className="font-bold">Thu hồi</span> thiết bị về kho dự phòng trước khi thực hiện xóa.
            </p>
            <button 
              onClick={() => setIsBlockedModalOpen(false)} 
              className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {successModal && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-10 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
              <CheckCircle2 size={48} />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Thành công!</h3>
            <p className="text-sm text-slate-500">Hệ thống đã cập nhật dữ liệu và ghi nhận phiếu xuất kho linh kiện liên quan.</p>
          </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {isHistoryModalOpen && historyComputer && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="p-8 bg-slate-800 text-white flex items-center justify-between">
               <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md"><History size={24}/></div>
                  <div>
                     <h3 className="text-xl font-bold uppercase tracking-tight">Lịch sử cấp phát & Thu hồi</h3>
                     <p className="text-xs text-slate-400 font-medium">Máy tính: {historyComputer.pcName} ({historyComputer.managementCode})</p>
                  </div>
               </div>
               <button onClick={() => setIsHistoryModalOpen(false)} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={24} /></button>
            </div>

            <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
               <div className="space-y-6">
                  {transactions
                    .filter(t => t.productId === historyComputer.id)
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((t, idx) => (
                      <div key={t.id} className="relative pl-8 pb-6 border-l-2 border-slate-100 last:border-0 last:pb-0">
                        <div className={`absolute left-[-9px] top-0 w-4 h-4 rounded-full border-2 border-white shadow-sm ${t.type === TransactionType.EXPORT ? 'bg-blue-500' : 'bg-emerald-500'}`}></div>
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 hover:shadow-md transition-all">
                           <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                              <div className="flex items-center gap-3">
                                 <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase ${t.type === TransactionType.EXPORT ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                    {t.type === TransactionType.EXPORT ? 'CẤP PHÁT' : 'THU HỒI / NHẬP'}
                                 </span>
                                 <span className="text-xs font-bold text-slate-400 flex items-center gap-1"><Calendar size={12}/> {new Date(t.date).toLocaleString('vi-VN')}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                                 <User size={14} className="text-slate-300"/> {t.user}
                              </div>
                           </div>
                           <p className="text-sm font-bold text-slate-700 leading-relaxed flex items-start gap-2">
                              <FileText size={16} className="text-slate-400 mt-0.5 flex-shrink-0"/>
                              {t.note}
                           </p>
                           {t.departmentId && (
                              <div className="mt-3 flex items-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-50 w-fit px-3 py-1 rounded-lg">
                                 <Building2 size={14}/> {departments.find(d => d.id === t.departmentId)?.name || 'Khoa phòng'}
                              </div>
                           )}
                        </div>
                      </div>
                    ))}
                  
                  {transactions.filter(t => t.productId === historyComputer.id).length === 0 && (
                    <div className="text-center py-20">
                       <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                          <History size={32} className="text-slate-200"/>
                       </div>
                       <p className="text-slate-400 font-medium italic">Chưa có lịch sử giao dịch nào được ghi nhận cho máy tính này.</p>
                    </div>
                  )}
               </div>
            </div>
            
            <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
               <button onClick={() => setIsHistoryModalOpen(false)} className="px-8 py-3 bg-slate-800 text-white rounded-2xl text-sm font-bold shadow-lg hover:bg-slate-900 transition-all">Đóng cửa sổ</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lịch sử bảo trì */}
      {isMaintenanceModalOpen && maintenanceComputer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[32px] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
            <div className="p-8 bg-indigo-600 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                  <Wrench size={28} />
                </div>
                <div>
                  <h2 className="text-2xl font-black tracking-tight">Lịch sử Bảo trì & Sửa chữa</h2>
                  <p className="text-indigo-100 text-sm font-bold opacity-80 uppercase tracking-widest mt-0.5">
                    {maintenanceComputer.pcName} • {maintenanceComputer.managementCode}
                  </p>
                </div>
              </div>
              <button onClick={() => setIsMaintenanceModalOpen(false)} className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-2xl flex items-center justify-center transition-all">
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
              <div className="space-y-6">
                {maintenanceRecords
                  .filter(r => r.equipmentId === maintenanceComputer.id)
                  .sort((a, b) => new Date(b.reportedDate).getTime() - new Date(a.reportedDate).getTime())
                  .map((record, idx) => (
                    <div key={record.id} className="relative pl-10 pb-8 last:pb-0">
                      {/* Timeline line */}
                      {idx !== maintenanceRecords.filter(r => r.equipmentId === maintenanceComputer.id).length - 1 && (
                        <div className="absolute left-[19px] top-10 bottom-0 w-0.5 bg-slate-200"></div>
                      )}
                      
                      {/* Timeline dot */}
                      <div className={`absolute left-0 top-0 w-10 h-10 rounded-xl flex items-center justify-center z-10 shadow-sm border-2 border-white ${
                        record.status === 'completed' || record.status === 'COMPLETED' ? 'bg-emerald-500 text-white' : 
                        record.status === 'repairing' || record.status === 'IN_PROGRESS' ? 'bg-amber-500 text-white' : 
                        'bg-slate-400 text-white'
                      }`}>
                        {record.status === 'completed' || record.status === 'COMPLETED' ? <CheckCircle2 size={18}/> : <Wrench size={18}/>}
                      </div>

                      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:border-indigo-200 transition-all">
                        <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                              <span className="text-sm font-black text-slate-800">{new Date(record.reportedDate).toLocaleDateString('vi-VN')}</span>
                              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                record.type === 'repair' ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-600'
                              }`}>
                                {record.type === 'repair' ? 'Sửa chữa' : 'Bảo trì định kỳ'}
                              </span>
                              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                record.status === 'completed' || record.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-600' : 
                                record.status === 'repairing' || record.status === 'IN_PROGRESS' ? 'bg-amber-100 text-amber-600' : 
                                'bg-slate-100 text-slate-500'
                              }`}>
                                {record.status === 'completed' || record.status === 'COMPLETED' ? 'Đã hoàn thành' : 
                                 record.status === 'repairing' || record.status === 'IN_PROGRESS' ? 'Đang xử lý' : 'Chờ tiếp nhận'}
                              </span>
                            </div>
                            <h4 className="text-lg font-bold text-slate-700">{record.title || record.errorDescription}</h4>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Chi phí</p>
                            <p className="text-lg font-black text-indigo-600">{(record.cost || 0).toLocaleString()} VNĐ</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-50">
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Thông tin chi tiết</p>
                            <div className="space-y-2">
                              <div className="flex justify-between text-sm">
                                <span className="text-slate-500">Người yêu cầu:</span>
                                <span className="font-bold text-slate-700">{record.reporter}</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-slate-500">Đơn vị sửa chữa:</span>
                                <span className="font-bold text-slate-700">{record.repairUnit || 'Nội bộ'}</span>
                              </div>
                              {record.completionDate && (
                                <div className="flex justify-between text-sm">
                                  <span className="text-slate-500">Ngày hoàn thành:</span>
                                  <span className="font-bold text-emerald-600">{new Date(record.completionDate).toLocaleDateString('vi-VN')}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Vật tư thay thế</p>
                            {record.parts && record.parts.length > 0 ? (
                              <div className="space-y-1.5">
                                {record.parts.map((part, pIdx) => (
                                  <div key={pIdx} className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-lg text-xs">
                                    <span className="font-bold text-slate-700">{part.name}</span>
                                    <span className="bg-white px-2 py-0.5 rounded border border-slate-200 font-black text-indigo-600">x{part.quantity} {part.unit}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs italic text-slate-400">Không có vật tư thay thế</p>
                            )}
                          </div>
                        </div>

                        {record.note && (
                          <div className="mt-4 p-4 bg-slate-50 rounded-xl border-l-4 border-slate-200">
                            <p className="text-xs text-slate-500 italic leading-relaxed">{record.note}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                {maintenanceRecords.filter(r => r.equipmentId === maintenanceComputer.id).length === 0 && (
                  <div className="text-center py-20">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Wrench size={40} className="text-slate-200" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-400">Chưa có lịch sử bảo trì</h3>
                    <p className="text-slate-400 mt-2 italic">Máy tính này chưa được ghi nhận bất kỳ hoạt động bảo trì hay sửa chữa nào.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 bg-white border-t border-slate-100 flex justify-center shrink-0">
              <button 
                onClick={() => setIsMaintenanceModalOpen(false)} 
                className="px-12 py-4 bg-slate-900 text-white rounded-2xl text-sm font-black shadow-xl hover:bg-slate-800 hover:-translate-y-1 active:translate-y-0 transition-all uppercase tracking-widest"
              >
                Đóng cửa sổ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// UI Component Helper for Detail Modal
const DetailRow = ({ label, value, highlight = false }: { label: string, value: string, highlight?: boolean }) => (
  <div className="flex justify-between items-center py-2 border-b border-slate-50">
    <span className="text-xs font-bold text-slate-400 uppercase">{label}</span>
    <span className={`text-sm font-black text-right ${highlight ? 'text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded' : 'text-slate-700'}`}>{value || '---'}</span>
  </div>
);

export default ComputerManagement;
