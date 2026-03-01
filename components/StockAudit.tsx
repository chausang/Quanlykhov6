
import React, { useState, useMemo } from 'react';
import { 
  ClipboardCheck, 
  Plus, 
  Search, 
  ChevronDown, 
  AlertCircle,
  CheckCircle2,
  History,
  Edit2,
  List,
  ChevronRight,
  Printer,
  X,
  Scan
} from 'lucide-react';
import { Product, Transaction, TransactionType, Warehouse } from '../types';
import ScanInput from './ScanInput';

interface StockAuditProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  transactions: Transaction[];
  warehouses: Warehouse[];
}

interface AuditHistoryItem {
  id: string;
  code: string;
  date: string;
  warehouseId: string;
  warehouseName: string;
  productId: string;
  productName: string;
  diff: number;
  actualQty: number;
}

const StockAudit: React.FC<StockAuditProps> = ({ products, setProducts, setTransactions, transactions, warehouses }) => {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);

  // Form states
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [actualQty, setActualQty] = useState<number | string>(0);
  const [skuSearch, setSkuSearch] = useState('');
  
  const [successModal, setSuccessModal] = useState(false);

  const handleScanProduct = (sku: string) => {
    const product = products.find(p => p.sku === sku);
    if (product) {
      setSelectedWarehouseId(product.warehouseId);
      setSelectedProductId(product.id);
      setSkuSearch(sku);
    } else {
      alert(`Không tìm thấy vật tư với mã: ${sku}`);
    }
  };
  const [errorMsg, setErrorMsg] = useState('');

  // Extract audit records from transactions safely
  const auditHistory = useMemo(() => {
    if (!transactions) return [];
    
    return transactions
      .filter(t => t.type === TransactionType.ADJUST)
      .map(t => {
        const codeMatch = t.note.match(/^(KK-\d+):/);
        const code = codeMatch ? codeMatch[1] : 'KK-Hệ thống';
        
        const diffMatch = t.note.match(/\(([+-]?\d+)\)$/);
        const diff = diffMatch ? parseInt(diffMatch[1]) : 0;
        
        const product = products.find(p => p.id === t.productId);
        const warehouse = warehouses.find(w => w.id === t.warehouseId);

        return {
          id: t.id,
          code,
          date: new Date(t.date).toISOString().split('T')[0],
          warehouseId: t.warehouseId || '',
          warehouseName: warehouse?.name || 'N/A',
          productId: t.productId,
          productName: product?.name || 'Sản phẩm đã xóa',
          diff,
          actualQty: (product?.quantity || 0) // This reflects the current state
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, products, warehouses]);

  const filteredHistory = useMemo(() => {
    return auditHistory.filter(item => 
      item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.warehouseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.productName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [auditHistory, searchTerm]);

  const filteredProducts = useMemo(() => {
    if (!selectedWarehouseId) return [];
    return products.filter(p => p.warehouseId === selectedWarehouseId);
  }, [products, selectedWarehouseId]);

  const selectedProduct = useMemo(() => {
    return products.find(p => p.id === selectedProductId);
  }, [products, selectedProductId]);

  const calculatedDiff = useMemo(() => {
    if (!selectedProduct) return null;
    const qty = typeof actualQty === 'string' ? 0 : Number(actualQty);
    
    // If editing, we need to compare with the quantity BEFORE this adjustment was applied
    let baseQty = selectedProduct.quantity;
    if (isEditing && editingTransactionId) {
      const currentAdjustment = auditHistory.find(h => h.id === editingTransactionId);
      if (currentAdjustment) {
        baseQty = selectedProduct.quantity - currentAdjustment.diff;
      }
    }
    
    return qty - baseQty;
  }, [selectedProduct, actualQty, isEditing, editingTransactionId, auditHistory]);

  const handleConfirmAdjustment = () => {
    if (!selectedWarehouseId || !selectedProductId) {
      setErrorMsg("Vui lòng chọn đầy đủ kho và vật tư.");
      return;
    }

    const diff = calculatedDiff || 0;
    const warehouse = warehouses.find(w => w.id === selectedWarehouseId);
    const newCode = isEditing ? auditHistory.find(h => h.id === editingTransactionId)?.code || 'KK-Edit' : `KK-${Math.floor(Math.random() * 9000) + 1000}`;

    let updatedProducts = [...products];
    let updatedTransactions = [...transactions];

    // IF EDITING: Revert old change first
    if (isEditing && editingTransactionId) {
      const oldAdjustment = auditHistory.find(h => h.id === editingTransactionId);
      if (oldAdjustment) {
        const pIdx = updatedProducts.findIndex(p => p.id === oldAdjustment.productId);
        if (pIdx > -1) {
          updatedProducts[pIdx].quantity -= oldAdjustment.diff;
        }
      }
      updatedTransactions = updatedTransactions.filter(t => t.id !== editingTransactionId);
    }

    // Apply new adjustment to product
    const pIdx = updatedProducts.findIndex(p => p.id === selectedProductId);
    if (pIdx > -1) {
      updatedProducts[pIdx].quantity += diff;
    }

    // Create a transaction record
    const newTransaction: Transaction = {
      id: isEditing ? editingTransactionId! : `t_${Math.random().toString(36).substr(2, 9)}`,
      type: TransactionType.ADJUST,
      date: new Date().toISOString(),
      productId: selectedProductId,
      quantity: Math.abs(diff),
      note: `${newCode}: Điều chỉnh kiểm kê (${diff > 0 ? '+' : ''}${diff})`,
      user: 'Admin User',
      warehouseId: selectedWarehouseId
    };

    setProducts(updatedProducts);
    setTransactions([...updatedTransactions, newTransaction]);

    setSuccessModal(true);
    setTimeout(() => {
      setSuccessModal(false);
      resetForm();
      setView('list');
    }, 1500);
  };

  const handleEdit = (item: AuditHistoryItem) => {
    setIsEditing(true);
    setEditingTransactionId(item.id);
    setSelectedWarehouseId(item.warehouseId);
    setSelectedProductId(item.productId);
    
    // The actual quantity inputted was SystemQty + Diff
    const product = products.find(p => p.id === item.productId);
    if (product) {
       setActualQty(product.quantity);
    }
    
    setView('form');
  };

  const resetForm = () => {
    setIsEditing(false);
    setEditingTransactionId(null);
    setSelectedWarehouseId('');
    setSelectedProductId('');
    setActualQty(0);
    setErrorMsg('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="flex justify-between items-center no-print">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">Kiểm kê & Điều chỉnh</h2>
           <p className="text-xs text-slate-400 mt-1">
             {view === 'list' ? 'Lịch sử các đợt kiểm tra và cân bằng tồn kho.' : 'Điều chỉnh chênh lệch tồn thực tế và hệ thống.'}
           </p>
        </div>
        <div className="flex items-center gap-3">
          {view === 'list' ? (
            <button 
              onClick={() => { resetForm(); setView('form'); }}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#d97706] hover:bg-[#b45309] text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
            >
              <Plus size={18} /> Tạo phiếu kiểm kê
            </button>
          ) : (
            <button 
              onClick={() => setView('list')}
              className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all shadow-sm"
            >
              <List size={18} /> Quay lại danh sách
            </button>
          )}
        </div>
      </div>

      {view === 'list' ? (
        <div className="space-y-6">
          {/* Search Bar - Phong cách giống hình ảnh yêu cầu */}
          <div className="bg-white p-2 rounded-2xl border border-slate-100 shadow-sm flex items-center">
            <div className="relative group w-full">
              <Search size={22} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Tìm theo mã phiếu, kho hoặc tên hàng..." 
                className="w-full pl-14 pr-6 py-3.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-all placeholder:text-slate-400"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* History Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <th className="px-8 py-5">MÃ PHIẾU</th>
                    <th className="px-8 py-5">NGÀY KIỂM</th>
                    <th className="px-8 py-5">KHO HÀNG</th>
                    <th className="px-8 py-5">VẬT TƯ / THIẾT BỊ</th>
                    <th className="px-8 py-5 text-right">CHÊNH LỆCH</th>
                    <th className="px-8 py-5 text-center">THAO TÁC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredHistory.length > 0 ? filteredHistory.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5 font-bold text-[#d97706] text-sm font-mono tracking-tight">{item.code}</td>
                      <td className="px-8 py-5 text-slate-500 text-sm font-medium">{item.date}</td>
                      <td className="px-8 py-5 text-slate-700 text-sm font-bold">{item.warehouseName}</td>
                      <td className="px-8 py-5">
                         <p className="text-sm font-bold text-slate-700">{item.productName}</p>
                      </td>
                      <td className={`px-8 py-5 text-right font-black text-sm ${item.diff > 0 ? 'text-emerald-600' : item.diff < 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                         {item.diff > 0 ? '+' : ''}{item.diff}
                      </td>
                      <td className="px-8 py-5">
                         <div className="flex items-center justify-center gap-3">
                           <button className="p-2 text-slate-300 hover:text-indigo-600 transition-colors" title="In phiếu"><Printer size={18}/></button>
                           <button onClick={() => handleEdit(item)} className="p-2 text-slate-300 hover:text-blue-600 transition-colors" title="Sửa phiếu"><Edit2 size={18}/></button>
                           <button className="p-2 text-slate-300 hover:text-indigo-600 transition-colors" title="Chi tiết"><ChevronRight size={18}/></button>
                         </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="px-8 py-20 text-center text-slate-300 italic font-medium">Không tìm thấy phiếu kiểm kê nào phù hợp</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Form View */
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 p-10 animate-in slide-in-from-right-4 duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Form */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 border-l-4 border-amber-500 pl-3">
                <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">{isEditing ? 'Cập nhật điều chỉnh' : 'Thông tin điều chỉnh'}</h3>
              </div>

              <ScanInput 
                label="Quét mã vật tư (SKU)"
                value={skuSearch}
                onChange={setSkuSearch}
                onScanSuccess={handleScanProduct}
                placeholder="Quét hoặc nhập mã SKU..."
                className={isEditing ? 'opacity-60 pointer-events-none' : ''}
              />
              
              <div className="space-y-4">
                <div className="relative">
                  <select 
                    value={selectedWarehouseId}
                    onChange={(e) => {
                      setSelectedWarehouseId(e.target.value);
                      setSelectedProductId('');
                    }}
                    disabled={isEditing}
                    className={`w-full appearance-none px-5 py-4 bg-white border border-slate-200 rounded-2xl text-slate-700 font-medium outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all cursor-pointer pr-12 ${isEditing ? 'opacity-60 bg-slate-50' : ''}`}
                  >
                    <option value="">Chọn kho hàng</option>
                    {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                </div>

                <div className="relative">
                  <select 
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    disabled={!selectedWarehouseId || isEditing}
                    className={`w-full appearance-none px-5 py-4 bg-white border border-slate-200 rounded-2xl text-slate-700 font-medium outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all cursor-pointer pr-12 ${(!selectedWarehouseId || isEditing) ? 'opacity-60 bg-slate-50' : ''}`}
                  >
                    <option value="">Chọn vật tư / hàng hóa</option>
                    {filteredProducts.map(p => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                </div>

                <div className="relative">
                  <input 
                    type="number"
                    value={actualQty}
                    onChange={(e) => setActualQty(e.target.value)}
                    placeholder="Nhập tồn thực tế"
                    className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl text-slate-800 font-bold text-lg outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all shadow-inner"
                  />
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 font-bold uppercase text-[10px] tracking-widest pointer-events-none">
                    SỐ LƯỢNG THỰC TẾ
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                 <button 
                  onClick={() => setView('list')}
                  className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black text-sm uppercase tracking-widest transition-all"
                >
                  Hủy bỏ
                </button>
                <button 
                  onClick={handleConfirmAdjustment}
                  className="flex-[2] py-4 bg-[#d97706] hover:bg-[#b45309] text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-amber-100 transition-all active:scale-[0.98]"
                >
                  {isEditing ? 'Cập nhật phiếu' : 'Xác nhận điều chỉnh'}
                </button>
              </div>
              
              {errorMsg && (
                <div className="flex items-center gap-2 text-rose-500 text-xs font-bold animate-pulse px-2">
                  <AlertCircle size={14} /> {errorMsg}
                </div>
              )}
            </div>

            {/* Right Preview */}
            <div className="bg-slate-50/50 border border-slate-100 rounded-[2rem] p-10 flex flex-col items-center justify-center min-h-[300px] text-center relative overflow-hidden">
               <div className="absolute inset-0 opacity-[0.03] pointer-events-none">
                  <History size={400} className="translate-x-1/2 translate-y-1/2" />
               </div>
               
               <div className="relative z-10">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">Chênh lệch dự tính</p>
                  {calculatedDiff !== null ? (
                    <div className={`text-7xl font-black transition-all duration-300 ${calculatedDiff > 0 ? 'text-emerald-500' : calculatedDiff < 0 ? 'text-rose-500' : 'text-slate-300'}`}>
                      {calculatedDiff > 0 ? '+' : ''}{calculatedDiff}
                    </div>
                  ) : (
                    <div className="text-4xl font-black text-slate-300">-</div>
                  )}
                  
                  {selectedProduct && (
                    <div className="mt-8 space-y-2">
                      <p className="text-xs font-bold text-slate-500 flex items-center justify-center gap-2">
                        <span className="text-slate-400 uppercase tracking-tighter">Tồn hệ thống hiện tại:</span>
                        <span className="bg-white border border-slate-200 px-3 py-1 rounded-lg text-slate-700 shadow-sm font-black">{selectedProduct.quantity} {selectedProduct.unit}</span>
                      </p>
                      <p className="text-[10px] text-slate-400 italic">Dữ liệu sẽ được cân bằng ngay sau khi lưu</p>
                    </div>
                  )}
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {successModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-10 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
              <CheckCircle2 size={48} />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Thành công!</h3>
            <p className="text-sm text-slate-500">Thông tin kiểm kê đã được cập nhật đồng bộ tồn kho.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockAudit;
