
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  List, 
  Pencil, 
  Plus, 
  Trash2, 
  X, 
  Save,
  Search,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Info,
  ArrowUpCircle,
  Printer,
  ChevronRight,
  FileSpreadsheet,
  Edit2,
  Calendar,
  Warehouse as WarehouseIcon,
  Layers,
  Building2,
  FileText,
  Eye,
  ClipboardList,
  Scan
} from 'lucide-react';
import { Product, Transaction, TransactionType, Warehouse, Department, ExportType, AssetStatus, CancelledReceipt, User, Category, SubCategory } from '../types';
import * as XLSX from 'xlsx';
import Scanner from './Scanner';

interface StockExportProps {
  categories: Category[];
  subCategories: SubCategory[];
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  transactions: Transaction[];
  warehouses: Warehouse[];
  departments: Department[];
  exportTypes: ExportType[];
  setCancelledReceipts: React.Dispatch<React.SetStateAction<CancelledReceipt[]>>;
  currentUser: User;
}

interface ExportItem {
  id: string;
  productId: string;
  sku: string;
  name: string;
  unit: string;
  stockQuantity: number;
  exportQuantity: number;
  note: string;
}

interface GroupedReceipt {
  code: string;
  requestNo: string;
  requestDate: string;
  requestStatus: 'Đã gởi đề nghị' | 'Chưa gởi đề nghị';
  date: string;
  receiver: string;
  departmentId: string;
  departmentName: string;
  warehouseId: string;
  warehouseName: string;
  exportTypeId: string;
  exportTypeName: string;
  itemsCount: number;
  itemsSummary: string;
  status: 'ĐÃ XÁC NHẬN';
  fullNote: string;
}

// Utility helpers for note parsing
const getItemNoteFromTransaction = (note: string) => {
  if (!note) return '';
  const parts = note.split(' | ');
  return parts.length > 1 ? parts[1].trim() : '';
};

const getGeneralNoteFromTransaction = (note: string) => {
  if (!note) return '';
  const rawNote = note.includes(']:') 
    ? note.split(']:')[1].trim() 
    : note.includes('):') 
      ? note.split('):')[1].trim() 
      : note.includes(':') 
        ? note.split(':')[1].trim() 
        : note;
  return rawNote.split(' | ')[0].trim();
};

// Searchable Select Component for Products
const SearchableProductSelect = ({ 
  options, 
  value, 
  onChange, 
  placeholder 
}: { 
  options: Product[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string 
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
    opt.name.toLowerCase().includes(search.toLowerCase()) || 
    opt.sku.toLowerCase().includes(search.toLowerCase())
  );

  const selectedOption = options.find(opt => opt.id === value);

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 cursor-pointer hover:border-indigo-400 transition-all shadow-sm"
      >
        <span className={selectedOption ? "text-slate-800" : "text-slate-400 truncate"}>
          {selectedOption ? `${selectedOption.sku} - ${selectedOption.name}` : placeholder}
        </span>
        <ChevronDown size={14} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[100] w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                autoFocus
                type="text" 
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Gõ mã hoặc tên..."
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
                  key={opt.id}
                  onClick={() => {
                    onChange(opt.id);
                    setIsOpen(false);
                    setSearch('');
                  }}
                  className={`px-3 py-2 text-[11px] cursor-pointer hover:bg-indigo-50 transition-colors border-b border-slate-50 last:border-0 ${value === opt.id ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono">{opt.sku}</span>
                    <span className="text-[9px] bg-slate-100 px-1 rounded text-slate-400">Tồn: {opt.quantity}</span>
                  </div>
                  <div className="font-medium truncate">{opt.name}</div>
                </div>
              ))
            ) : (
              <div className="px-3 py-3 text-[11px] text-slate-400 italic text-center">Không tìm thấy</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const StockExport: React.FC<StockExportProps> = ({ categories, subCategories, products, setProducts, setTransactions, transactions, warehouses, departments, exportTypes, setCancelledReceipts, currentUser }) => {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [originalCode, setOriginalCode] = useState('');
  const [viewingReceipt, setViewingReceipt] = useState<GroupedReceipt | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [receiptToDelete, setReceiptToDelete] = useState<string | null>(null);

  // Scanner state
  const [scanningRow, setScanningRow] = useState<string | null>(null);

  const handleScanSuccess = (sku: string) => {
    if (scanningRow) {
      const product = products.find(p => p.sku === sku && p.warehouseId === selectedWarehouse);
      if (product) {
        updateItem(scanningRow, 'productId', product.id);
      } else {
        alert(`Không tìm thấy vật tư với mã SKU: ${sku} trong kho đã chọn.`);
      }
      setScanningRow(null);
    }
  };

  // Hàm tạo mã phiếu xuất kho tự động theo định dạng PXK + YYYY + MM + 000 + Index
  const generateNewExportCode = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    
    // Đếm số phiếu xuất kho hiện có
    const uniqueReceipts = new Set();
    transactions.filter(t => t.type === TransactionType.EXPORT).forEach(t => {
      // Tìm mã phiếu ở đầu ghi chú
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      if (codeMatch) uniqueReceipts.add(codeMatch[1]);
    });
    
    const nextNumber = uniqueReceipts.size + 1;
    return `PXK${year}${month}000${nextNumber}`;
  };

  // Form states
  const [receiptCode, setReceiptCode] = useState(generateNewExportCode());
  const [requestNo, setRequestNo] = useState('');
  const [requestDate, setRequestDate] = useState(new Date().toISOString().split('T')[0]);
  const [requestStatus, setRequestStatus] = useState<'Đã gởi đề nghị' | 'Chưa gởi đề nghị'>('Chưa gởi đề nghị');
  const [exportDate, setExportDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [exportType, setExportType] = useState('');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<ExportItem[]>([
    { id: '1', productId: '', sku: '', name: '', unit: '-', stockQuantity: 0, exportQuantity: 1, note: '' }
  ]);

  // Đồng bộ mã phiếu khi số lượng phiếu thay đổi (nếu không đang trong chế độ sửa)
  useEffect(() => {
    if (!isEditing && view === 'form') {
      setReceiptCode(generateNewExportCode());
    }
  }, [transactions.length, view, isEditing]);

  // Modal states
  const [errorModal, setErrorModal] = useState<{ show: boolean; title: string; message: string }>({ show: false, title: '', message: '' });
  const [successModal, setSuccessModal] = useState(false);

  // Group transactions into receipts for the list view
  const exportReceipts = useMemo(() => {
    const receiptsMap = new Map<string, GroupedReceipt>();
    
    transactions.filter(t => t.type === TransactionType.EXPORT).forEach(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      const code = codeMatch ? codeMatch[1] : 'Hệ thống';
      
      const metaMatch = t.note.match(/\[ĐN: ([^|\]]+) \| ([^|\]]+) \| ([^|\]]+)\]/);
      const reqNo = metaMatch ? metaMatch[1] : '-';
      const reqDate = metaMatch ? metaMatch[2] : '-';
      const reqStatus = (metaMatch ? metaMatch[3] : 'Chưa gởi đề nghị') as any;
      
      const product = products.find(p => p.id === t.productId);
      const itemText = product ? `${product.name} (${t.quantity})` : `SP#${t.productId} (${t.quantity})`;

      const existing = receiptsMap.get(code);
      
      if (existing) {
        existing.itemsCount += 1;
        existing.itemsSummary += `, ${itemText}`;
      } else {
        const dept = departments.find(d => d.id === t.departmentId);
        const wh = warehouses.find(w => w.id === t.warehouseId);
        const type = exportTypes.find(et => et.id === t.exportTypeId);
        
        const fullNoteClean = getGeneralNoteFromTransaction(t.note);

        receiptsMap.set(code, {
          code,
          requestNo: reqNo,
          requestDate: reqDate,
          requestStatus: reqStatus,
          date: new Date(t.date).toISOString().split('T')[0],
          receiver: t.user,
          departmentId: t.departmentId || '',
          departmentName: dept?.name || 'N/A',
          warehouseId: t.warehouseId || '',
          warehouseName: wh?.name || 'N/A',
          exportTypeId: t.exportTypeId || '',
          exportTypeName: type?.name || 'N/A',
          itemsCount: 1,
          itemsSummary: itemText,
          status: 'ĐÃ XÁC NHẬN',
          fullNote: fullNoteClean
        });
      }
    });

    return Array.from(receiptsMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, departments, warehouses, exportTypes, products]);

  const filteredReceipts = useMemo(() => {
    return exportReceipts.filter(r => 
      r.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.receiver.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.requestNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.itemsSummary.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.departmentName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [exportReceipts, searchTerm]);

  const handleAddItem = () => {
    setItems([...items, { id: Math.random().toString(36).substr(2, 9), productId: '', sku: '', name: '', unit: '-', stockQuantity: 0, exportQuantity: 1, note: '' }]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length > 1) setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof ExportItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        let updatedItem = { ...item, [field]: value };
        if (field === 'productId' && value !== '') {
          const product = products.find(p => p.id === value);
          if (product) {
            updatedItem.sku = product.sku;
            updatedItem.name = product.name;
            updatedItem.unit = product.unit;
            updatedItem.stockQuantity = product.quantity;
          }
        }
        return updatedItem;
      }
      return item;
    }));
  };

  const resetForm = () => {
    setIsEditing(false);
    setOriginalCode('');
    setReceiptCode(generateNewExportCode());
    setRequestNo('');
    setRequestDate(new Date().toISOString().split('T')[0]);
    setRequestStatus('Chưa gởi đề nghị');
    setExportDate(new Date().toISOString().split('T')[0]);
    setSelectedWarehouse('');
    setSelectedCustomer('');
    setExportType('');
    setNote('');
    setItems([{ id: '1', productId: '', sku: '', name: '', unit: '-', stockQuantity: 0, exportQuantity: 1, note: '' }]);
  };

  const handleEditReceipt = (receipt: GroupedReceipt) => {
    const receiptTransactions = transactions.filter(t => t.note.startsWith(`${receipt.code}`));
    
    const formItems: ExportItem[] = receiptTransactions.map((t, idx) => {
      const product = products.find(p => p.id === t.productId || p.sku === t.productId);
      return {
        id: `edit_${idx}`,
        productId: t.productId,
        sku: product?.sku || t.productId,
        name: product?.name || 'Sản phẩm đã bị xóa',
        unit: product?.unit || 'N/A',
        stockQuantity: product?.quantity || 0,
        exportQuantity: t.quantity,
        note: getItemNoteFromTransaction(t.note)
      };
    });

    setIsEditing(true);
    setOriginalCode(receipt.code);
    setReceiptCode(receipt.code);
    setRequestNo(receipt.requestNo !== '-' ? receipt.requestNo : '');
    setRequestDate(receipt.requestDate !== '-' ? receipt.requestDate : new Date().toISOString().split('T')[0]);
    setRequestStatus(receipt.requestStatus);
    setExportDate(receipt.date);
    setSelectedWarehouse(receipt.warehouseId);
    setSelectedCustomer(receipt.departmentId);
    setExportType(receipt.exportTypeId);
    setNote(receipt.fullNote);
    setItems(formItems);
    setView('form');
  };

  const handleSave = () => {
    const errors: string[] = [];
    if (!receiptCode) errors.push("Thiếu số phiếu xuất.");
    if (!exportDate) errors.push("Vui lòng chọn ngày xuất.");
    if (!selectedWarehouse) errors.push("Vui lòng chọn kho xuất.");
    if (!selectedCustomer) errors.push("Vui lòng chọn người nhận / phòng ban.");
    if (!exportType) errors.push("Vui lòng chọn loại xuất.");
    
    const validItems = items.filter(i => i.productId && i.exportQuantity > 0);
    if (validItems.length === 0) errors.push("Phải có ít nhất 1 hàng hóa hợp lệ.");

    validItems.forEach(item => {
      const currentProduct = products.find(p => p.id === item.productId);
      let adjustedStock = currentProduct?.quantity || 0;
      if (isEditing) {
        const oldTrans = transactions.find(t => t.note.startsWith(`${originalCode}`) && t.productId === item.productId);
        if (oldTrans) adjustedStock += oldTrans.quantity;
      }
      if (item.exportQuantity > adjustedStock) {
        errors.push(`Hàng hóa "${item.name}" không đủ tồn kho (Yêu cầu: ${item.exportQuantity}, Hiện có sẵn: ${adjustedStock}).`);
      }
    });

    if (errors.length > 0) {
      setErrorModal({ show: true, title: "Dữ liệu không hợp lệ", message: errors.join("\n") });
      return;
    }

    let updatedTransactions = [...transactions];
    let updatedProducts = [...products];

    // Lấy thông tin khoa phòng để tự động cấp phát
    const targetDept = departments.find(d => d.id === selectedCustomer);
    const targetDeptName = targetDept?.name || 'N/A';

    if (isEditing) {
      const oldReceiptTransactions = transactions.filter(t => t.note.startsWith(`${originalCode}`));
      oldReceiptTransactions.forEach(oldT => {
        const pIdx = updatedProducts.findIndex(p => p.id === oldT.productId || p.sku === oldT.productId);
        if (pIdx > -1) {
          updatedProducts[pIdx].quantity += oldT.quantity; 
          // Nếu đang sửa mà trước đó đã cấp phát thì cần "thu hồi" tạm thời để cập nhật lại ở bước sau
          if (updatedProducts[pIdx].isComputer || updatedProducts[pIdx].isEquipment) {
             (updatedProducts[pIdx] as any).status = 'AVAILABLE';
             (updatedProducts[pIdx] as any).departmentId = '';
             (updatedProducts[pIdx] as any).department = '';
             (updatedProducts[pIdx] as any).assignedTo = '';
          }
        }
      });
      updatedTransactions = updatedTransactions.filter(t => !t.note.startsWith(`${originalCode}`));
    }

    const newReceiptTransactions: Transaction[] = [];
    validItems.forEach(item => {
      const pIdx = updatedProducts.findIndex(p => p.id === item.productId);
      if (pIdx > -1) {
        const product = updatedProducts[pIdx];
        product.quantity -= item.exportQuantity;

        // --- TỰ ĐỘNG CẤP THIẾT BỊ/MÁY TÍNH ---
        // Nếu mặt hàng là Máy tính hoặc Thiết bị định danh (thường SL xuất = 1)
        if (product.isComputer || product.isEquipment) {
           if (product.isComputer) {
              (product as any).status = 'IN_USE';
              (product as any).departmentId = selectedCustomer;
              (product as any).department = targetDeptName;
              (product as any).assignmentDate = exportDate;
              // Nếu có ghi chú ở dòng hàng thì dùng làm người nhận, không thì dùng tên khoa phòng
              (product as any).assignedTo = item.note || targetDeptName;
           } else {
              (product as any).status = AssetStatus.IN_USE;
              (product as any).departmentId = selectedCustomer;
              (product as any).assignedTo = item.note || targetDeptName;
           }
        }
      }

      const metaInfo = `[ĐN: ${requestNo || '-'} | ${requestDate || '-'} | ${requestStatus}]`;
      newReceiptTransactions.push({
        id: `t_${Math.random().toString(36).substr(2, 9)}`,
        type: TransactionType.EXPORT,
        date: new Date(exportDate).toISOString(),
        productId: item.productId,
        quantity: item.exportQuantity,
        price: 0,
        note: `${receiptCode} ${metaInfo}: ${note || 'Xuất kho vật tư'} | ${item.note || ''}`,
        user: targetDeptName,
        departmentId: selectedCustomer,
        warehouseId: selectedWarehouse,
        exportTypeId: exportType
      });
    });

    setProducts(updatedProducts);
    setTransactions([...updatedTransactions, ...newReceiptTransactions]);
    setSuccessModal(true);
    
    setTimeout(() => {
      setSuccessModal(false);
      resetForm();
      setView('list');
    }, 1500);
  };

  const handleDeleteReceipt = (code: string) => {
    setReceiptToDelete(code);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDeleteReceipt = () => {
    if (!receiptToDelete) return;

    // Log cancellation
    const cancellationReason = prompt("Vui lòng nhập lý do hủy phiếu xuất này:", "Sai sót thông tin / Hủy đợt xuất");
    if (cancellationReason === null) {
      setIsDeleteConfirmOpen(false);
      setReceiptToDelete(null);
      return;
    }

    const newCancelledReceipt: CancelledReceipt = {
      id: `can_${Math.random().toString(36).substr(2, 9)}`,
      receiptCode: receiptToDelete,
      receiptType: 'EXPORT',
      reason: cancellationReason,
      cancelledDate: new Date().toISOString(),
      cancelledBy: currentUser.fullName,
      note: `Xóa phiếu xuất kho ${receiptToDelete}`
    };

    setCancelledReceipts(prev => [...prev, newCancelledReceipt]);

    let updatedProducts = [...products];
    const receiptTransactions = transactions.filter(t => t.note.startsWith(`${receiptToDelete}`));
    
    receiptTransactions.forEach(t => {
      const pIdx = updatedProducts.findIndex(p => p.id === t.productId || p.sku === t.productId);
      if (pIdx > -1) {
        updatedProducts[pIdx].quantity += t.quantity;
        // Nếu là thiết bị/máy tính thì thu hồi trạng thái
        if (updatedProducts[pIdx].isComputer || updatedProducts[pIdx].isEquipment) {
          (updatedProducts[pIdx] as any).status = updatedProducts[pIdx].isComputer ? 'AVAILABLE' : AssetStatus.AVAILABLE;
          (updatedProducts[pIdx] as any).departmentId = '';
          (updatedProducts[pIdx] as any).department = '';
          (updatedProducts[pIdx] as any).assignedTo = '';
        }
      }
    });

    setProducts(updatedProducts);
    setTransactions(transactions.filter(t => !t.note.startsWith(`${receiptToDelete}`)));
    
    setIsDeleteConfirmOpen(false);
    setReceiptToDelete(null);
  };

  const handleExportReceiptExcel = (receipt: GroupedReceipt) => {
    const receiptTransactions = transactions.filter(t => t.note.startsWith(`${receipt.code}`));
    
    const excelData: any[][] = [];
    excelData.push(["THÔNG TIN PHIẾU XUẤT KHO"]);
    excelData.push(["Số phiếu:", receipt.code]);
    excelData.push(["Ngày xuất:", new Date(receipt.date).toLocaleDateString('vi-VN')]);
    excelData.push(["Người nhận:", receipt.receiver]);
    excelData.push(["Phòng ban:", receipt.departmentName]);
    excelData.push(["Số đề nghị:", `${receipt.requestNo} (${receipt.requestDate})`]);
    excelData.push(["Trạng thái đề nghị:", receipt.requestStatus]);
    excelData.push(["Lý do xuất:", receipt.exportTypeName]);
    excelData.push(["Ghi chú chi tiết:", receipt.fullNote || 'N/A']);
    excelData.push([]);

    // Determine dynamic headers for custom fields
    const customHeaders = new Set<string>();
    const exportItems = receiptTransactions.map(t => {
      const product = products.find(p => p.id === t.productId);
      if (product && (product as any).customFields) {
        (product as any).customFields.forEach((f: any) => {
          if (f.value && f.value.trim() !== '') {
            customHeaders.add(f.label);
          }
        });
      }
      return { t, product };
    });

    const dynamicHeaders = Array.from(customHeaders);

    excelData.push(["DANH SÁCH HÀNG HÓA CHI TIẾT"]);
    const headerRow = ["STT", "NHÓM / DANH MỤC", "MÃ HÀNG", "TÊN HÀNG HÓA", "SỐ LƯỢNG", "ĐƠN VỊ TÍNH", "HÃNG SX", "MODEL"];
    dynamicHeaders.forEach(h => headerRow.push(h.toUpperCase()));
    headerRow.push("GHI CHÚ DÒNG");
    excelData.push(headerRow);

    exportItems.forEach(({ t, product }, idx) => {
      const lineNote = getItemNoteFromTransaction(t.note);
      const sub = subCategories.find(s => s.id === product?.categoryId);
      const cat = categories.find(c => c.id === (sub ? sub.parentId : product?.categoryId));
      
      const customFields = (product as any)?.customFields || [];
      const manufacturer = customFields.find((f: any) => f.label === 'Hãng sản xuất')?.value || 
                          product?.note?.match(/Hãng: ([^.]+)/)?.[1] || 'N/A';
      const model = customFields.find((f: any) => f.label === 'Model')?.value || 
                   product?.note?.match(/Model: ([^.]+)/)?.[1] || 'N/A';

      const row = [
        idx + 1,
        `${cat?.name || 'N/A'} / ${sub?.name || '---'}`,
        product?.sku || 'N/A',
        product?.name || 'N/A',
        t.quantity,
        product?.unit || 'N/A',
        manufacturer,
        model
      ];

      dynamicHeaders.forEach(h => {
        const field = customFields.find((f: any) => f.label === h);
        row.push(field?.value || '---');
      });

      row.push(lineNote || '---');
      excelData.push(row);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "ChiTietPhieuXuat");
    XLSX.writeFile(workbook, `PhieuXuat_${receipt.code}.xlsx`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
           <h2 className="text-2xl font-bold text-slate-800">
             {view === 'list' ? 'Quản lý Xuất kho' : (isEditing ? `Chỉnh sửa phiếu xuất: ${originalCode}` : 'Lập phiếu xuất kho')}
           </h2>
           <p className="text-xs text-slate-400 mt-1">
             {view === 'list' ? 'Ghi nhận và theo dõi các phiếu xuất vật tư ra khỏi kho.' : 'Lập phiếu xuất để phân bổ vật tư cho các đơn vị sử dụng.'}
           </p>
        </div>
        <div className="flex items-center gap-3">
          {view === 'list' ? (
            <>
              <button onClick={() => { resetForm(); setView('form'); }} className="flex items-center gap-2 px-6 py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">
                <Plus size={18} /> Lập phiếu xuất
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
          <div className="bg-white p-2 rounded-2xl border border-slate-100 shadow-sm flex items-center">
            <div className="relative group w-full">
              <Search size={22} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-500 transition-colors" />
              <input type="text" placeholder="Tìm theo mã phiếu, đề nghị, hàng hóa hoặc phòng ban..." className="w-full pl-14 pr-6 py-3.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-400 transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/80 text-[11px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-5">MÃ PHIẾU</th>
                    <th className="px-6 py-5">TRẠNG THÁI ĐỀ NGHỊ</th>
                    <th className="px-6 py-5">NGÀY XUẤT</th>
                    <th className="px-6 py-5">DANH SÁCH HÀNG HÓA</th>
                    <th className="px-6 py-5">PHÒNG BAN</th>
                    <th className="px-8 py-5 text-center">TRẠNG THÁI</th>
                    <th className="px-8 py-5 text-center">THAO TÁC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredReceipts.length > 0 ? filteredReceipts.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-indigo-600 font-mono tracking-tight">{r.code}</span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-1">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full w-fit ${r.requestStatus === 'Đã gởi đề nghị' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-400'}`}>
                            {r.requestStatus}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">Số: <span className="font-bold text-slate-600">{r.requestNo}</span> | Ngày: {r.requestDate}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5"><span className="text-sm text-slate-500 font-medium">{r.date}</span></td>
                      <td className="px-6 py-5 max-w-xs"><span className="text-xs text-slate-600 line-clamp-2" title={r.itemsSummary}>{r.itemsSummary}</span></td>
                      <td className="px-6 py-5">
                        <p className="text-sm font-bold text-slate-700">{r.receiver}</p>
                        <p className="text-[10px] font-medium text-slate-400">{r.departmentName}</p>
                      </td>
                      <td className="px-8 py-5 text-center"><span className="px-3 py-1 bg-emerald-100 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-tighter">{r.status}</span></td>
                      <td className="px-8 py-5 text-center">
                         <div className="flex items-center justify-center gap-2">
                           <button onClick={() => setViewingReceipt(r)} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors" title="Xem chi tiết"><Eye size={18}/></button>
                           <button onClick={() => handleEditReceipt(r)} className="p-2 text-slate-400 hover:text-blue-600 transition-colors" title="Sửa phiếu"><Edit2 size={18}/></button>
                           <button onClick={() => handleDeleteReceipt(r.code)} className="p-2 text-slate-400 hover:text-rose-600 transition-colors" title="Xóa"><Trash2 size={18}/></button>
                         </div>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={7} className="px-8 py-20 text-center text-slate-300 italic font-medium">Không tìm thấy phiếu xuất kho phù hợp</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-8 animate-in slide-in-from-right-4 duration-300">
            <div className="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
              <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Thông tin phiếu xuất</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Số phiếu *</label>
                <div className="flex gap-2">
                  <input type="text" value={receiptCode} readOnly={isEditing} onChange={(e) => setReceiptCode(e.target.value)} className={`flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all ${isEditing ? 'opacity-60' : ''}`} />
                  {!isEditing && <button onClick={() => setReceiptCode(generateNewExportCode())} className="p-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors border border-slate-200"><Pencil size={18} /></button>}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trạng thái đề nghị</label>
                <select value={requestStatus} onChange={(e) => setRequestStatus(e.target.value as any)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition-all cursor-pointer">
                  <option value="Chưa gởi đề nghị">Chưa gởi đề nghị</option>
                  <option value="Đã gởi đề nghị">Đã gởi đề nghị</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ngày gởi đề nghị</label>
                <input type="date" value={requestDate} onChange={(e) => setRequestDate(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Số đề nghị / Công văn</label>
                <input type="text" value={requestNo} onChange={(e) => setRequestNo(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500 transition-all" placeholder="Nhập mã đề nghị..." />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ngày xuất *</label>
                <input type="date" value={exportDate} onChange={(e) => setExportDate(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 transition-all" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Kho xuất *</label>
                <select value={selectedWarehouse} onChange={(e) => setSelectedWarehouse(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all cursor-pointer">
                  <option value="">Chọn kho</option>
                  {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phòng ban / Người nhận *</label>
                <select value={selectedCustomer} onChange={(e) => setSelectedCustomer(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all cursor-pointer">
                  <option value="">Chọn khoa phòng</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lý do xuất *</label>
                <select value={exportType} onChange={(e) => setExportType(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all cursor-pointer">
                  <option value="">Chọn loại xuất</option>
                  {exportTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="col-span-full space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ghi chú lý do chi tiết</label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none shadow-inner" placeholder="Nhập thêm chi tiết nếu cần..." />
              </div>
            </div>

            <div className="space-y-6 pt-6 border-t border-slate-100">
               <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2 border-l-4 border-indigo-500 pl-3">
                    <h3 className="font-bold text-slate-700 uppercase text-xs tracking-widest">Danh sách hàng hóa xuất</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={handleAddItem} className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-black shadow-lg shadow-indigo-100 transition-all active:scale-95">
                      <Plus size={18} /> THÊM DÒNG
                    </button>
                  </div>
               </div>

               <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse min-w-[1000px]">
                   <thead>
                     <tr className="bg-slate-50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100">
                       <th className="px-4 py-4 w-12 text-center">STT</th>
                       <th className="px-4 py-4 w-64">HÀNG HÓA (GÕ ĐỂ TÌM)</th>
                       <th className="px-4 py-4 w-32">MÃ SKU</th>
                       <th className="px-4 py-4 w-24 text-center">ĐVT</th>
                       <th className="px-4 py-4 w-24 text-center">TỒN KHO</th>
                       <th className="px-4 py-4 w-28 text-center">SL XUẤT</th>
                       <th className="px-4 py-4">GHI CHÚ DÒNG (ĐƯỢC LƯU)</th>
                       <th className="px-4 py-4 w-12 text-center"></th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100">
                     {items.map((item, index) => (
                       <tr key={item.id} className="group hover:bg-slate-50/50 transition-colors">
                         <td className="px-4 py-3 text-center text-xs text-slate-400">{index + 1}</td>
                         <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <SearchableProductSelect 
                                 options={products}
                                 value={item.productId}
                                 onChange={(val) => updateItem(item.id, 'productId', val)}
                                 placeholder="Chọn hàng hóa..."
                              />
                              <button onClick={() => setScanningRow(item.id)} className="p-1.5 bg-slate-50 hover:bg-indigo-50 text-slate-300 hover:text-indigo-600 rounded-lg transition-all border border-slate-100" title="Quét mã SKU"><Scan size={14}/></button>
                            </div>
                         </td>
                         <td className="px-4 py-3">
                           <input type="text" value={item.sku} readOnly className="w-full px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-mono text-slate-500 outline-none" />
                         </td>
                         <td className="px-4 py-3 text-center text-xs text-slate-600 italic">{item.unit}</td>
                         <td className="px-4 py-3 text-center">
                           <span className={`text-xs font-bold ${item.stockQuantity > 0 ? 'text-indigo-600' : 'text-rose-500'}`}>
                             {item.stockQuantity}
                           </span>
                         </td>
                         <td className="px-4 py-3">
                           <input type="number" min="1" value={item.exportQuantity} onChange={(e) => updateItem(item.id, 'exportQuantity', parseInt(e.target.value) || 0)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-center font-black text-indigo-600 focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                         </td>
                         <td className="px-4 py-3">
                            <input 
                              type="text" 
                              value={item.note} 
                              onChange={(e) => updateItem(item.id, 'note', e.target.value)} 
                              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] font-medium outline-none focus:ring-2 focus:ring-indigo-500 transition-all border-indigo-100" 
                              placeholder="Gõ ghi chú cho dòng hàng này..." 
                            />
                         </td>
                         <td className="px-4 py-3 text-center">
                           <button onClick={() => handleRemoveItem(item.id)} className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 size={16} /></button>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
               <div className="flex items-center gap-2 text-slate-400 mt-2">
                 <Info size={14} />
                 <span className="text-[10px] font-medium italic">Hệ thống sẽ tự động chuyển trạng thái "Đang sử dụng" cho các mặt hàng là Máy tính/Thiết bị.</span>
               </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 no-print">
              <button onClick={() => { resetForm(); setView('list'); }} className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-sm font-bold hover:bg-slate-100 transition-all shadow-sm">Hủy bỏ</button>
              <button onClick={handleSave} className="flex items-center gap-2 px-12 py-3 bg-[#4f46e5] hover:bg-[#4338ca] text-white rounded-2xl text-sm font-black shadow-xl active:scale-95">
                <Save size={20} /> {isEditing ? 'CẬP NHẬT PHIẾU' : 'LƯU PHIẾU XUẤT'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 text-center">
              <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
                <Trash2 size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Xác nhận xóa phiếu</h3>
              <p className="text-slate-500 text-sm mb-6">Bạn có chắc chắn muốn xóa phiếu xuất kho <span className="font-bold text-slate-700">{receiptToDelete}</span>? Hành động này sẽ hoàn lại số lượng tồn kho cho các mặt hàng liên quan.</p>
              <div className="flex gap-3">
                <button onClick={() => { setIsDeleteConfirmOpen(false); setReceiptToDelete(null); }} className="flex-1 px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">Hủy bỏ</button>
                <button onClick={confirmDeleteReceipt} className="flex-1 px-6 py-3 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all">Xác nhận xóa</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-xl w-full max-w-5xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <FileText className="text-slate-700" size={20} />
                <h3 className="text-lg font-bold text-slate-800">
                  Chi tiết phiếu xuất kho - <span className="bg-indigo-500 text-white px-3 py-1 rounded-lg text-sm font-bold font-mono tracking-tighter">{viewingReceipt.code}</span>
                </h3>
              </div>
              <button onClick={() => setViewingReceipt(null)} className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg transition-all shadow-sm">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-8 overflow-y-auto custom-scrollbar flex-1 bg-[#f1f5f9]/30">
              {/* THÔNG TIN PHIẾU XUẤT */}
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                  <Info size={14} /> THÔNG TIN PHIẾU XUẤT
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">SỐ PHIẾU</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right font-mono">{viewingReceipt.code}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{new Date(viewingReceipt.date).toLocaleDateString('vi-VN')}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">NGƯỜI NHẬN</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingReceipt.receiver}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingReceipt.departmentName}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">SỐ ĐỀ NGHỊ</div><div className="px-4 py-3 text-sm font-bold text-amber-600 text-right">{viewingReceipt.requestNo} ({viewingReceipt.requestDate})</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TRẠNG THÁI ĐỀ NGHỊ</div><div className="px-4 py-3 text-sm font-bold text-indigo-600 text-right">{viewingReceipt.requestStatus}</div></div>
                  <div className="grid grid-cols-2 bg-white md:col-span-2"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">LÝ DO CHI TIẾT</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingReceipt.fullNote || 'N/A'}</div></div>
                </div>
              </div>

              {/* DANH SÁCH HÀNG HÓA */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                    <Layers size={14} /> DANH SÁCH HÀNG HÓA ({viewingReceipt.itemsCount} LOẠI)
                  </h4>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleExportReceiptExcel(viewingReceipt)}
                      className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg text-[10px] font-bold transition-all border border-emerald-100 shadow-sm"
                    >
                      <FileSpreadsheet size={14} /> Xuất Excel Đầy Đủ
                    </button>
                  </div>
                </div>
                
                {(() => {
                  const receiptTransactions = transactions.filter(t => t.note.startsWith(viewingReceipt.code));
                  const customHeaders = new Set<string>();
                  const items = receiptTransactions.map(t => {
                    const product = products.find(p => p.id === t.productId);
                    if (product && (product as any).customFields) {
                      (product as any).customFields.forEach((f: any) => {
                        if (f.value && f.value.trim() !== '' && !['Hãng sản xuất', 'Model', 'Số serial'].includes(f.label)) {
                          customHeaders.add(f.label);
                        }
                      });
                    }
                    return { t, product };
                  });
                  const dynamicHeaders = Array.from(customHeaders);

                  return (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm overflow-x-auto">
                      <table className="w-full text-left text-[11px] min-w-[1000px]">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase">
                          <tr>
                            <th className="px-4 py-3 text-center w-12">STT</th>
                            <th className="px-4 py-3">NHÓM / DANH MỤC</th>
                            <th className="px-4 py-3">MÃ HÀNG</th>
                            <th className="px-4 py-3">TÊN HÀNG HÓA</th>
                            <th className="px-4 py-3">HÃNG SX</th>
                            <th className="px-4 py-3">MODEL</th>
                            {dynamicHeaders.map(h => (
                              <th key={h} className="px-4 py-3 text-indigo-600">{h.toUpperCase()}</th>
                            ))}
                            <th className="px-4 py-3 w-32">TRẠNG THÁI SỬ DỤNG</th>
                            <th className="px-4 py-3 text-center w-24">SỐ LƯỢNG</th>
                            <th className="px-4 py-3 w-48">GHI CHÚ DÒNG</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {items.map(({ t, product }, i) => {
                            const lineNote = getItemNoteFromTransaction(t.note);
                            const sub = subCategories.find(s => s.id === product?.categoryId);
                            const cat = categories.find(c => c.id === (sub ? sub.parentId : product?.categoryId));
                            
                            const customFields = (product as any)?.customFields || [];
                            const manufacturer = customFields.find((f: any) => f.label === 'Hãng sản xuất')?.value || 
                                                product?.note?.match(/Hãng: ([^.]+)/)?.[1] || 'N/A';
                            const model = customFields.find((f: any) => f.label === 'Model')?.value || 
                                         product?.note?.match(/Model: ([^.]+)/)?.[1] || 'N/A';

                            return (
                              <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-4 py-3 text-center font-medium text-slate-400">{i + 1}</td>
                                <td className="px-4 py-3">
                                  <div className="font-bold text-slate-800">{cat?.name || 'N/A'}</div>
                                  <div className="text-[9px] text-slate-400 italic">{sub?.name || '---'}</div>
                                </td>
                                <td className="px-4 py-3 font-bold text-indigo-600 font-mono">{product?.sku || 'N/A'}</td>
                                <td className="px-4 py-3 font-bold text-slate-700">{product?.name || 'N/A'}</td>
                                <td className="px-4 py-3 text-slate-600">{manufacturer}</td>
                                <td className="px-4 py-3 text-slate-600">{model}</td>
                                {dynamicHeaders.map(h => (
                                  <td key={h} className="px-4 py-3 text-indigo-600 font-medium">
                                    {customFields.find((f: any) => f.label === h)?.value || '---'}
                                  </td>
                                ))}
                                <td className="px-4 py-3">
                                  {t.note.includes('[Có sử dụng]') ? (
                                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded text-[9px] font-black uppercase">Có sử dụng</span>
                                  ) : t.note.includes('[Không sử dụng]') ? (
                                    <span className="px-2 py-0.5 bg-rose-100 text-rose-600 rounded text-[9px] font-black uppercase">Không sử dụng</span>
                                  ) : (
                                    <span className="text-slate-300">---</span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-center font-black text-slate-800">{t.quantity} {product?.unit}</td>
                                <td className="px-4 py-3 italic text-slate-600 font-medium">
                                  {lineNote || '---'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0">
               <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">
                 <Printer size={18} /> In phiếu
               </button>
               <button onClick={() => setViewingReceipt(null)} className="px-8 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all">
                 Đóng
               </button>
            </div>
          </div>
        </div>
      )}

      {errorModal.show && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} /></div>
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
            <p className="text-sm text-slate-500">Hàng hóa đã xuất kho và tự động cấp phát cho khoa phòng.</p>
          </div>
        </div>
      )}

      {/* Scanner Modal */}
      {scanningRow && (
        <Scanner 
          onScan={handleScanSuccess} 
          onClose={() => setScanningRow(null)} 
          title="Quét mã SKU vật tư"
        />
      )}
    </div>
  );
};

export default StockExport;
