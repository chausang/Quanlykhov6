
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  MoveRight, 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Search, 
  ChevronDown, 
  Calendar, 
  User, 
  StickyNote, 
  Warehouse as WarehouseIcon,
  AlertCircle,
  CheckCircle2,
  Info,
  Pencil,
  Printer,
  ChevronRight,
  Edit2,
  FileSpreadsheet,
  List,
  RotateCcw,
  RotateCw
} from 'lucide-react';
import { Product, Transaction, TransactionType, Warehouse } from '../types';

interface StockTransferProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  transactions: Transaction[];
  warehouses: Warehouse[];
}

interface TransferItem {
  id: string;
  productId: string;
  sku: string;
  name: string;
  unit: string;
  stockQty: number;
  transferQty: number;
  note: string;
}

interface GroupedTransfer {
  code: string;
  date: string;
  fromWarehouseId: string;
  fromWarehouseName: string;
  toWarehouseId: string;
  toWarehouseName: string;
  performer: string;
  status: 'ĐÃ XÁC NHẬN';
  fullNote: string;
}

const SearchableSelect = ({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  label,
  icon
}: { 
  options: { value: string; label: string }[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string,
  label: string,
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
    <div className="space-y-1.5 relative flex-1" ref={wrapperRef}>
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
        {icon} {label}
      </label>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 cursor-pointer hover:border-indigo-400 transition-all shadow-sm"
      >
        <span className={selectedOption ? "text-slate-800" : "text-slate-400"}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[100] w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-3 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                autoFocus
                type="text" 
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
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
                  className={`px-4 py-3 text-sm cursor-pointer hover:bg-indigo-50 transition-colors border-b border-slate-50 last:border-0 ${value === opt.value ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}
                >
                  {opt.label}
                </div>
              ))
            ) : (
              <div className="px-4 py-6 text-sm text-slate-400 italic text-center">Không tìm thấy kết quả</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const StockTransfer: React.FC<StockTransferProps> = ({ products, setProducts, setTransactions, transactions, warehouses }) => {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [originalCode, setOriginalCode] = useState('');

  // Hàm tạo mã phiếu chuyển kho tự động: PCK + năm + tháng + 000 + (số phiếu + 1)
  const generateNewTransferCode = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    
    // Đếm số phiếu chuyển kho hiện có từ danh sách giao dịch
    const uniqueReceipts = new Set();
    transactions.filter(t => t.type === TransactionType.TRANSFER).forEach(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      if (codeMatch) uniqueReceipts.add(codeMatch[1]);
    });
    
    const nextNumber = uniqueReceipts.size + 1;
    return `PCK${year}${month}000${nextNumber}`;
  };

  // Form states
  const [transferCode, setTransferCode] = useState(generateNewTransferCode());
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [fromWarehouse, setFromWarehouse] = useState('');
  const [toWarehouse, setToWarehouse] = useState('');
  const [performer, setPerformer] = useState('Admin User');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<TransferItem[]>([
    { id: '1', productId: '', sku: '', name: '', unit: '-', stockQty: 0, transferQty: 1, note: '' }
  ]);

  const [errorModal, setErrorModal] = useState<{ show: boolean; title: string; message: string }>({ show: false, title: '', message: '' });
  const [successModal, setSuccessModal] = useState(false);

  // Đồng bộ mã phiếu khi số lượng phiếu thay đổi (nếu không đang trong chế độ sửa)
  useEffect(() => {
    if (!isEditing && view === 'form') {
      setTransferCode(generateNewTransferCode());
    }
  }, [transactions.length, view, isEditing]);

  // Group transfer transactions for list view
  const transferReceipts = useMemo(() => {
    const receiptsMap = new Map<string, GroupedTransfer>();
    
    // Logic: Look for (XUẤT) type transfer transactions to identify source and destination
    transactions.filter(t => t.type === TransactionType.TRANSFER && t.note.includes('(XUẤT)')).forEach(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      const code = codeMatch ? codeMatch[0] : 'Unknown';
      
      const existing = receiptsMap.get(code);
      if (!existing) {
        const destMatch = t.note.match(/Chuyển đến ([^.]+)\./);
        const destName = destMatch ? destMatch[1] : 'N/A';
        const toWhId = warehouses.find(w => w.name === destName)?.id || '';
        
        receiptsMap.set(code, {
          code,
          date: new Date(t.date).toISOString().split('T')[0],
          fromWarehouseId: t.warehouseId || '',
          fromWarehouseName: warehouses.find(w => w.id === t.warehouseId)?.name || 'N/A',
          toWarehouseId: toWhId,
          toWarehouseName: destName,
          performer: t.user,
          status: 'ĐÃ XÁC NHẬN',
          fullNote: t.note.split('. ')[1] || ''
        });
      }
    });

    return Array.from(receiptsMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, warehouses]);

  const filteredReceipts = useMemo(() => {
    return transferReceipts.filter(r => 
      r.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.fromWarehouseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.toWarehouseName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [transferReceipts, searchTerm]);

  const warehouseOptions = useMemo(() => 
    warehouses.map(w => ({ value: w.id, label: w.name })), [warehouses]
  );

  const availableProducts = useMemo(() => {
    if (!fromWarehouse) return [];
    return products.filter(p => p.warehouseId === fromWarehouse);
  }, [products, fromWarehouse]);

  const handleAddItem = () => {
    setItems([...items, { id: Math.random().toString(36).substr(2, 9), productId: '', sku: '', name: '', unit: '-', stockQty: 0, transferQty: 1, note: '' }]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length > 1) setItems(items.filter(i => i.id !== id));
  };

  const updateItem = (id: string, field: keyof TransferItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        let updated = { ...item, [field]: value };
        if (field === 'productId' && value !== '') {
          const product = products.find(p => p.id === value);
          if (product) {
            updated.sku = product.sku;
            updated.name = product.name;
            updated.unit = product.unit;
            updated.stockQty = product.quantity;
          }
        }
        return updated;
      }
      return item;
    }));
  };

  const resetForm = () => {
    setIsEditing(false);
    setOriginalCode('');
    setTransferCode(generateNewTransferCode());
    setTransferDate(new Date().toISOString().split('T')[0]);
    setFromWarehouse('');
    setToWarehouse('');
    setNote('');
    setItems([{ id: '1', productId: '', sku: '', name: '', unit: '-', stockQty: 0, transferQty: 1, note: '' }]);
  };

  const handleEditReceipt = (receipt: GroupedTransfer) => {
    const receiptTrans = transactions.filter(t => t.note.startsWith(`${receipt.code}`));
    
    // We only need the items from the 'XUẤT' half to avoid double counting
    const exportTrans = receiptTrans.filter(t => t.note.includes('(XUẤT)'));
    
    const formItems: TransferItem[] = exportTrans.map((t, idx) => {
      const prod = products.find(p => p.id === t.productId || (p.sku === t.productId && p.warehouseId === receipt.fromWarehouseId));
      return {
        id: `edit_${idx}`,
        productId: t.productId,
        sku: prod?.sku || t.productId,
        name: prod?.name || 'Sản phẩm không tồn tại',
        unit: prod?.unit || '-',
        stockQty: prod?.quantity || 0,
        transferQty: t.quantity,
        note: ''
      };
    });

    setIsEditing(true);
    setOriginalCode(receipt.code);
    setTransferCode(receipt.code);
    setTransferDate(receipt.date);
    setFromWarehouse(receipt.fromWarehouseId);
    setToWarehouse(receipt.toWarehouseId);
    setPerformer(receipt.performer);
    setNote(receipt.fullNote);
    setItems(formItems);
    setView('form');
  };

  const handleSave = () => {
    const errors: string[] = [];
    if (!transferCode) errors.push("Thiếu mã phiếu chuyển.");
    if (!fromWarehouse) errors.push("Vui lòng chọn kho đi.");
    if (!toWarehouse) errors.push("Vui lòng chọn kho đến.");
    if (fromWarehouse === toWarehouse) errors.push("Kho đi và kho đến không được trùng nhau.");
    
    const validItems = items.filter(i => i.productId && i.transferQty > 0);
    if (validItems.length === 0) errors.push("Phải có ít nhất 1 hàng hóa hợp lệ.");

    validItems.forEach(item => {
      let currentStock = item.stockQty;
      // If editing, virtually add back the old transferred qty to source for validation
      if (isEditing) {
        const oldTrans = transactions.find(t => t.note.startsWith(originalCode) && t.productId === item.productId && t.note.includes('(XUẤT)'));
        if (oldTrans) currentStock += oldTrans.quantity;
      }
      
      if (item.transferQty > currentStock) {
        errors.push(`Hàng "${item.name}" không đủ tồn tại kho đi (Yêu cầu: ${item.transferQty}, Hiện có: ${currentStock}).`);
      }
    });

    if (errors.length > 0) {
      setErrorModal({ show: true, title: "Lỗi nghiệp vụ", message: errors.join("\n") });
      return;
    }

    let updatedTransactions = [...transactions];
    let updatedProducts = [...products];

    // IF EDITING: Reverse previous impact
    if (isEditing) {
      const oldTrans = transactions.filter(t => t.note.startsWith(originalCode));
      oldTrans.forEach(t => {
        // Find product record to revert
        if (t.note.includes('(XUẤT)')) {
          const pIdx = updatedProducts.findIndex(p => p.id === t.productId || (p.sku === t.productId && p.warehouseId === t.warehouseId));
          if (pIdx > -1) updatedProducts[pIdx].quantity += t.quantity; // Restore to source
        } else if (t.note.includes('(NHẬP)')) {
          const pIdx = updatedProducts.findIndex(p => p.id === t.productId || (p.sku === t.productId && p.warehouseId === t.warehouseId));
          if (pIdx > -1) updatedProducts[pIdx].quantity -= t.quantity; // Remove from dest
        }
      });
      // Remove old transaction logs
      updatedTransactions = updatedTransactions.filter(t => !t.note.startsWith(originalCode));
    }

    // Apply new move
    const newTrans: Transaction[] = [];
    const sourceWhName = warehouses.find(w => w.id === fromWarehouse)?.name || 'N/A';
    const destWhName = warehouses.find(w => w.id === toWarehouse)?.name || 'N/A';

    validItems.forEach(item => {
      // 1. Reduce from source
      const srcIdx = updatedProducts.findIndex(p => p.id === item.productId);
      if (srcIdx > -1) {
        updatedProducts[srcIdx].quantity -= item.transferQty;
        newTrans.push({
          id: `t_${Math.random().toString(36).substr(2, 9)}`,
          type: TransactionType.TRANSFER,
          date: new Date(transferDate).toISOString(),
          productId: item.productId,
          quantity: item.transferQty,
          note: `${transferCode} (XUẤT): Chuyển đến ${destWhName}. ${item.note || note}`,
          user: performer,
          warehouseId: fromWarehouse
        });
      }

      // 2. Add to destination
      const destIdx = updatedProducts.findIndex(p => p.sku === item.sku && p.warehouseId === toWarehouse);
      if (destIdx > -1) {
        updatedProducts[destIdx].quantity += item.transferQty;
      } else {
        const sourceProd = products.find(p => p.id === item.productId)!;
        updatedProducts.push({
          ...sourceProd,
          id: `p_${Math.random().toString(36).substr(2, 7)}`,
          warehouseId: toWarehouse,
          quantity: item.transferQty,
          createdAt: new Date().toLocaleDateString('vi-VN')
        });
      }
      newTrans.push({
        id: `t_${Math.random().toString(36).substr(2, 9)}`,
        type: TransactionType.TRANSFER,
        date: new Date(transferDate).toISOString(),
        productId: item.productId,
        quantity: item.transferQty,
        note: `${transferCode} (NHẬP): Nhận từ ${sourceWhName}. ${item.note || note}`,
        user: performer,
        warehouseId: toWarehouse
      });
    });

    setProducts(updatedProducts);
    setTransactions([...updatedTransactions, ...newTrans]);
    setSuccessModal(true);
    
    setTimeout(() => {
      setSuccessModal(false);
      resetForm();
      setView('list');
    }, 1500);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      {/* Dynamic Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">
             {view === 'list' ? 'Quản lý Chuyển kho' : (isEditing ? `Sửa phiếu chuyển: ${originalCode}` : 'Phiếu chuyển kho')}
           </h2>
           <p className="text-xs text-slate-400 mt-1">
             {view === 'list' 
                ? 'Theo dõi quá trình luân chuyển vật tư giữa các địa điểm.' 
                : 'Luân chuyển vật tư giữa các địa điểm kho nội bộ.'}
           </p>
        </div>
        <div className="flex items-center gap-3">
          {view === 'list' ? (
            <>
              <button className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold shadow-sm hover:bg-slate-50 transition-all">
                <FileSpreadsheet size={18} /> Xuất Excel
              </button>
              <button onClick={() => { resetForm(); setView('form'); }} className="flex items-center gap-2 px-6 py-2.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">
                <Plus size={18} /> Lập phiếu chuyển
              </button>
            </>
          ) : (
            <button onClick={() => { resetForm(); setView('list'); }} className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">
              <List size={18} /> Quay lại danh sách
            </button>
          )}
        </div>
      </div>

      {view === 'list' ? (
        <div className="space-y-6">
          {/* Search Bar matching image design */}
          <div className="bg-white p-2 rounded-2xl border border-slate-100 shadow-sm flex items-center">
            <div className="relative group w-full">
              <Search size={22} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
              <input 
                type="text" 
                placeholder="Tìm theo mã phiếu..." 
                className="w-full pl-14 pr-6 py-3.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-all placeholder:text-slate-400"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* List Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/80 text-[11px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">MÃ PHIẾU</th>
                    <th className="px-8 py-5">NGÀY CHUYỂN</th>
                    <th className="px-8 py-5">TỪ KHO</th>
                    <th className="px-8 py-5 text-center"></th>
                    <th className="px-8 py-5">ĐẾN KHO</th>
                    <th className="px-8 py-5 text-center">TRẠNG THÁI</th>
                    <th className="px-8 py-5 text-center">THAO TÁC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredReceipts.length > 0 ? filteredReceipts.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5">
                         <span className="text-sm font-bold text-indigo-600 font-mono tracking-tight">{r.code}</span>
                      </td>
                      <td className="px-8 py-5">
                         <span className="text-sm text-slate-500 font-medium">{r.date}</span>
                      </td>
                      <td className="px-8 py-5">
                         <span className="text-sm font-bold text-slate-700">{r.fromWarehouseName}</span>
                      </td>
                      <td className="px-4 py-5 text-center">
                         <MoveRight size={16} className="text-slate-200 group-hover:text-indigo-400 transition-colors" />
                      </td>
                      <td className="px-8 py-5">
                         <span className="text-sm font-bold text-slate-700">{r.toWarehouseName}</span>
                      </td>
                      <td className="px-8 py-5 text-center">
                         <span className="px-4 py-1 bg-emerald-100 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-tighter">
                           {r.status}
                         </span>
                      </td>
                      <td className="px-8 py-5">
                         <div className="flex items-center justify-center gap-3">
                           <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors" title="In phiếu"><Printer size={18}/></button>
                           <button onClick={() => handleEditReceipt(r)} className="p-2 text-slate-400 hover:text-blue-600 transition-colors" title="Sửa phiếu"><Edit2 size={18}/></button>
                           <button className="p-2 text-slate-400 hover:text-indigo-600 transition-colors" title="Chi tiết"><ChevronRight size={18}/></button>
                         </div>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={7} className="px-8 py-20 text-center text-slate-300 italic font-medium">Không tìm thấy phiếu chuyển kho phù hợp</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Form View */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6 animate-in slide-in-from-left-4 duration-300">
              <div className="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
                <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Thông tin phiếu</h3>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Số phiếu *</label>
                  <div className="flex gap-2">
                     <input type="text" readOnly={isEditing} value={transferCode} onChange={e => setTransferCode(e.target.value)} className={`flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${isEditing ? 'opacity-60' : ''}`} />
                     {!isEditing && (
                       <button onClick={() => setTransferCode(generateNewTransferCode())} className="p-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all border border-slate-200"><Pencil size={18} /></button>
                     )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Calendar size={12}/> Ngày chuyển</label>
                  <input type="date" value={transferDate} onChange={e => setTransferDate(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><User size={12}/> Người thực hiện</label>
                  <input type="text" value={performer} onChange={e => setPerformer(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
                </div>
                <div className="pt-4 border-t border-slate-50 space-y-4">
                  <SearchableSelect label="Kho chuyển đi *" options={warehouseOptions} value={fromWarehouse} onChange={setFromWarehouse} placeholder="Chọn kho đi" icon={<WarehouseIcon size={12}/>} />
                  <div className="flex justify-center -my-2 relative z-10">
                    <div className="bg-white p-1.5 rounded-full border border-slate-100 shadow-sm text-indigo-600">
                      <MoveRight size={20} className="rotate-90 lg:rotate-0"/>
                    </div>
                  </div>
                  <SearchableSelect label="Kho nhận hàng *" options={warehouseOptions} value={toWarehouse} onChange={setToWarehouse} placeholder="Chọn kho đến" icon={<WarehouseIcon size={12}/>} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><StickyNote size={12}/> Ghi chú tổng quát</label>
                  <textarea rows={3} value={note} onChange={e => setNote(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none" placeholder="Lý do chuyển kho..." />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
             <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-full animate-in slide-in-from-right-4 duration-300">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
                     <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Danh sách vật tư chuyển</h3>
                  </div>
                  <button onClick={handleAddItem} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-100 active:scale-95">
                    <Plus size={16} /> Thêm vật tư
                  </button>
                </div>
                <div className="flex-1 overflow-x-auto">
                  {!fromWarehouse ? (
                    <div className="flex flex-col items-center justify-center h-64 text-slate-300 gap-2">
                       <AlertCircle size={40} className="opacity-20" />
                       <p className="text-sm font-bold">Vui lòng chọn Kho đi để hiển thị danh sách hàng hóa</p>
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse min-w-[800px]">
                      <thead>
                        <tr className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                          <th className="px-6 py-4 w-12 text-center">STT</th>
                          <th className="px-6 py-4">Vật tư / Thiết bị</th>
                          <th className="px-6 py-4 w-28 text-center">ĐVT</th>
                          <th className="px-6 py-4 w-28 text-center">Tồn tại kho</th>
                          <th className="px-6 py-4 w-32 text-center">SL Chuyển</th>
                          <th className="px-6 py-4">Ghi chú dòng</th>
                          <th className="px-6 py-4 w-12 text-center"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {items.map((item, index) => (
                          <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4 text-center text-xs text-slate-400">{index + 1}</td>
                            <td className="px-6 py-4">
                              <select value={item.productId} onChange={e => updateItem(item.id, 'productId', e.target.value)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all cursor-pointer">
                                <option value="">-- Chọn hàng hóa --</option>
                                {availableProducts.map(p => (
                                  <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-6 py-4 text-center text-xs text-slate-500">{item.unit}</td>
                            <td className="px-6 py-4 text-center">
                               <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black">{item.stockQty}</span>
                            </td>
                            <td className="px-6 py-4">
                              <input type="number" min="1" max={item.stockQty} value={item.transferQty} onChange={e => updateItem(item.id, 'transferQty', parseInt(e.target.value) || 0)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-center font-black text-indigo-600 focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                            </td>
                            <td className="px-6 py-4">
                              <input type="text" value={item.note} onChange={e => updateItem(item.id, 'note', e.target.value)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none transition-all" placeholder="..." />
                            </td>
                            <td className="px-6 py-4 text-center">
                               <button onClick={() => handleRemoveItem(item.id)} className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"><Trash2 size={16} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-between no-print">
                   <div className="flex items-center gap-2 text-slate-400">
                      <Info size={16}/>
                      <span className="text-xs font-medium italic">Vui lòng kiểm tra kỹ số lượng trước khi chuyển</span>
                   </div>
                   <div className="flex gap-3">
                      <button onClick={() => { resetForm(); setView('list'); }} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all">Hủy bỏ</button>
                      <button onClick={handleSave} className="flex items-center gap-2 px-10 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black shadow-xl shadow-indigo-100 transition-all active:scale-95">
                        <Save size={18} /> {isEditing ? 'CẬP NHẬT PHIẾU' : 'LƯU PHIẾU CHUYỂN'}
                      </button>
                   </div>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      {errorModal.show && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">{errorModal.title}</h3>
            <p className="text-sm text-slate-500 mb-8 whitespace-pre-line leading-relaxed">{errorModal.message}</p>
            <button onClick={() => setErrorModal({ ...errorModal, show: false })} className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">Tôi đã hiểu</button>
          </div>
        </div>
      )}

      {successModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-10 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
              <CheckCircle2 size={48} />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Thành công!</h3>
            <p className="text-sm text-slate-500">Phiếu chuyển kho đã được ghi nhận và tồn kho đã được cập nhật.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockTransfer;
