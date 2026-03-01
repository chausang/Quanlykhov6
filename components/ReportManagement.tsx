
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  ClipboardList, 
  BarChart2, 
  FileText, 
  History, 
  Clock, 
  X, 
  Download, 
  Calendar, 
  ChevronDown, 
  Search, 
  Filter, 
  Info, 
  Warehouse as WarehouseIcon,
  Truck,
  ArrowUpCircle,
  ArrowDownCircle,
  Package,
  FileSpreadsheet,
  Printer
} from 'lucide-react';
import { Product, Transaction, TransactionType, Category, Supplier, Warehouse, SubCategory, EquipmentType } from '../types';
import * as XLSX from 'xlsx';

interface ReportManagementProps {
  products: Product[];
  transactions: Transaction[];
  categories: Category[];
  subCategories: SubCategory[];
  equipmentTypes: EquipmentType[];
  suppliers: Supplier[];
  warehouses: Warehouse[];
}

interface ReportCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  primary?: boolean;
  onAction: () => void;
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
      <div onClick={() => setIsOpen(!isOpen)} className="flex items-center justify-between px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 cursor-pointer hover:border-indigo-400 hover:shadow-md transition-all shadow-sm">
        <span className={selectedOption ? "text-slate-800" : "text-slate-400"}>{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown size={18} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>
      {isOpen && (
        <div className="absolute z-[300] w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-3 border-b border-slate-100 bg-slate-50"><div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input autoFocus type="text" className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Tìm nhanh..." value={search} onChange={(e) => setSearch(e.target.value)} onClick={(e) => e.stopPropagation()} /></div></div>
          <div className="max-h-64 overflow-y-auto custom-scrollbar">{filteredOptions.length > 0 ? filteredOptions.map(opt => (
            <div key={opt.value} onClick={() => { onChange(opt.value); setIsOpen(false); setSearch(''); }} className={`px-4 py-3 text-sm cursor-pointer hover:bg-indigo-50 transition-colors border-b border-slate-50 last:border-0 ${value === opt.value ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}>{opt.label}</div>
          )) : <div className="px-4 py-6 text-sm text-slate-400 italic text-center">Không tìm thấy</div>}</div>
        </div>
      )}
    </div>
  );
};

const ReportCard: React.FC<ReportCardProps> = ({ title, description, icon, primary = false, onAction }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group overflow-hidden flex flex-col h-full">
    <div className="h-1 bg-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
    <div className="p-6 flex-1 flex flex-col">
      <div className="flex items-start gap-3 mb-4"><div className="p-2.5 bg-slate-50 rounded-xl text-slate-700 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">{icon}</div><h3 className="text-[15px] font-bold text-slate-800 leading-tight">{title}</h3></div>
      <p className="text-xs text-slate-400 leading-relaxed mb-6 flex-1">{description}</p>
      <div className="mt-auto"><button onClick={onAction} className={`px-6 py-2 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 ${primary ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Tạo báo cáo</button></div>
    </div>
  </div>
);

const ReportManagement: React.FC<ReportManagementProps> = ({ products, transactions, categories, subCategories, equipmentTypes, suppliers, warehouses }) => {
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

  const [isDetailResultOpen, setIsDetailResultOpen] = useState(false);
  const [isGroupedDetailOpen, setIsGroupedDetailOpen] = useState(false);
  const [isSummaryStockOpen, setIsSummaryStockOpen] = useState(false);
  const [isLedgerReportOpen, setIsLedgerReportOpen] = useState(false);
  const [isExpiryReportOpen, setIsExpiryReportOpen] = useState(false);
  
  const [isBasicIOModalOpen, setIsBasicIOModalOpen] = useState(false);
  const [isSupplierReportModalOpen, setIsSupplierReportModalOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('all');
  
  const [detailItemForm, setDetailItemForm] = useState({ productId: '', fromDate: '2025-12-31', toDate: '2026-01-31' });
  const [groupedDetailForm, setGroupedDetailForm] = useState({ 
    groupType: 'category' as 'category' | 'subCategory' | 'equipmentType' | 'allComputers' | 'allEquipments', 
    groupId: '', 
    fromDate: '2025-12-31', 
    toDate: '2026-01-31' 
  });
  const [summaryStockForm, setSummaryStockForm] = useState({ fromDate: '2026-01-31', toDate: '2026-02-27', warehouseId: 'all' });

  const detailItemData = useMemo(() => {
    if (!detailItemForm.productId) return null;
    const product = products.find(p => p.id === detailItemForm.productId);
    if (!product) return null;
    const fromDate = new Date(detailItemForm.fromDate);
    const toDate = new Date(detailItemForm.toDate);
    toDate.setHours(23, 59, 59, 999);
    const pTransactions = transactions.filter(t => t.productId === product.id);
    const openingBalance = pTransactions.filter(t => new Date(t.date) < fromDate).reduce((acc, t) => acc + (t.type === TransactionType.IMPORT ? t.quantity : -t.quantity), 0);
    const rangeTransactions = pTransactions.filter(t => new Date(t.date) >= fromDate && new Date(t.date) <= toDate).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let currentStock = openingBalance;
    const rows = rangeTransactions.map(t => {
      const importQty = t.type === TransactionType.IMPORT ? t.quantity : 0;
      const exportQty = t.type === TransactionType.EXPORT ? t.quantity : 0;
      currentStock += (importQty - exportQty);
      return { ...t, importQty, exportQty, stockQty: currentStock, unit: product.unit };
    });
    return { product, openingBalance, rows };
  }, [products, transactions, detailItemForm]);

  const groupedDetailData = useMemo(() => {
    const { groupType, groupId, fromDate: fDate, toDate: tDate } = groupedDetailForm;
    
    // Filter products in group
    const groupProducts = products.filter(p => {
      if (groupType === 'category') {
        if (p.categoryId === groupId) return true;
        const subCat = subCategories.find(s => s.id === p.categoryId);
        return subCat && subCat.parentId === groupId;
      }
      if (groupType === 'subCategory') return p.categoryId === groupId;
      if (groupType === 'equipmentType') {
        const typeName = equipmentTypes.find(et => et.id === groupId)?.name;
        return (p as any).type === typeName;
      }
      if (groupType === 'allComputers') return p.isComputer;
      if (groupType === 'allEquipments') return p.isEquipment;
      return false;
    });

    if (groupProducts.length === 0) return null;

    const fromDate = new Date(fDate);
    const toDate = new Date(tDate);
    toDate.setHours(23, 59, 59, 999);

    const productIds = groupProducts.map(p => p.id);
    const groupTransactions = transactions.filter(t => productIds.includes(t.productId));

    const openingBalance = groupTransactions
      .filter(t => new Date(t.date) < fromDate)
      .reduce((acc, t) => acc + (t.type === TransactionType.IMPORT ? t.quantity : -t.quantity), 0);

    const rangeTransactions = groupTransactions
      .filter(t => new Date(t.date) >= fromDate && new Date(t.date) <= toDate)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let currentStock = openingBalance;
    const rows = rangeTransactions.map(t => {
      const product = groupProducts.find(p => p.id === t.productId);
      const importQty = t.type === TransactionType.IMPORT ? t.quantity : 0;
      const exportQty = t.type === TransactionType.EXPORT ? t.quantity : 0;
      currentStock += (importQty - exportQty);
      return { 
        ...t, 
        ...product,
        productName: product?.name || 'Unknown',
        sku: product?.sku || 'N/A',
        importQty, 
        exportQty, 
        stockQty: currentStock, 
        unit: product?.unit || '' 
      };
    });

    let groupName = 'Unknown';
    if (groupType === 'category') groupName = categories.find(c => c.id === groupId)?.name || 'Danh mục';
    else if (groupType === 'subCategory') groupName = subCategories.find(s => s.id === groupId)?.name || 'Nhóm con';
    else if (groupType === 'equipmentType') groupName = equipmentTypes.find(e => e.id === groupId)?.name || 'Loại thiết bị';
    else if (groupType === 'allComputers') groupName = 'Tất cả máy tính';
    else if (groupType === 'allEquipments') groupName = 'Tất cả thiết bị';

    return { groupName, openingBalance, rows };
  }, [products, transactions, categories, subCategories, equipmentTypes, groupedDetailForm]);

  const summaryStockData = useMemo(() => {
    const fromDate = new Date(summaryStockForm.fromDate);
    const toDate = new Date(summaryStockForm.toDate);
    toDate.setHours(23, 59, 59, 999);
    return products.map(product => {
      const baseFilter = (t: Transaction) => t.productId === product.id && (summaryStockForm.warehouseId === 'all' || t.warehouseId === summaryStockForm.warehouseId);
      const openingQty = transactions.filter(t => baseFilter(t) && new Date(t.date) < fromDate).reduce((acc, t) => acc + (t.type === TransactionType.IMPORT ? t.quantity : -t.quantity), 0);
      const inRangeTransactions = transactions.filter(t => baseFilter(t) && new Date(t.date) >= fromDate && new Date(t.date) <= toDate);
      const importQty = inRangeTransactions.filter(t => t.type === TransactionType.IMPORT).reduce((acc, t) => acc + t.quantity, 0);
      const exportQty = inRangeTransactions.filter(t => t.type === TransactionType.EXPORT).reduce((acc, t) => acc + t.quantity, 0);
      const closingQty = openingQty + importQty - exportQty;
      return { ...product, openingQty, importQty, exportQty, closingQty };
    });
  }, [products, transactions, summaryStockForm]);

  // Logic for Basic IO Report Table (matches requested image style)
  const basicIOData = useMemo(() => {
    return products.map(p => {
      const pTrans = transactions.filter(t => t.productId === p.id);
      const totalImport = pTrans.filter(t => t.type === TransactionType.IMPORT).reduce((sum, t) => sum + t.quantity, 0);
      const totalExport = pTrans.filter(t => t.type === TransactionType.EXPORT).reduce((sum, t) => sum + t.quantity, 0);
      
      let status = "BÌNH THƯỜNG";
      if (p.quantity <= 0) status = "HẾT HÀNG";
      else if (p.quantity < p.minThreshold) status = "THIẾU HÀNG";
      else if (p.quantity <= p.minThreshold * 1.5) status = "SẮP HẾT";

      return {
        ...p,
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        importQty: totalImport,
        exportQty: totalExport,
        currentQty: p.quantity,
        minQty: p.minThreshold,
        status: status
      };
    });
  }, [products, transactions]);

  const basicIOTotals = useMemo(() => {
    return {
      import: basicIOData.reduce((sum, item) => sum + item.importQty, 0),
      export: basicIOData.reduce((sum, item) => sum + item.exportQty, 0),
      current: basicIOData.reduce((sum, item) => sum + item.currentQty, 0)
    };
  }, [basicIOData]);

  const handleExportBasicIOExcel = () => {
    const header = [
      ["BÁO CÁO XUẤT NHẬP TỒN TỔNG HỢP"],
      [`Báo cáo tổng hợp tình hình xuất nhập tồn kho - Ngày tạo: ${new Date().toLocaleDateString('vi-VN')}`],
      [""],
      ["STT", "Mã hàng", "Tên hàng", "ĐVT", "Tổng nhập (SL)", "Tổng xuất (SL)", "Tồn hiện tại (SL)", "Model", "Hãng SX", "Thông tin riêng", "Tồn tối thiểu", "Trạng thái"]
    ];

    const body = basicIOData.map((item, i) => [
      i + 1,
      item.sku,
      item.name,
      item.unit,
      item.importQty.toFixed(2),
      item.exportQty.toFixed(2),
      item.currentQty.toFixed(2),
      (item as any).model || '',
      (item as any).brand || '',
      getSpecificInfo(item),
      item.minQty,
      item.status
    ]);

    const footer = [
      ["TỔNG CỘNG", "", "", "", basicIOTotals.import.toFixed(2), basicIOTotals.export.toFixed(2), basicIOTotals.current.toFixed(2), "", ""]
    ];

    const ws = XLSX.utils.aoa_to_sheet([...header, ...body, ...footer]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "XuatNhapTonCoBan");
    XLSX.writeFile(wb, "BaoCao_XuatNhapTon_CoBan.xlsx");
  };

  const handleExportGroupedDetailExcel = () => {
    if (!groupedDetailData) return;

    const header = [
      ["BÁO CÁO CHI TIẾT NHẬP XUẤT TỒN THEO NHÓM"],
      [`Nhóm: ${groupedDetailData.groupName}`],
      [`Thời gian: ${new Date(groupedDetailForm.fromDate).toLocaleDateString('vi-VN')} - ${new Date(groupedDetailForm.toDate).toLocaleDateString('vi-VN')}`],
      [""],
      ["Ngày", "Mã hàng", "Tên hàng", "Loại giao dịch", "Số chứng từ", "Model", "Hãng SX", "Thông tin riêng", "SL Nhập", "SL Xuất", "SL Tồn nhóm", "Ghi chú"]
    ];

    const openingRow = [
      new Date(groupedDetailForm.fromDate).toLocaleDateString('vi-VN'),
      "",
      "DƯ ĐẦU KỲ TỔNG HỢP",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      groupedDetailData.openingBalance,
      "-"
    ];

    const body = groupedDetailData.rows.map(r => [
      new Date(r.date).toLocaleDateString('vi-VN'),
      r.sku,
      r.productName,
      r.type === TransactionType.IMPORT ? 'NHẬP' : 'XUẤT',
      r.note.split(':')[0],
      (r as any).model || '',
      (r as any).brand || '',
      getSpecificInfo(r),
      r.importQty || 0,
      r.exportQty || 0,
      r.stockQty,
      r.note
    ]);

    const ws = XLSX.utils.aoa_to_sheet([...header, openingRow, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ChiTietTheoNhom");
    XLSX.writeFile(wb, `BaoCao_ChiTiet_Nhom_${groupedDetailData.groupName.replace(/\s+/g, '_')}.xlsx`);
  };

  const handleExportDetailItemExcel = () => {
    if (!detailItemData) return;
    const { product, openingBalance, rows } = detailItemData;
    const header = [
      ["CHI TIẾT NHẬP XUẤT TỒN 1 MẶT HÀNG (THẺ KHO)"],
      [`Mặt hàng: ${product.sku} - ${product.name}`],
      [`Đơn vị tính: ${product.unit}`],
      [`Thời gian: ${new Date(detailItemForm.fromDate).toLocaleDateString('vi-VN')} - ${new Date(detailItemForm.toDate).toLocaleDateString('vi-VN')}`],
      [""],
      ["Ngày", "Loại giao dịch", "Số chứng từ", "SL Nhập", "SL Xuất", "SL Tồn", "Ghi chú"]
    ];
    const openingRow = [
      new Date(detailItemForm.fromDate).toLocaleDateString('vi-VN'),
      "DƯ ĐẦU KỲ",
      "",
      "",
      "",
      openingBalance,
      "-"
    ];
    const body = rows.map(r => [
      new Date(r.date).toLocaleDateString('vi-VN'),
      r.type === TransactionType.IMPORT ? 'NHẬP KHO' : 'XUẤT KHO',
      r.note.split(':')[0],
      r.importQty || 0,
      r.exportQty || 0,
      r.stockQty,
      r.note
    ]);
    const ws = XLSX.utils.aoa_to_sheet([...header, openingRow, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "TheKho");
    XLSX.writeFile(wb, `TheKho_${product.sku}.xlsx`);
  };

  const handleExportSummaryStockExcel = () => {
    const header = [
      ["BÁO CÁO TỔNG HỢP TỒN KHO"],
      [`Thời gian: ${new Date(summaryStockForm.fromDate).toLocaleDateString('vi-VN')} - ${new Date(summaryStockForm.toDate).toLocaleDateString('vi-VN')}`],
      [`Kho: ${summaryStockForm.warehouseId === 'all' ? 'Tất cả kho' : warehouses.find(w => w.id === summaryStockForm.warehouseId)?.name}`],
      [""],
      ["STT", "Mã hàng", "Tên hàng", "ĐVT", "Model", "Hãng SX", "Thông tin riêng", "Tồn đầu kỳ", "Nhập trong kỳ", "Xuất trong kỳ", "Tồn cuối kỳ"]
    ];
    const body = summaryStockData.map((item, idx) => [
      idx + 1,
      item.sku,
      item.name,
      item.unit,
      (item as any).model || '',
      (item as any).brand || '',
      getSpecificInfo(item),
      item.openingQty,
      item.importQty,
      item.exportQty,
      item.closingQty
    ]);
    const ws = XLSX.utils.aoa_to_sheet([...header, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "TongHopTonKho");
    XLSX.writeFile(wb, "BaoCao_TongHop_TonKho.xlsx");
  };

  const handleExportLedgerExcel = () => {
    const header = [
      ["SỔ CHI TIẾT VẬT TƯ HÀNG HÓA"],
      [`Ngày xuất báo cáo: ${new Date().toLocaleDateString('vi-VN')}`],
      [""],
      ["Mã", "Tên", "Nhóm vật tư", "ĐVT", "Số lượng tồn", "Model", "Hãng sản xuất", "Thông tin riêng", "Kho", "Trạng thái", "Ghi chú"]
    ];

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

    const body = ledgerReportData.map(item => [
      item.sku,
      item.name,
      item.categoryName,
      item.unit,
      item.quantity,
      (item as any).model || '',
      (item as any).brand || '',
      getSpecificInfo(item),
      item.warehouseName,
      item.status === 'active' ? 'Đang hoạt động' : 'Ngừng hoạt động',
      item.note || ''
    ]);
    const ws = XLSX.utils.aoa_to_sheet([...header, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "SoChiTiet");
    XLSX.writeFile(wb, "So_Chi_Tiet_Vat_Tu.xlsx");
  };

  const handleExportSupplierExcel = () => {
    const header = [
      ["THỐNG KÊ NHẬP HÀNG THEO NHÀ CUNG CẤP"],
      [`Nhà cung cấp: ${selectedSupplierId === 'all' ? 'Tất cả' : suppliers.find(s => s.id === selectedSupplierId)?.name}`],
      [`Ngày xuất báo cáo: ${new Date().toLocaleDateString('vi-VN')}`],
      [""],
      ["STT", "Ngày nhập", "Số phiếu nhập", "Nhà cung cấp", "Tổng số lượng"]
    ];

    const body = supplierReportData.map((item, i) => [
      i + 1,
      new Date(item.date).toLocaleDateString('vi-VN'),
      item.receiptNo,
      item.supplierName,
      item.totalQty
    ]);

    const ws = XLSX.utils.aoa_to_sheet([...header, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "NhaCungCap");
    XLSX.writeFile(wb, "BaoCao_NhaCungCap.xlsx");
  };

  const ledgerReportData = useMemo(() => products.map(product => ({ 
    ...product, 
    categoryName: categories.find(c => c.id === product.categoryId)?.name || 'N/A',
    warehouseName: warehouses.find(w => w.id === product.warehouseId)?.name || 'N/A'
  })), [products, categories, warehouses]);

  const supplierReportData = useMemo(() => {
    const supplierTransactions = transactions.filter(t => 
      t.type === TransactionType.IMPORT && 
      (selectedSupplierId === 'all' || t.supplierId === selectedSupplierId)
    );
    
    // Group by receipt (note prefix)
    const receipts: Record<string, { date: string, supplierId: string, supplierName: string, totalQty: number, receiptNo: string }> = {};
    
    supplierTransactions.forEach(t => {
      const receiptNo = t.note.split(':')[0] || 'PN-UNKNOWN';
      const key = `${receiptNo}_${t.supplierId || 'unknown'}`;
      
      if (!receipts[key]) {
        receipts[key] = {
          date: t.date,
          supplierId: t.supplierId || 'unknown',
          supplierName: suppliers.find(s => s.id === t.supplierId)?.name || 'Nguồn khác',
          totalQty: 0,
          receiptNo: receiptNo
        };
      }
      receipts[key].totalQty += t.quantity;
    });
    
    return Object.values(receipts).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, suppliers, selectedSupplierId]);

  const reports = [
    { id: 'detail-item', title: "Chi tiết nhập xuất tồn 1 mặt hàng", description: "Báo cáo thẻ kho chi tiết về số lượng theo thời gian cho từng mặt hàng", icon: <FileText size={20} />, primary: true, onAction: () => setIsDetailResultOpen(true) },
    { id: 'grouped-detail', title: "Báo cáo chi tiết theo nhóm", description: "Báo cáo chi tiết nhập xuất tồn theo danh mục, nhóm con, loại thiết bị, máy tính...", icon: <Package size={20} />, primary: true, onAction: () => setIsGroupedDetailOpen(true) },
    { id: 'summary-stock', title: "Tổng hợp tồn kho", description: "Báo cáo tổng hợp số lượng tồn đầu kỳ, nhập, xuất, tồn cuối kỳ", icon: <BarChart2 size={20} />, primary: true, onAction: () => setIsSummaryStockOpen(true) },
    { id: 'ledger', title: "Sổ chi tiết vật tư hàng hóa", description: "Danh sách chi tiết số lượng tất cả vật tư hàng hóa trong kho", icon: <ClipboardList size={20} />, primary: true, onAction: () => setIsLedgerReportOpen(true) },
    { id: 'basic-io', title: "Báo cáo xuất nhập tồn cơ bản", description: "Thống kê tổng quan xuất nhập tồn (hiển thị popup đơn giản)", icon: <History size={20} />, primary: true, onAction: () => setIsBasicIOModalOpen(true) },
    { id: 'supplier-report', title: "Báo cáo nhà cung cấp", description: "Thống kê giao dịch theo nhà cung cấp", icon: <Truck size={20} />, primary: true, onAction: () => setIsSupplierReportModalOpen(true) },
    { id: 'expiry', title: "Báo cáo hàng còn hạn sử dụng", description: "Theo dõi hàng hóa sắp hết hạn, đã hết hạn theo lô nhập", icon: <Clock size={20} />, primary: true, onAction: () => setIsExpiryReportOpen(true) }
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <h2 className="text-2xl font-bold text-slate-800">Báo cáo kho</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((report) => <ReportCard key={report.id} {...report} />)}
      </div>

      {/* MODAL BÁO CÁO XUẤT NHẬP TỒN CƠ BẢN (LARGE TABLE MODAL) */}
      {isBasicIOModalOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-[95vw] h-[90vh] shadow-2xl overflow-hidden flex flex-col">
            {/* Header matches image style */}
            <div className="px-8 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">BÁO CÁO XUẤT NHẬP TỒN TỔNG HỢP</h3>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleExportBasicIOExcel}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  <Download size={16} /> Xuất Excel
                </button>
                <button 
                  onClick={() => setIsBasicIOModalOpen(false)}
                  className="flex items-center gap-2 px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  <X size={16} /> Đóng
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-8 custom-scrollbar bg-white">
              <div className="text-center mb-8">
                <h4 className="text-sm font-medium text-slate-400 italic">Báo cáo tổng hợp tình hình xuất nhập tồn kho - Ngày tạo: {new Date().toLocaleDateString('vi-VN')}</h4>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-center text-slate-500 font-bold uppercase tracking-widest">
                      <th className="px-4 py-4 border-r border-slate-200 w-12" rowSpan={2}>STT</th>
                      <th className="px-4 py-4 border-r border-slate-200" rowSpan={2}>Mã hàng</th>
                      <th className="px-4 py-4 border-r border-slate-200" rowSpan={2}>Tên hàng</th>
                      <th className="px-4 py-4 border-r border-slate-200" rowSpan={2}>ĐVT</th>
                      <th className="px-4 py-2 border-r border-slate-200" colSpan={1}>Tổng nhập</th>
                      <th className="px-4 py-2 border-r border-slate-200" colSpan={1}>Tổng xuất</th>
                      <th className="px-4 py-2 border-r border-slate-200" colSpan={1}>Tồn hiện tại</th>
                      <th className="px-4 py-4 border-r border-slate-200" rowSpan={2}>Model</th>
                      <th className="px-4 py-4 border-r border-slate-200" rowSpan={2}>Hãng SX</th>
                      <th className="px-4 py-4 border-r border-slate-200" rowSpan={2}>Thông tin riêng</th>
                      <th className="px-4 py-4 border-r border-slate-200 w-24" rowSpan={2}>Tồn tối thiểu</th>
                      <th className="px-4 py-4 w-32" rowSpan={2}>Trạng thái</th>
                    </tr>
                    <tr className="bg-slate-50 border-b border-slate-200 text-center text-[10px] text-slate-400 font-black uppercase">
                      <th className="px-4 py-2 border-r border-slate-200">SL</th>
                      <th className="px-4 py-2 border-r border-slate-200">SL</th>
                      <th className="px-4 py-2 border-r border-slate-200">SL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {basicIOData.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-center text-slate-400 border-r border-slate-100 italic">{idx + 1}</td>
                        <td className="px-4 py-3 border-r border-slate-100 font-mono text-slate-600 font-bold">{item.sku}</td>
                        <td className="px-4 py-3 border-r border-slate-100 font-medium text-slate-700">{item.name}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-center italic text-slate-500">{item.unit}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-center font-bold text-slate-600">{item.importQty.toFixed(2)}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-center font-bold text-slate-600">{item.exportQty.toFixed(2)}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-center font-black text-indigo-600 bg-indigo-50/20">{item.currentQty.toFixed(2)}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-center text-slate-500">{(item as any).model || '-'}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-center text-slate-500">{(item as any).brand || '-'}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-[10px] text-slate-400">{getSpecificInfo(item)}</td>
                        <td className="px-4 py-3 border-r border-slate-100 text-center font-medium text-slate-400">{item.minQty}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                            item.status === 'BÌNH THƯỜNG' ? 'bg-emerald-50 text-emerald-600' :
                            item.status === 'HẾT HÀNG' ? 'bg-rose-50 text-rose-600' :
                            'bg-amber-50 text-amber-600'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-indigo-50/50 font-black text-indigo-900 border-t-2 border-indigo-200">
                      <td colSpan={4} className="px-8 py-4 text-center uppercase tracking-widest text-sm">TỔNG CỘNG</td>
                      <td className="px-4 py-4 text-center text-sm">{basicIOTotals.import.toFixed(2)}</td>
                      <td className="px-4 py-4 text-center text-sm">{basicIOTotals.export.toFixed(2)}</td>
                      <td className="px-4 py-4 text-center text-sm text-indigo-700">{basicIOTotals.current.toFixed(2)}</td>
                      <td colSpan={5} className="bg-slate-50/50"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BÁO CÁO NHÀ CUNG CẤP */}
      {isSupplierReportModalOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-4xl max-h-[85vh] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
                  <Truck size={24} />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Thống kê theo Nhà Cung Cấp</h3>
              </div>
              <button onClick={() => setIsSupplierReportModalOpen(false)} className="p-2 bg-rose-500 text-white rounded-xl hover:bg-rose-600 transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="bg-slate-50 border-b border-slate-100 px-8 py-4 flex items-center gap-4">
               <div className="flex items-center gap-2 text-slate-500 text-sm font-medium">
                 <Filter size={16} /> Lọc nhà cung cấp:
               </div>
               <select 
                 value={selectedSupplierId}
                 onChange={(e) => setSelectedSupplierId(e.target.value)}
                 className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500"
               >
                 <option value="all">Tất cả nhà cung cấp</option>
                 {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
               </select>
            </div>

            <div className="flex-1 overflow-auto p-8 custom-scrollbar">
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">
                      <th className="px-6 py-4">Ngày nhập</th>
                      <th className="px-6 py-4">Số phiếu nhập</th>
                      <th className="px-6 py-4">Nhà cung cấp</th>
                      <th className="px-6 py-4 text-center">Tổng số lượng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supplierReportData.length > 0 ? supplierReportData.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <span className="text-sm font-medium text-slate-500">{new Date(item.date).toLocaleDateString('vi-VN')}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-bold text-slate-700">{item.receiptNo}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-medium text-slate-600">{item.supplierName}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="text-sm font-black text-indigo-600">{item.totalQty.toLocaleString()}</span>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={4} className="p-12 text-center text-slate-300 italic font-medium">Không có dữ liệu giao dịch từ nhà cung cấp</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
               <button 
                 onClick={handleExportSupplierExcel}
                 className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"
               >
                 <FileSpreadsheet size={18} /> Xuất Excel
               </button>
               <button onClick={() => setIsSupplierReportModalOpen(false)} className="px-8 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* CÁC MODAL HIỆN TẠI KHÁC GIỮ NGUYÊN */}
      {isLedgerReportOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-[1200px] h-[90vh] shadow-2xl flex flex-col">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">SỔ CHI TIẾT VẬT TƯ HÀNG HÓA</h3>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleExportLedgerExcel}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  <Download size={16} /> Xuất Excel
                </button>
                <button onClick={() => setIsLedgerReportOpen(false)} className="p-2 bg-rose-500 text-white rounded-xl"><X size={18} /></button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-8 custom-scrollbar bg-slate-50/30">
               <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                 <table className="w-full text-left border-collapse">
                   <thead>
                     <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">
                       <th className="px-4 py-4 border-r border-slate-200">Mã</th>
                       <th className="px-4 py-4 border-r border-slate-200">Tên</th>
                       <th className="px-4 py-4 border-r border-slate-200">Nhóm vật tư</th>
                       <th className="px-4 py-4 border-r border-slate-200">ĐVT</th>
                       <th className="px-4 py-4 border-r border-slate-200">Số lượng tồn</th>
                       <th className="px-4 py-4 border-r border-slate-200">Model</th>
                       <th className="px-4 py-4 border-r border-slate-200">Hãng SX</th>
                       <th className="px-4 py-4 border-r border-slate-200">Thông tin riêng</th>
                       <th className="px-4 py-4 border-r border-slate-200">Kho</th>
                       <th className="px-4 py-4 border-r border-slate-200">Trạng thái</th>
                       <th className="px-4 py-4">Ghi chú</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100 text-[11px]">
                     {ledgerReportData.map((item, idx) => {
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

                       return (
                         <tr key={idx} className="hover:bg-indigo-50/30">
                           <td className="px-4 py-3 border-r border-slate-100 font-mono">{item.sku}</td>
                           <td className="px-4 py-3 border-r border-slate-100 font-bold">{item.name}</td>
                           <td className="px-4 py-3 border-r border-slate-100">{item.categoryName}</td>
                           <td className="px-4 py-3 border-r border-slate-100 text-center italic">{item.unit}</td>
                           <td className="px-4 py-3 border-r border-slate-100 text-right font-black text-indigo-600">{item.quantity.toLocaleString()}</td>
                           <td className="px-4 py-3 border-r border-slate-100 text-center">{(item as any).model || '-'}</td>
                           <td className="px-4 py-3 border-r border-slate-100 text-center">{(item as any).brand || '-'}</td>
                           <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-500">{getSpecificInfo(item)}</td>
                           <td className="px-4 py-3 border-r border-slate-100">{item.warehouseName}</td>
                           <td className="px-4 py-3 border-r border-slate-100 text-center">
                             <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${item.status === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                               {item.status === 'active' ? 'Hoạt động' : 'Ngừng'}
                             </span>
                           </td>
                           <td className="px-4 py-3 italic text-slate-400 truncate max-w-[150px]" title={item.note}>{item.note || '-'}</td>
                         </tr>
                       );
                     })}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
        </div>
      )}

      {isSummaryStockOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-[1400px] h-[95vh] shadow-2xl flex flex-col">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800">TỔNG HỢP TỒN KHO</h3>
              <div className="flex items-center gap-3">
                <button 
                  onClick={handleExportSummaryStockExcel}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  <Download size={16} /> Xuất Excel
                </button>
                <button onClick={() => setIsSummaryStockOpen(false)} className="p-2 bg-rose-500 text-white rounded-xl"><X size={18} /></button>
              </div>
            </div>
            <div className="bg-slate-50 border-b border-slate-200 px-8 py-4 flex gap-4">
              <input type="date" value={summaryStockForm.fromDate} onChange={(e) => setSummaryStockForm({...summaryStockForm, fromDate: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-xl text-sm" />
              <input type="date" value={summaryStockForm.toDate} onChange={(e) => setSummaryStockForm({...summaryStockForm, toDate: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-xl text-sm" />
              <select value={summaryStockForm.warehouseId} onChange={(e) => setSummaryStockForm({...summaryStockForm, warehouseId: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-xl text-sm"><option value="all">Tất cả kho</option>{warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
            </div>
            <div className="flex-1 overflow-auto p-8 custom-scrollbar">
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-center">
                      <th className="px-4 py-4 border-r border-slate-200">STT</th>
                      <th className="px-4 py-4 border-r border-slate-200">Mã hàng</th>
                      <th className="px-4 py-4 border-r border-slate-200">Tên hàng</th>
                      <th className="px-4 py-4 border-r border-slate-200">ĐVT</th>
                      <th className="px-4 py-4 border-r border-slate-200">Model</th>
                      <th className="px-4 py-4 border-r border-slate-200">Hãng SX</th>
                      <th className="px-4 py-4 border-r border-slate-200">Thông tin riêng</th>
                      <th className="px-4 py-4 border-r border-slate-200">Tồn đầu kỳ</th>
                      <th className="px-4 py-4 border-r border-slate-200">Nhập trong kỳ</th>
                      <th className="px-4 py-4 border-r border-slate-200">Xuất trong kỳ</th>
                      <th className="px-4 py-4">Tồn cuối kỳ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summaryStockData.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-center border-r">{idx + 1}</td>
                        <td className="px-4 py-3 border-r font-mono">{item.sku}</td>
                        <td className="px-4 py-3 border-r font-bold">{item.name}</td>
                        <td className="px-4 py-3 border-r text-center">{item.unit}</td>
                        <td className="px-4 py-3 border-r text-center text-slate-500">{(item as any).model || '-'}</td>
                        <td className="px-4 py-3 border-r text-center text-slate-500">{(item as any).brand || '-'}</td>
                        <td className="px-4 py-3 border-r text-[10px] text-slate-400">{getSpecificInfo(item)}</td>
                        <td className="px-4 py-3 border-r text-center font-medium">{item.openingQty}</td>
                        <td className="px-4 py-3 border-r text-center text-emerald-600 font-bold">{item.importQty}</td>
                        <td className="px-4 py-3 border-r text-center text-orange-600 font-bold">{item.exportQty}</td>
                        <td className="px-4 py-3 text-center font-black text-indigo-600">{item.closingQty}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {isDetailResultOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-[1400px] h-[95vh] shadow-2xl flex flex-col">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800 uppercase">CHI TIẾT NHẬP XUẤT TỒN 1 MẶT HÀNG (THẺ KHO)</h3>
              <div className="flex items-center gap-3">
                {detailItemData && (
                  <button 
                    onClick={handleExportDetailItemExcel}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
                  >
                    <Download size={16} /> Xuất Excel
                  </button>
                )}
                <button onClick={() => setIsDetailResultOpen(false)} className="p-2 bg-rose-500 text-white rounded-xl"><X size={18} /></button>
              </div>
            </div>
            <div className="bg-slate-50 border-b border-slate-200 px-8 py-6 flex flex-wrap gap-4">
              <SearchableSelect label="CHỌN SẢN PHẨM" options={products.map(p => ({ value: p.id, label: `${p.sku} - ${p.name}` }))} value={detailItemForm.productId} onChange={(val) => setDetailItemForm({ ...detailItemForm, productId: val })} placeholder="Tìm hàng hóa..." />
              <input type="date" value={detailItemForm.fromDate} onChange={(e) => setDetailItemForm({...detailItemForm, fromDate: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-xl text-sm" />
              <input type="date" value={detailItemForm.toDate} onChange={(e) => setDetailItemForm({...detailItemForm, toDate: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-xl text-sm" />
            </div>
            <div className="flex-1 overflow-auto p-8">
              {detailItemData ? (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 font-black uppercase tracking-widest text-center">
                          <th className="px-4 py-4 border-r">Ngày</th>
                          <th className="px-4 py-4 border-r">Loại giao dịch</th>
                          <th className="px-4 py-4 border-r">Số chứng từ</th>
                          <th className="px-4 py-4 border-r">SL Nhập</th>
                          <th className="px-4 py-4 border-r">SL Xuất</th>
                          <th className="px-4 py-4 border-r bg-indigo-50/50">SL Tồn</th>
                          <th className="px-4 py-4">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        <tr className="bg-indigo-50/30 font-black italic">
                          <td className="px-4 py-3 text-center border-r">{new Date(detailItemForm.fromDate).toLocaleDateString('vi-VN')}</td>
                          <td className="px-4 py-3 border-r" colSpan={4}>DƯ ĐẦU KỲ</td>
                          <td className="px-4 py-3 text-center border-r bg-indigo-100/30">{detailItemData.openingBalance}</td>
                          <td>-</td>
                        </tr>
                        {detailItemData.rows.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 text-center border-r">{new Date(r.date).toLocaleDateString('vi-VN')}</td>
                            <td className={`px-4 py-3 border-r font-bold ${r.type === TransactionType.IMPORT ? 'text-emerald-600' : 'text-orange-600'}`}>{r.type === TransactionType.IMPORT ? 'NHẬP KHO' : 'XUẤT KHO'}</td>
                            <td className="px-4 py-3 text-center border-r font-mono">{r.note.split(':')[0]}</td>
                            <td className="px-4 py-3 text-center border-r font-bold">{r.importQty || '-'}</td>
                            <td className="px-4 py-3 text-center border-r font-bold">{r.exportQty || '-'}</td>
                            <td className="px-4 py-3 text-center border-r font-black text-indigo-700 bg-indigo-50/20">{r.stockQty}</td>
                            <td className="px-4 py-3 italic text-slate-400">{r.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                </div>
              ) : <div className="text-center py-20 text-slate-300 font-bold uppercase">CHƯA CHỌN HÀNG HÓA</div>}
            </div>
          </div>
        </div>
      )}

      {isGroupedDetailOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-[1400px] h-[95vh] shadow-2xl flex flex-col">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800 uppercase">BÁO CÁO CHI TIẾT NHẬP XUẤT TỒN THEO NHÓM</h3>
              <div className="flex items-center gap-3">
                {groupedDetailData && (
                  <button 
                    onClick={handleExportGroupedDetailExcel}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
                  >
                    <Download size={16} /> Xuất Excel
                  </button>
                )}
                <button onClick={() => setIsGroupedDetailOpen(false)} className="p-2 bg-rose-500 text-white rounded-xl"><X size={18} /></button>
              </div>
            </div>
            <div className="bg-slate-50 border-b border-slate-200 px-8 py-6 flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[200px] space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loại nhóm</label>
                <select 
                  value={groupedDetailForm.groupType} 
                  onChange={(e) => setGroupedDetailForm({ ...groupedDetailForm, groupType: e.target.value as any, groupId: '' })}
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="category">Danh mục</option>
                  <option value="subCategory">Nhóm danh mục con</option>
                  <option value="equipmentType">Loại thiết bị</option>
                  <option value="allComputers">Tất cả máy tính</option>
                  <option value="allEquipments">Tất cả thiết bị</option>
                </select>
              </div>

              {['category', 'subCategory', 'equipmentType'].includes(groupedDetailForm.groupType) && (
                <div className="flex-1 min-w-[300px] space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Chọn giá trị</label>
                  <select 
                    value={groupedDetailForm.groupId} 
                    onChange={(e) => setGroupedDetailForm({ ...groupedDetailForm, groupId: e.target.value })}
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Chọn --</option>
                    {groupedDetailForm.groupType === 'category' && categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    {groupedDetailForm.groupType === 'subCategory' && subCategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    {groupedDetailForm.groupType === 'equipmentType' && equipmentTypes.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Từ ngày</label>
                <input type="date" value={groupedDetailForm.fromDate} onChange={(e) => setGroupedDetailForm({...groupedDetailForm, fromDate: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-bold" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Đến ngày</label>
                <input type="date" value={groupedDetailForm.toDate} onChange={(e) => setGroupedDetailForm({...groupedDetailForm, toDate: e.target.value})} className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-bold" />
              </div>
            </div>
            <div className="flex-1 overflow-auto p-8">
              {groupedDetailData ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                    <div>
                      <h4 className="text-sm font-black text-indigo-900 uppercase tracking-tight">Báo cáo cho: {groupedDetailData.groupName}</h4>
                      <p className="text-xs text-indigo-600 italic">Thời gian: {new Date(groupedDetailForm.fromDate).toLocaleDateString('vi-VN')} - {new Date(groupedDetailForm.toDate).toLocaleDateString('vi-VN')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-indigo-400 uppercase">Dư đầu kỳ tổng</p>
                      <p className="text-lg font-black text-indigo-700">{groupedDetailData.openingBalance.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 font-black uppercase tracking-widest text-center text-slate-500">
                          <th className="px-3 py-4 border-r">Ngày</th>
                          <th className="px-3 py-4 border-r">Mã hàng</th>
                          <th className="px-3 py-4 border-r">Tên hàng</th>
                          <th className="px-3 py-4 border-r">Loại giao dịch</th>
                          <th className="px-3 py-4 border-r">Số chứng từ</th>
                          <th className="px-3 py-4 border-r">Model</th>
                          <th className="px-3 py-4 border-r">Hãng SX</th>
                          <th className="px-3 py-4 border-r">Thông tin riêng</th>
                          <th className="px-3 py-4 border-r">SL Nhập</th>
                          <th className="px-3 py-4 border-r">SL Xuất</th>
                          <th className="px-3 py-4 border-r bg-indigo-50/50">SL Tồn nhóm</th>
                          <th className="px-3 py-4">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        <tr className="bg-indigo-50/20 font-black italic">
                          <td className="px-3 py-2 text-center border-r">{new Date(groupedDetailForm.fromDate).toLocaleDateString('vi-VN')}</td>
                          <td className="px-3 py-2 border-r" colSpan={9}>DƯ ĐẦU KỲ TỔNG HỢP</td>
                          <td className="px-3 py-2 text-center border-r bg-indigo-100/30">{groupedDetailData.openingBalance}</td>
                          <td>-</td>
                        </tr>
                        {groupedDetailData.rows.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-3 py-2 text-center border-r whitespace-nowrap">{new Date(r.date).toLocaleDateString('vi-VN')}</td>
                            <td className="px-3 py-2 border-r font-mono text-slate-500">{r.sku}</td>
                            <td className="px-3 py-2 border-r font-bold text-slate-700">{r.productName}</td>
                            <td className={`px-3 py-2 border-r font-black ${r.type === TransactionType.IMPORT ? 'text-emerald-600' : 'text-orange-600'}`}>{r.type === TransactionType.IMPORT ? 'NHẬP' : 'XUẤT'}</td>
                            <td className="px-3 py-2 text-center border-r font-mono text-[10px]">{r.note.split(':')[0]}</td>
                            <td className="px-3 py-2 border-r text-center text-slate-500">{(r as any).model || '-'}</td>
                            <td className="px-3 py-2 border-r text-center text-slate-500">{(r as any).brand || '-'}</td>
                            <td className="px-3 py-2 border-r text-[10px] text-slate-400">{getSpecificInfo(r)}</td>
                            <td className="px-3 py-2 text-center border-r font-bold text-slate-600">{r.importQty || '-'}</td>
                            <td className="px-3 py-2 text-center border-r font-bold text-slate-600">{r.exportQty || '-'}</td>
                            <td className="px-3 py-2 text-center border-r font-black text-indigo-700 bg-indigo-50/10">{r.stockQty}</td>
                            <td className="px-3 py-2 italic text-slate-400 truncate max-w-[200px]" title={r.note}>{r.note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : <div className="flex flex-col items-center justify-center py-20 text-slate-300 gap-4"><Package size={64} className="opacity-20" /><p className="font-black uppercase tracking-widest">Vui lòng chọn nhóm và giá trị để xem báo cáo</p></div>}
            </div>
          </div>
        </div>
      )}

      {/* Mẫu in phiếu gần đây */}
      <div className="mt-12">
        <h3 className="text-lg font-bold mb-6">Mẫu in phiếu gần đây</h3>
        <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
           <table className="w-full text-left text-sm">
             <thead className="bg-gray-50 uppercase text-xs font-semibold text-gray-500">
               <tr>
                 <th className="px-6 py-4">Mã số phiếu</th>
                 <th className="px-6 py-4">Loại</th>
                 <th className="px-6 py-4">Ngày tạo</th>
                 <th className="px-6 py-4 text-right">In / Xuất</th>
               </tr>
             </thead>
             <tbody className="divide-y">
               {transactions.filter(t => t.type === TransactionType.IMPORT || t.type === TransactionType.EXPORT).slice(0, 10).map(tx => (
                 <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono">#{tx.note.split(':')[0] || tx.id}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${tx.type === TransactionType.IMPORT ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                        {tx.type === TransactionType.IMPORT ? 'Nhập kho' : 'Xuất kho'}
                      </span>
                    </td>
                    <td className="px-6 py-4">{new Date(tx.date).toLocaleDateString('vi-VN')}</td>
                    <td className="px-6 py-4 text-right space-x-3">
                       <button className="text-indigo-600 hover:text-indigo-800" title="In phiếu">
                         <Printer size={16} />
                       </button>
                    </td>
                 </tr>
               ))}
             </tbody>
           </table>
        </div>
      </div>
    </div>
  );
};

export default ReportManagement;
