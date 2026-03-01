
import React, { useState, useMemo } from 'react';
import { Zone, Department, Category, Product } from '../types';
import * as XLSX from 'xlsx';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Tag as TagIcon, 
  Package as PackageIcon, 
  PieChart, 
  StickyNote,
  Layout,
  X,
  Save,
  RotateCcw,
  RotateCw,
  FileSpreadsheet,
  AlertTriangle,
  Building2,
  ChevronRight,
  MoveRight
} from 'lucide-react';

interface DepartmentZoneManagementProps {
  zones: Zone[];
  setZones: React.Dispatch<React.SetStateAction<Zone[]>>;
  departments: Department[];
  categories: Category[];
  products: Product[];
  setProducts: (updater: React.SetStateAction<Product[]>) => void;
}

const DepartmentZoneManagement: React.FC<DepartmentZoneManagementProps> = ({ zones, setZones, departments, categories, products, setProducts }) => {
  // History for Undo/Redo
  const [past, setPast] = useState<Zone[][]>([]);
  const [future, setFuture] = useState<Zone[][]>([]);

  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>(departments[0]?.id || '');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [isViewDeptEquipmentOpen, setIsViewDeptEquipmentOpen] = useState(false);
  const [zoneToDelete, setZoneToDelete] = useState<Zone | null>(null);
  const [productToMove, setProductToMove] = useState<Product | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    code: '',
    categoryIds: [] as string[],
    status: 'active' as 'active' | 'inactive',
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
    return zones.filter(z => z.departmentId === selectedDepartmentId);
  }, [zones, selectedDepartmentId]);

  const selectedZone = useMemo(() => {
    return zones.find(z => z.id === selectedZoneId) || filteredZones[0];
  }, [zones, selectedZoneId, filteredZones]);

  const productsInSelectedZone = useMemo(() => {
    if (!selectedZone) return [];
    return products.filter(p => p.zoneId === selectedZone.id);
  }, [products, selectedZone]);

  const departmentProducts = useMemo(() => {
    return products.filter(p => p.departmentId === selectedDepartmentId);
  }, [products, selectedDepartmentId]);

  const departmentEquipments = useMemo(() => {
    return departmentProducts.filter(p => p.categoryId === 'cat_equipment_managed');
  }, [departmentProducts]);

  const handleOpenAdd = () => {
    setFormData({
      id: '',
      name: '',
      code: '',
      categoryIds: [],
      status: 'active',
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
      departmentId: selectedDepartmentId,
      categoryIds: formData.categoryIds,
      capacity: 0,
      currentItems: 0,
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
    setZoneToDelete(zone);
    setIsConfirmDeleteOpen(true);
  };

  const confirmDelete = () => {
    if (zoneToDelete) {
      // Clear zoneId from products in this zone
      setProducts(prev => prev.map(p => p.zoneId === zoneToDelete.id ? { ...p, zoneId: undefined } : p));
      const newZones = zones.filter(z => z.id !== zoneToDelete.id);
      pushToHistory(newZones);
      setIsConfirmDeleteOpen(false);
      setZoneToDelete(null);
    }
  };

  const handleMoveProduct = (productId: string, targetZoneId: string) => {
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, zoneId: targetZoneId } : p));
    setIsMoveModalOpen(false);
    setProductToMove(null);
  };

  const handleExportExcel = () => {
    const exportData = zones.filter(z => z.departmentId).map(z => {
      const dept = departments.find(d => d.id === z.departmentId);
      const cats = categories.filter(c => z.categoryIds?.includes(c.id)).map(c => c.name).join(', ');
      return {
        "Mã khu vực": z.code,
        "Tên khu vực": z.name,
        "Khoa phòng": dept?.name || 'N/A',
        "Danh mục": cats || 'N/A',
        "Số lượng vật phẩm": products.filter(p => p.zoneId === z.id).length,
        "Trạng thái": z.status === 'active' ? 'Hoạt động' : 'Tạm dừng',
        "Ghi chú": z.note,
        "Cập nhật cuối": z.lastUpdated
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "KhuVucKhoaPhong");
    XLSX.writeFile(wb, "DanhSachKhuVucKhoaPhong.xlsx");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between no-print">
        <h2 className="text-2xl font-bold text-slate-800">Khu vực khoa phòng</h2>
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
            onClick={() => setIsViewDeptEquipmentOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm font-bold shadow-sm hover:bg-emerald-100 transition-all"
          >
            <PackageIcon size={18} /> Xem vật phẩm khoa
          </button>
          <button 
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold shadow-sm transition-all active:scale-95"
          >
            <Plus size={18} /> Thêm khu vực/phòng
          </button>
        </div>
      </div>

      {/* Department Selector */}
      <div className="flex items-center gap-3 text-sm no-print">
        <span className="text-slate-500 font-medium">Khoa phòng:</span>
        <select 
          value={selectedDepartmentId}
          onChange={(e) => {
            setSelectedDepartmentId(e.target.value);
            setSelectedZoneId('');
          }}
          className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all cursor-pointer"
        >
          {departments.map(dept => (
            <option key={dept.id} value={dept.id}>{dept.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Map / Grid of Zones */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
             <h3 className="font-bold text-slate-800">Sơ đồ khoa phòng</h3>
             <span className="text-xs font-bold text-emerald-500 bg-emerald-50 px-2 py-1 rounded-lg">{filteredZones.length} khu vực</span>
          </div>
          
          <div className="grid grid-cols-1 gap-4">
            {filteredZones.map((zone) => {
              const isSelected = selectedZoneId === zone.id;
              const zoneProductCount = products.filter(p => p.zoneId === zone.id).length;
              
              return (
                <div 
                  key={zone.id}
                  onClick={() => setSelectedZoneId(zone.id)}
                  className={`bg-white rounded-2xl border-2 p-5 cursor-pointer transition-all hover:shadow-md relative overflow-hidden flex items-center justify-between ${isSelected ? 'border-indigo-500 shadow-lg shadow-indigo-100 scale-[1.02]' : 'border-white'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center font-black shrink-0">
                      {zone.code}
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-800 line-clamp-1">{zone.name}</h4>
                      <p className="text-xs text-slate-400 font-medium">{zoneProductCount} vật phẩm</p>
                    </div>
                  </div>
                  <ChevronRight size={20} className={`text-slate-300 transition-transform ${isSelected ? 'translate-x-1 text-indigo-500' : ''}`} />
                </div>
              );
            })}
            {filteredZones.length === 0 && (
              <div className="py-12 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                <p className="text-slate-400 text-sm">Chưa có khu vực nào cho khoa phòng này</p>
              </div>
            )}
          </div>
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-7">
           <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col h-full sticky top-8 min-h-[600px]">
              {selectedZone ? (
                <div className="space-y-6 flex-1 flex flex-col">
                  <div className="flex items-start justify-between">
                    <div>
                       <h4 className="text-2xl font-black text-slate-800">{selectedZone.name}</h4>
                       <div className="flex gap-2 mt-2">
                         <span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${selectedZone.status === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                           {selectedZone.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'}
                         </span>
                         <span className="inline-flex px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-indigo-100 text-indigo-600">
                           MÃ: {selectedZone.code}
                         </span>
                       </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleOpenEdit(selectedZone)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-100" title="Sửa"
                      >
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(selectedZone)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all border border-slate-100" title="Xóa"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Categories Section */}
                  <div className="space-y-3">
                    <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <TagIcon size={14} /> Danh mục quản lý
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {selectedZone.categoryIds && selectedZone.categoryIds.length > 0 ? (
                        selectedZone.categoryIds.map(catId => {
                          const cat = categories.find(c => c.id === catId);
                          const count = productsInSelectedZone.filter(p => p.categoryId === catId).length;
                          return (
                            <span key={catId} className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold border border-slate-200 flex items-center gap-2">
                              {cat?.name || 'N/A'}
                              <span className="bg-white px-1.5 py-0.5 rounded-md text-[10px] text-indigo-600 border border-slate-200">{count}</span>
                            </span>
                          );
                        })
                      ) : (
                        <p className="text-slate-400 text-xs italic">Chưa gán danh mục cụ thể</p>
                      )}
                    </div>
                  </div>

                  {/* Products Section */}
                  <div className="flex-1 flex flex-col space-y-4 overflow-hidden">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <PackageIcon size={14} /> Danh sách vật phẩm ({productsInSelectedZone.length})
                      </h5>
                      <button 
                        onClick={() => setIsMoveModalOpen(true)}
                        className="text-[10px] font-black text-indigo-600 hover:underline"
                      >
                        + THÊM/DI CHUYỂN VẬT PHẨM
                      </button>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2">
                      {productsInSelectedZone.length > 0 ? (
                        productsInSelectedZone.map(product => (
                          <div key={product.id} className="group flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 transition-all">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-lg shadow-sm">
                                {categories.find(c => c.id === product.categoryId)?.icon || '📦'}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-800">{product.name}</p>
                                <p className="text-[10px] text-slate-400 font-medium">SKU: {product.sku} | SL: {product.quantity} {product.unit}</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => {
                                setProductToMove(product);
                                setIsMoveModalOpen(true);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                              title="Di chuyển"
                            >
                              <MoveRight size={16} />
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-slate-300">
                          <PackageIcon size={48} className="opacity-10 mb-2" />
                          <p className="text-xs font-medium">Khu vực này chưa có vật phẩm</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-100">
                     <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Ghi chú khu vực</p>
                     <p className="text-sm text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-100 italic">
                       {selectedZone.note || 'Không có ghi chú.'}
                     </p>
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
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-800 text-xl">{isAddModalOpen ? 'Thêm khu vực/phòng mới' : 'Chỉnh sửa khu vực/phòng'}</h3>
              <button 
                onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X size={24} className="text-slate-400" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Tên khu vực/phòng <span className="text-rose-500">*</span></label>
                  <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" placeholder="Ví dụ: Phòng hành chánh" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Mã hiệu <span className="text-rose-500">*</span></label>
                  <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" placeholder="Ví dụ: PHC" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Danh mục quản lý</label>
                <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 border border-slate-100 rounded-2xl bg-slate-50/50">
                  {categories.map(cat => (
                    <label key={cat.id} className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-all ${formData.categoryIds.includes(cat.id) ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-100'}`}>
                      <input 
                        type="checkbox" 
                        className="hidden"
                        checked={formData.categoryIds.includes(cat.id)}
                        onChange={(e) => {
                          const newIds = e.target.checked 
                            ? [...formData.categoryIds, cat.id]
                            : formData.categoryIds.filter(id => id !== cat.id);
                          setFormData({ ...formData, categoryIds: newIds });
                        }}
                      />
                      <span className="text-xs font-bold line-clamp-1">{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Trạng thái</label>
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as any })} className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer">
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Tạm dừng</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Ghi chú</label>
                  <input type="text" value={formData.note} onChange={(e) => setFormData({ ...formData, note: e.target.value })} className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" placeholder="Ghi chú thêm..." />
                </div>
              </div>
            </div>

            <div className="px-8 py-6 border-t border-slate-50 flex items-center justify-end gap-4">
              <button onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} className="px-8 py-3 text-slate-500 font-bold hover:text-slate-700 transition-all">Hủy</button>
              <button onClick={isAddModalOpen ? handleSaveAdd : handleSaveEdit} className="flex items-center gap-2 px-10 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95">
                <Save size={18} /> {isAddModalOpen ? 'Thêm khu vực' : 'Cập nhật'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move/Add Product Modal */}
      {isMoveModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-800 text-xl">
                {productToMove ? `Di chuyển: ${productToMove.name}` : 'Thêm vật phẩm vào khu vực'}
              </h3>
              <button 
                onClick={() => { setIsMoveModalOpen(false); setProductToMove(null); }}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X size={24} className="text-slate-400" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              {productToMove ? (
                <div className="space-y-4">
                  <p className="text-sm font-bold text-slate-500">Chọn khu vực đích:</p>
                  <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto p-2">
                    {filteredZones.map(zone => (
                      <button 
                        key={zone.id}
                        disabled={zone.id === productToMove.zoneId}
                        onClick={() => handleMoveProduct(productToMove.id, zone.id)}
                        className={`p-4 rounded-2xl border-2 text-left transition-all ${zone.id === productToMove.zoneId ? 'bg-slate-50 border-slate-100 opacity-50 cursor-not-allowed' : 'bg-white border-slate-100 hover:border-indigo-500 hover:shadow-md'}`}
                      >
                        <p className="font-black text-slate-800">{zone.name}</p>
                        <p className="text-[10px] font-bold text-slate-400">MÃ: {zone.code}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm font-bold text-slate-500">Chọn vật phẩm để thêm vào <span className="text-indigo-600">"{selectedZone?.name}"</span>:</p>
                  <div className="space-y-2 max-h-80 overflow-y-auto p-2 custom-scrollbar">
                    {departmentProducts.filter(p => !p.zoneId).map(product => (
                      <div key={product.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-lg shadow-sm">
                            {categories.find(c => c.id === product.categoryId)?.icon || '📦'}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-800">{product.name}</p>
                            <p className="text-[10px] text-slate-400 font-medium">
                              Chưa gán khu vực
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleMoveProduct(product.id, selectedZone!.id)}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all"
                        >
                          Thêm vào
                        </button>
                      </div>
                    ))}
                    {departmentProducts.filter(p => !p.zoneId).length === 0 && (
                      <p className="text-center py-8 text-slate-400 text-sm italic">Không tìm thấy vật phẩm nào chưa được gán khu vực trong khoa phòng này.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Department All Items Modal */}
      {isViewDeptEquipmentOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-black text-slate-800 text-xl">Vật phẩm của {departments.find(d => d.id === selectedDepartmentId)?.name}</h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Tổng cộng: {departmentProducts.length} vật phẩm (Thiết bị, Máy tính, Vật tư)</p>
              </div>
              <button 
                onClick={() => setIsViewDeptEquipmentOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X size={24} className="text-slate-400" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {departmentProducts.length > 0 ? (
                  departmentProducts.map(item => {
                    const zone = zones.find(z => z.id === item.zoneId);
                    const category = categories.find(c => c.id === item.categoryId);
                    return (
                      <div key={item.id} className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group hover:border-indigo-200 transition-all">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-2xl shadow-sm">
                            {category?.icon || '📦'}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{item.name}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="text-[10px] font-black text-slate-400 uppercase">MÃ: {item.sku}</span>
                              <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded">{category?.name}</span>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${zone ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
                                {zone ? `VỊ TRÍ: ${zone.name}` : 'CHƯA GÁN VỊ TRÍ'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => {
                            setProductToMove(item);
                            setIsMoveModalOpen(true);
                            setIsViewDeptEquipmentOpen(false);
                          }}
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Gán/Di chuyển vị trí"
                        >
                          <MoveRight size={18} />
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-full py-20 text-center text-slate-300">
                    <PackageIcon size={64} className="mx-auto mb-4 opacity-10" />
                    <p className="text-lg font-bold">Khoa phòng này chưa có vật phẩm nào</p>
                  </div>
                )}
              </div>
            </div>

            <div className="px-8 py-6 border-t border-slate-50 flex justify-end shrink-0">
              <button 
                onClick={() => setIsViewDeptEquipmentOpen(false)}
                className="px-8 py-3 bg-slate-800 text-white rounded-2xl font-bold shadow-lg transition-all active:scale-95"
              >
                Đóng
              </button>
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
                Bạn có chắc chắn muốn xóa khu vực <span className="font-bold text-slate-800">"{zoneToDelete?.name}"</span>? 
                <br/>Các vật phẩm trong khu vực này sẽ bị gỡ bỏ liên kết khu vực.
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

export default DepartmentZoneManagement;
