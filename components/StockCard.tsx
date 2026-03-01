
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  History, 
  Search, 
  Calendar, 
  Printer, 
  FileSpreadsheet, 
  Package, 
  Info, 
  ChevronDown, 
  TrendingUp, 
  TrendingDown,
  Filter
} from 'lucide-react';
import { Product, Transaction, TransactionType, Warehouse, Supplier, Category, SubCategory } from '../types';
import * as XLSX from 'xlsx';

interface StockCardProps {
  products: Product[];
  transactions: Transaction[];
  warehouses: Warehouse[];
  suppliers: Supplier[];
  categories: Category[];
  subCategories: SubCategory[];
}

const SearchableSelect = ({ options, value, onChange, placeholder, label }: { options: { value: string; label: string }[], value: string, onChange: (val: string) => void, placeholder: string, label: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => { if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false); };
    document.addEventListener('mousedown', handleClickOutside); return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const filteredOptions = useMemo(() => options.filter(opt => opt.label.toLowerCase().includes(search.toLowerCase())), [options, search]);
  const selectedOption = options.find(opt => opt.value === value);
  return (
    <div className="space-y-1.5 relative flex-1 min-w-[300px]" ref={wrapperRef}>
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Search size={12} /> {label}</label>
      <div onClick={() => setIsOpen(!isOpen)} className="flex items-center justify-between px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 cursor-pointer hover:border-indigo-400 transition-all shadow-sm">
        <span className={selectedOption ? "text-slate-800" : "text-slate-400"}>{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown size={18} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>
      {isOpen && (
        <div className="absolute z-[100] w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-3 border-b border-slate-100 bg-slate-50"><div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input autoFocus type="text" className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Gõ mã hoặc tên để tìm..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={(e) => e.stopPropagation()} /></div></div>
          <div className="max-h-64 overflow-y-auto custom-scrollbar">{filteredOptions.length > 0 ? filteredOptions.map(opt => (
            <div key={opt.value} onClick={() => { onChange(opt.value); setIsOpen(false); setSearch(''); }} className={`px-4 py-3 text-sm cursor-pointer hover:bg-indigo-50 transition-colors border-b border-slate-50 last:border-0 ${value === opt.value ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}>{opt.label}</div>
          )) : <div className="px-4 py-6 text-sm text-slate-400 italic text-center">Không tìm thấy kết quả</div>}</div>
        </div>
      )}
    </div>
  );
};

const StockCard: React.FC<StockCardProps> = ({ products, transactions, warehouses, suppliers, categories, subCategories }) => {
  const [filters, setFilters] = useState({ 
    mode: 'product' as 'product' | 'category',
    productId: '', 
    subCategoryId: '',
    fromDate: '2026-01-01', 
    toDate: new Date().toISOString().split('T')[0] 
  });

  const selectedProduct = useMemo(() => products.find(p => p.id === filters.productId), [products, filters.productId]);
  const selectedSubCategory = useMemo(() => subCategories.find(s => s.id === filters.subCategoryId) || categories.find(c => c.id === filters.subCategoryId), [subCategories, categories, filters.subCategoryId]);

  const cardData = useMemo(() => {
    if (filters.mode === 'product' && !filters.productId) return null;
    if (filters.mode === 'category' && !filters.subCategoryId) return null;

    const fromDate = new Date(filters.fromDate);
    const toDate = new Date(filters.toDate);
    toDate.setHours(23, 59, 59, 999);

    let filteredTransactions: Transaction[] = [];
    let title = '';
    let subtitle = '';

    if (filters.mode === 'product') {
      filteredTransactions = transactions.filter(t => t.productId === filters.productId);
      title = selectedProduct?.name || '';
      subtitle = `SKU: ${selectedProduct?.sku} | ĐVT: ${selectedProduct?.unit}`;
    } else {
      const productsInCat = products.filter(p => p.categoryId === filters.subCategoryId);
      const productIds = new Set(productsInCat.map(p => p.id));
      filteredTransactions = transactions.filter(t => productIds.has(t.productId));
      title = `NHÓM: ${selectedSubCategory?.name}`;
      subtitle = `Số lượng mặt hàng: ${productsInCat.length}`;
    }

    const sortedTransactions = [...filteredTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const openingBalance = sortedTransactions
      .filter(t => new Date(t.date) < fromDate)
      .reduce((acc, t) => acc + (t.type === TransactionType.IMPORT ? t.quantity : -t.quantity), 0);

    const rangeTransactions = sortedTransactions.filter(t => {
      const d = new Date(t.date);
      return d >= fromDate && d <= toDate;
    });

    let currentBalance = openingBalance;
    const history = rangeTransactions.map(t => {
      const change = t.type === TransactionType.IMPORT ? t.quantity : -t.quantity;
      currentBalance += change;
      const product = products.find(p => p.id === t.productId);
      return { 
        ...t, 
        change, 
        balanceAfter: currentBalance,
        productName: product?.name || 'N/A',
        productSku: product?.sku || 'N/A'
      };
    });

    return { openingBalance, history, closingBalance: currentBalance, title, subtitle };
  }, [filters, transactions, products, selectedProduct, selectedSubCategory]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6 no-print">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-lg"><History size={20} /></div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Thẻ kho (Stock Card)</h2>
              <p className="text-xs text-slate-400">Truy xuất lịch sử biến động chi tiết của từng hàng hóa hoặc nhóm danh mục</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl mr-4">
              <button 
                onClick={() => setFilters({...filters, mode: 'product'})}
                className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${filters.mode === 'product' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Theo hàng hóa
              </button>
              <button 
                onClick={() => setFilters({...filters, mode: 'category'})}
                className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${filters.mode === 'category' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Theo nhóm danh mục
              </button>
            </div>
            <button onClick={() => window.print()} className="px-4 py-2 bg-white border rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors">
              <Printer size={16} className="inline mr-2"/> In thẻ kho
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-6 pt-4 border-t border-slate-50">
          {filters.mode === 'product' ? (
            <SearchableSelect 
              label="Chọn hàng hóa / vật tư *" 
              options={products.map(p => ({ value: p.id, label: `${p.sku} - ${p.name}` }))} 
              value={filters.productId} 
              onChange={(val) => setFilters({...filters, productId: val})} 
              placeholder="Gõ để tìm nhanh..." 
            />
          ) : (
            <SearchableSelect 
              label="Chọn nhóm danh mục *" 
              options={[
                ...categories.map(c => ({ value: c.id, label: `📁 [DANH MỤC] ${c.name}` })),
                ...subCategories.map(s => ({ value: s.id, label: `↳ [NHÓM CON] ${s.name}` }))
              ]} 
              value={filters.subCategoryId} 
              onChange={(val) => setFilters({...filters, subCategoryId: val})} 
              placeholder="Chọn danh mục hoặc nhóm con..." 
            />
          )}
          <div className="space-y-1.5 w-48">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Calendar size={12} /> Từ ngày</label>
            <input type="date" value={filters.fromDate} onChange={(e) => setFilters({...filters, fromDate: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="space-y-1.5 w-48">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Calendar size={12} /> Đến ngày</label>
            <input type="date" value={filters.toDate} onChange={(e) => setFilters({...filters, toDate: e.target.value})} className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        {(filters.mode === 'product' && !filters.productId) || (filters.mode === 'category' && !filters.subCategoryId) ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-12">
            <Filter size={48} className="opacity-20 mb-4" />
            <p className="text-sm font-medium">Vui lòng chọn {filters.mode === 'product' ? 'một hàng hóa' : 'một nhóm danh mục'} để xem thẻ kho</p>
          </div>
        ) : cardData ? (
          <>
            <div className="p-8 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
               <div>
                 <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{cardData.title}</h3>
                 <p className="text-sm font-mono font-bold text-indigo-600 mt-1">{cardData.subtitle}</p>
               </div>
               <div className="grid grid-cols-3 gap-4 min-w-[300px]">
                  <div className="bg-white p-4 rounded-xl border text-center shadow-sm"><p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Dư đầu</p><p className="text-lg font-black">{cardData.openingBalance}</p></div>
                  <div className="bg-indigo-50 p-4 rounded-xl border-indigo-100 text-center shadow-sm"><p className="text-[10px] font-bold text-indigo-400 uppercase mb-1">Thay đổi</p><p className={`text-lg font-black ${cardData.closingBalance - cardData.openingBalance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{cardData.closingBalance - cardData.openingBalance > 0 ? '+' : ''}{cardData.closingBalance - cardData.openingBalance}</p></div>
                  <div className="bg-slate-800 p-4 rounded-xl text-center text-white shadow-sm"><p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Tồn cuối</p><p className="text-lg font-black">{cardData.closingBalance}</p></div>
               </div>
            </div>
            <div className="flex-1 overflow-x-auto">
               <table className="w-full text-left border-collapse">
                  <thead>
                     <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">
                        <th className="px-6 py-4 w-12">STT</th>
                        <th className="px-6 py-4 w-32">Ngày</th>
                        {filters.mode === 'category' && <th className="px-6 py-4">Hàng hóa</th>}
                        <th className="px-6 py-4">Số chứng từ</th>
                        <th className="px-6 py-4">Loại giao dịch</th>
                        <th className="px-6 py-4">Số lượng +/-</th>
                        <th className="px-6 py-4 bg-indigo-50/30">Tồn cuối kỳ</th>
                        <th className="px-6 py-4">Ghi chú</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                     <tr className="bg-indigo-50/20 italic font-bold text-indigo-700">
                        <td className="px-6 py-4 text-center">-</td>
                        <td className="px-6 py-4 text-center">{new Date(filters.fromDate).toLocaleDateString('vi-VN')}</td>
                        {filters.mode === 'category' && <td className="px-6 py-4 text-center">-</td>}
                        <td colSpan={3} className="px-6 py-4 text-center uppercase tracking-widest">SỐ DƯ ĐẦU KỲ</td>
                        <td className="px-6 py-4 text-center bg-indigo-50/50">{cardData.openingBalance}</td>
                        <td className="px-6 py-4">-</td>
                     </tr>
                     {cardData.history.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50 text-center">
                           <td className="px-6 py-4 text-slate-400">{idx + 1}</td>
                           <td className="px-6 py-4">{new Date(item.date).toLocaleDateString('vi-VN')}</td>
                           {filters.mode === 'category' && (
                             <td className="px-6 py-4 text-left">
                               <div className="font-bold text-slate-700">{(item as any).productName}</div>
                               <div className="text-[10px] text-slate-400 font-mono">{(item as any).productSku}</div>
                             </td>
                           )}
                           <td className="px-6 py-4 font-mono font-bold">{item.note.split(':')[0]}</td>
                           <td className="px-6 py-4"><span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${item.type === TransactionType.IMPORT ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>{item.type === TransactionType.IMPORT ? 'NHẬP' : 'XUẤT'}</span></td>
                           <td className={`px-6 py-4 font-black ${item.change > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{item.change > 0 ? '+' : ''}{item.change}</td>
                           <td className="px-6 py-4 font-black text-slate-800 bg-indigo-50/20">{item.balanceAfter}</td>
                           <td className="px-6 py-4 text-left italic text-slate-400 truncate max-w-[200px]">{item.note}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};

export default StockCard;
