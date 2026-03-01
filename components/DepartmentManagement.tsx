
import React, { useState, useMemo, useRef } from 'react';
import { Department, Product } from '../types';
import * as XLSX from 'xlsx';
import { 
  RotateCcw, 
  RotateCw, 
  Printer, 
  FileSpreadsheet, 
  FileDown, 
  Upload, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X, 
  Save, 
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  CirclePlus,
  Trash,
  AlertCircle,
  FileUp,
  CheckCircle2,
  ClipboardList,
  FileText
} from 'lucide-react';

interface DepartmentManagementProps {
  departments: Department[];
  setDepartments: React.Dispatch<React.SetStateAction<Department[]>>;
  products: Product[];
}

const DepartmentManagement: React.FC<DepartmentManagementProps> = ({ departments, setDepartments, products }) => {
  const [past, setPast] = useState<Department[][]>([]);
  const [future, setFuture] = useState<Department[][]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Department; direction: 'asc' | 'desc' } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDuplicateAlertOpen, setIsDuplicateAlertOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState({ id: '', name: '', note: '' });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
  const [deptToDelete, setDeptToDelete] = useState<Department | null>(null);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [bulkDeleteInfo, setBulkDeleteInfo] = useState<{ deletable: Department[], blocked: Department[] }>({ deletable: [], blocked: [] });

  // States cho Import Excel
  const [isImportSummaryOpen, setIsImportSummaryOpen] = useState(false);
  const [importSummary, setImportSummary] = useState({ success: 0, skipped: 0, log: [] as string[] });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pushToHistory = (newDepts: Department[]) => {
    setPast(prev => [...prev, departments]);
    setFuture([]);
    setDepartments(newDepts);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setFuture(prev => [departments, ...prev]);
    setPast(past.slice(0, -1));
    setDepartments(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setPast(prev => [...prev, departments]);
    setFuture(future.slice(1));
    setDepartments(next);
  };

  const handleSort = (key: keyof Department) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = useMemo(() => {
    let result = departments.filter(d => 
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      d.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (sortConfig) {
      result.sort((a, b) => {
        const valA = (a[sortConfig.key] || '').toString();
        const valB = (b[sortConfig.key] || '').toString();
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return result;
  }, [departments, searchTerm, sortConfig]);

  const handleToggleSelectAll = () => {
    if (selectedIds.length === sortedData.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedData.map(d => d.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]);
  };

  const handleOpenAdd = () => {
    setEditingDept(null);
    setFormData({ id: `K${Math.floor(Math.random() * 900) + 100}`, name: '', note: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (d: Department) => {
    setEditingDept(d);
    setFormData({ id: d.id, name: d.name, note: d.note || '' });
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!formData.id || !formData.name) return;
    
    const isDuplicate = departments.some(d => d.id === formData.id && (editingDept ? d.id !== editingDept.id : true));
    if (isDuplicate) {
      setIsDuplicateAlertOpen(true);
      return;
    }

    let newDepts;
    if (editingDept) {
      newDepts = departments.map(d => d.id === editingDept.id ? { ...d, ...formData } : d);
    } else {
      newDepts = [...departments, { ...formData, createdAt: new Date().toLocaleDateString('vi-VN') }];
    }
    pushToHistory(newDepts);
    setIsModalOpen(false);
  };

  const handleDeleteClick = (d: Department) => {
    const isRelated = products.some(p => p.departmentId === d.id);
    setDeptToDelete(d);
    if (isRelated) {
      setIsBlockedModalOpen(true);
    } else {
      setIsDeleteModalOpen(true);
    }
  };

  const confirmDelete = () => {
    if (deptToDelete) {
      pushToHistory(departments.filter(d => d.id !== deptToDelete.id));
      setSelectedIds(prev => prev.filter(id => id !== deptToDelete.id));
      setIsDeleteModalOpen(false);
      setDeptToDelete(null);
    }
  };

  const handleBulkDelete = () => {
    const selectedDepts = departments.filter(d => selectedIds.includes(d.id));
    const blocked = selectedDepts.filter(d => products.some(p => p.departmentId === d.id));
    const deletable = selectedDepts.filter(d => !products.some(p => p.departmentId === d.id));
    setBulkDeleteInfo({ deletable, blocked });
    setIsBulkDeleteModalOpen(true);
  };

  const confirmBulkDelete = () => {
    const deletableIds = bulkDeleteInfo.deletable.map(d => d.id);
    pushToHistory(departments.filter(d => !deletableIds.includes(d.id)));
    setSelectedIds(prev => prev.filter(id => !deletableIds.includes(id)));
    setIsBulkDeleteModalOpen(false);
  };

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(departments.map((d, i) => ({
      "STT": i + 1,
      "Mã Khoa/Phòng": d.id,
      "Tên Khoa/Phòng": d.name,
      "Ghi chú": d.note || ''
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "KhoaPhong");
    XLSX.writeFile(wb, "DanhSachKhoaPhong.xlsx");
  };

  // --- LOGIC EXCEL IMPORT ---

  const handleDownloadSample = () => {
    const sampleData = [
      { "Mã Khoa/Phòng": "K01", "Tên Khoa/Phòng": "Khoa Nội Tổng Hợp", "Ghi chú": "Mô tả nếu có" },
      { "Mã Khoa/Phòng": "P02", "Tên Khoa/Phòng": "Phòng Hành Chính", "Ghi chú": "Khu vực tầng 2" }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "MauImport");
    XLSX.writeFile(wb, "MauImport_KhoaPhong.xlsx");
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws) as any[];

        let successCount = 0;
        let skippedCount = 0;
        const logs: string[] = [`NHẬT KÝ NHẬP KHOA PHÒNG - ${new Date().toLocaleString()}`];
        const newItems: Department[] = [...departments];

        data.forEach((row, index) => {
          const id = String(row["Mã Khoa/Phòng"] || row["id"] || "").trim();
          const name = String(row["Tên Khoa/Phòng"] || row["name"] || "").trim();
          const note = String(row["Ghi chú"] || row["note"] || "").trim();

          if (!id || !name) {
            logs.push(`Dòng ${index + 2}: Lỗi - Thiếu mã hoặc tên khoa phòng.`);
            skippedCount++;
            return;
          }

          // Kiểm tra trùng lặp
          const isDuplicate = newItems.some(d => d.id.toLowerCase() === id.toLowerCase());
          if (isDuplicate) {
            logs.push(`Dòng ${index + 2}: Bỏ qua - Mã "${id}" đã tồn tại trong hệ thống.`);
            skippedCount++;
          } else {
            newItems.push({
              id,
              name,
              note,
              createdAt: new Date().toLocaleDateString('vi-VN')
            });
            successCount++;
          }
        });

        if (successCount > 0) {
          pushToHistory(newItems);
        }

        setImportSummary({ success: successCount, skipped: skippedCount, log: logs });
        setIsImportSummaryOpen(true);
      } catch (err) {
        alert("Lỗi khi đọc file Excel. Vui lòng kiểm tra định dạng.");
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  // Hàm tải file log.txt
  const handleDownloadLog = () => {
    const element = document.createElement("a");
    const file = new Blob([importSummary.log.join('\n')], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = "log_import_khoaphong.txt";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const getSortIcon = (key: keyof Department) => {
    if (sortConfig?.key !== key) return <ArrowUpDown size={14} className="text-slate-300" />;
    return sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Quản lý Khoa / Phòng</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">Quản lý danh sách các khoa, phòng ban sử dụng thiết bị</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 mr-2 shadow-sm">
            <button onClick={undo} disabled={past.length === 0} className="p-2 hover:bg-slate-50 rounded text-slate-400 disabled:opacity-30 transition-all"><RotateCcw size={16} /></button>
            <button onClick={redo} disabled={future.length === 0} className="p-2 hover:bg-slate-50 rounded text-slate-400 disabled:opacity-30 transition-all"><RotateCw size={16} /></button>
          </div>
          
          <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-all shadow-sm"><Printer size={16} /> In PDF</button>
          <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-white border border-emerald-200 text-emerald-600 rounded-lg text-xs font-bold hover:bg-emerald-50 transition-all shadow-sm"><FileSpreadsheet size={16} /> Xuất Excel</button>
          
          <button onClick={handleDownloadSample} className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-100 transition-all shadow-sm">
            <FileDown size={16} /> Tải mẫu Excel
          </button>
          <label className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-all shadow-sm cursor-pointer">
            <FileUp size={16} /> Nhập Excel
            <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx, .xls" onChange={handleImportExcel} />
          </label>
          
          {selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold hover:bg-rose-100 transition-all shadow-sm"><Trash2 size={16} /> Xóa ({selectedIds.length})</button>
          )}

          <button onClick={handleOpenAdd} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-100 transition-all active:scale-95"><CirclePlus size={18} /> Thêm Khoa/Phòng</button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
        <div className="relative max-w-sm w-full">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" />
          <input 
            type="text" 
            placeholder="Tìm theo tên hoặc mã..." 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 w-12 text-center">
                  <input type="checkbox" className="rounded border-slate-300 text-blue-600" checked={selectedIds.length === sortedData.length && sortedData.length > 0} onChange={handleToggleSelectAll} />
                </th>
                <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center w-16">STT</th>
                <th onClick={() => handleSort('id')} className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors">Mã {getSortIcon('id')}</th>
                <th onClick={() => handleSort('name')} className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors">Tên Khoa / Phòng {getSortIcon('name')}</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Hàng hóa đang sử dụng</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ghi chú</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedData.map((d, i) => (
                <tr key={d.id} className={`hover:bg-slate-50/50 transition-colors group ${selectedIds.includes(d.id) ? 'bg-blue-50/30' : ''}`}>
                  <td className="px-6 py-4 text-center">
                    <input type="checkbox" className="rounded border-slate-300 text-blue-600" checked={selectedIds.includes(d.id)} onChange={() => handleToggleSelect(d.id)} />
                  </td>
                  <td className="px-4 py-4 text-center text-xs text-slate-400 font-medium">{i + 1}</td>
                  <td className="px-6 py-4 font-mono font-bold text-blue-600 text-xs">{d.id}</td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-700">{d.name}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">
                      {products.filter(p => p.departmentId === d.id).length}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-400 italic max-w-xs truncate">{d.note || '-'}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => handleOpenEdit(d)} className="p-1.5 bg-slate-50 hover:bg-blue-50 text-blue-400 hover:text-blue-600 rounded-lg transition-colors border border-slate-100"><Edit2 size={16} /></button>
                      <button onClick={() => handleDeleteClick(d)} className="p-1.5 bg-slate-50 hover:bg-rose-50 text-rose-400 hover:text-rose-600 rounded-lg transition-colors border border-slate-100"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {sortedData.length === 0 && (
                <tr><td colSpan={7} className="px-6 py-20 text-center text-slate-300 italic text-sm">Chưa có dữ liệu khoa phòng</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL KẾT QUẢ IMPORT */}
      {isImportSummaryOpen && (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-indigo-50/30">
               <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 text-indigo-600 rounded-xl"><CheckCircle2 size={24}/></div>
                  <h3 className="text-xl font-bold text-slate-800">Kết quả nhập dữ liệu</h3>
               </div>
               <button onClick={() => setIsImportSummaryOpen(false)} className="text-slate-400 hover:text-rose-500"><X size={24} /></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl text-center">
                  <p className="text-[10px] font-black text-emerald-600 uppercase mb-1">Thành công</p>
                  <p className="text-3xl font-black text-emerald-700">{importSummary.success}</p>
                </div>
                <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl text-center">
                  <p className="text-[10px] font-black text-amber-600 uppercase mb-1">Bỏ qua / Lỗi</p>
                  <p className="text-3xl font-black text-amber-700">{importSummary.skipped}</p>
                </div>
              </div>

              {importSummary.log.length > 1 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-500 flex items-center gap-2"><ClipboardList size={14}/> Nhật ký xử lý:</p>
                    <button 
                      onClick={handleDownloadLog}
                      className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-200 transition-all"
                    >
                      <FileText size={14} /> Tải file log.txt
                    </button>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-48 overflow-y-auto custom-scrollbar">
                    <ul className="space-y-1">
                      {importSummary.log.slice(1).map((msg, i) => (
                        <li key={i} className="text-[11px] font-medium text-slate-600 flex items-start gap-2">
                          <span className="text-amber-500">•</span>
                          {msg}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <button 
                onClick={() => setIsImportSummaryOpen(false)}
                className="w-full py-4 bg-slate-800 hover:bg-slate-900 text-white rounded-2xl text-sm font-bold shadow-lg transition-all active:scale-95"
              >
                Đóng thông báo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CRUD Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">{editingDept ? 'Sửa Khoa/Phòng' : 'Thêm mới Khoa/Phòng'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-rose-500"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Mã định danh *</label>
                <input type="text" value={formData.id} onChange={e => setFormData({ ...formData, id: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="Ví dụ: K01, P02..." />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Tên Khoa / Phòng ban *</label>
                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="Tên đơn vị..." />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Ghi chú</label>
                <textarea value={formData.note} onChange={e => setFormData({ ...formData, note: e.target.value })} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none" rows={3} placeholder="..." />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors">Hủy bỏ</button>
              <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all active:scale-95"><Save size={16} /> Lưu dữ liệu</button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Alert */}
      {isDuplicateAlertOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Lỗi: Trùng mã khoa phòng</h3>
            <p className="text-sm text-slate-500 mb-6">Mã <span className="font-mono font-bold text-rose-600">"{formData.id}"</span> đã tồn tại. Vui lòng chọn mã khác.</p>
            <button onClick={() => setIsDuplicateAlertOpen(false)} className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">Tôi đã hiểu</button>
          </div>
        </div>
      )}

      {/* Blocked Modal */}
      {isBlockedModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-amber-100 text-amber-50 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle size={32} /></div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Không thể xóa</h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">Khoa/Phòng <span className="font-bold text-slate-800">"{deptToDelete?.name}"</span> đang được gán cho một số thiết bị. Vui lòng chuyển thiết bị trước khi xóa.</p>
            <button onClick={() => setIsBlockedModalOpen(false)} className="w-full py-3 bg-slate-800 text-white rounded-xl text-sm font-bold shadow-lg">Đã hiểu</button>
          </div>
        </div>
      )}

      {/* Single Delete Confirm */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4"><Trash size={32} /></div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Xác nhận xóa</h3>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">Bạn có chắc chắn muốn xóa khoa/phòng <span className="font-bold text-slate-800">"{deptToDelete?.name}"</span>? Thao tác này không thể hoàn tác.</p>
            <div className="flex flex-col gap-2">
              <button onClick={confirmDelete} className="w-full py-3 bg-rose-600 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">Xóa ngay</button>
              <button onClick={() => setIsDeleteModalOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50">Quay lại</button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${bulkDeleteInfo.blocked.length > 0 ? 'bg-amber-100 text-amber-500' : 'bg-rose-100 text-rose-500'}`}>
              {bulkDeleteInfo.blocked.length > 0 ? <AlertTriangle size={40} /> : <Trash size={40} />}
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-3">Xác nhận xóa hàng loạt</h3>
            <div className="text-sm text-slate-500 mb-8 space-y-4 text-left">
              <p>Bạn đã chọn <span className="font-bold text-slate-800">{selectedIds.length}</span> đơn vị.</p>
              {bulkDeleteInfo.blocked.length > 0 && (
                <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                  <p className="text-xs font-bold text-amber-700 mb-2 flex items-center gap-2"><AlertCircle size={14} /> {bulkDeleteInfo.blocked.length} đơn vị bị chặn xóa (đang có thiết bị):</p>
                  <div className="max-h-24 overflow-y-auto custom-scrollbar text-[10px] text-amber-600 font-medium space-y-1">
                    {bulkDeleteInfo.blocked.map(d => <div key={d.id} className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-amber-400 rounded-full"></span><span>{d.name} ({d.id})</span></div>)}
                  </div>
                </div>
              )}
              {bulkDeleteInfo.deletable.length > 0 ? (
                <p className="leading-relaxed text-center">Sẵn sàng xóa <span className="font-bold text-rose-600">{bulkDeleteInfo.deletable.length}</span> đơn vị hợp lệ.</p>
              ) : (
                <p className="text-rose-500 font-bold text-center">Không có đơn vị nào có thể xóa trong danh sách đã chọn.</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              {bulkDeleteInfo.deletable.length > 0 && (
                <button onClick={confirmBulkDelete} className="w-full py-3 bg-rose-600 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">Xác nhận xóa</button>
              )}
              <button onClick={() => setIsBulkDeleteModalOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50">Hủy bỏ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DepartmentManagement;
