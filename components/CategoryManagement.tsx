
import React, { useState, useRef, useMemo } from 'react';
import { Category, SubCategory, EquipmentType, Product, Warehouse, Equipment, Computer, Transaction } from '../types';
import * as XLSX from 'xlsx';
import { 
  RotateCcw, RotateCw, Printer, FileDown, FileSpreadsheet, 
  Upload, Plus, Edit2, Trash2, Search, AlertCircle, X, Save,
  ArrowUpDown, ArrowUp, ArrowDown, CheckCircle, Info, StickyNote, AlertTriangle, Eye, Tag, Info as InfoIcon, BarChart, Package as PackageIcon, Warehouse as WarehouseIcon, Filter,
  Layers,
  ChevronRight,
  ListTree,
  Monitor,
  CirclePlus,
  PlusCircle,
  ChevronDown
} from 'lucide-react';

interface CategoryManagementProps {
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  subCategories: SubCategory[];
  setSubCategories: React.Dispatch<React.SetStateAction<SubCategory[]>>;
  equipmentTypes: EquipmentType[];
  setEquipmentTypes: React.Dispatch<React.SetStateAction<EquipmentType[]>>;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  equipments: Equipment[];
  setEquipments: React.Dispatch<React.SetStateAction<Equipment[]>>;
  computers: Computer[];
  setComputers: React.Dispatch<React.SetStateAction<Computer[]>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  warehouses: Warehouse[];
}

interface ImportSummary {
  success: number;
  failed: number;
  logContent: string;
}

const CategoryManagement: React.FC<CategoryManagementProps> = ({ 
  categories, setCategories, 
  subCategories, setSubCategories, 
  equipmentTypes, setEquipmentTypes, 
  products, setProducts,
  equipments, setEquipments,
  computers, setComputers,
  transactions, setTransactions,
  warehouses 
}) => {
  // Main Sub-tab State
  const [activeSubTab, setActiveSubTab] = useState<'groups' | 'subcategories' | 'equipmentTypes'>('groups');

  // History for Undo/Redo
  const [past, setPast] = useState<Category[][]>([]);
  const [future, setFuture] = useState<Category[][]>([]);

  // States for main categories
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  
  const [viewingCategory, setViewingCategory] = useState<Category | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  
  const isToDeleteRelated = useMemo(() => {
    if (!categoryToDelete) return false;
    return products.some(p => p.categoryId === categoryToDelete.id);
  }, [categoryToDelete, products]);

  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [bulkDeleteInfo, setBulkDeleteInfo] = useState<{ deletable: Category[], blocked: Category[] }>({ deletable: [], blocked: [] });
  
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formValue, setFormValue] = useState({ id: '', name: '', note: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof Category | 'productCount'; direction: 'asc' | 'desc' } | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States for sub-categories
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SubCategory | null>(null);
  const [subForm, setSubForm] = useState({ id: '', name: '', parentId: '', note: '' });

  // States for equipment types
  const [isEqTypeModalOpen, setIsEqTypeModalOpen] = useState(false);
  const [editingEqType, setEditingEqType] = useState<EquipmentType | null>(null);
  const [eqTypeForm, setEqTypeForm] = useState({ id: '', name: '', note: '', attributes: [] as string[] });
  const [selectedSubIdToAdd, setSelectedSubIdToAdd] = useState('');

  // Helper to save history
  const pushToHistory = (newCategories: Category[]) => {
    setPast(prev => [...prev, categories]);
    setFuture([]);
    setCategories(newCategories);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    setFuture(prev => [categories, ...prev]);
    setPast(newPast);
    setCategories(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    setPast(prev => [...prev, categories]);
    setFuture(newFuture);
    setCategories(next);
  };

  const handleSort = (key: keyof Category | 'productCount') => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedCategories = useMemo(() => {
    let items = [...categories].filter(c => {
      const matchesSearch = c.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (c.note || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchesSearch;
    });

    if (sortConfig !== null) {
      items.sort((a, b) => {
        let valA: any = '';
        let valB: any = '';

        if (sortConfig.key === 'productCount') {
          valA = products.filter(p => p.categoryId === a.id).length;
          valB = products.filter(p => p.categoryId === b.id).length;
        } else {
          valA = a[sortConfig.key as keyof Category] || '';
          valB = b[sortConfig.key as keyof Category] || '';
        }

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return items;
  }, [categories, searchTerm, sortConfig, products]);

  const filteredSubCategories = useMemo(() => {
    return subCategories.filter(s => 
      s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [subCategories, searchTerm]);

  const filteredEqTypes = useMemo(() => {
    return equipmentTypes.filter(e => 
      e.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [equipmentTypes, searchTerm]);

  const handleToggleSelectAll = () => {
    if (selectedIds.length === sortedCategories.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedCategories.map(c => c.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]);
  };

  const handleBulkDelete = () => {
    const selectedCats = categories.filter(c => selectedIds.includes(c.id));
    const blocked = selectedCats.filter(c => products.some(p => p.categoryId === c.id));
    const deletable = selectedCats.filter(c => !products.some(p => p.categoryId === c.id));
    
    setBulkDeleteInfo({ deletable, blocked });
    setIsBulkDeleteModalOpen(true);
  };

  const confirmBulkDelete = () => {
    const deletableIds = bulkDeleteInfo.deletable.map(c => c.id);
    if (deletableIds.length === 0) {
      setIsBulkDeleteModalOpen(false);
      return;
    }
    const newCategories = categories.filter(c => !deletableIds.includes(c.id));
    pushToHistory(newCategories);
    setSelectedIds(prev => prev.filter(id => !deletableIds.includes(id)));
    setIsBulkDeleteModalOpen(false);
  };

  const confirmDelete = () => {
    if (categoryToDelete) {
      const newCategories = categories.filter(c => c.id !== categoryToDelete.id);
      pushToHistory(newCategories);
      setSelectedIds(prev => prev.filter(sid => sid !== categoryToDelete.id));
      setIsDeleteModalOpen(false);
      setCategoryToDelete(null);
    }
  };

  const handleAddNew = () => {
    setEditingCategory(null);
    setFormValue({ id: '', name: '', note: '' });
    setIsModalOpen(true);
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormValue({ 
      id: category.id, 
      name: category.name, 
      note: category.note || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!formValue.id || !formValue.name) return;
    const isDuplicate = categories.some(c => 
      c.id.toLowerCase() === formValue.id.toLowerCase() && 
      (!editingCategory || editingCategory.id.toLowerCase() !== formValue.id.toLowerCase())
    );
    if (isDuplicate) {
      setIsAlertOpen(true);
      return;
    }
    let newCategories: Category[];
    if (!editingCategory) {
      newCategories = [...categories, { ...formValue, icon: '📦', color: 'indigo', createdAt: new Date().toISOString().split('T')[0] }];
    } else {
      // Nếu ID thay đổi, cập nhật các dữ liệu liên quan
      if (editingCategory.id !== formValue.id) {
        setSubCategories(prev => prev.map(s => s.parentId === editingCategory.id ? { ...s, parentId: formValue.id } : s));
        setProducts(prev => prev.map(p => p.categoryId === editingCategory.id ? { ...p, categoryId: formValue.id } : p));
        setEquipments(prev => prev.map(e => e.categoryId === editingCategory.id ? { ...e, categoryId: formValue.id } : e));
        setComputers(prev => prev.map(c => c.categoryId === editingCategory.id ? { ...c, categoryId: formValue.id } : c));
      }
      
      newCategories = categories.map(c => 
        c.id === editingCategory.id ? { ...c, ...formValue } : c
      );
    }
    pushToHistory(newCategories);
    setIsModalOpen(false);
  };

  const handleOpenAddSub = () => {
    setEditingSub(null);
    setSubForm({ id: `SUB_${Math.floor(Math.random()*900)+100}`, name: '', parentId: categories[0]?.id || '', note: '' });
    setIsSubModalOpen(true);
  };

  const handleEditSub = (sub: SubCategory) => {
    setEditingSub(sub);
    setSubForm(sub);
    setIsSubModalOpen(true);
  };

  const handleSaveSub = () => {
    if (!subForm.id || !subForm.name || !subForm.parentId) return;
    if (editingSub) {
      // Nếu ID thay đổi, cập nhật các sản phẩm liên quan
      if (editingSub.id !== subForm.id) {
        setProducts(prev => prev.map(p => p.categoryId === editingSub.id ? { ...p, categoryId: subForm.id } : p));
        setEquipments(prev => prev.map(e => e.categoryId === editingSub.id ? { ...e, categoryId: subForm.id } : e));
        setComputers(prev => prev.map(c => c.categoryId === editingSub.id ? { ...c, categoryId: subForm.id } : c));
      }
      setSubCategories(prev => prev.map(s => s.id === editingSub.id ? subForm : s));
    } else {
      setSubCategories(prev => [...prev, subForm]);
    }
    setIsSubModalOpen(false);
  };

  const handleOpenAddEqType = () => {
    setEditingEqType(null);
    setEqTypeForm({ id: `TYPE_${Math.floor(Math.random()*900)+100}`, name: '', note: '', attributes: [] });
    setSelectedSubIdToAdd('');
    setIsEqTypeModalOpen(true);
  };

  const handleEditEqType = (type: EquipmentType) => {
    setEditingEqType(type);
    setEqTypeForm({
      id: type.id,
      name: type.name,
      note: type.note,
      attributes: type.attributes || []
    });
    setSelectedSubIdToAdd('');
    setIsEqTypeModalOpen(true);
  };

  const handleAddSubAsAttribute = () => {
    if (!selectedSubIdToAdd) return;
    const sub = subCategories.find(s => s.id === selectedSubIdToAdd);
    if (sub && !eqTypeForm.attributes.includes(sub.name)) {
      setEqTypeForm(prev => ({
        ...prev,
        attributes: [...prev.attributes, sub.name]
      }));
    }
    setSelectedSubIdToAdd('');
  };

  const handleRemoveAttribute = (index: number) => {
    const newAttrs = [...eqTypeForm.attributes];
    newAttrs.splice(index, 1);
    setEqTypeForm(prev => ({ ...prev, attributes: newAttrs }));
  };

  const handleSaveEqType = () => {
    if (!eqTypeForm.id || !eqTypeForm.name) return;
    const finalType: EquipmentType = {
      ...eqTypeForm,
      attributes: eqTypeForm.attributes.filter(a => a.trim() !== '')
    };

    if (editingEqType) {
      // Nếu tên loại thiết bị thay đổi, cập nhật các thiết bị/máy tính liên quan
      if (editingEqType.name !== finalType.name) {
        setEquipments(prev => prev.map(e => e.type === editingEqType.name ? { ...e, type: finalType.name } : e));
        setComputers(prev => prev.map(c => c.pcType === editingEqType.name ? { ...c, pcType: finalType.name } : c));
      }
      setEquipmentTypes(prev => prev.map(t => t.id === editingEqType.id ? finalType : t));
    } else {
      setEquipmentTypes(prev => [...prev, finalType]);
    }
    setIsEqTypeModalOpen(false);
  };

  const handleExportExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(categories.map((c, i) => {
      const catProducts = products.filter(p => p.categoryId === c.id);
      const totalQty = catProducts.reduce((acc, p) => acc + p.quantity, 0);
      return {
        "STT": i + 1,
        "Mã nhóm danh mục": c.id,
        "Tên nhóm danh mục": c.name,
        "Số lượng còn": totalQty,
        "Ghi chú": c.note || ''
      };
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Categories");
    XLSX.writeFile(workbook, "DanhSachNhomDanhMuc.xlsx");
  };

  // Hàm tải file mẫu Excel mới thêm
  const handleDownloadSample = () => {
    const sampleData = [
      { "Mã nhóm danh mục": "CAT01", "Tên nhóm danh mục": "Thiết bị Công nghệ", "Ghi chú": "Mô tả nhóm..." },
      { "Mã nhóm danh mục": "CAT02", "Tên nhóm danh mục": "Linh kiện thay thế", "Ghi chú": "..." }
    ];
    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "MauImport");
    XLSX.writeFile(workbook, "MauImportNhomDanhMuc.xlsx");
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const bstr = event.target?.result;
      const workbook = XLSX.read(bstr, { type: 'binary' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet) as any[];
      let successCount = 0;
      let errorCount = 0;
      let logLines: string[] = [`LOG IMPORT - ${new Date().toLocaleString()}\n`];
      const newImported: Category[] = [];
      data.forEach((row, index) => {
        const id = row["Mã nhóm danh mục"] || row["id"];
        const name = row["Tên nhóm danh mục"] || row["name"];
        const note = row["Ghi chú"] || row["note"] || "";
        if (!id || !name) { errorCount++; logLines.push(`Dòng ${index + 2}: Lỗi - Thiếu thông tin mã hoặc tên.`); return; }
        const isDuplicate = categories.some(c => c.id.toLowerCase() === String(id).toLowerCase()) || newImported.some(c => c.id.toLowerCase() === String(id).toLowerCase());
        if (isDuplicate) { errorCount++; logLines.push(`Dòng ${index + 2}: Lỗi - Mã nhóm danh mục "${id}" đã tồn tại.`); }
        else { successCount++; newImported.push({ id: String(id), name: String(name), note: String(note), icon: '📦', color: 'indigo', createdAt: new Date().toISOString().split('T')[0] }); }
      });
      if (newImported.length > 0) pushToHistory([...categories, ...newImported]);
      const logContent = logLines.join('\n');
      setSummary({ success: successCount, failed: errorCount, logContent });
      setIsSummaryOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  const getSortIcon = (key: keyof Category | 'productCount') => {
    if (sortConfig?.key !== key) return <ArrowUpDown size={14} className="text-slate-300" />;
    return sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 flex flex-col h-full">
      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 no-print shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={undo} disabled={past.length === 0} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors disabled:opacity-30" title="Hoàn tác"><RotateCcw size={18} /></button>
          <button onClick={redo} disabled={future.length === 0} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors disabled:opacity-30" title="Làm lại"><RotateCw size={18} /></button>
          <div className="h-6 w-[1px] bg-slate-200 mx-1"></div>
          <button onClick={() => window.print()} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-100 rounded-lg text-slate-600 text-xs font-bold transition-colors" title="In PDF"><Printer size={16} /> <span className="hidden sm:inline">In PDF</span></button>
          <button onClick={handleDownloadSample} className="flex items-center gap-2 px-3 py-2 hover:bg-amber-50 rounded-lg text-amber-600 text-xs font-bold transition-colors" title="Tải mẫu Excel"><FileDown size={16} /> <span className="hidden sm:inline">Tải mẫu</span></button>
          <button onClick={handleExportExcel} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-100 rounded-lg text-slate-600 text-xs font-bold transition-colors" title="Export Excel"><FileSpreadsheet size={16} /> <span className="hidden sm:inline">Export</span></button>
          <label className="flex items-center gap-2 px-3 py-2 hover:bg-slate-100 rounded-lg text-slate-600 text-xs font-bold transition-colors cursor-pointer" title="Import Excel">
            <Upload size={16} /> <span className="hidden sm:inline">Import</span>
            <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx, .xls" onChange={handleImportExcel} />
          </label>
        </div>
        <div className="flex items-center gap-3">
          {activeSubTab === 'groups' && selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-bold transition-all border border-rose-200">
              <Trash2 size={16} /> Xóa ({selectedIds.length})
            </button>
          )}

          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Tìm kiếm..." className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none w-48 transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <button 
            onClick={
              activeSubTab === 'groups' ? handleAddNew : 
              activeSubTab === 'subcategories' ? handleOpenAddSub : 
              handleOpenAddEqType
            } 
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95"
          >
            <Plus size={18} /> Thêm mới
          </button>
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex items-center gap-1 bg-slate-200/50 p-1 rounded-2xl w-fit no-print">
        <button 
          onClick={() => setActiveSubTab('groups')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all ${activeSubTab === 'groups' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-white/50'}`}
        >
          <Layers size={16} /> NHÓM DANH MỤC
        </button>
        <button 
          onClick={() => setActiveSubTab('subcategories')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all ${activeSubTab === 'subcategories' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-white/50'}`}
        >
          <ListTree size={16} /> DANH MỤC CON
        </button>
        <button 
          onClick={() => setActiveSubTab('equipmentTypes')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all ${activeSubTab === 'equipmentTypes' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-white/50'}`}
        >
          <Monitor size={16} /> LOẠI THIẾT BỊ
        </button>
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSubTab === 'groups' ? (
          <div className="overflow-auto custom-scrollbar flex-1 w-full">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100 shadow-[0_1px_0_rgba(0,0,0,0.05)]">
                  <th className="px-6 py-4 w-12 no-print text-center bg-slate-50"><input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" checked={selectedIds.length === sortedCategories.length && sortedCategories.length > 0} onChange={handleToggleSelectAll} /></th>
                  <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest w-16 text-center bg-slate-50">STT</th>
                  <th onClick={() => handleSort('id')} className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-200 transition-colors bg-slate-50">Mã nhóm danh mục {getSortIcon('id')}</th>
                  <th onClick={() => handleSort('name')} className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-200 transition-colors bg-slate-50">Tên nhóm danh mục {getSortIcon('name')}</th>
                  <th onClick={() => handleSort('productCount')} className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-200 transition-colors bg-slate-50 text-center">Số hàng hóa {getSortIcon('productCount')}</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Ghi chú</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center w-40 no-print bg-slate-50">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {sortedCategories.length > 0 ? (
                  sortedCategories.map((cat, index) => {
                    const productCount = products.filter(p => p.categoryId === cat.id).length;
                    return (
                      <tr key={cat.id} className={`transition-colors group ${selectedIds.includes(cat.id) ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}`}>
                        <td className="px-6 py-4 no-print text-center"><input type="checkbox" className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" checked={selectedIds.includes(cat.id)} onChange={() => handleToggleSelect(cat.id)} /></td>
                        <td className="px-4 py-4 text-center text-xs text-slate-400 font-medium">{index + 1}</td>
                        <td className="px-6 py-4"><span className="text-sm font-mono font-bold text-indigo-600">{cat.id}</span></td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-sm">{cat.icon}</div>
                            <span className="text-sm font-medium text-slate-700">{cat.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">{productCount} sản phẩm</span>
                        </td>
                        <td className="px-6 py-4"><p className="text-xs text-slate-500 italic max-w-xs truncate" title={cat.note}>{cat.note || '---'}</p></td>
                        <td className="px-6 py-4 no-print">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => { setViewingCategory(cat); setIsDetailModalOpen(true); }} className="p-2 hover:bg-slate-100 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors border border-transparent hover:border-slate-200" title="Xem chi tiết"><Eye size={16} /></button>
                            <button onClick={() => handleEdit(cat)} className="p-2 hover:bg-blue-50 text-blue-500 hover:text-blue-700 rounded-lg transition-colors border border-transparent hover:border-blue-200" title="Sửa"><Edit2 size={16} /></button>
                            <button onClick={() => { setCategoryToDelete(cat); setIsDeleteModalOpen(true); }} className="p-2 hover:bg-rose-50 text-rose-500 hover:text-rose-700 rounded-lg transition-colors border border-transparent hover:border-rose-200" title="Xóa"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400 italic text-sm">Không tìm thấy nhóm danh mục nào</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : activeSubTab === 'subcategories' ? (
          /* Sub Categories List */
          <div className="overflow-auto custom-scrollbar flex-1 w-full">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100 shadow-[0_1px_0_rgba(0,0,0,0.05)]">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest w-16 text-center bg-slate-50">STT</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Mã danh mục con</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Tên danh mục con</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Thuộc nhóm danh mục</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Ghi chú</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center w-40 no-print bg-slate-50">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredSubCategories.length > 0 ? (
                  filteredSubCategories.map((sub, index) => (
                    <tr key={sub.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-4 text-center text-xs text-slate-400 font-medium">{index + 1}</td>
                      <td className="px-6 py-4"><span className="text-sm font-mono font-bold text-indigo-600">{sub.id}</span></td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-700">{sub.name}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold border border-indigo-100">
                          {categories.find(c => c.id === sub.parentId)?.name || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4"><p className="text-xs text-slate-500 italic truncate max-w-xs">{sub.note || '---'}</p></td>
                      <td className="px-6 py-4 no-print text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => handleEditSub(sub)} className="p-2 hover:bg-blue-50 text-blue-500 rounded-lg transition-colors"><Edit2 size={16} /></button>
                          <button onClick={() => setSubCategories(prev => prev.filter(s => s.id !== sub.id))} className="p-2 hover:bg-rose-50 text-rose-500 rounded-lg transition-colors"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic text-sm">Chưa có danh mục con nào được tạo</td></tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Equipment Types List */
          <div className="overflow-auto custom-scrollbar flex-1 w-full">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead className="sticky top-0 z-10">
                <tr className="bg-slate-50 border-b border-slate-100 shadow-[0_1px_0_rgba(0,0,0,0.05)]">
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest w-16 text-center bg-slate-50">STT</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Mã loại thiết bị</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Tên loại thiết bị</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 text-center">Thuộc tính mẫu</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50">Ghi chú</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center w-40 no-print bg-slate-50">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredEqTypes.length > 0 ? (
                  filteredEqTypes.map((type, index) => (
                    <tr key={type.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-4 text-center text-xs text-slate-400 font-medium">{index + 1}</td>
                      <td className="px-6 py-4"><span className="text-sm font-mono font-bold text-indigo-600">{type.id}</span></td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-700">{type.name}</td>
                      <td className="px-6 py-4 text-center">
                         <div className="flex flex-wrap justify-center gap-1">
                            {type.attributes?.length ? type.attributes.map((a, i) => (
                              <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-bold uppercase">{a}</span>
                            )) : <span className="text-[10px] text-slate-300 italic">Chưa định nghĩa</span>}
                         </div>
                      </td>
                      <td className="px-6 py-4"><p className="text-xs text-slate-500 italic truncate max-w-xs">{type.note || '---'}</p></td>
                      <td className="px-6 py-4 no-print text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => handleEditEqType(type)} className="p-2 hover:bg-blue-50 text-blue-500 rounded-lg transition-colors"><Edit2 size={16} /></button>
                          <button onClick={() => setEquipmentTypes(prev => prev.filter(t => t.id !== type.id))} className="p-2 hover:bg-rose-50 text-rose-500 rounded-lg transition-colors"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic text-sm">Chưa có loại thiết bị nào được tạo</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Main Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-8 duration-300">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-50/30">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg"><Save size={18} /></div>
                {editingCategory ? 'Chỉnh sửa nhóm danh mục' : 'Thêm nhóm danh mục mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Mã nhóm danh mục</label>
                <input type="text" value={formValue.id} onChange={(e) => setFormValue({ ...formValue, id: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Ví dụ: CAT_ELECTRONIC" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tên nhóm danh mục</label>
                <input type="text" value={formValue.name} onChange={(e) => setFormValue({ ...formValue, name: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Ví dụ: Thiết bị điện tử" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Ghi chú</label>
                <textarea rows={3} value={formValue.note} onChange={(e) => setFormValue({ ...formValue, note: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none" placeholder="..." />
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-all">Hủy</button>
              <button onClick={handleSave} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg transition-all">Lưu dữ liệu</button>
            </div>
          </div>
        </div>
      )}

      {/* Sub Category Modal */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-50/30">
                 <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <ListTree className="text-indigo-600" size={20} />
                    {editingSub ? 'Chỉnh sửa danh mục con' : 'Thêm danh mục con mới'}
                 </h3>
                 <button onClick={() => setIsSubModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-4">
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Mã danh mục con</label>
                    <input type="text" value={subForm.id} onChange={(e) => setSubForm({...subForm, id: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tên danh mục con *</label>
                    <input type="text" value={subForm.name} onChange={(e) => setSubForm({...subForm, name: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Thuộc nhóm danh mục *</label>
                    <select value={subForm.parentId} onChange={(e) => setSubForm({...subForm, parentId: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer">
                       {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Ghi chú</label>
                    <textarea rows={2} value={subForm.note} onChange={(e) => setSubForm({...subForm, note: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none" />
                 </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                 <button onClick={() => setIsSubModalOpen(false)} className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600">Hủy bỏ</button>
                 <button onClick={handleSaveSub} className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg">Xác nhận</button>
              </div>
           </div>
        </div>
      )}

      {/* Equipment Type Modal */}
      {isEqTypeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
           <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 my-8">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-50/30 sticky top-0 bg-white/80 backdrop-blur-md z-10">
                 <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Monitor className="text-indigo-600" size={20} />
                    {editingEqType ? 'Chỉnh sửa loại thiết bị' : 'Thêm loại thiết bị mới'}
                 </h3>
                 <button onClick={() => setIsEqTypeModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
              </div>
              <div className="p-8 space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Mã loại thiết bị</label>
                        <input type="text" value={eqTypeForm.id} onChange={(e) => setEqTypeForm({...eqTypeForm, id: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tên loại thiết bị *</label>
                        <input type="text" value={eqTypeForm.name} onChange={(e) => setEqTypeForm({...eqTypeForm, name: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Ghi chú</label>
                    <textarea rows={2} value={eqTypeForm.note} onChange={(e) => setEqTypeForm({...eqTypeForm, note: e.target.value})} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none" />
                 </div>

                 {/* THUỘC TÍNH MẪU (CHỌN TỪ DANH MỤC CON) */}
                 <div className="pt-6 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-4">
                       <div>
                          <h4 className="text-sm font-bold text-slate-800">Danh sách thuộc tính (Trường dữ liệu mẫu)</h4>
                          <p className="text-[10px] text-slate-400 font-medium uppercase tracking-tight">Chọn danh mục con để thêm thuộc tính nhanh</p>
                       </div>
                    </div>

                    <div className="flex items-center gap-3 mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                       <div className="flex-1 relative">
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Chọn danh mục con *</label>
                          <div className="relative">
                            <select 
                              value={selectedSubIdToAdd}
                              onChange={(e) => setSelectedSubIdToAdd(e.target.value)}
                              className="w-full pl-4 pr-10 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold appearance-none cursor-pointer outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                            >
                               <option value="">-- Chọn từ danh mục con --</option>
                               {subCategories.map(sub => (
                                 <option key={sub.id} value={sub.id}>
                                   {categories.find(c => c.id === sub.parentId)?.name} / {sub.name}
                                 </option>
                               ))}
                            </select>
                            <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          </div>
                       </div>
                       <div className="pt-5">
                          <button 
                            type="button"
                            onClick={handleAddSubAsAttribute}
                            disabled={!selectedSubIdToAdd}
                            className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-lg shadow-indigo-100 transition-all active:scale-95 whitespace-nowrap"
                          >
                             <PlusCircle size={16} /> THÊM DANH MỤC CON
                          </button>
                       </div>
                    </div>

                    <div className="space-y-2">
                       {eqTypeForm.attributes.map((attr, idx) => (
                         <div key={idx} className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-slate-200 shadow-sm animate-in slide-in-from-left-2 duration-200 group hover:border-indigo-300 transition-colors">
                            <div className="flex items-center gap-4">
                               <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">{idx + 1}</div>
                               <span className="text-sm font-bold text-slate-700">{attr}</span>
                            </div>
                            <button 
                              onClick={() => handleRemoveAttribute(idx)}
                              className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                              title="Xóa thuộc tính"
                            >
                              <Trash2 size={18} />
                            </button>
                         </div>
                       ))}
                       {eqTypeForm.attributes.length === 0 && (
                         <div className="flex flex-col items-center justify-center py-10 bg-slate-50/50 border border-dashed border-slate-200 rounded-3xl opacity-50">
                            <Tag size={32} className="text-slate-300 mb-2" />
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Vui lòng chọn "Danh mục con" phía trên để định nghĩa các thuộc tính mẫu cho loại thiết bị này</p>
                         </div>
                       )}
                    </div>
                 </div>
              </div>
              <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-3 sticky bottom-0">
                 <button onClick={() => setIsEqTypeModalOpen(false)} className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-all">Hủy bỏ</button>
                 <button onClick={handleSaveEqType} className="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-black shadow-xl shadow-indigo-100 active:scale-95 transition-all flex items-center justify-center gap-2">
                   <Save size={18}/> XÁC NHẬN LƯU
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Delete and Summary Modals */}
      {isDeleteModalOpen && categoryToDelete && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${isToDeleteRelated ? 'bg-amber-100 text-amber-500' : 'bg-rose-100 text-rose-500'}`}>
                {isToDeleteRelated ? <AlertTriangle size={40} /> : <Trash2 size={40} />}
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">{isToDeleteRelated ? 'Không thể xóa' : 'Xác nhận xóa'}</h3>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                {isToDeleteRelated ? (
                  <>Nhóm danh mục <span className="font-bold text-slate-800">"{categoryToDelete.name}"</span> đang được sử dụng. Vui lòng chuyển sản phẩm liên quan trước khi thực hiện xóa.</>
                ) : (
                  <>Bạn có chắc chắn muốn xóa nhóm danh mục <span className="font-bold text-slate-800">"{categoryToDelete.name}"</span>? Thao tác này không thể hoàn tác.</>
                )}
              </p>
              <div className="flex flex-col gap-3">
                <button onClick={isToDeleteRelated ? () => setIsDeleteModalOpen(false) : confirmDelete} className={`w-full py-3 rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${isToDeleteRelated ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-100'}`}>
                  {isToDeleteRelated ? 'Đã hiểu' : <><Trash2 size={16} /> Xác nhận xóa</>}
                </button>
                {!isToDeleteRelated && <button onClick={() => setIsDeleteModalOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Hủy</button>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TÓM TẮT KẾT QUẢ IMPORT */}
      {isSummaryOpen && summary && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${summary.failed === 0 ? 'bg-emerald-100 text-emerald-500' : 'bg-amber-100 text-amber-500'}`}>
              <CheckCircle size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Kết quả nhập dữ liệu</h3>
            <div className="space-y-2 mb-6">
              <p className="text-sm font-medium text-emerald-600">Thành công: <span className="font-black">{summary.success}</span></p>
              <p className="text-sm font-medium text-rose-500">Thất bại/Bỏ qua: <span className="font-black">{summary.failed}</span></p>
            </div>
            <button 
              onClick={() => setIsSummaryOpen(false)} 
              className="w-full py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
            >
              Đóng thông báo
            </button>
          </div>
        </div>
      )}

      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${bulkDeleteInfo.blocked.length > 0 ? 'bg-amber-100 text-amber-500' : 'bg-rose-100 text-rose-500'}`}>
                {bulkDeleteInfo.blocked.length > 0 ? <AlertTriangle size={40} /> : <Trash2 size={40} />}
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Xác nhận xóa hàng loạt</h3>
              <div className="text-sm text-slate-500 mb-8 space-y-4">
                <p>Bạn đã chọn <span className="font-bold text-slate-800">{selectedIds.length}</span> nhóm danh mục.</p>
                {bulkDeleteInfo.blocked.length > 0 && (
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-left">
                    <p className="text-xs font-bold text-amber-700 mb-2 flex items-center gap-2"><AlertTriangle size={14} /> {bulkDeleteInfo.blocked.length} nhóm danh mục bị chặn (có hàng hóa liên quan):</p>
                    <div className="max-h-24 overflow-y-auto custom-scrollbar text-[10px] text-amber-600 font-medium space-y-1">
                      {bulkDeleteInfo.blocked.map(c => <div key={c.id} className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-amber-400 rounded-full"></span><span>{c.name} ({c.id})</span></div>)}
                    </div>
                  </div>
                )}
                <p className="leading-relaxed">Sẵn sàng xóa <span className="font-bold text-rose-600">{bulkDeleteInfo.deletable.length}</span> nhóm danh mục hợp lệ.</p>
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
    </div>
  );
};

export default CategoryManagement;
