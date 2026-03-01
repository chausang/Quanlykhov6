import React, { useState, useRef, useMemo } from 'react';
import { Supplier, Transaction, TransactionType, Warehouse } from '../types';
import * as XLSX from 'xlsx';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  Search, 
  FileDown, 
  Upload, 
  FileSpreadsheet, 
  RotateCcw, 
  RotateCw, 
  Printer, 
  X, 
  Save,
  AlertCircle,
  CheckCircle2,
  Info,
  Clock,
  History,
  TrendingUp,
  Truck,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trash
} from 'lucide-react';

interface SupplierManagementProps {
  suppliers: Supplier[];
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  warehouses: Warehouse[];
}

const SupplierManagement: React.FC<SupplierManagementProps> = ({ suppliers, setSuppliers, transactions, setTransactions, warehouses }) => {
  const [past, setPast] = useState<Supplier[][]>([]);
  const [future, setFuture] = useState<Supplier[][]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isDuplicateAlertOpen, setIsDuplicateAlertOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  
  // New states for selection and sorting
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Supplier; direction: 'asc' | 'desc' } | null>(null);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [bulkDeleteInfo, setBulkDeleteInfo] = useState<{ deletable: Supplier[], blocked: Supplier[] }>({ deletable: [], blocked: [] });

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    phone: '',
    email: '',
    address: '',
    taxCode: '',
    note: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const pushToHistory = (newSuppliers: Supplier[]) => {
    setPast(prev => [...prev, suppliers]);
    setFuture([]);
    setSuppliers(newSuppliers);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setFuture(prev => [suppliers, ...prev]);
    setPast(past.slice(0, -1));
    setSuppliers(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setPast(prev => [...prev, suppliers]);
    setFuture(future.slice(1));
    setSuppliers(next);
  };

  const handleSort = (key: keyof Supplier) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedAndFilteredSuppliers = useMemo(() => {
    let result = suppliers.filter(s => 
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone.includes(searchTerm) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (sortConfig) {
      result.sort((a, b) => {
        const valA = a[sortConfig.key] || '';
        const valB = b[sortConfig.key] || '';
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [suppliers, searchTerm, sortConfig]);

  const handleToggleSelectAll = () => {
    if (selectedIds.length === sortedAndFilteredSuppliers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedAndFilteredSuppliers.map(s => s.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = () => {
    const selectedSuppliers = suppliers.filter(s => selectedIds.includes(s.id));
    const blocked = selectedSuppliers.filter(s => transactions.some(t => t.supplierId === s.id));
    const deletable = selectedSuppliers.filter(s => !transactions.some(t => t.supplierId === s.id));
    
    setBulkDeleteInfo({ deletable, blocked });
    setIsBulkDeleteModalOpen(true);
  };

  const confirmBulkDelete = () => {
    const deletableIds = bulkDeleteInfo.deletable.map(s => s.id);
    const newSuppliers = suppliers.filter(s => !deletableIds.includes(s.id));
    pushToHistory(newSuppliers);
    setSelectedIds(prev => prev.filter(id => !deletableIds.includes(id)));
    setIsBulkDeleteModalOpen(false);
  };

  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setFormData({ id: `NCC${Math.floor(Math.random() * 900) + 100}`, name: '', phone: '', email: '', address: '', taxCode: '', note: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s: Supplier) => {
    setEditingSupplier(s);
    setFormData({ ...s, note: s.note || '' });
    setIsModalOpen(true);
  };

  const handleViewDetails = (s: Supplier) => {
    setViewingSupplier(s);
    setIsDetailModalOpen(true);
  };

  const handleDelete = (s: Supplier) => {
    setSupplierToDelete(s);
    const hasTransactions = transactions.some(t => t.supplierId === s.id);
    if (hasTransactions) {
      setIsDeleteAlertOpen(true);
    } else {
      setIsConfirmDeleteOpen(true);
    }
  };

  const confirmDelete = () => {
    if (supplierToDelete) {
      pushToHistory(suppliers.filter(s => s.id !== supplierToDelete.id));
      setSelectedIds(prev => prev.filter(sid => sid !== supplierToDelete.id));
      setIsConfirmDeleteOpen(false);
      setSupplierToDelete(null);
    }
  };

  const handleSave = () => {
    if (!formData.name || !formData.id) {
      alert("Vui lòng nhập Mã và Tên nhà cung cấp");
      return;
    }

    // Check duplicate ID
    const isDuplicate = suppliers.some(s => s.id === formData.id && (editingSupplier ? s.id !== editingSupplier.id : true));
    if (isDuplicate) {
      setIsDuplicateAlertOpen(true);
      return;
    }

    let newSuppliers;
    if (editingSupplier) {
      // Cascade ID change to transactions
      if (editingSupplier.id !== formData.id) {
        setTransactions(prev => prev.map(t => t.supplierId === editingSupplier.id ? { ...t, supplierId: formData.id } : t));
      }
      newSuppliers = suppliers.map(s => s.id === editingSupplier.id ? { ...s, ...formData } : s);
    } else {
      newSuppliers = [...suppliers, { ...formData, createdAt: new Date().toLocaleDateString('vi-VN') }];
    }

    pushToHistory(newSuppliers);
    setIsModalOpen(false);
  };

  const supplierStats = useMemo(() => {
    if (!viewingSupplier) return null;
    const sImports = transactions.filter(t => t.supplierId === viewingSupplier.id && t.type === TransactionType.IMPORT);
    const firstTransaction = sImports.length > 0 ? sImports.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0].date : null;
    const lastTransaction = sImports.length > 0 ? sImports.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0].date : null;
    const recentHistory = sImports.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10);

    return {
      totalReceipts: sImports.length,
      firstDate: firstTransaction ? new Date(firstTransaction).toLocaleDateString('vi-VN') : 'N/A',
      lastDate: lastTransaction ? new Date(lastTransaction).toLocaleDateString('vi-VN') : 'N/A',
      history: recentHistory
    };
  }, [viewingSupplier, transactions]);

  const handleExportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(suppliers.map((s, i) => ({
      "STT": i + 1,
      "Mã NCC": s.id,
      "Tên Nhà Cung Cấp": s.name,
      "SĐT": s.phone,
      "Email": s.email,
      "Địa chỉ": s.address,
      "Mã số thuế": s.taxCode,
      "Ngày tạo": s.createdAt || ''
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "NhaCungCap");
    XLSX.writeFile(wb, "DanhSachNhaCungCap.xlsx");
  };

  const handleExportSupplierDetail = () => {
    if (!viewingSupplier || !supplierStats) return;
    const summaryData = [
      ["BÁO CÁO CHI TIẾT NHÀ CUNG CẤP - " + viewingSupplier.name],
      ["Mã nhà cung cấp:", viewingSupplier.id],
      ["Tên nhà cung cấp:", viewingSupplier.name],
      ["SĐT:", viewingSupplier.phone],
      ["Email:", viewingSupplier.email],
      ["Địa chỉ:", viewingSupplier.address],
      ["Mã số thuế:", viewingSupplier.taxCode],
      [""],
      ["THỐNG KÊ GIAO DỊCH"],
      ["Tổng số phiếu nhập:", supplierStats.totalReceipts],
      ["Giao dịch đầu tiên:", supplierStats.firstDate],
      ["Giao dịch gần nhất:", supplierStats.lastDate],
      [""],
      ["LỊCH SỬ NHẬP HÀNG CHI TIẾT (10 LẦN GẦN NHẤT)"]
    ];
    const historyHeader = ["Mã Phiếu", "Ngày Nhập", "Kho Nhập", "Ghi Chú"];
    const historyRows = supplierStats.history.map(h => [
      h.note.split(':')[0] || 'N/A',
      new Date(h.date).toLocaleDateString('vi-VN'),
      warehouses.find(w => w.id === h.warehouseId)?.name || 'N/A',
      h.note.includes(':') ? h.note.split(':')[1].trim() : h.note
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([...summaryData, historyHeader, ...historyRows]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "ChiTietNCC");
    XLSX.writeFile(workbook, `BaoCao_NCC_${viewingSupplier.id}.xlsx`);
  };

  const handleDownloadSample = () => {
    const data = [{ "Mã NCC": "NCC001", "Tên Nhà Cung Cấp": "Công ty ABC", "SĐT": "0901234567", "Email": "info@abc.com", "Địa chỉ": "Hà Nội", "Mã số thuế": "0123456789" }];
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sample");
    XLSX.writeFile(wb, "MauNhaCungCap.xlsx");
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(ws) as any[];
      const newItems: Supplier[] = data.map(row => ({
        id: String(row["Mã NCC"] || row["id"] || `NCC${Math.random().toString(36).substr(2, 5).toUpperCase()}`),
        name: String(row["Tên Nhà Cung Cấp"] || row["name"] || ""),
        phone: String(row["SĐT"] || row["phone"] || ""),
        email: String(row["Email"] || row["email"] || ""),
        address: String(row["Địa chỉ"] || row["address"] || ""),
        taxCode: String(row["Mã số thuế"] || row["taxCode"] || ""),
        createdAt: new Date().toLocaleDateString('vi-VN')
      })).filter(s => s.name);
      
      if (newItems.length > 0) {
        pushToHistory([...suppliers, ...newItems]);
      }
    };
    reader.readAsBinaryString(file);
  };

  const getSortIcon = (key: keyof Supplier) => {
    if (sortConfig?.key !== key) return <ArrowUpDown size={14} className="text-slate-300" />;
    return sortConfig.direction === 'asc' ? <ArrowUp size={14} className="text-indigo-600" /> : <ArrowDown size={14} className="text-indigo-600" />;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Quản lý nhà cung cấp</h2>
        <div className="flex flex-wrap items-center gap-2">
           {/* Undo/Redo */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-sm mr-2">
            <button onClick={undo} disabled={past.length === 0} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 transition-all"><RotateCcw size={16} /></button>
            <button onClick={redo} disabled={future.length === 0} className="p-1.5 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 transition-all"><RotateCw size={16} /></button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Tìm kiếm nhà cung cấp..." 
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <button onClick={handleDownloadSample} className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition-all">
            <FileDown size={18} /> Tải mẫu Excel
          </button>
          
          <label className="flex items-center gap-2 px-3 py-2 bg-[#4ade80] hover:bg-[#22c55e] text-white rounded-lg text-sm font-medium cursor-pointer transition-all">
            <Upload size={18} /> Nhập Excel/CSV
            <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx, .xls, .csv" onChange={handleImportExcel} />
          </label>
          
          <button onClick={handleExportExcel} className="flex items-center gap-2 px-3 py-2 bg-[#f59e0b] hover:bg-[#d97706] text-white rounded-lg text-sm font-medium transition-all">
            <FileSpreadsheet size={18} /> Xuất File
          </button>

          {selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-sm font-bold shadow-sm transition-all animate-in zoom-in-95 duration-200">
              <Trash size={18} /> Xóa đã chọn ({selectedIds.length})
            </button>
          )}
          
          <button onClick={handleOpenAdd} className="flex items-center gap-2 px-4 py-2 bg-[#6366f1] hover:bg-[#4f46e5] text-white rounded-lg text-sm font-bold shadow-sm transition-all active:scale-95">
            <Plus size={18} /> Thêm nhà cung cấp
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 w-10 text-center">
                  <input 
                    type="checkbox" 
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={selectedIds.length === sortedAndFilteredSuppliers.length && sortedAndFilteredSuppliers.length > 0}
                    onChange={handleToggleSelectAll}
                  />
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center w-12">STT</th>
                <th 
                  className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors"
                  onClick={() => handleSort('id')}
                >
                  <div className="flex items-center gap-1">Mã NCC {getSortIcon('id')}</div>
                </th>
                <th 
                  className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center gap-1">Tên nhà cung cấp {getSortIcon('name')}</div>
                </th>
                <th 
                  className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors"
                  onClick={() => handleSort('phone')}
                >
                  <div className="flex items-center gap-1">SĐT {getSortIcon('phone')}</div>
                </th>
                <th 
                  className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors"
                  onClick={() => handleSort('email')}
                >
                  <div className="flex items-center gap-1">Email {getSortIcon('email')}</div>
                </th>
                <th 
                  className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors"
                  onClick={() => handleSort('address')}
                >
                  <div className="flex items-center gap-1">Địa chỉ {getSortIcon('address')}</div>
                </th>
                <th 
                  className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors"
                  onClick={() => handleSort('taxCode')}
                >
                  <div className="flex items-center gap-1">Mã số thuế {getSortIcon('taxCode')}</div>
                </th>
                <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedAndFilteredSuppliers.length > 0 ? sortedAndFilteredSuppliers.map((s, idx) => (
                <tr key={s.id} className={`hover:bg-slate-50 transition-colors group ${selectedIds.includes(s.id) ? 'bg-indigo-50/50' : ''}`}>
                  <td className="px-4 py-4 text-center">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      checked={selectedIds.includes(s.id)}
                      onChange={() => handleToggleSelect(s.id)}
                    />
                  </td>
                  <td className="px-4 py-4 text-center text-xs text-slate-500 font-medium">{idx + 1}</td>
                  <td className="px-4 py-4"><span className="text-xs font-mono font-bold text-indigo-600">{s.id}</span></td>
                  <td className="px-4 py-4"><span className="text-sm font-bold text-slate-700">{s.name}</span></td>
                  <td className="px-4 py-4 text-sm text-slate-600">{s.phone}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">{s.email}</td>
                  <td className="px-4 py-4 text-sm text-slate-600 max-w-xs truncate">{s.address}</td>
                  <td className="px-4 py-4 text-sm text-slate-600">{s.taxCode}</td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-center gap-2">
                      <button onClick={() => handleViewDetails(s)} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Chi tiết"><Eye size={16} /></button>
                      <button onClick={() => handleOpenEdit(s)} className="p-1.5 bg-slate-50 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition-all border border-slate-100" title="Sửa"><Edit2 size={16} /></button>
                      <button onClick={() => handleDelete(s)} className="p-1.5 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-all border border-slate-100" title="Xóa"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={9} className="px-6 py-12 text-center text-slate-400 italic">Không tìm thấy nhà cung cấp nào</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CRUD Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-lg">{editingSupplier ? 'Chỉnh sửa nhà cung cấp' : 'Thêm nhà cung cấp mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Mã NCC *</label>
                <input type="text" value={formData.id} onChange={e => setFormData({ ...formData, id: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="NCC001" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Tên nhà cung cấp *</label>
                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Tên công ty..." />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Số điện thoại</label>
                <input type="text" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="090..." />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email</label>
                <input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="email@..." />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Địa chỉ</label>
                <input type="text" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="Số nhà, đường, quận..." />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Mã số thuế</label>
                <input type="text" value={formData.taxCode} onChange={e => setFormData({ ...formData, taxCode: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="0123..." />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Ghi chú</label>
                <textarea value={formData.note} onChange={e => setFormData({ ...formData, note: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none" rows={2} placeholder="Thông tin thêm..." />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-bold hover:bg-slate-100 transition-all">Hủy</button>
              <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95">
                <Save size={18} /> {editingSupplier ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {isDetailModalOpen && viewingSupplier && supplierStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-xl w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Truck className="text-slate-800" size={24} />
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  Chi tiết nhà cung cấp - <span className="px-3 py-1 bg-indigo-500 text-white rounded-lg text-sm font-bold shadow-sm">{viewingSupplier.name}</span>
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-sm font-bold transition-all shadow-sm">
                  <Printer size={18} /> In
                </button>
                <button onClick={() => setIsDetailModalOpen(false)} className="p-1 bg-rose-500 hover:bg-rose-600 text-white rounded transition-colors">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar">
              {/* Thông tin NCC */}
              <div>
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest mb-4">
                  <Info size={14} /> THÔNG TIN NHÀ CUNG CẤP
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">MÃ NHÀ CUNG CẤP</div><div className="px-4 py-3 text-sm font-medium text-slate-700 text-right">{viewingSupplier.id}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">TÊN NHÀ CUNG CẤP</div><div className="px-4 py-3 text-sm font-bold text-slate-800 text-right">{viewingSupplier.name}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">SỐ ĐIỆN THOẠI</div><div className="px-4 py-3 text-sm font-medium text-slate-700 text-right">{viewingSupplier.phone}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">EMAIL</div><div className="px-4 py-3 text-sm font-medium text-slate-700 text-right">{viewingSupplier.email}</div></div>
                  <div className="grid grid-cols-2 bg-white md:col-span-1"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">ĐỊA CHỈ</div><div className="px-4 py-3 text-sm font-medium text-slate-700 text-right">{viewingSupplier.address}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">MÃ SỐ THUẾ</div><div className="px-4 py-3 text-sm font-medium text-slate-700 text-right">{viewingSupplier.taxCode}</div></div>
                </div>
              </div>

              {/* Thống kê giao dịch */}
              <div>
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest mb-4">
                  <TrendingUp size={14} /> THỐNG KÊ GIAO DỊCH
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">TỔNG SỐ PHIẾU NHẬP</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{supplierStats.totalReceipts} phiếu</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">NGÀY GIAO DỊCH ĐẦU TIÊN</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{supplierStats.firstDate}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase border-r border-slate-100">GIAO DỊCH GẦN NHẤT</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{supplierStats.lastDate}</div></div>
                </div>
              </div>

              {/* Lịch sử nhập hàng */}
              <div>
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest mb-4">
                  <History size={14} /> LỊCH SỬ NHẬP HÀNG (10 LẦN GẦN NHẤT)
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase">
                      <tr>
                        <th className="px-4 py-3">SỐ PHIẾU</th>
                        <th className="px-4 py-3">NGÀY NHẬP</th>
                        <th className="px-4 py-3">KHO NHẬP</th>
                        <th className="px-4 py-3">GHI CHÚ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {supplierStats.history.length > 0 ? supplierStats.history.map((h, i) => {
                        const wh = warehouses.find(w => w.id === h.warehouseId);
                        return (
                          <tr key={h.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 font-mono font-bold text-indigo-600">{h.note.split(':')[0] || 'undefined'}</td>
                            <td className="px-4 py-3">{new Date(h.date).toLocaleDateString('vi-VN')}</td>
                            <td className="px-4 py-3 font-bold text-slate-700">{wh?.name || 'undefined'}</td>
                            <td className="px-4 py-3 text-slate-400 italic text-[10px]">{h.note.includes(':') ? h.note.split(':')[1].trim() : '-'}</td>
                          </tr>
                        );
                      }) : (
                        <tr><td colSpan={4} className="p-8 text-center text-slate-400 italic">Chưa có giao dịch nhập hàng nào</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            
            <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between no-print">
               <button onClick={handleExportSupplierDetail} className="flex items-center gap-2 px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-bold transition-all shadow-sm">
                 <FileSpreadsheet size={18} /> Xuất Excel báo cáo
               </button>
               <button onClick={() => setIsDetailModalOpen(false)} className="px-8 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm transition-all">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate ID Alert */}
      {isDuplicateAlertOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Lỗi: Trùng mã nhà cung cấp</h3>
            <p className="text-sm text-slate-500 mb-6">
              Mã nhà cung cấp <span className="font-mono font-bold text-rose-600">"{formData.id}"</span> đã tồn tại trong hệ thống. Vui lòng chọn mã khác.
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

      {/* Delete Alarm Alert (Single Item) */}
      {isDeleteAlertOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-amber-100 text-amber-500">
              <AlertTriangle size={40} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-3">Không thể xóa</h3>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">
              Nhà cung cấp <span className="font-bold text-slate-800">"{supplierToDelete?.name}"</span> đang có dữ liệu giao dịch liên quan trong hệ thống. Vui lòng kiểm tra lại.
            </p>
            <button onClick={() => setIsDeleteAlertOpen(false)} className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">Đã hiểu</button>
          </div>
        </div>
      )}

      {/* Bulk Delete Warning Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${bulkDeleteInfo.blocked.length > 0 ? 'bg-amber-100 text-amber-500' : 'bg-rose-100 text-rose-500'}`}>
                {/* Fix: Changed size(40) to size={40} */}
                {bulkDeleteInfo.blocked.length > 0 ? <AlertTriangle size={40} /> : <Trash size={40} />}
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Xác nhận xóa hàng loạt</h3>
              <div className="text-sm text-slate-500 mb-8 space-y-4">
                <p>Bạn đã chọn <span className="font-bold text-slate-800">{selectedIds.length}</span> nhà cung cấp.</p>
                
                {bulkDeleteInfo.blocked.length > 0 && (
                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-left">
                    <p className="text-xs font-bold text-amber-700 mb-2 flex items-center gap-2"><AlertCircle size={14} /> {bulkDeleteInfo.blocked.length} nhà cung cấp bị chặn (đang có giao dịch):</p>
                    <div className="max-h-24 overflow-y-auto custom-scrollbar text-[10px] text-amber-600 font-medium space-y-1">
                      {bulkDeleteInfo.blocked.map(s => <div key={s.id} className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-amber-400 rounded-full"></span><span>{s.name} ({s.id})</span></div>)}
                    </div>
                  </div>
                )}
                
                {bulkDeleteInfo.deletable.length > 0 ? (
                  <p className="leading-relaxed">Sẵn sàng xóa <span className="font-bold text-rose-600">{bulkDeleteInfo.deletable.length}</span> nhà cung cấp hợp lệ.</p>
                ) : (
                  <p className="text-rose-500 font-bold">Không có nhà cung cấp nào có thể xóa trong danh sách đã chọn.</p>
                )}
              </div>

              <div className="flex flex-col gap-3">
                {bulkDeleteInfo.deletable.length > 0 && (
                  <button onClick={confirmBulkDelete} className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-100 transition-all active:scale-95 flex items-center justify-center gap-2">
                    <Trash2 size={16} /> Xác nhận xóa
                  </button>
                )}
                <button onClick={() => setIsBulkDeleteModalOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Quay lại</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal (Single) */}
      {isConfirmDeleteOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-rose-100 text-rose-50">
                <Trash2 size={40} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Xác nhận xóa</h3>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                Bạn có chắc chắn muốn xóa nhà cung cấp <span className="font-bold text-slate-800">"{supplierToDelete?.name}"</span>? Thao tác này không thể hoàn tác.
              </p>
              <div className="flex flex-col gap-3">
                <button onClick={confirmDelete} className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-100 transition-all active:scale-95 flex items-center justify-center gap-2">
                  <Trash2 size={16} /> Đồng ý xóa
                </button>
                <button onClick={() => setIsConfirmDeleteOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Quay lại</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierManagement;