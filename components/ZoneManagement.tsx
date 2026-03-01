
import React, { useState, useMemo, useRef } from 'react';
import { Zone, Warehouse, Category } from '../types';
import * as XLSX from 'xlsx';
import { 
  Plus, 
  Edit, 
  Trash2, 
  ChevronRight, 
  Tag as TagIcon, 
  Package as PackageIcon, 
  PieChart, 
  StickyNote,
  Settings,
  Layout,
  X,
  Save,
  RotateCcw,
  RotateCw,
  FileSpreadsheet,
  AlertTriangle,
  Info
} from 'lucide-react';

interface ZoneManagementProps {
  zones: Zone[];
  setZones: React.Dispatch<React.SetStateAction<Zone[]>>;
  warehouses: Warehouse[];
  categories: Category[];
}

const ZoneManagement: React.FC<ZoneManagementProps> = ({ zones, setZones, warehouses, categories }) => {
  // History for Undo/Redo
  const [past, setPast] = useState<Zone[][]>([]);
  const [future, setFuture] = useState<Zone[][]>([]);

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(warehouses[0]?.id || '');
  const [selectedZoneId, setSelectedZoneId] = useState<string>(zones[0]?.id || '');
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [zoneToDelete, setZoneToDelete] = useState<Zone | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    code: '',
    categoryIds: [] as string[],
    status: 'active' as 'active' | 'inactive',
    currentItems: 0,
    note: ''
  });

  // Helper to save history
  const pushToHistory = (newZones: Zone[]) => {
    setPast(prev => [...prev, zones]);
    setFuture([]);
    setZones(newZones);
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    setFuture(prev => [zones, ...prev]);
    setPast(newPast);
    setZones(previous);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    setPast(prev => [...prev, zones]);
    setFuture(newFuture);
    setZones(next);
  };

  const filteredZones = useMemo(() => {
    return zones.filter(z => z.warehouseId === selectedWarehouseId);
  }, [zones, selectedWarehouseId]);

  const selectedZone = useMemo(() => {
    return zones.find(z => z.id === selectedZoneId) || filteredZones[0];
  }, [zones, selectedZoneId, filteredZones]);

  const handleOpenAdd = () => {
    setFormData({
      id: '',
      name: '',
      code: '',
      categoryIds: [],
      status: 'active',
      currentItems: 0,
      note: ''
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (zone: Zone) => {
    setFormData({
      id: zone.id,
      name: zone.name,
      code: zone.code,
      categoryIds: zone.categoryIds || [],
      status: zone.status,
      currentItems: zone.currentItems,
      note: zone.note
    });
    setIsEditModalOpen(true);
  };

  const handleSaveAdd = () => {
    if (!formData.name || !formData.code) {
      alert("Vui lòng nhập đầy đủ các trường bắt buộc (*)");
      return;
    }
    const newZone: Zone = {
      id: `z_${Math.random().toString(36).substr(2, 9)}`,
      code: formData.code,
      name: formData.name,
      warehouseId: selectedWarehouseId,
      categoryIds: formData.categoryIds,
      capacity: 500,
      currentItems: formData.currentItems,
      note: formData.note,
      status: formData.status,
      lastUpdated: new Date().toLocaleDateString('vi-VN')
    };
    pushToHistory([...zones, newZone]);
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = () => {
    const newZones = zones.map(z => 
      z.id === formData.id 
        ? { ...z, ...formData, lastUpdated: new Date().toLocaleDateString('vi-VN') } 
        : z
    );
    pushToHistory(newZones);
    setIsEditModalOpen(false);
  };

  const handleDeleteClick = (zone: Zone) => {
    if (zone.currentItems > 0) {
      setZoneToDelete(zone);
      setIsDeleteAlertOpen(true);
    } else {
      setZoneToDelete(zone);
      setIsConfirmDeleteOpen(true);
    }
  };

  const confirmDelete = () => {
    if (zoneToDelete) {
      const newZones = zones.filter(z => z.id !== zoneToDelete.id);
      pushToHistory(newZones);
      setIsConfirmDeleteOpen(false);
      setZoneToDelete(null);
    }
  };

  const handleExportExcel = () => {
    const exportData = zones.map(z => {
      const wh = warehouses.find(w => w.id === z.warehouseId);
      const cats = categories.filter(c => z.categoryIds?.includes(c.id)).map(c => c.name).join(', ');
      return {
        "Mã khu vực": z.code,
        "Tên khu vực": z.name,
        "Kho": wh?.name || 'N/A',
        "Danh mục": cats || 'N/A',
        "Sức chứa": z.capacity,
        "Hiện có": z.currentItems,
        "Trạng thái": z.status === 'active' ? 'Hoạt động' : 'Tạm dừng',
        "Ghi chú": z.note,
        "Cập nhật cuối": z.lastUpdated
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "KhuVucKho");
    XLSX.writeFile(wb, "DanhSachKhuVucKho.xlsx");
  };

  const getCapacityColor = (percent: number) => {
    if (percent < 50) return 'bg-emerald-500';
    if (percent < 85) return 'bg-orange-500';
    return 'bg-rose-500';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between no-print">
        <h2 className="text-2xl font-bold text-slate-800">Khu vực kho</h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-sm mr-2">
            <button onClick={undo} disabled={past.length === 0} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 disabled:opacity-30 transition-all"><RotateCcw size={18} /></button>
            <button onClick={redo} disabled={future.length === 0} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 disabled:opacity-30 transition-all"><RotateCw size={18} /></button>
          </div>
          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 transition-all"
          >
            <FileSpreadsheet size={18} /> Xuất Excel
          </button>
          <button 
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold shadow-sm transition-all active:scale-95"
          >
            <Plus size={18} /> Thêm khu vực
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 transition-all">
            <Edit size={18} /> Chỉnh sửa layout
          </button>
        </div>
      </div>

      {/* Warehouse Selector */}
      <div className="flex items-center gap-3 text-sm no-print">
        <span className="text-slate-500 font-medium">Kho hàng:</span>
        <select 
          value={selectedWarehouseId}
          onChange={(e) => setSelectedWarehouseId(e.target.value)}
          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all cursor-pointer"
        >
          {warehouses.map(wh => (
            <option key={wh.id} value={wh.id}>{wh.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Map / Grid of Zones */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
             <h3 className="font-bold text-slate-800">Bản đồ kho hàng</h3>
             <span className="text-xs font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg">{filteredZones.length} khu vực</span>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredZones.map((zone) => {
              const usagePercent = Math.round((zone.currentItems / zone.capacity) * 100) || 0;
              const isSelected = selectedZoneId === zone.id;
              
              return (
                <div 
                  key={zone.id}
                  onClick={() => setSelectedZoneId(zone.id)}
                  className={`bg-white rounded-2xl border-2 p-5 cursor-pointer transition-all hover:shadow-md relative overflow-hidden flex flex-col justify-between h-40 ${isSelected ? 'border-indigo-500 shadow-lg shadow-indigo-100 scale-[1.02]' : 'border-white'}`}
                >
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${getCapacityColor(usagePercent)}`}></div>
                  
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center font-black shrink-0">
                      {zone.code}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 line-clamp-1">{zone.name}</h4>
                      <p className="text-[10px] text-slate-400 font-medium">Cap: {zone.capacity} sản phẩm</p>
                    </div>
                  </div>
                  
                  <div className="mt-auto space-y-2">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${getCapacityColor(usagePercent)} transition-all duration-1000`} 
                        style={{ width: `${usagePercent}%` }}
                      ></div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-bold">
                       <span className="text-slate-400">{zone.currentItems}/0 sản phẩm</span>
                       <span className="text-slate-600">{usagePercent}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-5">
           <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col h-full sticky top-8">
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-bold text-slate-800 text-lg">Chi tiết khu vực</h3>
              </div>

              {selectedZone ? (
                <div className="space-y-8 flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                       <h4 className="text-xl font-bold text-slate-800">{selectedZone.name}</h4>
                       <span className={`mt-2 inline-flex px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${selectedZone.status === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                         {selectedZone.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'}
                       </span>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleOpenEdit(selectedZone)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-100" title="Sửa"
                      >
                        <Edit size={16} />
                        <span className="ml-2 text-[10px] font-bold">Sửa</span>
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(selectedZone)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all border border-slate-100" title="Xóa"
                      >
                        <Trash2 size={16} />
                        <span className="ml-2 text-[10px] font-bold">Xóa</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-3">
                      <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                        <TagIcon size={20} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Danh mục</p>
                        <p className="text-xl font-black text-slate-800 line-clamp-2">
                          {categories.filter(c => selectedZone.categoryIds?.includes(c.id)).map(c => c.name).join(', ') || 'N/A'}
                        </p>
                      </div>
                    </div>
                    <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-3">
                      <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                        <PackageIcon size={20} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Sản phẩm</p>
                        <p className="text-3xl font-black text-slate-800">{selectedZone.currentItems}</p>
                      </div>
                    </div>
                    <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-3">
                      <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                        <PieChart size={20} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Tận dụng</p>
                        <p className="text-3xl font-black text-slate-800">
                          {Math.round((selectedZone.currentItems / selectedZone.capacity) * 100)}%
                        </p>
                      </div>
                    </div>
                    <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 space-y-3 flex flex-col">
                      <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center">
                        <StickyNote size={20} />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase text-center mb-1">Ghi chú</p>
                        <p className="text-lg font-black text-slate-800 text-center leading-tight">
                          {selectedZone.note}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-100 space-y-4">
                    <div className="flex justify-between items-end">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Công suất sử dụng</p>
                      <span className="text-[10px] font-bold text-slate-600">{selectedZone.currentItems} / {selectedZone.capacity}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${getCapacityColor((selectedZone.currentItems / selectedZone.capacity) * 100)} transition-all duration-1000`}
                        style={{ width: `${(selectedZone.currentItems / selectedZone.capacity) * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4">
                    <div className="flex justify-between items-center text-[10px] border-b border-slate-50 pb-3">
                      <span className="font-bold text-slate-400 uppercase tracking-wider">DANH MỤC:</span>
                      <span className="font-bold text-slate-700 line-clamp-1">{categories.filter(c => selectedZone.categoryIds?.includes(c.id)).map(c => c.name).join(', ') || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-slate-400 uppercase tracking-wider">CẬP NHẬT CUỐI:</span>
                      <span className="font-bold text-slate-700">{selectedZone.lastUpdated}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 space-y-2">
                  <Layout size={48} className="opacity-20" />
                  <p className="text-sm font-medium">Chọn một khu vực để xem chi tiết</p>
                </div>
              )}
           </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-xl w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-700 text-lg">{isAddModalOpen ? 'Thêm khu vực mới' : 'Chỉnh sửa khu vực'}</h3>
              <button 
                onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}
                className="p-1 bg-rose-500 hover:bg-rose-600 text-white rounded transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Tên khu vực <span className="text-rose-500">*</span></label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all" placeholder="Ví dụ: Khu A - Hàng nhanh" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Mã khu vực <span className="text-rose-500">*</span></label>
                <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all" placeholder="Ví dụ: A" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Danh mục quản lý</label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 border border-slate-100 rounded-lg bg-slate-50">
                  {categories.map(cat => (
                    <label key={cat.id} className="flex items-center gap-2 p-2 hover:bg-white rounded cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={formData.categoryIds.includes(cat.id)}
                        onChange={(e) => {
                          const newIds = e.target.checked 
                            ? [...formData.categoryIds, cat.id]
                            : formData.categoryIds.filter(id => id !== cat.id);
                          setFormData({ ...formData, categoryIds: newIds });
                        }}
                      />
                      <span className="text-xs font-bold">{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Trạng thái <span className="text-rose-500">*</span></label>
                <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer">
                  <option value="active">Hoạt động</option>
                  <option value="inactive">Tạm dừng</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Sản phẩm hiện tại</label>
                <input type="number" value={formData.currentItems} onChange={(e) => setFormData({ ...formData, currentItems: parseInt(e.target.value) || 0 })} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Ghi chú</label>
                <input type="text" value={formData.note} onChange={(e) => setFormData({ ...formData, note: e.target.value })} className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all" placeholder="Nhập ghi chú về khu vực..." />
              </div>
            </div>

            <div className="px-8 py-6 border-t border-slate-50 flex items-center justify-end gap-4">
              <button onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} className="px-8 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-bold hover:bg-slate-50 transition-all">Hủy</button>
              <button onClick={isAddModalOpen ? handleSaveAdd : handleSaveEdit} className="flex items-center gap-2 px-8 py-2.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95">
                <Save size={18} /> {isAddModalOpen ? 'Thêm khu vực' : 'Cập nhật khu vực'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Warning Alert (If contains products) */}
      {isDeleteAlertOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-amber-100 text-amber-500">
                <AlertTriangle size={40} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Không thể xóa</h3>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                Khu vực <span className="font-bold text-slate-800">"{zoneToDelete?.name}"</span> đang chứa <span className="text-rose-600 font-bold">{zoneToDelete?.currentItems}</span> sản phẩm. Vui lòng chuyển hàng đi trước khi xóa.
              </p>
              <button onClick={() => setIsDeleteAlertOpen(false)} className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">Đã hiểu</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {isConfirmDeleteOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-rose-100 text-rose-500">
                <Trash2 size={40} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-3">Xác nhận xóa</h3>
              <p className="text-sm text-slate-500 mb-8 leading-relaxed">
                Bạn có chắc chắn muốn xóa khu vực <span className="font-bold text-slate-800">"{zoneToDelete?.name}"</span>? Thao tác này không thể hoàn tác.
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

export default ZoneManagement;
