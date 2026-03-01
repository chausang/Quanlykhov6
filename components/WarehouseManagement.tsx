
import React, { useState, useRef, useMemo } from 'react';
import { Warehouse, Product, Category } from '../types';
import * as XLSX from 'xlsx';
import { 
  RotateCcw, RotateCw, Printer, FileDown, FileSpreadsheet, 
  Upload, Plus, Edit2, Trash2, Search, AlertCircle, X, Save,
  ArrowUpDown, ArrowUp, ArrowDown, CheckCircle, Info, StickyNote, 
  AlertTriangle, Eye, Warehouse as WarehouseIcon, List, MapPin, Maximize, User
} from 'lucide-react';

interface WarehouseManagementProps {
  warehouses: Warehouse[];
  setWarehouses: React.Dispatch<React.SetStateAction<Warehouse[]>>;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
}

const WarehouseManagement: React.FC<WarehouseManagementProps> = ({ warehouses, setWarehouses, products, setProducts, setCategories }) => {
  const [past, setPast] = useState<Warehouse[][]>([]);
  const [future, setFuture] = useState<Warehouse[][]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [viewingWarehouse, setViewingWarehouse] = useState<Warehouse | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [warehouseToDelete, setWarehouseToDelete] = useState<Warehouse | null>(null);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);
  const [formValue, setFormValue] = useState({ id: '', name: '', address: '', area: '', manager: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pushToHistory = (newWarehouses: Warehouse[]) => { setPast(prev => [...prev, warehouses]); setFuture([]); setWarehouses(newWarehouses); };
  const undo = () => { if (past.length === 0) return; const previous = past[past.length - 1]; setFuture(prev => [warehouses, ...prev]); setPast(past.slice(0, -1)); setWarehouses(previous); };
  const redo = () => { if (future.length === 0) return; const next = future[0]; setPast(prev => [...prev, warehouses]); setFuture(future.slice(1)); setWarehouses(next); };

  const filteredWarehouses = useMemo(() => warehouses.filter(w => w.id.toLowerCase().includes(searchTerm.toLowerCase()) || w.name.toLowerCase().includes(searchTerm.toLowerCase()) || w.address.toLowerCase().includes(searchTerm.toLowerCase()) || w.manager.toLowerCase().includes(searchTerm.toLowerCase())), [warehouses, searchTerm]);

  const warehouseStats = useMemo(() => {
    if (!viewingWarehouse) return null;
    const whProducts = products.filter(p => p.warehouseId === viewingWarehouse.id);
    const totalQty = whProducts.reduce((acc, p) => acc + p.quantity, 0);
    return { productCount: whProducts.length, totalQty, productList: whProducts };
  }, [viewingWarehouse, products]);

  const handleSave = () => {
    if (!formValue.id || !formValue.name) return;
    const isIDTaken = warehouses.some(w => w.id.toLowerCase() === formValue.id.toLowerCase() && (editingWarehouse ? w.id !== editingWarehouse.id : true));
    if (isIDTaken) { setIsAlertOpen(true); return; }
    let newWarehouses;
    if (!editingWarehouse) { newWarehouses = [...warehouses, { ...formValue, createdAt: new Date().toISOString().split('T')[0] }]; }
    else { if (formValue.id !== editingWarehouse.id) { const oldId = editingWarehouse.id; const newId = formValue.id; setProducts(prev => prev.map(p => p.warehouseId === oldId ? { ...p, warehouseId: newId } : p)); setCategories(prev => prev.map(c => c.warehouseId === oldId ? { ...c, warehouseId: newId } : c)); } newWarehouses = warehouses.map(w => w.id === editingWarehouse.id ? { ...w, ...formValue } : w); }
    pushToHistory(newWarehouses); setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print shrink-0">
        <h2 className="text-2xl font-bold text-slate-800">Quản lý kho hàng</h2>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border"><button onClick={undo} disabled={past.length === 0} className="p-2 disabled:opacity-30"><RotateCcw size={18} /></button><button onClick={redo} disabled={future.length === 0} className="p-2 disabled:opacity-30"><RotateCw size={18} /></button></div>
          <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input type="text" placeholder="Tìm kho hàng..." className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none w-48" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} /></div>
          <button onClick={() => { setEditingWarehouse(null); setFormValue({ id: '', name: '', address: '', area: '', manager: '' }); setIsModalOpen(true); }} className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95"><Plus size={18} className="inline mr-2"/> Thêm kho hàng</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto pb-10">
        {filteredWarehouses.map((wh) => (
          <div key={wh.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4"><div className="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg"><WarehouseIcon size={24} /></div><div><h3 className="text-lg font-bold text-slate-800">{wh.name}</h3><span className="text-[10px] font-mono text-slate-400">{wh.id}</span></div></div>
              <div className="flex items-center gap-1">
                <button onClick={() => { setViewingWarehouse(wh); setIsDetailModalOpen(true); }} className="p-2 hover:bg-slate-100 text-slate-400 rounded-lg"><List size={16} /></button>
                <button onClick={() => { setEditingWarehouse(wh); setFormValue(wh); setIsModalOpen(true); }} className="p-2 hover:bg-blue-50 text-blue-500 rounded-lg"><Edit2 size={16} /></button>
                <button onClick={() => { setWarehouseToDelete(wh); setIsDeleteModalOpen(true); }} className="p-2 hover:bg-rose-50 text-rose-500 rounded-lg"><Trash2 size={16} /></button>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">Quản lý:</span><span className="font-bold text-slate-700">{wh.manager}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Hàng hóa:</span><span className="font-bold text-indigo-600">{products.filter(p => p.warehouseId === wh.id).length} loại</span></div>
            </div>
          </div>
        ))}
      </div>

      {isDetailModalOpen && viewingWarehouse && warehouseStats && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10"><div className="flex items-center gap-3"><WarehouseIcon size={24} /><h3 className="text-lg font-bold text-slate-800">Chi tiết kho: {viewingWarehouse.name}</h3></div><button onClick={() => setIsDetailModalOpen(false)} className="p-2 bg-rose-500 text-white rounded-lg"><X size={20} /></button></div>
            <div className="p-6 space-y-6 overflow-y-auto max-h-[70vh]">
               <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 rounded-xl border text-center"><p className="text-[10px] font-bold text-slate-400 uppercase">Loại hàng hóa</p><p className="text-2xl font-black text-slate-800">{warehouseStats.productCount}</p></div>
                  <div className="p-4 bg-slate-50 rounded-xl border text-center"><p className="text-[10px] font-bold text-slate-400 uppercase">Tổng tồn kho</p><p className="text-2xl font-black text-indigo-600">{warehouseStats.totalQty.toLocaleString()}</p></div>
               </div>
               <div className="border rounded-xl overflow-hidden">
                 <table className="w-full text-left text-xs">
                   <thead className="bg-slate-50 border-b"><tr><th className="px-4 py-3">Mã hàng</th><th className="px-4 py-3">Tên hàng</th><th className="px-4 py-3 text-center">Tồn kho</th><th className="px-4 py-3">ĐVT</th></tr></thead>
                   <tbody className="divide-y">
                     {warehouseStats.productList.map(p => (<tr key={p.id} className="hover:bg-slate-50"><td className="px-4 py-3 font-mono">{p.sku}</td><td className="px-4 py-3 font-bold">{p.name}</td><td className="px-4 py-3 text-center font-black text-indigo-600">{p.quantity}</td><td className="px-4 py-3">{p.unit}</td></tr>))}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden p-6 space-y-4">
            <h3 className="font-bold text-slate-800 text-lg border-b pb-4">{editingWarehouse ? 'Cập nhật kho' : 'Thêm kho mới'}</h3>
            <div className="space-y-3">
              <div><label className="text-[10px] font-bold text-slate-400 uppercase">Mã kho *</label><input type="text" value={formValue.id} onChange={(e) => setFormValue({ ...formValue, id: e.target.value })} className="w-full px-4 py-2 border rounded-xl text-sm" /></div>
              <div><label className="text-[10px] font-bold text-slate-400 uppercase">Tên kho *</label><input type="text" value={formValue.name} onChange={(e) => setFormValue({ ...formValue, name: e.target.value })} className="w-full px-4 py-2 border rounded-xl text-sm" /></div>
              <div><label className="text-[10px] font-bold text-slate-400 uppercase">Địa chỉ</label><input type="text" value={formValue.address} onChange={(e) => setFormValue({ ...formValue, address: e.target.value })} className="w-full px-4 py-2 border rounded-xl text-sm" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-[10px] font-bold text-slate-400 uppercase">Diện tích</label><input type="text" value={formValue.area} onChange={(e) => setFormValue({ ...formValue, area: e.target.value })} className="w-full px-4 py-2 border rounded-xl text-sm" /></div>
                <div><label className="text-[10px] font-bold text-slate-400 uppercase">Quản lý</label><input type="text" value={formValue.manager} onChange={(e) => setFormValue({ ...formValue, manager: e.target.value })} className="w-full px-4 py-2 border rounded-xl text-sm" /></div>
              </div>
            </div>
            <div className="flex gap-2 pt-4"><button onClick={() => setIsModalOpen(false)} className="flex-1 py-2.5 bg-slate-100 rounded-xl text-sm font-bold">Hủy</button><button onClick={handleSave} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100">Lưu</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WarehouseManagement;
