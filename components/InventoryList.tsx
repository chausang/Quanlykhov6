
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Product, Category, SubCategory, Warehouse, Transaction, TransactionType, Department } from '../types';
import * as XLSX from 'xlsx';
import { 
  RotateCcw, RotateCw, Printer, FileDown, FileSpreadsheet, 
  Upload, Plus, Edit2, Trash2, Search, AlertCircle, X, Save,
  ArrowUpDown, ArrowUp, ArrowDown, CheckCircle, CheckCircle2, Info, Eye, 
  Package, Tag, Warehouse as WarehouseIcon, Filter, TrendingUp, 
  ChevronDown, Trash, PlusCircle, FileUp, ClipboardList, ArrowUpCircle, ArrowDownCircle, MoveRight, ListTree,
  History, AlertTriangle, ClipboardCheck, Copy, UserPlus, User, Scan
} from 'lucide-react';

interface InventoryListProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  categories: Category[];
  subCategories: SubCategory[];
  warehouses: Warehouse[];
  transactions: Transaction[];
  setTransactions?: React.Dispatch<React.SetStateAction<Transaction[]>>;
  departments?: Department[];
  onGenerateCode?: (value: string, label?: string) => void;
}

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
        className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 cursor-pointer hover:border-indigo-300 transition-all shadow-sm"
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

const SearchableCombobox = ({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  label,
  required = false
}: { 
  options: { value: string; label: string }[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string, 
  label: string,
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
      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm cursor-pointer hover:border-indigo-400 transition-all shadow-sm"
      >
        <span className={selectedOption ? "text-slate-800 font-medium" : "text-slate-400"}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[60] w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                autoFocus
                type="text" 
                className="w-full pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Tìm nhanh..."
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
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-indigo-50 transition-colors border-b border-slate-50 last:border-0 ${value === opt.value ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}
                >
                  {opt.label}
                </div>
              ))
            ) : (
              <div className="px-4 py-3 text-xs text-slate-400 italic text-center">Không tìm thấy kết quả</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const InventoryList: React.FC<InventoryListProps> = ({ products, setProducts, categories, subCategories, warehouses, transactions, setTransactions, departments = [], onGenerateCode }) => {
  const [past, setPast] = useState<Product[][]>([]);
  const [future, setFuture] = useState<Product[][]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isDuplicateAlertOpen, setIsDuplicateAlertOpen] = useState(false);
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [isImportSummaryOpen, setIsImportSummaryOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isReclaimModalOpen, setIsReclaimModalOpen] = useState(false);
  const [importSummary, setImportSummary] = useState({ success: 0, failed: 0 });

  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [productToAssign, setProductToAssign] = useState<Product | null>(null);
  const [productToReclaim, setProductToReclaim] = useState<Product | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [subCategoryFilter, setSubCategoryFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('greater_than_zero');
  const [importCodeFilter, setImportCodeFilter] = useState('all');
  const [exportCodeFilter, setExportCodeFilter] = useState('all');
  const [transferCodeFilter, setTransferCodeFilter] = useState('all');
  
  const [appliedFilters, setAppliedFilters] = useState({
    category: 'all',
    subCategory: 'all',
    warehouse: 'all',
    stock: 'greater_than_zero',
    importCode: 'all',
    exportCode: 'all',
    transferCode: 'all'
  });

  const handleApplyFilters = () => {
    setAppliedFilters({
      category: categoryFilter,
      subCategory: subCategoryFilter,
      warehouse: warehouseFilter,
      stock: stockFilter,
      importCode: importCodeFilter,
      exportCode: exportCodeFilter,
      transferCode: transferCodeFilter
    });
  };

  const [sortConfig, setSortConfig] = useState<{ key: keyof Product | string; direction: 'asc' | 'desc' } | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteInfo, setBulkDeleteInfo] = useState<{ deletable: Product[], blocked: Product[] }>({ deletable: [], blocked: [] });
  
  const [formData, setFormData] = useState<Partial<Product> & { customFields?: { label: string; value: string }[] }>({
    sku: '',
    name: '',
    categoryId: '',
    quantity: 0,
    unit: 'Cái',
    minThreshold: 5,
    minStock: 5,
    warehouseId: '',
    expiryDate: '',
    status: 'active',
    note: '',
    customFields: []
  });

  const [assignForm, setAssignForm] = useState({
    recipient: '',
    departmentId: '',
    quantity: 1,
    note: ''
  });

  const [reclaimForm, setReclaimForm] = useState({
    fromRecipient: '',
    warehouseId: '',
    quantity: 1,
    note: ''
  });

  const importFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSubCategoryFilter('all');
  }, [categoryFilter]);

  const pushToHistory = (newProducts: Product[]) => {
    setPast(prev => [...prev, products]);
    setFuture([]);
    setProducts(newProducts);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setFuture(prev => [products, ...prev]);
    setPast(past.slice(0, -1));
    setProducts(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setPast(prev => [...prev, products]);
    setFuture(future.slice(1));
    setProducts(next);
  };

  const handleSort = (key: keyof Product | string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Extract unique receipt codes for filtering
  const receiptCodes = useMemo(() => {
    const imports = new Set<string>();
    const exports = new Set<string>();
    const transfers = new Set<string>();

    transactions.forEach(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      const code = codeMatch ? codeMatch[1] : null;
      if (!code) return;

      if (t.type === TransactionType.IMPORT) imports.add(code);
      else if (t.type === TransactionType.EXPORT) exports.add(code);
      else if (t.type === TransactionType.TRANSFER) transfers.add(code);
    });

    return {
      imports: Array.from(imports).map(c => ({ value: c, label: c })),
      exports: Array.from(exports).map(c => ({ value: c, label: c })),
      transfers: Array.from(transfers).map(c => ({ value: c, label: c }))
    };
  }, [transactions]);

  const sortedAndFilteredProducts = useMemo(() => {
    let result = products.filter(p => {
      const customFieldsSearch = (p as any).customFields?.some((f: any) => f.value.toLowerCase().includes(searchTerm.toLowerCase())) || false;
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            customFieldsSearch;
      
      // Category filtering
      let matchesCategory = true;
      if (appliedFilters.category !== 'all') {
        const isDirectMatch = p.categoryId === appliedFilters.category;
        const subCat = subCategories.find(s => s.id === p.categoryId);
        const isParentMatch = subCat && subCat.parentId === appliedFilters.category;
        matchesCategory = isDirectMatch || isParentMatch;
      }

      // Sub-category filtering
      let matchesSubCategory = true;
      if (appliedFilters.subCategory !== 'all') {
        matchesSubCategory = p.categoryId === appliedFilters.subCategory;
      }

      const matchesWarehouse = appliedFilters.warehouse === 'all' || p.warehouseId === appliedFilters.warehouse;
      
      // Stock filtering
      let matchesStock = true;
      if (appliedFilters.stock === 'greater_than_zero') {
        matchesStock = p.quantity > 0;
      } else if (appliedFilters.stock === 'equal_to_zero') {
        matchesStock = p.quantity === 0;
      }

      // Filter by Receipt Codes
      let matchesReceipt = true;
      if (appliedFilters.importCode !== 'all') {
        matchesReceipt = transactions.some(t => t.productId === p.id && t.type === TransactionType.IMPORT && t.note.startsWith(`${appliedFilters.importCode}`));
      }
      if (matchesReceipt && appliedFilters.exportCode !== 'all') {
        matchesReceipt = transactions.some(t => t.productId === p.id && t.type === TransactionType.EXPORT && t.note.startsWith(`${appliedFilters.exportCode}`));
      }
      if (matchesReceipt && appliedFilters.transferCode !== 'all') {
        matchesReceipt = transactions.some(t => t.productId === p.id && t.type === TransactionType.TRANSFER && t.note.startsWith(`${appliedFilters.transferCode}`));
      }

      return matchesSearch && matchesCategory && matchesSubCategory && matchesWarehouse && matchesReceipt && matchesStock;
    });

    if (sortConfig) {
      result.sort((a: any, b: any) => {
        let valA, valB;
        
        if (sortConfig.key.includes('custom_')) {
          const label = sortConfig.key.replace('custom_', '');
          valA = (a.customFields || []).find((f: any) => f.label === label)?.value || '';
          valB = (b.customFields || []).find((f: any) => f.label === label)?.value || '';
        } else {
          valA = a[sortConfig.key] || '';
          valB = b[sortConfig.key] || '';
        }

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [products, searchTerm, appliedFilters, sortConfig, transactions, subCategories]);

  // Xác định các cột động dựa trên nhóm vật tư đang lọc
  const dynamicColumns = useMemo(() => {
    const uniqueLabels = new Set<string>();
    const priority = ['Hãng sản xuất', 'Model', 'Số serial'];
    
    sortedAndFilteredProducts.forEach(p => {
      const fields = (p as any).customFields || [];
      fields.forEach((f: any) => {
        if (f.label) uniqueLabels.add(f.label);
      });
    });
    
    const allLabels = Array.from(uniqueLabels);
    
    return allLabels.sort((a, b) => {
      const indexA = priority.indexOf(a);
      const indexB = priority.indexOf(b);
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [sortedAndFilteredProducts]);

  const handleToggleSelectAll = () => {
    if (selectedIds.length === sortedAndFilteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedAndFilteredProducts.map(p => p.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]);
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setFormData({
      sku: '',
      name: '',
      categoryId: categories[0]?.id || '',
      quantity: 0,
      unit: 'Cái',
      minThreshold: 5,
      minStock: 5,
      warehouseId: warehouses[0]?.id || '',
      expiryDate: '',
      status: 'active',
      note: '',
      customFields: [
        { label: 'Hãng sản xuất', value: '' },
        { label: 'Model', value: '' },
        { label: 'Số serial', value: '' }
      ]
    });
    setIsModalOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({ 
      ...product, 
      note: product.note || '',
      customFields: (product as any).customFields || [] 
    });
    setIsModalOpen(true);
  };

  const handleCopy = (product: Product) => {
    setEditingProduct(null); // Copy means creating a NEW item
    setFormData({ 
      ...product, 
      id: undefined, // Reset ID for new item
      sku: `${product.sku}-COPY`, // Suggest new SKU
      quantity: 0, // Usually start copy with 0 qty
      note: product.note || '',
      customFields: (product as any).customFields || [] 
    });
    setIsModalOpen(true);
  };

  const handleOpenAssign = (product: Product) => {
    setProductToAssign(product);
    setAssignForm({
      recipient: '',
      departmentId: '',
      quantity: 1,
      note: ''
    });
    setIsAssignModalOpen(true);
  };

  const handleOpenReclaim = (product: Product) => {
    setProductToReclaim(product);
    setReclaimForm({
      fromRecipient: '',
      warehouseId: product.warehouseId,
      quantity: 1,
      note: ''
    });
    setIsReclaimModalOpen(true);
  };

  const handleSaveAssignment = () => {
    if (!productToAssign || !setTransactions) return;
    if (assignForm.quantity <= 0) {
      alert("Số lượng cấp phát phải lớn hơn 0");
      return;
    }
    if (assignForm.quantity > productToAssign.quantity) {
      alert("Số lượng tồn kho không đủ để cấp phát");
      return;
    }
    if (!assignForm.recipient || !assignForm.departmentId) {
      alert("Vui lòng điền đầy đủ Người nhận và Phòng ban");
      return;
    }

    const deptName = departments.find(d => d.id === assignForm.departmentId)?.name || 'N/A';
    const pxCode = `PX-CP-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Trừ tồn kho
    const updatedProducts = products.map(p => 
      p.id === productToAssign.id ? { ...p, quantity: p.quantity - assignForm.quantity } : p
    );
    pushToHistory(updatedProducts);

    // 2. Tạo giao dịch xuất kho
    const newTransaction: Transaction = {
      id: `t_${Math.random().toString(36).substr(2, 9)}`,
      type: TransactionType.EXPORT,
      date: new Date().toISOString(),
      productId: productToAssign.id,
      quantity: assignForm.quantity,
      note: `${pxCode}: CẤP PHÁT VẬT TƯ cho ${assignForm.recipient} (${deptName}). ${assignForm.note}`,
      user: assignForm.recipient,
      departmentId: assignForm.departmentId,
      warehouseId: productToAssign.warehouseId,
      price: 0
    };
    setTransactions(prev => [...prev, newTransaction]);

    setIsAssignModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleSaveReclaim = () => {
    if (!productToReclaim || !setTransactions) return;
    if (reclaimForm.quantity <= 0) {
      alert("Số lượng thu hồi phải lớn hơn 0");
      return;
    }
    if (!reclaimForm.fromRecipient || !reclaimForm.warehouseId) {
      alert("Vui lòng điền đầy đủ Người trả và Kho trả về");
      return;
    }

    const warehouseName = warehouses.find(w => w.id === reclaimForm.warehouseId)?.name || 'N/A';
    const pnCode = `PN-TH-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Cộng tồn kho và cập nhật kho trả về
    const updatedProducts = products.map(p => 
      p.id === productToReclaim.id ? { ...p, quantity: p.quantity + reclaimForm.quantity, warehouseId: reclaimForm.warehouseId } : p
    );
    pushToHistory(updatedProducts);

    // 2. Tạo giao dịch nhập kho (thu hồi)
    const newTransaction: Transaction = {
      id: `t_${Math.random().toString(36).substr(2, 9)}`,
      type: TransactionType.IMPORT,
      date: new Date().toISOString(),
      productId: productToReclaim.id,
      quantity: reclaimForm.quantity,
      note: `${pnCode}: THU HỒI VẬT TƯ từ ${reclaimForm.fromRecipient} về ${warehouseName}. ${reclaimForm.note}`,
      user: reclaimForm.fromRecipient,
      warehouseId: reclaimForm.warehouseId,
      price: 0
    };
    setTransactions(prev => [...prev, newTransaction]);

    setIsReclaimModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const [successModal, setSuccessModal] = useState(false);

  const handleAddCustomField = () => {
    setFormData({
      ...formData,
      customFields: [...(formData.customFields || []), { label: '', value: '' }]
    });
  };

  const handleRemoveCustomField = (index: number) => {
    const newFields = [...(formData.customFields || [])];
    newFields.splice(index, 1);
    setFormData({ ...formData, customFields: newFields });
  };

  const handleUpdateCustomField = (index: number, field: 'label' | 'value', value: string) => {
    const newFields = [...(formData.customFields || [])];
    newFields[index][field] = value;
    setFormData({ ...formData, customFields: newFields });
  };

  const handleSave = () => {
    const finalSku = formData.sku?.trim() || `VT-${Math.floor(100000 + Math.random() * 900000)}`;

    if (!formData.name || !formData.categoryId || !formData.warehouseId) {
      alert("Vui lòng nhập đầy đủ các trường bắt buộc (*)");
      return;
    }

    const isDuplicate = products.some(p => 
      p.sku.toLowerCase() === finalSku.toLowerCase() && 
      (editingProduct ? p.id !== editingProduct.id : true)
    );

    if (isDuplicate) {
      setIsDuplicateAlertOpen(true);
      return;
    }

    let newProducts: Product[];
    const payload = { ...formData, sku: finalSku, price: 0, salePrice: 0, minStock: formData.minThreshold || 5 };

    if (editingProduct) {
      newProducts = products.map(p => p.id === editingProduct.id ? { ...p, ...payload } as Product : p);
    } else {
      const newProduct: Product = {
        ...payload,
        id: `p_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toLocaleDateString('vi-VN')
      } as Product;
      newProducts = [...products, newProduct];
    }

    pushToHistory(newProducts);
    setIsModalOpen(false);
  };

  const handleDeleteClick = (product: Product) => {
    const hasHistory = transactions.some(t => t.productId === product.id);
    setProductToDelete(product);
    if (hasHistory) {
      setIsBlockedModalOpen(true);
    } else {
      setIsDeleteModalOpen(true);
    }
  };

  const confirmDelete = () => {
    if (productToDelete) {
      const newProducts = products.filter(p => p.id !== productToDelete.id);
      pushToHistory(newProducts);
      setSelectedIds(prev => prev.filter(sid => sid !== productToDelete.id));
      setIsDeleteModalOpen(false);
      setProductToDelete(null);
    }
  };

  const handleBulkDelete = () => {
    const selectedProducts = products.filter(p => selectedIds.includes(p.id));
    const blocked = selectedProducts.filter(p => transactions.some(t => t.productId === p.id));
    const deletable = selectedProducts.filter(p => !transactions.some(t => t.productId === p.id));
    
    setBulkDeleteInfo({ deletable, blocked });
    setIsBulkDeleteModalOpen(true);
  };

  const confirmBulkDelete = () => {
    const deletableIds = bulkDeleteInfo.deletable.map(p => p.id);
    if (deletableIds.length === 0) {
      setIsBulkDeleteModalOpen(false);
      return;
    }
    const newProducts = products.filter(p => !deletableIds.includes(p.id));
    pushToHistory(newProducts);
    setSelectedIds(prev => prev.filter(id => !deletableIds.includes(id)));
    setIsBulkDeleteModalOpen(false);
  };

  const handleExportExcel = () => {
    const data = sortedAndFilteredProducts.map((p, i) => {
      const row: any = {
        "STT": i + 1,
        "MÃ VẬT TƯ": p.sku,
        "TÊN VẬT TƯ": p.name,
      };

      // Thêm các cột động vào Excel
      dynamicColumns.forEach(col => {
        const field = (p as any).customFields?.find((f: any) => f.label === col);
        row[col.toUpperCase()] = field?.value || '';
      });

      Object.assign(row, {
        "NHÓM VẬT TƯ": categories.find(c => c.id === p.categoryId)?.name || subCategories.find(s => s.id === p.categoryId)?.name || 'N/A',
        "TỒN KHO": p.quantity,
        "ĐVT": p.unit,
        "MÃ NHẬP": getLatestCode(p.id, TransactionType.IMPORT),
        "MÃ XUẤT": getLatestCode(p.id, TransactionType.EXPORT),
        "MÃ KIỂM": getLatestCode(p.id, TransactionType.ADJUST),
        "KHO": warehouses.find(w => w.id === p.warehouseId)?.name || 'N/A',
        "KHOA PHÒNG": getLatestDepartment(p.id),
        "TRẠNG THÁI": p.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG',
        "GHI CHÚ": p.note || ''
      });

      return row;
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "VatTu");
    XLSX.writeFile(wb, "DanhSachVatTu.xlsx");
  };

  const handleDownloadSample = () => {
    const data = [
      {
        "Mã vật tư": "VT001",
        "Tên vật tư": "Chuột không dây Logitech",
        "Nhóm": "Điện tử",
        "Kho": "Kho Chính",
        "Tồn kho": 10,
        "ĐVT": "Cái",
        "Ngưỡng": 5,
        "Ghi chú": "Hàng nhập khẩu"
      }
    ];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "MauVatTu");
    XLSX.writeFile(wb, "Mau_Import_VatTu.xlsx");
  };

  const getLatestCode = (productId: string, type: TransactionType) => {
    if (!transactions) return '-';
    
    const latest = transactions
      .filter(t => t.productId === productId && t.type === type)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    if (!latest) return '-';
    
    const codeMatch = latest.note.match(/^([A-Z0-9-]+)/);
    return codeMatch ? codeMatch[1] : 'Hệ thống';
  };

  const getLatestDepartment = (productId: string) => {
    if (!transactions) return '---';
    const latest = transactions
      .filter(t => t.productId === productId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    if (!latest || latest.type === TransactionType.IMPORT || !latest.departmentId) return '---';
    return departments.find(d => d.id === latest.departmentId)?.name || '---';
  };

  const handleExportDetailTransactions = (product: Product) => {
    const pTrans = transactions.filter(t => t.productId === product.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    const catName = categories.find(c => c.id === product.categoryId)?.name || subCategories.find(s => s.id === product.categoryId)?.name || 'N/A';
    const whName = warehouses.find(w => w.id === product.warehouseId)?.name || 'N/A';

    // Tạo dữ liệu bảng thông tin Metadata (dựa theo cấu trúc hình ảnh)
    const metadata = [
      ["", "BÁO CÁO CHI TIẾT HÀNG HÓA"],
      [""],
      ["THÔNG TIN HÀNG HÓA"],
      ["MÃ SKU", product.sku, "TÊN HÀNG HÓA", product.name],
      ["QUY CÁCH", product.unit, "DANH MỤC", catName],
      ["KHO", whName, "TRẠNG THÁI", product.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'],
      ["GHI CHÚ", product.note || 'Không có'],
    ];

    // Thêm các cột động vào Metadata
    const customFields = (product as any).customFields || [];
    for (let i = 0; i < customFields.length; i += 2) {
      const field1 = customFields[i];
      const field2 = customFields[i + 1];
      const row = [field1.label, field1.value];
      if (field2) {
        row.push(field2.label, field2.value);
      }
      metadata.push(row);
    }

    metadata.push(
      [""],
      ["TỔN KHO & CHỨNG TỪ GẦN NHẤT"],
      ["TỒN KHO HIỆN TẠI", `${product.quantity} ${product.unit}`, "MÃ NHẬP CUỐI", getLatestCode(product.id, TransactionType.IMPORT)],
      ["MÃ XUẤT CUỐI", getLatestCode(product.id, TransactionType.EXPORT), "MÃ KIỂM CUỐI", getLatestCode(product.id, TransactionType.ADJUST)],
      [""],
      ["LỊCH SỬ CẤP PHÁT (CHI TIẾT GIAO DỊCH)"],
      ["NGÀY", "LOẠI", "SỐ CHỨNG TỪ", "KHOA PHÒNG", "KHO GD", "SỐ LƯỢNG", "ĐVT"]
    );

    // Tạo dữ liệu các dòng giao dịch
    const rows = pTrans.map(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      const code = codeMatch ? codeMatch[1] : 'N/A';
      return [
        new Date(t.date).toLocaleDateString('vi-VN'),
        t.type === TransactionType.IMPORT ? 'Nhập kho' : t.type === TransactionType.EXPORT ? 'Xuất kho' : t.type === TransactionType.ADJUST ? 'Điều chỉnh' : 'Chuyển kho',
        code,
        departments.find(d => d.id === t.departmentId)?.name || '---',
        warehouses.find(w => w.id === t.warehouseId)?.name || 'N/A',
        t.quantity,
        product.unit
      ];
    });

    const ws = XLSX.utils.aoa_to_sheet([...metadata, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "LichSuCapPhat");
    XLSX.writeFile(wb, `LichSuCapPhat_${product.sku}.xlsx`);
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws) as any[];

      let success = 0;
      let failed = 0;
      const newProducts = [...products];

      data.forEach((row) => {
        try {
          const name = row["Tên vật tư"] || row["Tên hàng"] || row["name"];
          if (!name) { failed++; return; }

          const catName = row["Nhóm"] || row["Nhóm vật tư"] || "";
          const category = categories.find(c => c.name.toLowerCase() === String(catName).toLowerCase()) || subCategories.find(s => s.name.toLowerCase() === String(catName).toLowerCase());
          const categoryId = category?.id || categories[0]?.id || 'cat_1';

          const whName = row["Kho"] || row["Kho hàng"] || "";
          const warehouse = warehouses.find(w => w.name.toLowerCase() === String(whName).toLowerCase());
          const warehouseId = warehouse?.id || warehouses[0]?.id || 'WH002';

          let sku = String(row["Mã vật tư"] || row["Mã hàng"] || row["sku"] || "").trim();
          if (!sku) sku = `VT-${Math.floor(100000 + Math.random() * 900000)}`;

          if (newProducts.some(p => p.sku.toLowerCase() === sku.toLowerCase())) {
            failed++; return;
          }

          const product: Product = {
            id: `p_${Math.random().toString(36).substr(2, 9)}`,
            sku,
            name: String(name),
            categoryId,
            warehouseId,
            quantity: Number(row["Tồn kho"] || row["quantity"] || 0),
            unit: String(row["ĐVT"] || row["Đơn vị tính"] || row["unit"] || "Cái"),
            minThreshold: Number(row["Ngưỡng"] || row["minThreshold"] || 5),
            minStock: Number(row["Ngưỡng"] || row["minThreshold"] || 5),
            price: 0,
            salePrice: 0,
            status: 'active',
            note: String(row["Ghi chú"] || row["note"] || ""),
            createdAt: new Date().toLocaleDateString('vi-VN')
          };

          newProducts.push(product);
          success++;
        } catch (err) {
          failed++;
        }
      });

      if (success > 0) {
        pushToHistory(newProducts);
      }
      setImportSummary({ success, failed });
      setIsImportSummaryOpen(true);
      if (importFileInputRef.current) importFileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  const getSortIcon = (key: string) => {
    if (sortConfig?.key !== key) return <ArrowUpDown size={14} className="text-slate-300" />;
    return sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
  };

  const categoryOptions = useMemo(() => [
    { value: 'all', label: 'Tất cả nhóm vật tư' },
    ...categories.map(c => ({ value: c.id, label: c.name }))
  ], [categories]);

  const subCategoryOptions = useMemo(() => {
    const options = [{ value: 'all', label: 'Tất cả danh mục con' }];
    if (categoryFilter !== 'all') {
      const filteredSubs = subCategories.filter(s => s.parentId === categoryFilter);
      options.push(...filteredSubs.map(s => ({ value: s.id, label: s.name })));
    } else {
      options.push(...subCategories.map(s => ({ value: s.id, label: s.name })));
    }
    return options;
  }, [subCategories, categoryFilter]);

  const stockOptions = [
    { value: 'all', label: 'Tất cả tồn kho' },
    { value: 'greater_than_zero', label: 'Tồn kho > 0' },
    { value: 'equal_to_zero', label: 'Tồn kho = 0' }
  ];

  const warehouseOptions = useMemo(() => [
    { value: 'all', label: 'Tất cả kho' },
    ...warehouses.map(w => ({ value: w.id, label: w.name }))
  ], [warehouses]);

  const importCodeOptions = useMemo(() => [{ value: 'all', label: 'Tất cả phiếu nhập' }, ...receiptCodes.imports], [receiptCodes]);
  const exportCodeOptions = useMemo(() => [{ value: 'all', label: 'Tất cả phiếu xuất' }, ...receiptCodes.exports], [receiptCodes]);
  const transferCodeOptions = useMemo(() => [{ value: 'all', label: 'Tất cả phiếu chuyển' }, ...receiptCodes.transfers], [receiptCodes]);

  const formCategoryOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [];
    categories.forEach(cat => {
      opts.push({ value: cat.id, label: `📦 NHÓM: ${cat.name}` });
      subCategories.filter(sub => sub.parentId === cat.id).forEach(sub => {
        opts.push({ value: sub.id, label: `   ↳ Con: ${sub.name}` });
      });
    });
    return opts;
  }, [categories, subCategories]);

  const formWarehouseOptions = useMemo(() => warehouses.map(w => ({ value: w.id, label: w.name })), [warehouses]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <h2 className="text-2xl font-bold text-slate-800">Quản lý vật tư</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-sm mr-2">
            <button onClick={undo} disabled={past.length === 0} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 transition-all"><RotateCcw size={16} /></button>
            <button onClick={redo} disabled={future.length === 0} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 transition-all"><RotateCw size={16} /></button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Tìm vật tư (tên, mã)..." 
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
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
          <button onClick={handleExportExcel} className="flex items-center gap-2 px-3 py-2 bg-[#f59e0b] hover:bg-[#d97706] text-white rounded-lg text-sm font-medium transition-all">
            <FileSpreadsheet size={18} /> Xuất File
          </button>
          {selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-sm font-bold shadow-sm transition-all animate-in zoom-in-95 duration-200">
              <Trash2 size={18} /> Xóa đã chọn ({selectedIds.length})
            </button>
          )}
          <button onClick={handleAddNew} className="flex items-center gap-2 px-4 py-2 bg-[#6366f1] hover:bg-[#4f46e5] text-white rounded-lg text-sm font-bold shadow-sm transition-all active:scale-95">
            <Plus size={18} /> Thêm vật tư
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-4 no-print items-center">
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-400" />
          <span className="text-xs font-bold text-slate-500 uppercase">Bộ lọc:</span>
        </div>
        <SearchableFilter options={categoryOptions} value={categoryFilter} onChange={setCategoryFilter} placeholder="Tất cả nhóm vật tư" icon={<Tag size={14} className="text-slate-400" />} />
        <SearchableFilter options={subCategoryOptions} value={subCategoryFilter} onChange={setSubCategoryFilter} placeholder="Tất cả danh mục con" icon={<ListTree size={14} className="text-slate-400" />} />
        <SearchableFilter options={warehouseOptions} value={warehouseFilter} onChange={setWarehouseFilter} placeholder="Tất cả kho" icon={<WarehouseIcon size={14} className="text-slate-400" />} />
        <SearchableFilter options={stockOptions} value={stockFilter} onChange={setStockFilter} placeholder="Tình trạng tồn kho" icon={<Package size={14} className="text-slate-400" />} />
        
        <div className="h-6 w-[1px] bg-slate-200 mx-2"></div>
        
        <SearchableFilter options={importCodeOptions} value={importCodeFilter} onChange={setImportCodeFilter} placeholder="Lọc phiếu nhập" icon={<ArrowDownCircle size={14} className="text-indigo-400" />} />
        <SearchableFilter options={exportCodeOptions} value={exportCodeFilter} onChange={setExportCodeFilter} placeholder="Lọc phiếu xuất" icon={<ArrowUpCircle size={14} className="text-rose-400" />} />
        <SearchableFilter options={transferCodeOptions} value={transferCodeFilter} onChange={setTransferCodeFilter} placeholder="Lọc phiếu chuyển" icon={<MoveRight size={14} className="text-amber-400" />} />
        
        <button 
          onClick={handleApplyFilters}
          className="flex items-center gap-2 px-6 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95 ml-auto"
        >
          <Filter size={14} /> LỌC DỮ LIỆU
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-scroll overflow-y-auto max-h-[600px] custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-20 bg-slate-50">
              <tr className="border-b border-slate-200 shadow-sm">
                <th className="px-4 py-3 w-10 text-center no-print"><input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" checked={selectedIds.length === sortedAndFilteredProducts.length && sortedAndFilteredProducts.length > 0} onChange={handleToggleSelectAll} /></th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center w-12">STT</th>
                <th onClick={() => handleSort('sku')} className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors">MÃ VẬT TƯ {getSortIcon('sku')}</th>
                <th onClick={() => handleSort('name')} className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors">TÊN VẬT TƯ HÀNG HÓA {getSortIcon('name')}</th>
                
                {/* Các cột hiển thị động theo nhóm hàng hóa */}
                {dynamicColumns.map(label => (
                  <th 
                    key={label}
                    onClick={() => handleSort(`custom_${label}`)} 
                    className="px-4 py-3 text-[10px] font-bold text-indigo-500 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors"
                  >
                    {label} {getSortIcon(`custom_${label}`)}
                  </th>
                ))}

                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">NHÓM</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">TỒN KHO</th>
                
                <th className="px-4 py-3 text-[10px] font-bold text-indigo-600 uppercase tracking-widest">MÃ NHẬP</th>
                <th className="px-4 py-3 text-[10px] font-bold text-rose-600 uppercase tracking-widest">MÃ XUẤT</th>
                <th className="px-4 py-3 text-[10px] font-bold text-amber-600 uppercase tracking-widest">MÃ KIỂM</th>
                
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">KHO</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">KHOA PHÒNG</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">TRẠNG THÁI</th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center no-print">THAO TÁC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedAndFilteredProducts.map((p: any, idx) => (
                <tr key={p.id} className={`hover:bg-slate-50 transition-colors group ${selectedIds.includes(p.id) ? 'bg-indigo-50/50' : ''}`}>
                  <td className="px-4 py-4 text-center no-print"><input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" checked={selectedIds.includes(p.id)} onChange={() => handleToggleSelect(p.id)} /></td>
                  <td className="px-4 py-4 text-center text-xs text-slate-500 font-medium">{idx + 1}</td>
                  <td className="px-4 py-4"><span className="text-xs font-mono font-bold text-slate-600">{p.sku}</span></td>
                  <td className="px-4 py-4"><span className="text-sm font-bold text-slate-700">{p.name}</span></td>
                  
                  {/* Dữ liệu cho các cột động */}
                  {dynamicColumns.map(label => {
                    const field = (p.customFields || []).find((f: any) => f.label === label);
                    return (
                      <td key={label} className="px-4 py-4">
                        <span className="text-xs font-medium text-slate-600">{field?.value || '-'}</span>
                      </td>
                    );
                  })}

                  <td className="px-4 py-4"><span className="text-xs text-slate-500">{categories.find(c => c.id === p.categoryId)?.name || subCategories.find(s => s.id === p.categoryId)?.name || 'N/A'}</span></td>
                  <td className="px-4 py-4 text-center"><span className={`px-4 py-1 rounded-md text-xs font-bold ${p.quantity <= p.minThreshold ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>{p.quantity}</span></td>
                  
                  <td className="px-4 py-4"><span className="text-[10px] font-mono font-bold text-indigo-600">{getLatestCode(p.id, TransactionType.IMPORT)}</span></td>
                  <td className="px-4 py-4"><span className="text-[10px] font-mono font-bold text-rose-600">{getLatestCode(p.id, TransactionType.EXPORT)}</span></td>
                  <td className="px-4 py-4"><span className="text-[10px] font-mono font-bold text-amber-600">{getLatestCode(p.id, TransactionType.ADJUST)}</span></td>
                  
                  <td className="px-4 py-4"><span className="text-xs text-slate-600 font-medium">{warehouses.find(w => w.id === p.warehouseId)?.name || 'N/A'}</span></td>
                  <td className="px-4 py-4"><span className="text-xs text-slate-600 font-medium">{getLatestDepartment(p.id)}</span></td>
                  <td className="px-4 py-4 text-center"><span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-tighter ${p.status === 'active' ? 'bg-[#4ade80] text-emerald-800' : 'bg-slate-200 text-slate-500'}`}>{p.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'}</span></td>
                  <td className="px-4 py-4 no-print">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => { setViewingProduct(p); setIsDetailModalOpen(true); }} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Xem chi tiết"><Eye size={16} /></button>
                      {onGenerateCode && (
                        <button 
                          onClick={() => onGenerateCode(p.sku, p.name)} 
                          className="p-1.5 bg-slate-50 hover:bg-amber-50 text-slate-400 hover:text-amber-600 rounded-lg transition-all border border-slate-100" 
                          title="Tạo mã Barcode/QR"
                        >
                          <Scan size={16} />
                        </button>
                      )}
                      <button onClick={() => handleEdit(p)} className="p-1.5 bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition-all border border-slate-100" title="Sửa"><Edit2 size={16} /></button>
                      <button onClick={() => handleCopy(p)} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Copy"><Copy size={16} /></button>
                      
                      {getLatestDepartment(p.id) === '---' ? (
                        <button onClick={() => handleOpenAssign(p)} className="p-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 rounded-lg transition-all border border-slate-100" title="Cấp phát"><UserPlus size={16} /></button>
                      ) : (
                        <button onClick={() => handleOpenReclaim(p)} className="p-1.5 bg-slate-50 hover:bg-amber-50 text-slate-400 hover:text-amber-600 rounded-lg transition-all border border-slate-100" title="Thu hồi"><RotateCcw size={16} /></button>
                      )}
                      
                      <button onClick={() => handleDeleteClick(p)} className="p-1.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-all border border-slate-100" title="Xóa"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 my-8">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-bold text-slate-800 text-lg">{editingProduct ? 'Chỉnh sửa vật tư' : 'Thêm vật tư mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Mã vật tư (Để trống tự sinh)</label>
                  <input type="text" value={formData.sku} onChange={e => setFormData({ ...formData, sku: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder:italic" placeholder="Hệ thống tự sinh..." />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Tên vật tư *</label>
                  <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                </div>
                <SearchableCombobox label="Nhóm danh mục / Danh mục con" required options={formCategoryOptions} value={formData.categoryId || ''} onChange={val => setFormData({ ...formData, categoryId: val })} placeholder="Chọn nhóm hoặc danh mục con" />
                <SearchableCombobox label="Kho" required options={formWarehouseOptions} value={formData.warehouseId || ''} onChange={val => setFormData({ ...formData, warehouseId: val })} placeholder="Chọn kho" />
                <div className="space-y-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Tồn kho ban đầu</label><input type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" /></div>
                <div className="space-y-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Đơn vị tính</label><input type="text" value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" /></div>
                
                <div className="space-y-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Trạng thái</label><select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as any })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all cursor-pointer"><option value="active">HOẠT ĐỘNG</option><option value="inactive">TẠM DỪNG</option></select></div>
                <div className="space-y-1 md:col-span-1"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Ghi chú</label><textarea value={formData.note} onChange={e => setFormData({ ...formData, note: e.target.value })} rows={1} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none" /></div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <PlusCircle size={14} className="text-indigo-500" /> Thông tin bổ sung
                  </h4>
                  <button 
                    onClick={handleAddCustomField}
                    className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black hover:bg-indigo-100 transition-all border border-indigo-100 uppercase"
                  >
                    <Plus size={14} /> Thêm thông tin
                  </button>
                </div>
                
                <div className="space-y-3">
                  {formData.customFields?.map((field, index) => (
                    <div key={index} className="flex gap-3 animate-in slide-in-from-top-2 duration-200">
                      <div className="flex-1">
                        <input 
                          type="text" 
                          value={field.label}
                          placeholder="Tên cột (VD: Hãng sản xuất...)"
                          onChange={(e) => handleUpdateCustomField(index, 'label', e.target.value)}
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                      <div className="flex-[1.5]">
                        <input 
                          type="text" 
                          value={field.value}
                          placeholder="Giá trị..."
                          onChange={(e) => handleUpdateCustomField(index, 'value', e.target.value)}
                          className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>
                      <button 
                        onClick={() => handleRemoveCustomField(index)}
                        className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  {(!formData.customFields || formData.customFields.length === 0) && (
                    <p className="text-[10px] text-slate-400 italic text-center py-4 bg-slate-50/50 border border-dashed border-slate-200 rounded-xl">Bấm "Thêm thông tin" để khai báo thêm dữ liệu cho vật tư này</p>
                  )}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0">
              <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-bold hover:bg-slate-100 transition-all">Hủy</button>
              <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold shadow-lg transition-all active:scale-95"><Save size={18} /> {editingProduct ? 'Cập nhật' : 'Thêm mới'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Reclaim Modal */}
      {isReclaimModalOpen && productToReclaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center gap-4 bg-amber-600 text-white">
              <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                <RotateCcw size={24} />
              </div>
              <h3 className="text-xl font-bold uppercase tracking-tight">Thu hồi vật tư về kho</h3>
            </div>

            <div className="p-8 space-y-6">
              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100">
                <p className="text-[10px] font-bold text-amber-500 uppercase mb-1">Hàng hóa thu hồi:</p>
                <p className="text-sm font-bold text-slate-800">{productToReclaim.name}</p>
                <div className="flex justify-between mt-1">
                  <p className="text-xs text-amber-600 font-mono">Mã: {productToReclaim.sku}</p>
                  <p className="text-xs font-bold text-slate-500">Tồn kho hiện tại: <span className="text-amber-700">{productToReclaim.quantity} {productToReclaim.unit}</span></p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-[2]">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Người trả / Đơn vị trả *</label>
                    <div className="relative">
                      <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="text" 
                        value={reclaimForm.fromRecipient}
                        onChange={e => setReclaimForm({...reclaimForm, fromRecipient: e.target.value})}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 shadow-sm"
                        placeholder="Tên người trả..."
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Số lượng thu hồi *</label>
                    <input 
                      type="number" 
                      min="1" 
                      value={reclaimForm.quantity}
                      onChange={e => setReclaimForm({...reclaimForm, quantity: parseInt(e.target.value) || 0})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-amber-600 outline-none focus:ring-2 focus:ring-amber-500 shadow-sm text-center"
                    />
                  </div>
                </div>

                <SearchableCombobox 
                  label="Chọn kho trả vật tư về *" 
                  required 
                  options={warehouses.map(w => ({ value: w.id, label: w.name }))} 
                  value={reclaimForm.warehouseId} 
                  onChange={val => setReclaimForm({...reclaimForm, warehouseId: val})} 
                  placeholder="Chọn kho..." 
                />

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Ghi chú thu hồi</label>
                  <textarea 
                    rows={3} 
                    value={reclaimForm.note}
                    onChange={e => setReclaimForm({...reclaimForm, note: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none shadow-inner" 
                    placeholder="Lý do thu hồi, tình trạng vật tư khi trả..."
                  />
                </div>
              </div>

              <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex items-center gap-3">
                <Info size={18} className="text-blue-500 shrink-0" />
                <p className="text-[10px] text-blue-700 leading-relaxed italic font-medium">Hệ thống sẽ cộng lại số lượng vào tồn kho và ghi nhận phiếu nhập kho thu hồi (PN-TH).</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => setIsReclaimModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-bold hover:bg-slate-50">Hủy bỏ</button>
                <button onClick={handleSaveReclaim} className="flex-[1.5] py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl text-sm font-black shadow-lg shadow-amber-100 active:scale-95 transition-all">XÁC NHẬN THU HỒI</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {isAssignModalOpen && productToAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center gap-4 bg-emerald-600 text-white">
              <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                <UserPlus size={24} />
              </div>
              <h3 className="text-xl font-bold uppercase tracking-tight">Cấp phát vật tư từ kho</h3>
            </div>

            <div className="p-8 space-y-6">
              <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                <p className="text-[10px] font-bold text-emerald-400 uppercase mb-1">Hàng hóa cấp phát:</p>
                <p className="text-sm font-bold text-slate-800">{productToAssign.name}</p>
                <div className="flex justify-between mt-1">
                  <p className="text-xs text-emerald-600 font-mono">Mã: {productToAssign.sku}</p>
                  <p className="text-xs font-bold text-slate-500">Tồn kho hiện tại: <span className="text-emerald-700">{productToAssign.quantity} {productToAssign.unit}</span></p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-[2]">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Người nhận *</label>
                    <div className="relative">
                      <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="text" 
                        value={assignForm.recipient}
                        onChange={e => setAssignForm({...assignForm, recipient: e.target.value})}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                        placeholder="Họ và tên..."
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Số lượng xuất *</label>
                    <input 
                      type="number" 
                      min="1" 
                      max={productToAssign.quantity}
                      value={assignForm.quantity}
                      onChange={e => setAssignForm({...assignForm, quantity: parseInt(e.target.value) || 0})}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-emerald-600 outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm text-center"
                    />
                  </div>
                </div>

                <SearchableCombobox 
                  label="Phòng ban tiếp nhận *" 
                  required 
                  options={departments.map(d => ({ value: d.id, label: d.name }))} 
                  value={assignForm.departmentId} 
                  onChange={val => setAssignForm({...assignForm, departmentId: val})} 
                  placeholder="Chọn phòng ban..." 
                />

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">Ghi chú cấp phát</label>
                  <textarea 
                    rows={3} 
                    value={assignForm.note}
                    onChange={e => setAssignForm({...assignForm, note: e.target.value})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none shadow-inner" 
                    placeholder="VD: Cấp phát định kỳ, thay thế..."
                  />
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-center gap-3">
                <AlertCircle size={18} className="text-amber-500 shrink-0" />
                <p className="text-[10px] text-amber-700 leading-relaxed italic font-medium">Hệ thống sẽ tự động trừ tồn kho và ghi nhận một giao dịch xuất kho nội bộ ngay sau khi xác nhận.</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button onClick={() => setIsAssignModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-2xl text-sm font-bold hover:bg-slate-50">Hủy bỏ</button>
                <button onClick={handleSaveAssignment} className="flex-[1.5] py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-sm font-black shadow-lg shadow-emerald-100 active:scale-95 transition-all">XÁC NHẬN CẤP PHÁT</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW DETAIL MODAL UI - BASED ON IMAGE */}
      {isDetailModalOpen && viewingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-xl w-full max-w-5xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <Package className="text-slate-700" size={20} />
                <h3 className="text-lg font-bold text-slate-800">
                  Chi tiết hàng hóa - <span className="bg-indigo-600 text-white px-3 py-1 rounded-lg text-sm font-bold font-mono tracking-tighter">{viewingProduct.sku}</span>
                </h3>
              </div>
              <button onClick={() => setIsDetailModalOpen(false)} className="p-2 hover:bg-slate-100 text-slate-400 rounded-lg transition-all">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-8 overflow-y-auto custom-scrollbar flex-1 bg-[#f1f5f9]/30">
              {/* THÔNG TIN HÀNG HÓA */}
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                  <Info size={14} /> THÔNG TIN HÀNG HÓA
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ SKU</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right font-mono">{viewingProduct.sku}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TÊN HÀNG HÓA</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingProduct.name}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">QUY CÁCH</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingProduct.unit || 'Không có'}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">DANH MỤC</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{categories.find(c => c.id === viewingProduct.categoryId)?.name || subCategories.find(s => s.id === viewingProduct.categoryId)?.name || 'N/A'}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">KHO</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{warehouses.find(w => w.id === viewingProduct.warehouseId)?.name || 'N/A'}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TRẠNG THÁI</div><div className="px-4 py-3 text-right"><span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${viewingProduct.status === 'active' ? 'bg-[#4ade80] text-emerald-800' : 'bg-slate-100 text-slate-400'}`}>{viewingProduct.status === 'active' ? 'HOẠT ĐỘNG' : 'Tạm dừng'}</span></div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">GHI CHÚ</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingProduct.note || 'Không có'}</div></div>
                  {((viewingProduct as any).customFields || []).map((field: any, idx: number) => (
                    <div key={idx} className="grid grid-cols-2 bg-white">
                      <div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">
                        {field.label}
                      </div>
                      <div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">
                        {field.value || '---'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* TỒN KHO */}
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                  <ClipboardList size={14} /> TỒN KHO & CHỨNG TỪ GẦN NHẤT
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TỒN KHO HIỆN TẠI</div><div className="px-4 py-3 text-sm font-black text-slate-700 text-right">{viewingProduct.quantity} {viewingProduct.unit}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ NHẬP CUỐI</div><div className="px-4 py-3 text-sm font-bold text-indigo-600 text-right font-mono">{getLatestCode(viewingProduct.id, TransactionType.IMPORT)}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ XUẤT CUỐI</div><div className="px-4 py-3 text-sm font-bold text-rose-600 text-right font-mono">{getLatestCode(viewingProduct.id, TransactionType.EXPORT)}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ KIỂM CUỐI</div><div className="px-4 py-3 text-sm font-bold text-amber-600 text-right font-mono">{getLatestCode(viewingProduct.id, TransactionType.ADJUST)}</div></div>
                </div>
              </div>

              {/* LỊCH SỬ XUẤT NHẬP GẦN ĐÂY */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                    <History size={14} /> LỊCH SỬ CẤP PHÁT
                  </h4>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="px-4 py-3">NGÀY</th>
                        <th className="px-4 py-3">LOẠI</th>
                        <th className="px-4 py-3">SỐ CHỨNG TỪ</th>
                        <th className="px-4 py-3">KHOA PHÒNG</th>
                        <th className="px-4 py-3">KHO GD</th>
                        <th className="px-4 py-3 text-center">SỐ LƯỢNG</th>
                        <th className="px-4 py-3 text-center">ĐVT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {transactions.filter(t => t.productId === viewingProduct.id)
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((t, i) => {
                          const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
                          const code = codeMatch ? codeMatch[1] : 'N/A';
                          return (
                            <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-4 py-3 font-medium text-slate-500">{new Date(t.date).toLocaleDateString('vi-VN')}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                  t.type === TransactionType.IMPORT ? 'bg-rose-100 text-rose-600' : 
                                  t.type === TransactionType.EXPORT ? 'bg-indigo-100 text-indigo-600' :
                                  t.type === TransactionType.ADJUST ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {t.type === TransactionType.IMPORT ? 'Nhập kho' : t.type === TransactionType.EXPORT ? 'Xuất kho' : t.type === TransactionType.ADJUST ? 'Điều chỉnh' : 'Chuyển kho'}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-bold text-slate-700 font-mono">{code}</td>
                              <td className="px-4 py-3 font-bold text-slate-800">{departments.find(d => d.id === t.departmentId)?.name || '---'}</td>
                              <td className="px-4 py-3 text-slate-600 font-medium">{warehouses.find(w => w.id === t.warehouseId)?.name || 'N/A'}</td>
                              <td className="px-4 py-3 text-center font-bold text-slate-700">{t.quantity}</td>
                              <td className="px-4 py-3 text-center italic text-slate-400">{viewingProduct.unit}</td>
                            </tr>
                          );
                        })}
                      {transactions.filter(t => t.productId === viewingProduct.id).length === 0 && (
                        <tr><td colSpan={7} className="p-8 text-center text-slate-300 italic">Chưa có giao dịch nào được ghi nhận</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0">
               <button 
                 onClick={() => handleExportDetailTransactions(viewingProduct)}
                 className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-bold text-sm shadow-lg shadow-emerald-100"
               >
                 <FileSpreadsheet size={18} /> Xuất Excel
               </button>
               <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2.5 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-all font-bold text-sm shadow-lg shadow-slate-100">
                 <Printer size={18} /> In chi tiết
               </button>
               <button onClick={() => setIsDetailModalOpen(false)} className="px-8 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {isBlockedModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-amber-100 text-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Không thể xóa</h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              Vật tư <span className="font-bold text-slate-800">"{productToDelete?.name}"</span> đã có lịch sử xuất/nhập kho. Hệ thống không cho phép xóa để đảm bảo tính toàn vẹn dữ liệu.
            </p>
            <button onClick={() => setIsBlockedModalOpen(false)} className="w-full py-3 bg-slate-800 text-white rounded-xl text-sm font-bold transition-all active:scale-95 shadow-lg">Đã hiểu</button>
          </div>
        </div>
      )}

      {isDeleteModalOpen && productToDelete && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Xác nhận xóa</h3>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">
              Bạn có chắc chắn muốn xóa vật tư <span className="font-bold text-slate-800">"{productToDelete?.name}"</span>? Thao tác này không thể hoàn tác.
            </p>
            <div className="flex flex-col gap-2">
              <button onClick={confirmDelete} className="w-full py-3 bg-rose-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-100 transition-all hover:bg-rose-700 active:scale-95">Xóa ngay</button>
              <button onClick={() => setIsDeleteModalOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-500 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Quay lại</button>
            </div>
          </div>
        </div>
      )}

      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${bulkDeleteInfo.blocked.length > 0 ? 'bg-amber-100 text-amber-500' : 'bg-rose-100 text-rose-500'}`}>
                {bulkDeleteInfo.blocked.length > 0 ? <AlertTriangle size={40} /> : <Trash size={40} />}
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Xác nhận xóa hàng loạt</h3>
              <div className="text-sm text-slate-500 mb-8 space-y-4 text-left">
                <p>Bạn đã chọn <span className="font-bold text-slate-800">{selectedIds.length}</span> mặt hàng.</p>
                {bulkDeleteInfo.blocked.length > 0 && (
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                    <p className="text-xs font-bold text-amber-700 mb-2 flex items-center gap-2"><AlertCircle size={14} /> {bulkDeleteInfo.blocked.length} mặt hàng bị chặn xóa (có lịch sử):</p>
                    <div className="max-h-24 overflow-y-auto custom-scrollbar text-[10px] text-amber-600 font-medium space-y-1">
                      {bulkDeleteInfo.blocked.map(p => <div key={p.id} className="flex items-center gap-2"><span className="w-1 h-1 bg-amber-400 rounded-full"></span><span>{p.name} ({p.sku})</span></div>)}
                    </div>
                  </div>
                )}
                <p className="leading-relaxed text-center">Sẵn sàng xóa <span className="font-bold text-rose-600">{bulkDeleteInfo.deletable.length}</span> mặt hàng hợp lệ.</p>
              </div>
              <div className="flex flex-col gap-2">
                {bulkDeleteInfo.deletable.length > 0 && (
                  <button onClick={confirmBulkDelete} className="w-full py-3 bg-rose-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-100 transition-all hover:bg-rose-700 active:scale-95">Xác nhận xóa</button>
                )}
                <button onClick={() => setIsBulkDeleteModalOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Hủy bỏ</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TÓM TẮT IMPORT */}
      {isImportSummaryOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${importSummary.failed === 0 ? 'bg-emerald-100 text-emerald-500' : 'bg-amber-100 text-amber-500'}`}>
              <CheckCircle size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Kết quả Import</h3>
            <div className="space-y-2 mb-6">
              <p className="text-sm font-medium text-emerald-600">Thành công: <span className="font-black">{importSummary.success}</span></p>
              <p className="text-sm font-medium text-rose-500">Thất bại/Bỏ qua: <span className="font-black">{importSummary.failed}</span></p>
              <p className="text-xs text-slate-400 italic mt-2">Gợi ý: Kiểm tra trùng mã SKU hoặc tên mặt hàng bị trống.</p>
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

      {/* MODAL CẢNH BÁO TRÙNG SKU */}
      {isDuplicateAlertOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Lỗi: Trùng mã vật tư</h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              Mã vật tư (SKU) <span className="font-mono font-bold text-rose-600">"{formData.sku}"</span> đã tồn tại trong hệ thống. Vui lòng kiểm tra lại hoặc sử dụng mã khác.
            </p>
            <button 
              onClick={() => setIsDuplicateAlertOpen(false)} 
              className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
            >
              Tôi đã hiểu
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
            <p className="text-sm text-slate-500">Thông tin cấp phát đã được ghi nhận vào hệ thống.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryList;
