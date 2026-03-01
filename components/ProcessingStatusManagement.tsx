
import React, { useState, useMemo, useRef } from 'react';
import { ProcessingStatus } from '../types';
import * as XLSX from 'xlsx';
import { 
  RotateCcw, 
  RotateCw, 
  Printer, 
  FileSpreadsheet, 
  FileDown, 
  Upload, 
  Search, 
  Edit2, 
  Trash2, 
  X, 
  Save, 
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  CirclePlus,
  AlertCircle
} from 'lucide-react';

interface ProcessingStatusManagementProps {
  processingStatuses: ProcessingStatus[];
  setProcessingStatuses: React.Dispatch<React.SetStateAction<ProcessingStatus[]>>;
}

const ProcessingStatusManagement: React.FC<ProcessingStatusManagementProps> = ({ processingStatuses, setProcessingStatuses }) => {
  const [past, setPast] = useState<ProcessingStatus[][]>([]);
  const [future, setFuture] = useState<ProcessingStatus[][]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: keyof ProcessingStatus; direction: 'asc' | 'desc' } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDuplicateAlertOpen, setIsDuplicateAlertOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<ProcessingStatus | null>(null);
  const [formData, setFormData] = useState({ id: '', name: '', note: '' });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [statusToDelete, setStatusToDelete] = useState<ProcessingStatus | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const pushToHistory = (newStatuses: ProcessingStatus[]) => {
    setPast(prev => [...prev, processingStatuses]);
    setFuture([]);
    setProcessingStatuses(newStatuses);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setFuture(prev => [processingStatuses, ...prev]);
    setPast(past.slice(0, -1));
    setProcessingStatuses(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setPast(prev => [...prev, processingStatuses]);
    setFuture(future.slice(1));
    setProcessingStatuses(next);
  };

  const handleSort = (key: keyof ProcessingStatus) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = useMemo(() => {
    let result = processingStatuses.filter(d => 
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      d.id.toLowerCase().includes(searchTerm.toLowerCase())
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
  }, [processingStatuses, searchTerm, sortConfig]);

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
    setEditingStatus(null);
    setFormData({ id: '', name: '', note: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (d: ProcessingStatus) => {
    setEditingStatus(d);
    setFormData({ id: d.id, name: d.name, note: d.note || '' });
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!formData.id || !formData.name) return;
    
    const isDuplicate = processingStatuses.some(d => d.id === formData.id && (editingStatus ? d.id !== editingStatus.id : true));
    if (isDuplicate) {
      setIsDuplicateAlertOpen(true);
      return;
    }

    let newStatuses;
    if (editingStatus) {
      newStatuses = processingStatuses.map(d => d.id === editingStatus.id ? { ...d, ...formData } : d);
    } else {
      newStatuses = [...processingStatuses, { ...formData, createdAt: new Date().toLocaleDateString('vi-VN') }];
    }
    pushToHistory(newStatuses);
    setIsModalOpen(false);
  };

  const handleDeleteClick = (d: ProcessingStatus) => {
    setStatusToDelete(d);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (statusToDelete) {
      pushToHistory(processingStatuses.filter(d => d.id !== statusToDelete.id));
      setSelectedIds(prev => prev.filter(id => id !== statusToDelete.id));
      setIsDeleteModalOpen(false);
      setStatusToDelete(null);
    }
  };

  const handleBulkDelete = () => {
    pushToHistory(processingStatuses.filter(d => !selectedIds.includes(d.id)));
    setSelectedIds([]);
  };

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(processingStatuses.map((d, i) => ({
      "STT": i + 1,
      "Mã Trạng Thái": d.id,
      "Tên Trạng Thái Xử Lý": d.name,
      "Ghi chú": d.note || ''
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "TrangThaiXuLy");
    XLSX.writeFile(wb, "DanhSachTrangThaiXuLy.xlsx");
  };

  const handleDownloadSample = () => {
    const ws = XLSX.utils.json_to_sheet([{ "Mã Trạng Thái": "TTXL01", "Tên Trạng Thái Xử Lý": "Đang xử lý", "Ghi chú": "Mô tả..." }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sample");
    XLSX.writeFile(wb, "MauImportTrangThaiXuLy.xlsx");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Quản lý Trạng thái xử lý</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">Danh mục các trạng thái xử lý công việc/phiếu</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 mr-2 shadow-sm">
            <button onClick={undo} disabled={past.length === 0} className="flex items-center gap-1 px-3 py-1.5 hover:bg-slate-50 rounded text-slate-400 disabled:opacity-30 transition-all text-xs font-semibold">
              <RotateCcw size={14} /> Hoàn tác
            </button>
            <button onClick={redo} disabled={future.length === 0} className="flex items-center gap-1 px-3 py-1.5 hover:bg-slate-50 rounded text-slate-400 disabled:opacity-30 transition-all text-xs font-semibold">
              <RotateCw size={14} /> Làm lại
            </button>
          </div>
          
          <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-all shadow-sm">
            <Printer size={16} /> In PDF
          </button>
          <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-white border border-emerald-200 text-emerald-600 rounded-lg text-xs font-bold hover:bg-emerald-50 transition-all shadow-sm">
            <FileSpreadsheet size={16} /> Export
          </button>
          <button onClick={handleDownloadSample} className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 text-amber-600 rounded-lg text-xs font-bold hover:bg-amber-100 transition-all shadow-sm">
            <FileDown size={16} /> Tải mẫu
          </button>
          <label className="flex items-center gap-2 px-4 py-2 bg-indigo-50 border border-indigo-200 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-all cursor-pointer shadow-sm">
            <Upload size={16} /> Import
            <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx, .xls" onChange={() => {}} />
          </label>

          {selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold hover:bg-rose-100 transition-all shadow-sm animate-in zoom-in-95">
              <Trash2 size={16} /> Xóa đã chọn ({selectedIds.length})
            </button>
          )}

          <button onClick={handleOpenAdd} className="flex items-center gap-2 px-5 py-2.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-100 transition-all active:scale-95">
            <CirclePlus size={18} /> Thêm mới
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
        <div className="relative max-w-sm">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" />
          <input 
            type="text" 
            placeholder="Tìm theo tên hoặc mã trạng thái..." 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-300"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 w-12 text-center">
                  <input 
                    type="checkbox" 
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                    checked={selectedIds.length === sortedData.length && sortedData.length > 0}
                    onChange={handleToggleSelectAll}
                  />
                </th>
                <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center w-16">STT</th>
                <th 
                  className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors"
                  onClick={() => handleSort('id')}
                >
                  <div className="flex items-center gap-1">Mã Trạng Thái {sortConfig?.key === 'id' ? (sortConfig.direction === 'asc' ? <ArrowUp size={12}/> : <ArrowDown size={12}/>) : <ArrowUpDown size={12} className="opacity-20"/>}</div>
                </th>
                <th 
                  className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center gap-1">Tên Trạng Thái Xử Lý {sortConfig?.key === 'name' ? (sortConfig.direction === 'asc' ? <ArrowUp size={12}/> : <ArrowDown size={12}/>) : <ArrowUpDown size={12} className="opacity-20"/>}</div>
                </th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ghi chú</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedData.length > 0 ? sortedData.map((d, i) => (
                <tr key={d.id} className={`hover:bg-slate-50/50 transition-colors group ${selectedIds.includes(d.id) ? 'bg-blue-50/30' : ''}`}>
                  <td className="px-6 py-4 text-center">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                      checked={selectedIds.includes(d.id)}
                      onChange={() => handleToggleSelect(d.id)}
                    />
                  </td>
                  <td className="px-4 py-4 text-center text-xs text-slate-400 font-medium">{i + 1}</td>
                  <td className="px-6 py-4"><span className="text-sm font-bold text-slate-800">{d.id}</span></td>
                  <td className="px-6 py-4"><span className="text-sm font-medium text-slate-600">{d.name}</span></td>
                  <td className="px-6 py-4"><span className="text-xs text-slate-400 italic max-w-xs truncate block">{d.note || '-'}</span></td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button onClick={() => handleOpenEdit(d)} className="p-1.5 bg-slate-50 hover:bg-blue-50 text-blue-400 hover:text-blue-600 rounded-lg transition-colors border border-slate-100" title="Sửa"><Edit2 size={16} /></button>
                      <button onClick={() => handleDeleteClick(d)} className="p-1.5 bg-slate-50 hover:bg-rose-50 text-rose-400 hover:text-rose-600 rounded-lg transition-colors border border-slate-100" title="Xóa"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="px-6 py-20 text-center text-slate-400 italic text-sm">Chưa có dữ liệu trạng thái xử lý</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-800">{editingStatus ? 'Sửa Trạng Thái Xử Lý' : 'Thêm mới Trạng Thái Xử Lý'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Mã trạng thái *</label>
                <input 
                  type="text" 
                  value={formData.id} 
                  onChange={e => setFormData({ ...formData, id: e.target.value })} 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  placeholder="Ví dụ: TTXL01"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Tên Trạng Thái Xử Lý *</label>
                <input 
                  type="text" 
                  value={formData.name} 
                  onChange={e => setFormData({ ...formData, name: e.target.value })} 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  placeholder="Tên trạng thái..."
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Ghi chú</label>
                <textarea 
                  value={formData.note} 
                  onChange={e => setFormData({ ...formData, note: e.target.value })} 
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
                  rows={3}
                  placeholder="..."
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-xs font-bold text-slate-500 hover:text-slate-700">Hủy</button>
              <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all">
                <Save size={16} /> Lưu lại
              </button>
            </div>
          </div>
        </div>
      )}

      {isDuplicateAlertOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Lỗi: Trùng mã trạng thái xử lý</h3>
            <p className="text-sm text-slate-500 mb-6">
              Mã trạng thái xử lý <span className="font-mono font-bold text-rose-600">"{formData.id}"</span> đã tồn tại trong hệ thống. Vui lòng chọn mã khác.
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

      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Xác nhận xóa</h3>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">
              Bạn có chắc chắn muốn xóa trạng thái xử lý <span className="font-bold text-slate-800">"{statusToDelete?.name}"</span>? Thao tác này không thể hoàn tác.
            </p>
            <div className="flex flex-col gap-2">
              <button onClick={confirmDelete} className="w-full py-3 bg-rose-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-100 transition-all hover:bg-rose-700 active:scale-95">Xóa ngay</button>
              <button onClick={() => setIsDeleteModalOpen(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-500 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Quay lại</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProcessingStatusManagement;
