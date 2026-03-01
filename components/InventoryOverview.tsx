
import React, { useState, useMemo } from 'react';
import { Product, Category, SubCategory, Warehouse, Transaction, TransactionType, Department } from '../types';
import { 
  Search, 
  Filter, 
  Warehouse as WarehouseIcon, 
  Tag, 
  FileSpreadsheet,
  Package,
  Layers,
  Monitor,
  ChevronDown,
  ArrowUpDown,
  Eye,
  X,
  Info,
  Download,
  History,
  Printer,
  ClipboardList
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface InventoryOverviewProps {
  products: Product[];
  categories: Category[];
  subCategories: SubCategory[];
  warehouses: Warehouse[];
  transactions: Transaction[];
  departments: Department[];
}

interface GroupedData {
  categoryId: string;
  parentCategoryName: string;
  subCategoryName: string;
  equipmentNames: string[];
  computerNames: string[];
  totalQuantity: number;
  unit: string;
  warehouseNames: string[];
  status: string;
  items: Product[]; // Lưu danh sách các mặt hàng thuộc nhóm này
}

const InventoryOverview: React.FC<InventoryOverviewProps> = ({ products, categories, subCategories, warehouses, transactions, departments }) => {
  const getSpecificInfo = (item: any) => {
    if (item.isComputer) {
      const parts = [];
      if (item.cpu) parts.push(`CPU: ${item.cpu}`);
      if (item.ram) parts.push(`RAM: ${item.ram}`);
      if (item.ssd) parts.push(`SSD: ${item.ssd}`);
      if (item.hdd) parts.push(`HDD: ${item.hdd}`);
      return parts.join(' | ') || '-';
    }
    if (item.isEquipment) {
      return item.serial ? `S/N: ${item.serial}` : '-';
    }
    return '-';
  };

  const getLatestDate = (productId: string, type: TransactionType) => {
    if (!transactions) return '-';
    const filtered = transactions.filter(t => t.productId === productId && t.type === type);
    if (filtered.length === 0) return '-';
    const latest = [...filtered].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    return new Date(latest.date).toLocaleDateString('vi-VN');
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState<{ key: keyof GroupedData; direction: 'asc' | 'desc' } | null>(null);
  
  // State để quản lý việc xem chi tiết một nhóm
  const [viewingGroupInfo, setViewingGroupInfo] = useState<GroupedData | null>(null);
  // State xem danh sách mặt hàng trong nhóm
  const [viewingGroup, setViewingGroup] = useState<GroupedData | null>(null);
  // State xem chi tiết một mặt hàng cụ thể
  const [viewingIndividualProduct, setViewingIndividualProduct] = useState<Product | null>(null);
  // State xem chi tiết chứng từ
  const [viewingDocumentTransactions, setViewingDocumentTransactions] = useState<Transaction[] | null>(null);
  const [viewingDocumentCode, setViewingDocumentCode] = useState<string | null>(null);

  // Helper cho giao dịch nhóm
  const getGroupTransactions = (itemIds: string[]) => {
    return transactions
      .filter(t => itemIds.includes(t.productId))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  // Helper gộp giao dịch theo số chứng từ cho Modal A
  const getAggregatedGroupTransactions = (itemIds: string[]) => {
    const filtered = transactions.filter(t => itemIds.includes(t.productId));
    const map = new Map<string, any>();
    
    filtered.forEach(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      const code = codeMatch ? codeMatch[1] : '---';
      // Group by code, type, dept, and warehouse
      const key = `${code}-${t.type}-${t.departmentId}-${t.warehouseId}`;
      
      if (map.has(key)) {
        const existing = map.get(key);
        existing.quantity += t.quantity;
        existing.allTransactions.push(t);
      } else {
        map.set(key, { ...t, code, allTransactions: [t] });
      }
    });
    
    return Array.from(map.values()).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  // Logic gộp dữ liệu theo categoryId
  const groupedData = useMemo(() => {
    const map = new Map<string, GroupedData>();

    products.forEach(p => {
      // Lọc theo kho (nếu có filter kho)
      if (warehouseFilter !== 'all' && p.warehouseId !== warehouseFilter) return;
      // Lọc theo category (nếu có filter category)
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return;

      const sub = subCategories.find(s => s.id === p.categoryId);
      const cat = sub ? categories.find(c => c.id === sub.parentId) : categories.find(c => c.id === p.categoryId);
      
      const key = p.categoryId;
      const existing = map.get(key);

      const whName = warehouses.find(w => w.id === p.warehouseId)?.name || 'N/A';

      if (existing) {
        existing.totalQuantity += p.quantity;
        existing.items.push(p);
        if (p.isEquipment && !existing.equipmentNames.includes(p.name)) {
          existing.equipmentNames.push(p.name);
        }
        if (p.isComputer && !existing.computerNames.includes(p.name)) {
          existing.computerNames.push(p.name);
        }
        if (!existing.warehouseNames.includes(whName)) {
          existing.warehouseNames.push(whName);
        }
      } else {
        map.set(key, {
          categoryId: key,
          parentCategoryName: cat?.name || 'N/A',
          subCategoryName: sub?.name || '',
          equipmentNames: p.isEquipment ? [p.name] : [],
          computerNames: p.isComputer ? [p.name] : [],
          totalQuantity: p.quantity,
          unit: p.unit,
          warehouseNames: [whName],
          status: p.status === 'active' ? 'Hoạt động' : 'Tạm dừng',
          items: [p]
        });
      }
    });

    let result = Array.from(map.values());

    // Filter tìm kiếm
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(item => 
        item.parentCategoryName.toLowerCase().includes(lowerSearch) ||
        item.subCategoryName.toLowerCase().includes(lowerSearch) ||
        item.equipmentNames.some(name => name.toLowerCase().includes(lowerSearch)) ||
        item.computerNames.some(name => name.toLowerCase().includes(lowerSearch)) ||
        item.items.some(p => p.sku.toLowerCase().includes(lowerSearch) || p.name.toLowerCase().includes(lowerSearch))
      );
    }

    // Sắp xếp
    if (sortConfig) {
      result.sort((a, b) => {
        const valA = a[sortConfig.key];
        const valB = b[sortConfig.key];
        
        if (Array.isArray(valA) && Array.isArray(valB)) {
          const strA = valA.join(', ');
          const strB = valB.join(', ');
          return sortConfig.direction === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
        }

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
        }

        const strA = String(valA || '');
        const strB = String(valB || '');
        return sortConfig.direction === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
      });
    }

    return result;
  }, [products, categories, subCategories, warehouses, searchTerm, categoryFilter, warehouseFilter, sortConfig]);

  const handleSort = (key: keyof GroupedData) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleExportExcel = () => {
    const data = groupedData.map((g, i) => ({
      "STT": i + 1,
      "Nhóm danh mục": g.parentCategoryName,
      "Danh mục con": g.subCategoryName,
      "Số lượng tổng": g.totalQuantity,
      "ĐVT": g.unit,
      "Kho": g.warehouseNames.join(', '),
      "Trạng thái": g.status
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "TongQuanTonKho_Gop");
    XLSX.writeFile(wb, "BaoCao_TongQuan_GopNhom.xlsx");
  };

  const handleExportDetailExcel = (group: GroupedData) => {
    const data = group.items.map((item, i) => ({
      "STT": i + 1,
      "Mã SKU": item.sku,
      "Tên vật tư / Thiết bị": item.name,
      "Model": (item as any).model || '',
      "Hãng SX": (item as any).brand || '',
      "Serial": (item as any).serial || '',
      "Thông tin riêng": getSpecificInfo(item),
      "Ngày nhập cuối": getLatestDate(item.id, TransactionType.IMPORT),
      "Ngày xuất cuối": getLatestDate(item.id, TransactionType.EXPORT),
      "Số lượng": item.quantity,
      "Đơn vị tính": item.unit,
      "Kho lưu trữ": warehouses.find(w => w.id === item.warehouseId)?.name || 'N/A',
      "Trạng thái": item.status === 'active' ? 'Hoạt động' : 'Tạm dừng',
      "Ghi chú": item.note || ''
    }));

    const header = [
      [`BÁO CÁO CHI TIẾT MẶT HÀNG: ${group.parentCategoryName.toUpperCase()}`],
      [`Danh mục con: ${group.subCategoryName || '---'}`],
      [`Ngày xuất báo cáo: ${new Date().toLocaleDateString('vi-VN')}`],
      [] // Empty row
    ];

    const ws = XLSX.utils.aoa_to_sheet(header);
    XLSX.utils.sheet_add_json(ws, data, { origin: "A5" });
    
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ChiTiet");
    XLSX.writeFile(wb, `ChiTiet_${group.parentCategoryName.replace(/\s+/g, '_')}.xlsx`);
  };

  // Helper cho chi tiết sản phẩm cá nhân
  const getLatestCode = (productId: string, type: TransactionType) => {
    if (!transactions) return '-';
    const latest = transactions
      .filter(t => t.productId === productId && t.type === type)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    if (!latest) return '-';
    const codeMatch = latest.note.match(/^([A-Z0-9-]+)/);
    return codeMatch ? codeMatch[1] : 'Hệ thống';
  };

  const handleExportIndividualHistory = (product: Product) => {
    const pTrans = transactions.filter(t => t.productId === product.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    const catName = categories.find(c => c.id === product.categoryId)?.name || subCategories.find(s => s.id === product.categoryId)?.name || 'N/A';
    const whName = warehouses.find(w => w.id === product.warehouseId)?.name || 'N/A';

    const metadata = [
      ["BÁO CÁO CHI TIẾT HÀNG HÓA & LỊCH SỬ CẤP PHÁT"],
      [""],
      ["THÔNG TIN HÀNG HÓA"],
      ["MÃ SKU", product.sku, "TÊN HÀNG HÓA", product.name],
      ["QUY CÁCH", product.unit, "DANH MỤC", catName],
      ["KHO", whName, "TRẠNG THÁI", product.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'],
      ["NGÀY NHẬP CUỐI", getLatestDate(product.id, TransactionType.IMPORT), "NGÀY XUẤT CUỐI", getLatestDate(product.id, TransactionType.EXPORT)],
      [""],
      ["TỔN KHO & CHỨNG TỪ GẦN NHẤT"],
      ["TỒN KHO HIỆN TẠI", `${product.quantity} ${product.unit}`, "MÃ NHẬP CUỐI", getLatestCode(product.id, TransactionType.IMPORT)],
      ["MÃ XUẤT CUỐI", getLatestCode(product.id, TransactionType.EXPORT), "MÃ KIỂM CUỐI", getLatestCode(product.id, TransactionType.ADJUST)],
      [""],
      ["LỊCH SỬ CẤP PHÁT (CHI TIẾT GIAO DỊCH)"],
      ["NGÀY NHẬP", "NGÀY XUẤT", "LOẠI", "SỐ CHỨNG TỪ", "KHOA PHÒNG", "MODEL", "HÃNG SX", "SERIAL", "THÔNG TIN RIÊNG", "SỐ LƯỢNG", "ĐVT"]
    ];

    const rows = pTrans.map(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      const code = codeMatch ? codeMatch[1] : 'N/A';
      return [
        t.type === TransactionType.IMPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-',
        t.type === TransactionType.EXPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-',
        t.type === TransactionType.IMPORT ? 'Nhập kho' : t.type === TransactionType.EXPORT ? 'Xuất kho' : t.type === TransactionType.ADJUST ? 'Điều chỉnh' : 'Chuyển kho',
        code,
        departments.find(d => d.id === t.departmentId)?.name || '---',
        (product as any).model || '',
        (product as any).brand || '',
        (product as any).serial || '',
        getSpecificInfo(product),
        t.quantity,
        product.unit
      ];
    });

    const ws = XLSX.utils.aoa_to_sheet([...metadata, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "LichSu");
    XLSX.writeFile(wb, `LichSu_${product.sku}.xlsx`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Tổng quan tồn kho (Gộp nhóm)</h2>
          <p className="text-xs text-slate-500 mt-1">Dữ liệu được tự động gộp theo danh mục để dễ dàng theo dõi tổng số lượng</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Tìm kiếm..." 
              className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none w-64 transition-all shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
          >
            <FileSpreadsheet size={18} /> Xuất Báo Cáo
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-4 no-print items-center">
        <div className="flex items-center gap-2 pr-2 border-r border-slate-100">
          <Filter size={14} className="text-slate-400" />
          <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">Bộ lọc:</span>
        </div>
        
        <div className="flex items-center gap-2">
          <WarehouseIcon size={14} className="text-slate-400" />
          <select 
            value={warehouseFilter} 
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option key="all-warehouses" value="all">TẤT CẢ KHO</option>
            {warehouses.map(w => <option key={`wh-${w.id}`} value={w.id}>{w.name}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Tag size={14} className="text-slate-400" />
          <select 
            value={categoryFilter} 
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option key="all-categories" value="all">TẤT CẢ NHÓM DANH MỤC</option>
            {categories.map(c => <option key={`cat-${c.id}`} value={c.id}>{c.name}</option>)}
            {subCategories.map(s => <option key={`sub-${s.id}`} value={s.id}>-- {s.name}</option>)}
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden min-h-[600px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center w-12">STT</th>
                <th onClick={() => handleSort('parentCategoryName')} className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest cursor-pointer hover:bg-slate-100 transition-colors">
                  <div className="flex items-center gap-1">Nhóm danh mục <ArrowUpDown size={12} className="opacity-30" /></div>
                </th>
                <th onClick={() => handleSort('totalQuantity')} className="px-6 py-5 text-[10px] font-black text-indigo-600 uppercase tracking-widest text-center cursor-pointer hover:bg-slate-100 transition-colors">
                  <div className="flex items-center justify-center gap-1">Số lượng tổng <ArrowUpDown size={12} className="opacity-30" /></div>
                </th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Kho</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Trạng thái</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupedData.length > 0 ? groupedData.map((g, idx) => (
                <tr 
                  key={g.categoryId} 
                  onClick={() => setViewingGroupInfo(g)}
                  className="hover:bg-indigo-50/30 transition-colors group cursor-pointer"
                >
                  <td className="px-4 py-4 text-center text-xs text-slate-400 font-bold">{idx + 1}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-indigo-600 group-hover:underline decoration-indigo-300">{g.parentCategoryName}</span>
                      {g.subCategoryName && <span className="text-[10px] text-slate-400 italic">Con: {g.subCategoryName}</span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-4 py-1 rounded-lg text-xs font-black min-w-[60px] inline-block bg-indigo-600 text-white shadow-sm">
                      {g.totalQuantity} {g.unit}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {g.warehouseNames.map((wh, i) => (
                        <div key={`wh-group-${g.categoryId}-${i}`} className="flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          <WarehouseIcon size={10} className="text-slate-400" />
                          {wh}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tight ${g.status === 'Hoạt động' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                      {g.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setViewingGroupInfo(g); }}
                      className="p-2 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" 
                      title="Xem thông tin nhóm"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={8} className="py-32 text-center text-slate-300 italic font-medium">
                    <div className="flex flex-col items-center gap-3">
                      <Package size={48} className="opacity-10" />
                      <p>Không có dữ liệu tồn kho nào được tìm thấy</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thông tin nhóm (Bảng chính - Tổng quan gộp nhóm) */}
      {viewingGroupInfo && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
                  <Info size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800 uppercase tracking-tight">
                    Thông tin nhóm: <span className="text-indigo-600 font-black">{viewingGroupInfo.parentCategoryName}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {viewingGroupInfo.subCategoryName ? `Danh mục con: ${viewingGroupInfo.subCategoryName}` : 'Thông tin tổng quát của nhóm'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setViewingGroupInfo(null)}
                className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl transition-all shadow-md active:scale-95"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-auto p-8 custom-scrollbar space-y-8">
              {/* Section 1: Thông tin & Tồn kho */}
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                  <Package size={14} /> THÔNG TIN & TỒN KHO NHÓM
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TÊN NHÓM</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingGroupInfo.parentCategoryName}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">DANH MỤC CON</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingGroupInfo.subCategoryName || '---'}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TỒN KHO TỔNG</div><div className="px-4 py-3 text-sm font-black text-indigo-600 text-right">{viewingGroupInfo.totalQuantity} {viewingGroupInfo.unit}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">SỐ MẶT HÀNG</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingGroupInfo.items.length} loại</div></div>
                </div>
              </div>

              {/* Section 2: Lịch sử cấp phát (Chứng từ gần nhất) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                    <History size={14} /> LỊCH SỬ CẤP PHÁT
                  </h4>
                  <button 
                    onClick={() => {
                      const gTrans = getAggregatedGroupTransactions(viewingGroupInfo.items.map(i => i.id));
                      
                      // Metadata section matching the UI sections
                      const metadata = [
                        ["BÁO CÁO THÔNG TIN NHÓM & LỊCH SỬ CẤP PHÁT"],
                        [""],
                        ["THÔNG TIN & TỒN KHO NHÓM"],
                        ["TÊN NHÓM", viewingGroupInfo.parentCategoryName, "DANH MỤC CON", viewingGroupInfo.subCategoryName || '---'],
                        ["TỒN KHO TỔNG", `${viewingGroupInfo.totalQuantity} ${viewingGroupInfo.unit}`, "SỐ MẶT HÀNG", `${viewingGroupInfo.items.length} loại`],
                        [""],
                        ["LỊCH SỬ CẤP PHÁT (TỔNG QUAN CHỨNG TỪ)"],
                        ["NGÀY NHẬP", "NGÀY XUẤT", "LOẠI", "SỐ CHỨNG TỪ", "KHOA PHÒNG", "MODEL", "HÃNG SX", "SERIAL", "THÔNG TIN RIÊNG", "SỐ LƯỢNG", "ĐVT"]
                      ];

                      // Data rows for aggregated transactions
                      const rows = gTrans.map(t => {
                        const product = viewingGroupInfo.items.find(i => i.id === t.productId);
                        return [
                          t.type === TransactionType.IMPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-',
                          t.type === TransactionType.EXPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-',
                          t.type === TransactionType.IMPORT ? 'Nhập kho' : t.type === TransactionType.EXPORT ? 'Xuất kho' : 'Khác',
                          t.code,
                          departments.find(d => d.id === t.departmentId)?.name || '---',
                          (product as any)?.model || '',
                          (product as any)?.brand || '',
                          (product as any)?.serial || '',
                          getSpecificInfo(product),
                          t.quantity,
                          product?.unit || '---'
                        ];
                      });

                      const ws = XLSX.utils.aoa_to_sheet([...metadata, ...rows]);
                      const wb = XLSX.utils.book_new();
                      XLSX.utils.book_append_sheet(wb, ws, "LichSuNhom");
                      XLSX.writeFile(wb, `BaoCao_Nhom_${viewingGroupInfo.parentCategoryName.replace(/\s+/g, '_')}.xlsx`);
                    }}
                    className="flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl text-[10px] font-bold transition-all border border-emerald-100 shadow-sm"
                  >
                    <FileSpreadsheet size={16} /> Xuất Excel
                  </button>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">NGÀY NHẬP</th>
                        <th className="px-4 py-3">NGÀY XUẤT</th>
                        <th className="px-4 py-3">LOẠI</th>
                        <th className="px-4 py-3">SỐ CHỨNG TỪ</th>
                        <th className="px-4 py-3">KHOA PHÒNG</th>
                        <th className="px-4 py-3">MODEL</th>
                        <th className="px-4 py-3">HÃNG SX</th>
                        <th className="px-4 py-3">SERIAL</th>
                        <th className="px-4 py-3">THÔNG TIN RIÊNG</th>
                        <th className="px-4 py-3 text-center">SỐ LƯỢNG</th>
                        <th className="px-4 py-3 text-center">ĐVT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px]">
                      {getAggregatedGroupTransactions(viewingGroupInfo.items.map(i => i.id)).slice(0, 10).map((t) => {
                        const product = viewingGroupInfo.items.find(i => i.id === t.productId);
                        return (
                          <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-3 font-medium text-slate-500">{t.type === TransactionType.IMPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-'}</td>
                            <td className="px-4 py-3 font-medium text-slate-500">{t.type === TransactionType.EXPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-'}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                t.type === TransactionType.IMPORT ? 'bg-rose-100 text-rose-600' : 
                                t.type === TransactionType.EXPORT ? 'bg-indigo-100 text-indigo-600' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {t.type === TransactionType.IMPORT ? 'NHẬP KHO' : t.type === TransactionType.EXPORT ? 'XUẤT KHO' : 'KHÁC'}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-700 font-mono">
                              <button 
                                onClick={() => {
                                  setViewingDocumentCode(t.code);
                                  setViewingDocumentTransactions(t.allTransactions);
                                }}
                                className="hover:text-indigo-600 hover:underline transition-colors text-left"
                              >
                                {t.code}
                              </button>
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-800">{departments.find(d => d.id === t.departmentId)?.name || '---'}</td>
                            <td className="px-4 py-3 text-slate-600">{(product as any)?.model || '-'}</td>
                            <td className="px-4 py-3 text-slate-600">{(product as any)?.brand || '-'}</td>
                            <td className="px-4 py-3 text-slate-600">{(product as any)?.serial || '-'}</td>
                            <td className="px-4 py-3 text-slate-400">{getSpecificInfo(product)}</td>
                            <td className="px-4 py-3 text-center font-black text-slate-700">{t.quantity}</td>
                            <td className="px-4 py-3 text-center italic text-slate-400">{product?.unit || '---'}</td>
                          </tr>
                        );
                      })}
                      {getAggregatedGroupTransactions(viewingGroupInfo.items.map(i => i.id)).length === 0 && (
                        <tr><td colSpan={7} className="p-8 text-center text-slate-300 italic">Chưa có giao dịch nào</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 3: Lịch sử cấp phát (Button to open Modal B) */}
              <div className="pt-4">
                <button 
                  onClick={() => {
                    setViewingGroup(viewingGroupInfo);
                    setViewingGroupInfo(null);
                  }}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-xl transition-all active:scale-[0.98] group"
                >
                  <History size={20} className="group-hover:rotate-[-45deg] transition-transform" />
                  LỊCH SỬ CẤP PHÁT & DANH SÁCH CHI TIẾT
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xem chi tiết danh sách hàng hóa trong nhóm (Hình 2 style) */}
      {viewingGroup && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-5xl h-[85vh] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
                  <Package size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800 uppercase tracking-tight">
                    Chi tiết mặt hàng: <span className="text-indigo-600 font-black">{viewingGroup.parentCategoryName}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {viewingGroup.subCategoryName ? `Danh mục con: ${viewingGroup.subCategoryName}` : 'Tất cả mặt hàng thuộc nhóm'} • Tổng {viewingGroup.items.length} mặt hàng
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => handleExportDetailExcel(viewingGroup)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  <FileSpreadsheet size={18} /> Xuất Excel Chi Tiết
                </button>
                <button 
                  onClick={() => setViewingGroup(null)}
                  className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl transition-all shadow-md active:scale-95"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Modal Content - Table (Matching Image 2) */}
            <div className="flex-1 overflow-auto p-8 custom-scrollbar">
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">
                      <th className="px-6 py-5 w-12 text-center">STT</th>
                      <th className="px-6 py-5">MÃ SKU</th>
                      <th className="px-6 py-5">TÊN VẬT TƯ / THIẾT BỊ</th>
                      <th className="px-6 py-5">MODEL</th>
                      <th className="px-6 py-5">HÃNG SX</th>
                      <th className="px-6 py-5">SERIAL</th>
                      <th className="px-6 py-5">THÔNG TIN RIÊNG</th>
                      <th className="px-6 py-5">NGÀY NHẬP</th>
                      <th className="px-6 py-5">NGÀY XUẤT</th>
                      <th className="px-6 py-5 text-center">SỐ LƯỢNG</th>
                      <th className="px-6 py-5">KHO LƯU TRỮ</th>
                      <th className="px-6 py-5 text-center">TRẠNG THÁI</th>
                      <th className="px-6 py-5 text-center">XEM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewingGroup.items.map((item, i) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-center text-xs text-slate-400 font-bold">{i + 1}</td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => setViewingIndividualProduct(item)}
                            className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-100 hover:bg-indigo-100 transition-colors underline decoration-indigo-300"
                          >
                            {item.sku}
                          </button>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {item.isComputer ? <Monitor size={14} className="text-emerald-500" /> : item.isEquipment ? <Layers size={14} className="text-sky-500" /> : <Package size={14} className="text-slate-400" />}
                            <span className="text-sm font-bold text-slate-700">{item.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500">{(item as any).model || '-'}</td>
                        <td className="px-6 py-4 text-xs text-slate-500">{(item as any).brand || '-'}</td>
                        <td className="px-6 py-4 text-xs text-slate-500">{(item as any).serial || '-'}</td>
                        <td className="px-6 py-4 text-[10px] text-slate-400">{getSpecificInfo(item)}</td>
                        <td className="px-6 py-4 text-xs font-bold text-indigo-600">{getLatestDate(item.id, TransactionType.IMPORT)}</td>
                        <td className="px-6 py-4 text-xs font-bold text-rose-600">{getLatestDate(item.id, TransactionType.EXPORT)}</td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-sm">
                            <span className="font-black text-slate-800">{item.quantity}</span> <span className="text-[10px] font-bold text-slate-400 ml-0.5">{item.unit}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-slate-600">
                            <WarehouseIcon size={12} className="text-slate-400" />
                            <span className="text-xs font-bold uppercase">
                              {warehouses.find(w => w.id === item.warehouseId)?.name || 'N/A'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${item.status === 'active' ? 'bg-[#4ade80]/20 text-emerald-600 border border-[#4ade80]/30' : 'bg-slate-100 text-slate-400'}`}>
                            {item.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button 
                            onClick={() => setViewingIndividualProduct(item)}
                            className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all border border-slate-100"
                            title="Xem chi tiết và lịch sử"
                          >
                            <Eye size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-500">
                <Info size={16} />
                <span className="text-xs font-medium italic">Nhấn vào <span className="font-bold text-indigo-600">Mã SKU</span> hoặc biểu tượng con mắt để xem lịch sử cấp phát và thông tin chi tiết từng vật tư.</span>
              </div>
              <button 
                onClick={() => setViewingGroup(null)}
                className="px-8 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
              >
                Đóng danh sách
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chi tiết cá nhân mặt hàng (Hình 1 style) */}
      {viewingIndividualProduct && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-xl w-full max-w-5xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[95vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
                  <Package size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    Chi tiết mặt hàng: <span className="text-indigo-600 font-black">{viewingIndividualProduct.name}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 uppercase tracking-tighter font-bold">
                    Danh mục con: {subCategories.find(s => s.id === viewingIndividualProduct.categoryId)?.name || '---'} • Tổng 1 mặt hàng
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setViewingIndividualProduct(null)}
                  className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl transition-all shadow-md active:scale-95"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-8 overflow-y-auto custom-scrollbar flex-1 bg-[#f1f5f9]/30">
              {/* SECTION: THÔNG TIN HÀNG HÓA */}
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                  <Info size={14} /> THÔNG TIN HÀNG HÓA
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ SKU</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right font-mono">{viewingIndividualProduct.sku}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TÊN HÀNG HÓA</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingIndividualProduct.name}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">QUY CÁCH</div><div className="px-4 py-3 text-sm font-black text-slate-700 text-right">{viewingIndividualProduct.unit || 'Cái'}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">DANH MỤC</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{subCategories.find(s => s.id === viewingIndividualProduct.categoryId)?.name || '---'}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">KHO</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{warehouses.find(w => w.id === viewingIndividualProduct.warehouseId)?.name || '---'}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TRẠNG THÁI</div><div className="px-4 py-3 text-right"><span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#4ade80] text-emerald-800`}>{viewingIndividualProduct.status === 'active' ? 'HOẠT ĐỘNG' : 'TẠM DỪNG'}</span></div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">NGÀY NHẬP CUỐI</div><div className="px-4 py-3 text-sm font-bold text-indigo-600 text-right">{getLatestDate(viewingIndividualProduct.id, TransactionType.IMPORT)}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">NGÀY XUẤT CUỐI</div><div className="px-4 py-3 text-sm font-bold text-rose-600 text-right">{getLatestDate(viewingIndividualProduct.id, TransactionType.EXPORT)}</div></div>
                </div>
              </div>

              {/* SECTION: TỔN KHO & CHỨNG TỪ GẦN NHẤT */}
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                  <ClipboardList size={14} /> TỒN KHO & CHỨNG TỪ GẦN NHẤT
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TỒN KHO HIỆT TẠI</div><div className="px-4 py-3 text-sm font-black text-slate-700 text-right">{viewingIndividualProduct.quantity} {viewingIndividualProduct.unit}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ NHẬP CUỐI</div><div className="px-4 py-3 text-sm font-bold text-indigo-600 text-right font-mono">{getLatestCode(viewingIndividualProduct.id, TransactionType.IMPORT)}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ XUẤT CUỐI</div><div className="px-4 py-3 text-sm font-bold text-rose-600 text-right font-mono">{getLatestCode(viewingIndividualProduct.id, TransactionType.EXPORT)}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">MÃ KIỂM CUỐI</div><div className="px-4 py-3 text-sm font-bold text-amber-600 text-right font-mono">{getLatestCode(viewingIndividualProduct.id, TransactionType.ADJUST)}</div></div>
                </div>
              </div>

              {/* SECTION: LỊCH SỬ CẤP PHÁT */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                    <History size={14} /> LỊCH SỬ CẤP PHÁT
                  </h4>
                  <button 
                    onClick={() => handleExportIndividualHistory(viewingIndividualProduct)}
                    className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg text-[10px] font-bold transition-all border border-emerald-100 shadow-sm"
                  >
                    <FileSpreadsheet size={14} /> Xuất Excel
                  </button>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">NGÀY NHẬP</th>
                        <th className="px-4 py-3">NGÀY XUẤT</th>
                        <th className="px-4 py-3">LOẠI</th>
                        <th className="px-4 py-3">SỐ CHỨNG TỪ</th>
                        <th className="px-4 py-3">KHOA PHÒNG</th>
                        <th className="px-4 py-3">MODEL</th>
                        <th className="px-4 py-3">HÃNG SX</th>
                        <th className="px-4 py-3">SERIAL</th>
                        <th className="px-4 py-3">THÔNG TIN RIÊNG</th>
                        <th className="px-4 py-3 text-center">SỐ LƯỢNG</th>
                        <th className="px-4 py-3 text-center">ĐVT</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px]">
                      {transactions.filter(t => t.productId === viewingIndividualProduct.id)
                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                        .map((t) => {
                          const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
                          const code = codeMatch ? codeMatch[1] : 'N/A';
                          return (
                            <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-4 py-3 font-medium text-slate-500">{t.type === TransactionType.IMPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-'}</td>
                              <td className="px-4 py-3 font-medium text-slate-500">{t.type === TransactionType.EXPORT ? new Date(t.date).toLocaleDateString('vi-VN') : '-'}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                  t.type === TransactionType.IMPORT ? 'bg-rose-100 text-rose-600' : 
                                  t.type === TransactionType.EXPORT ? 'bg-indigo-100 text-indigo-600' :
                                  t.type === TransactionType.ADJUST ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {t.type === TransactionType.IMPORT ? 'NHẬP KHO' : t.type === TransactionType.EXPORT ? 'XUẤT KHO' : t.type === TransactionType.ADJUST ? 'ĐIỀU CHỈNH' : 'CHUYỂN KHO'}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-bold text-slate-700 font-mono">{code}</td>
                              <td className="px-4 py-3 font-bold text-slate-800">{departments.find(d => d.id === t.departmentId)?.name || '---'}</td>
                              <td className="px-4 py-3 text-slate-600">{(viewingIndividualProduct as any).model || '-'}</td>
                              <td className="px-4 py-3 text-slate-600">{(viewingIndividualProduct as any).brand || '-'}</td>
                              <td className="px-4 py-3 text-slate-600">{(viewingIndividualProduct as any).serial || '-'}</td>
                              <td className="px-4 py-3 text-slate-400">{getSpecificInfo(viewingIndividualProduct)}</td>
                              <td className="px-4 py-3 text-center font-black text-slate-700">{t.quantity}</td>
                              <td className="px-4 py-3 text-center italic text-slate-400">{viewingIndividualProduct.unit}</td>
                            </tr>
                          );
                        })}
                      {transactions.filter(t => t.productId === viewingIndividualProduct.id).length === 0 && (
                        <tr><td colSpan={11} className="p-8 text-center text-slate-300 italic">Chưa có giao dịch nào được ghi nhận</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            
            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 no-print">
               <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"><Printer size={18} /> In Phiếu</button>
               <button 
                onClick={() => setViewingIndividualProduct(null)}
                className="px-8 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
              >
                Đóng chi tiết
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chi tiết chứng từ (Modal B) */}
      {viewingDocumentTransactions && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 max-h-[85vh]">
            {/* Modal Header */}
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
                  <ClipboardList size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800 uppercase tracking-tight">
                    Chi tiết chứng từ: <span className="text-indigo-600 font-black">{viewingDocumentCode}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {viewingDocumentTransactions[0]?.type === TransactionType.IMPORT ? 'Nhập kho' : viewingDocumentTransactions[0]?.type === TransactionType.EXPORT ? 'Xuất kho' : 'Giao dịch khác'} • 
                    Ngày: {new Date(viewingDocumentTransactions[0]?.date).toLocaleDateString('vi-VN')}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setViewingDocumentTransactions(null);
                  setViewingDocumentCode(null);
                }}
                className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-xl transition-all shadow-md active:scale-95"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-auto p-8 custom-scrollbar">
              <div className="mb-6 grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Khoa phòng / Đơn vị</span>
                  <span className="text-sm font-bold text-slate-700">
                    {departments.find(d => d.id === viewingDocumentTransactions[0]?.departmentId)?.name || '---'}
                  </span>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Kho thực hiện</span>
                  <span className="text-sm font-bold text-slate-700">
                    {warehouses.find(w => w.id === viewingDocumentTransactions[0]?.warehouseId)?.name || 'N/A'}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-4 w-12 text-center">STT</th>
                      <th className="px-6 py-4">MÃ SKU</th>
                      <th className="px-6 py-4">TÊN MẶT HÀNG</th>
                      <th className="px-6 py-4 text-center">SỐ LƯỢNG</th>
                      <th className="px-6 py-4 text-center">ĐVT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {viewingDocumentTransactions.map((t, i) => {
                      const product = products.find(p => p.id === t.productId);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 text-center text-xs text-slate-400 font-bold">{i + 1}</td>
                          <td className="px-6 py-4 font-mono text-xs font-bold text-slate-600">{product?.sku || '---'}</td>
                          <td className="px-6 py-4 font-bold text-slate-700 text-sm">{product?.name || 'Sản phẩm không tồn tại'}</td>
                          <td className="px-6 py-4 text-center font-black text-indigo-600">{t.quantity}</td>
                          <td className="px-6 py-4 text-center text-xs text-slate-400 italic">{product?.unit || '---'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
              <button 
                onClick={() => {
                  setViewingDocumentTransactions(null);
                  setViewingDocumentCode(null);
                }}
                className="px-8 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
              >
                Đóng chi tiết
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryOverview;
