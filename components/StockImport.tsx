
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  List, 
  Pencil, 
  Plus, 
  Trash2, 
  Save, 
  Search, 
  ChevronDown, 
  AlertCircle, 
  CheckCircle2, 
  Printer, 
  ChevronRight, 
  FileSpreadsheet, 
  Edit2, 
  Package, 
  Box, 
  Truck, 
  User as UserIcon, 
  Calendar, 
  AlertTriangle, 
  ClipboardList, 
  Layers, 
  Eye, 
  X, 
  FileText, 
  Info, 
  ListTree, 
  Settings2, 
  Cpu, 
  Columns, 
  Monitor,
  RotateCcw,
  Scan
} from 'lucide-react';
import { Product, Transaction, TransactionType, Supplier, Warehouse, Category, SubCategory, CancelledReceipt, User } from '../types';
import * as XLSX from 'xlsx';
import Scanner from './Scanner';

interface StockImportProps {
  categories: Category[];
  subCategories: SubCategory[];
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  transactions: Transaction[];
  suppliers: Supplier[];
  warehouses: Warehouse[];
  setCancelledReceipts: React.Dispatch<React.SetStateAction<CancelledReceipt[]>>;
  currentUser: User;
}

interface ImportItem {
  id: string;
  categoryId: string;
  subCategoryId: string; // Optional
  name: string;
  unit: string;
  quantity: number;
  note: string;
  manufacturer: string;
  model: string;
}

interface UnitDetail {
  id: string;
  tempId: string; // Link to ImportItem.id
  name: string;
  sku: string; // SKU riêng cho từng thiết bị
  serial: string;
  model: string;
  note: string;
  extraValues?: Record<string, string>; // Giá trị của các cột tự thêm
}

interface GroupedReceipt {
  code: string;
  date: string;
  warehouseId: string;
  warehouseName: string;
  sourceType: string;
  sourceName: string;
  supplierId?: string;
  operator: string;
  itemsCount: number;
  status: 'ĐÃ XÁC NHẬN';
  note: string;
}

const SearchableSelect = ({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  label 
}: { 
  options: { value: string; label: string }[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string,
  label: string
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
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</label>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 cursor-pointer hover:border-indigo-400 transition-all shadow-sm"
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
                placeholder="Tìm kiếm..."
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
              <div className="px-4 py-4 text-sm text-slate-400 italic text-center">Không tìm thấy kết quả</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const StockImport: React.FC<StockImportProps> = ({ categories, subCategories, products, setProducts, setTransactions, transactions, suppliers, warehouses, setCancelledReceipts, currentUser }) => {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [formSubTab, setFormSubTab] = useState<'items' | 'details'>('items');
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [originalCode, setOriginalCode] = useState(''); 
  
  // Hàm tạo mã phiếu nhập kho tự động
  const generateNewReceiptCode = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    
    // Đếm số phiếu nhập kho hiện có từ danh sách giao dịch
    const uniqueReceipts = new Set();
    transactions.filter(t => t.type === TransactionType.IMPORT).forEach(t => {
      const codeMatch = t.note.match(/^([A-Z0-9-]+)/);
      if (codeMatch) uniqueReceipts.add(codeMatch[1]);
    });
    
    const nextNumber = uniqueReceipts.size + 1;
    return `PNK${year}${month}000${nextNumber}`;
  };

  const [receiptCode, setReceiptCode] = useState(generateNewReceiptCode());
  const [importDate, setImportDate] = useState(new Date().toISOString().split('T')[0]);
  const [warehouseId, setWarehouseId] = useState('');
  const [sourceType, setSourceType] = useState('Mua mới');
  const [supplierId, setSupplierId] = useState('');
  const [operator, setOperator] = useState('Admin');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<ImportItem[]>([
    { id: '1', categoryId: '', subCategoryId: '', name: '', unit: 'Cái', quantity: 0, note: '', manufacturer: '', model: '' }
  ]);
  const [unitDetails, setUnitDetails] = useState<UnitDetail[]>([]);
  const [extraColumns, setExtraColumns] = useState<string[]>([]);

  const [errorModal, setErrorModal] = useState<{ show: boolean; title: string; message: string }>({ show: false, title: '', message: '' });
  const [successModal, setSuccessModal] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [reasonModal, setReasonModal] = useState<{ show: boolean; reason: string }>({ show: false, reason: '' });
  const [receiptToDelete, setReceiptToDelete] = useState<string | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<GroupedReceipt | null>(null);

  // Scanner state
  const [scanningField, setScanningField] = useState<{ id: string, field: 'sku' | 'serial' } | null>(null);

  const handleScanSuccess = (decodedText: string) => {
    if (scanningField) {
      updateUnitDetail(scanningField.id, scanningField.field, decodedText);
      setScanningField(null);
    }
  };

  // Đồng bộ mã phiếu khi số lượng phiếu thay đổi (nếu không đang trong chế độ sửa)
  useEffect(() => {
    if (!isEditing && view === 'form') {
      setReceiptCode(generateNewReceiptCode());
    }
  }, [transactions.length, view, isEditing]);

  // Đồng bộ UnitDetails khi Items hoặc Quantity thay đổi
  useEffect(() => {
    const newDetails: UnitDetail[] = [];
    items.forEach(item => {
      if (item.categoryId && item.quantity > 0) {
        const existingDetails = unitDetails.filter(d => d.tempId === item.id);
        for (let i = 0; i < item.quantity; i++) {
          if (existingDetails[i]) {
            newDetails.push(existingDetails[i]);
          } else {
            const sub = subCategories.find(s => s.id === item.subCategoryId);
            const parent = categories.find(c => c.id === item.categoryId);
            newDetails.push({
              id: Math.random().toString(36).substr(2, 9),
              tempId: item.id,
              name: item.name || '',
              sku: `${sub?.id || parent?.id || 'AST'}-${Math.floor(100000 + Math.random() * 900000)}`,
              serial: '',
              model: item.model || '',
              note: '',
              extraValues: {}
            });
          }
        }
      }
    });
    setUnitDetails(newDetails);
  }, [items]);

  const importReceipts = useMemo(() => {
    const receiptsMap = new Map<string, GroupedReceipt>();
    transactions.filter(t => t.type === TransactionType.IMPORT).forEach(t => {
      const metaMatch = t.note.match(/^([A-Z0-9-]+)/);
      const code = metaMatch ? metaMatch[1] : 'PNK-Hệ thống';
      const existing = receiptsMap.get(code);
      
      if (existing) {
        existing.itemsCount += 1;
      } else {
        const whName = warehouses.find(w => w.id === t.warehouseId)?.name || 'N/A';
        const supName = suppliers.find(s => s.id === t.supplierId)?.name || t.supplierId || 'Nguồn khác';
        const typeMatch = t.note.match(/\(([^)]+)\)/);
        const type = typeMatch ? typeMatch[1] : 'Nhập khác';
        const actualNote = t.note.includes('):') ? t.note.split('):')[1].trim() : t.note.includes(':') ? t.note.split(':')[1].trim() : t.note;

        receiptsMap.set(code, {
          code,
          date: new Date(t.date).toISOString().split('T')[0],
          warehouseId: t.warehouseId || '',
          warehouseName: whName,
          sourceType: type,
          sourceName: supName,
          supplierId: t.supplierId,
          operator: t.user,
          itemsCount: 1,
          status: 'ĐÃ XÁC NHẬN',
          note: actualNote
        });
      }
    });
    return Array.from(receiptsMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, warehouses, suppliers]);

  const filteredReceipts = useMemo(() => {
    return importReceipts.filter(r => 
      r.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.sourceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.warehouseName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [importReceipts, searchTerm]);

  const handleAddItem = () => {
    setItems([...items, { id: Math.random().toString(36).substr(2, 9), categoryId: '', subCategoryId: '', name: '', unit: 'Cái', quantity: 0, note: '', manufacturer: '', model: '' }]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length > 1) setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof ImportItem, value: any) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        let updatedItem = { ...item, [field]: value };
        if (field === 'categoryId') {
          updatedItem.subCategoryId = '';
        }
        return updatedItem;
      }
      return item;
    }));

    // Đồng bộ tên xuống chi tiết thiết bị nếu đổi tên ở tổng quan
    if (field === 'name') {
      setUnitDetails(prev => prev.map(d => d.tempId === id ? { ...d, name: value } : d));
    }
  };

  const updateUnitDetail = (id: string, field: keyof UnitDetail, value: string) => {
    const detail = unitDetails.find(d => d.id === id);
    if (!detail) return;

    if (field === 'name') {
      // Nếu đổi tên ở chi tiết, đồng bộ ngược lại tổng quan và các chi tiết cùng nhóm
      setItems(prev => prev.map(item => item.id === detail.tempId ? { ...item, name: value } : item));
      setUnitDetails(prev => prev.map(d => d.tempId === detail.tempId ? { ...d, name: value } : d));
    } else {
      setUnitDetails(prev => prev.map(d => d.id === id ? { ...d, [field]: value } : d));
    }
  };

  const updateExtraValue = (id: string, column: string, value: string) => {
    setUnitDetails(unitDetails.map(d => {
      if (d.id === id) {
        return {
          ...d,
          extraValues: {
            ...(d.extraValues || {}),
            [column]: value
          }
        };
      }
      return d;
    }));
  };

  const handleAddColumn = () => {
    const colName = prompt("Nhập tên cột thông tin mới (ví dụ: Màu sắc, Cấu hình, ...):");
    if (colName && colName.trim()) {
      if (extraColumns.includes(colName.trim())) {
        alert("Tên cột này đã tồn tại!");
        return;
      }
      setExtraColumns([...extraColumns, colName.trim()]);
    }
  };

  const handleEditReceipt = (receipt: GroupedReceipt) => {
    const receiptTransactions = transactions.filter(t => t.note.startsWith(`${receipt.code} (`));
    const loadedDetails: UnitDetail[] = [];
    const itemMap = new Map<string, { id: string; categoryId: string; subCategoryId: string; name: string; unit: string; quantity: number; note: string; manufacturer: string; model: string }>();

    receiptTransactions.forEach(t => {
      const product = products.find(p => p.id === t.productId);
      if (!product) return;

      let catId = '';
      let subCatId = '';
      let sub = subCategories.find(s => s.id === product.categoryId); 
      if (sub) { 
        subCatId = sub.id; 
        catId = sub.parentId; 
      } else { 
        const matchedSub = subCategories.find(s => product.name.startsWith(s.name)); 
        if (matchedSub) { 
          sub = matchedSub; 
          subCatId = matchedSub.id; 
          catId = matchedSub.parentId; 
        } else { 
          catId = product.categoryId; 
        } 
      }
      
      const manufacturer = (product as any).customFields?.find((f: any) => f.label === 'Hãng sản xuất')?.value || 
                           product.note?.match(/Hãng: ([^.]+)/)?.[1] || '';
      const model = (product as any).customFields?.find((f: any) => f.label === 'Model')?.value || 
                    product.note?.match(/Model: ([^.]+)/)?.[1] || '';
      const serial = (product as any).customFields?.find((f: any) => f.label === 'Số serial')?.value || 
                     product.name.match(/\(([^)]+)\)$/)?.[1] || '';
      
      const itemKey = `${catId}-${subCatId}-${product.unit}-${manufacturer}-${model}`;
      const existingItem = itemMap.get(itemKey);
      
      let tempId = '';
      if (existingItem) {
        existingItem.quantity += 1;
        tempId = existingItem.id;
      } else {
        tempId = Math.random().toString(36).substr(2, 9);
        const displayName = product.name.split(' (')[0];
        itemMap.set(itemKey, {
          id: tempId,
          categoryId: catId,
          subCategoryId: subCatId,
          name: displayName,
          unit: product.unit,
          quantity: 1,
          note: '',
          manufacturer: manufacturer,
          model: model
        });
      }

      loadedDetails.push({
        id: Math.random().toString(36).substr(2, 9),
        tempId: tempId,
        name: product.name.split(' (')[0],
        sku: product.sku,
        serial: serial,
        model: model,
        note: product.note?.split('Ghi chú: ')[1] || '',
        extraValues: (product as any).customFields?.reduce((acc: any, f: any) => {
          if (!['Hãng sản xuất', 'Model', 'Số serial'].includes(f.label)) {
            acc[f.label] = f.value;
          }
          return acc;
        }, {}) || {}
      });
    });

    setIsEditing(true);
    setOriginalCode(receipt.code);
    setReceiptCode(receipt.code);
    setImportDate(receipt.date);
    setWarehouseId(receipt.warehouseId);
    setSourceType(receipt.sourceType);
    setSupplierId(receipt.supplierId || '');
    setOperator(receipt.operator);
    setNote(receipt.note);
    setItems(Array.from(itemMap.values()));
    setUnitDetails(loadedDetails);
    setView('form');
  };

  const handleDeleteReceipt = () => {
    if (!receiptToDelete) return;
    
    // Tìm các giao dịch nhập của phiếu này
    const receiptTrans = transactions.filter(t => t.note.startsWith(`${receiptToDelete} (`));
    const productIdsInReceipt = receiptTrans.map(t => t.productId);

    // Kiểm tra xem có sản phẩm nào trong phiếu này đã được xuất kho chưa
    const exportedProducts = transactions.filter(t => 
      t.type === TransactionType.EXPORT && 
      productIdsInReceipt.includes(t.productId)
    );

    // Kiểm tra trạng thái cấp phát của thiết bị/máy tính
    const assignedProducts = products.filter(p => 
      productIdsInReceipt.includes(p.id) && 
      (
        (p.isComputer && (p as any).status !== 'AVAILABLE') || 
        (p.isEquipment && (p as any).status !== 'IN_STOCK' && (p as any).status !== 'AVAILABLE')
      )
    );

    if (exportedProducts.length > 0 || assignedProducts.length > 0) {
      setIsDeleteConfirmOpen(false);
      setErrorModal({
        show: true,
        title: "Không thể xóa phiếu",
        message: `Phiếu nhập này có ${exportedProducts.length + assignedProducts.length} sản phẩm đã được xuất kho hoặc đang được cấp phát sử dụng. Vui lòng thu hồi hoặc xóa các phiếu xuất liên quan trước khi xóa phiếu nhập này.`
      });
      setReceiptToDelete(null);
      return;
    }

    // Nếu chưa cấp phát, hiện modal nhập lý do
    setIsDeleteConfirmOpen(false);
    setReasonModal({ show: true, reason: 'Sai sót thông tin / Hủy đợt nhập' });
  };

  const executeDeleteReceipt = () => {
    if (!receiptToDelete) return;
    
    const receiptTrans = transactions.filter(t => t.note.startsWith(`${receiptToDelete} (`));
    const productIdsInReceipt = receiptTrans.map(t => t.productId);

    const newCancelledReceipt: CancelledReceipt = {
      id: `can_${Math.random().toString(36).substr(2, 9)}`,
      receiptCode: receiptToDelete,
      receiptType: 'IMPORT',
      reason: reasonModal.reason,
      cancelledDate: new Date().toISOString(),
      cancelledBy: currentUser.fullName,
      note: `Xóa phiếu nhập kho ${receiptToDelete}`
    };

    setCancelledReceipts(prev => [...prev, newCancelledReceipt]);

    let updatedProducts = [...products];
    updatedProducts = updatedProducts.filter(p => !productIdsInReceipt.includes(p.id));

    setProducts(updatedProducts);
    setTransactions(prev => prev.filter(t => !t.note.startsWith(`${receiptToDelete} (`)));
    setReasonModal({ show: false, reason: '' });
    setReceiptToDelete(null);
  };

  const handleSave = () => {
    const errors: string[] = [];
    if (!receiptCode) errors.push("Thiếu số phiếu nhập.");
    if (!importDate) errors.push("Vui lòng chọn ngày nhập.");
    if (!warehouseId) errors.push("Vui lòng chọn kho nhập.");
    if (sourceType === 'Mua mới' && !supplierId) errors.push("Vui lòng chọn nhà cung cấp.");
    
    const validItems = items.filter(i => i.categoryId && i.quantity > 0);
    if (validItems.length === 0) errors.push("Phải có ít nhất 1 loại hàng hóa hợp lệ ở Bước 1.");

    const usedSkus = unitDetails.map(d => d.sku);
    if (usedSkus.some((sku, idx) => usedSkus.indexOf(sku) !== idx)) {
        errors.push("Phát hiện trùng mã SKU trong danh sách chi tiết thiết bị.");
    }

    if (errors.length > 0) {
      setErrorModal({ show: true, title: "Dữ liệu không đầy đủ", message: errors.join("\n") });
      return;
    }

    let updatedProducts = [...products];
    let updatedTransactions = [...transactions];

    if (isEditing) {
      const oldReceiptTrans = transactions.filter(t => t.note.startsWith(`${originalCode} (`));
      const oldProductIds = oldReceiptTrans.map(t => t.productId);
      updatedProducts = updatedProducts.filter(p => !oldProductIds.includes(p.id));
      updatedTransactions = updatedTransactions.filter(t => !t.note.startsWith(`${originalCode} (`));
    }

    const newTransactions: Transaction[] = [];

    unitDetails.forEach(detail => {
      const parent = items.find(i => i.id === detail.tempId);
      if (!parent) return;

      const finalCategoryId = parent.subCategoryId || parent.categoryId || 'cat_1';

      const customFields = [
        { label: 'Hãng sản xuất', value: parent.manufacturer || '' },
        { label: 'Model', value: detail.model || parent.model || '' },
        { label: 'Số serial', value: detail.serial || '' },
        ...extraColumns.map(col => ({
          label: col,
          value: detail.extraValues?.[col] || ''
        }))
      ];

      const newProduct: Product = {
        id: `p_${Math.random().toString(36).substr(2, 9)}`,
        name: detail.name + (detail.serial ? ` (${detail.serial})` : ''),
        categoryId: finalCategoryId,
        sku: detail.sku || `AST-${Math.floor(100000 + Math.random() * 900000)}`,
        unit: parent.unit || 'Cái',
        quantity: 1,
        minThreshold: 0,
        minStock: 0,
        price: 0, 
        salePrice: 0,
        warehouseId: warehouseId,
        status: 'active',
        note: `Nhập theo phiếu ${receiptCode}. Hãng: ${parent.manufacturer || 'N/A'}. Model: ${detail.model || parent.model || 'N/A'}. Ghi chú: ${detail.note || parent.note}`,
        createdAt: new Date().toLocaleDateString('vi-VN'),
        ...({ customFields } as any)
      };
      
      updatedProducts.push(newProduct);

      newTransactions.push({
        id: `t_${Math.random().toString(36).substr(2, 9)}`,
        type: TransactionType.IMPORT,
        date: new Date(importDate).toISOString(),
        productId: newProduct.id,
        quantity: 1,
        note: `${receiptCode} (${sourceType}): Nhập thiết bị định danh S/N: ${detail.serial || 'N/A'}`,
        user: operator,
        supplierId: supplierId,
        warehouseId: warehouseId,
        price: 0
      });
    });

    setProducts(updatedProducts);
    setTransactions([...updatedTransactions, ...newTransactions]);
    setSuccessModal(true);
    setTimeout(() => {
      setSuccessModal(false);
      resetForm();
      setView('list');
    }, 1500);
  };

  const handleExportReceiptExcel = (receipt: GroupedReceipt) => {
    const receiptTransactions = transactions.filter(t => t.type === TransactionType.IMPORT && t.note.startsWith(`${receipt.code} (`));
    
    const summaryMap = new Map<string, { name: string; cat: string; sub: string; unit: string; qty: number }>();
    receiptTransactions.forEach(t => {
      const product = products.find(p => p.id === t.productId);
      if (!product) return;
      const baseName = product.name.split(' (')[0];
      let catName = 'N/A';
      let subCatName = '---';
      const sub = subCategories.find(s => s.id === product.categoryId);
      const cat = categories.find(c => c.id === product.categoryId);
      if (sub) {
        subCatName = sub.name;
        catName = categories.find(c => c.id === sub.parentId)?.name || 'N/A';
      } else if (cat) {
        catName = cat.name;
      }
      const key = `${baseName}-${catName}-${subCatName}-${product.unit}`;
      const existing = summaryMap.get(key);
      if (existing) existing.qty += t.quantity;
      else summaryMap.set(key, { name: baseName, cat: catName, sub: subCatName, unit: product.unit, qty: t.quantity });
    });

    const excelData: any[][] = [];
    excelData.push(["THÔNG TIN PHIẾU NHẬP KHO CHI TIẾT"]);
    excelData.push(["Số phiếu:", receipt.code]);
    excelData.push(["Ngày nhập:", new Date(receipt.date).toLocaleDateString('vi-VN')]);
    excelData.push(["Nhà cung cấp / Nguồn:", receipt.sourceName]);
    excelData.push(["Kho tiếp nhận:", receipt.warehouseName]);
    excelData.push(["Người thực hiện:", receipt.operator]);
    excelData.push(["Ghi chú:", receipt.note]);
    excelData.push([]);

    excelData.push(["BẢNG TỔNG HỢP SỐ LƯỢNG"]);
    excelData.push(["STT", "TÊN THIẾT BỊ", "NHÓM DANH MỤC", "DANH MỤC CON", "ĐVT", "SỐ LƯỢNG TỔNG"]);
    Array.from(summaryMap.values()).forEach((s, idx) => {
      excelData.push([idx + 1, s.name, s.cat, s.sub, s.unit, s.qty]);
    });
    excelData.push([]);

    excelData.push(["DANH SÁCH CHI TIẾT THIẾT BỊ ĐỊNH DANH (SERIAL/SKU)"]);
    excelData.push(["STT", "NHÓM DANH MỤC", "DANH MỤC CON", "TÊN THIẾT BỊ", "MÃ SKU RIÊNG", "SERIAL NUMBER", "HÃNG SẢN XUẤT", "MODEL", "ĐVT", "SỐ LƯỢNG"]);
    receiptTransactions.forEach((t, idx) => {
      const product = products.find(p => p.id === t.productId);
      let catName = 'N/A', subCatName = '---';
      if (product) {
        const sub = subCategories.find(s => s.id === product.categoryId);
        const cat = categories.find(c => c.id === product.categoryId);
        if (sub) { subCatName = sub.name; catName = categories.find(c => c.id === sub.parentId)?.name || 'N/A'; }
        else if (cat) { catName = cat.name; }
      }
      const manufacturerMatch = product?.note?.match(/Hãng: ([^.]+)/);
      const modelMatch = product?.note?.match(/Model: ([^.]+)/);
      const serialMatch = product?.name.match(/\(([^)]+)\)$/);
      excelData.push([
        idx + 1, catName, subCatName, product?.name.split(' (')[0] || 'N/A', product?.sku || 'N/A',
        serialMatch ? serialMatch[1] : 'N/A', manufacturerMatch ? manufacturerMatch[1] : 'N/A', modelMatch ? modelMatch[1] : 'N/A', product?.unit || 'Cái', t.quantity
      ]);
    });

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "PhieuNhapChiTiet");
    XLSX.writeFile(workbook, `PhieuNhap_${receipt.code}.xlsx`);
  };

  const resetForm = () => {
    setIsEditing(false);
    setOriginalCode('');
    setReceiptCode(generateNewReceiptCode());
    setImportDate(new Date().toISOString().split('T')[0]);
    setWarehouseId('');
    setSourceType('Mua mới');
    setSupplierId('');
    setOperator('Admin');
    setNote('');
    setItems([{ id: '1', categoryId: '', subCategoryId: '', name: '', unit: 'Cái', quantity: 0, note: '', manufacturer: '', model: '' }]);
    setUnitDetails([]);
    setExtraColumns([]);
    setFormSubTab('items');
  };

  const groupedDetailItems = useMemo(() => {
    if (!viewingReceipt) return [];
    const map = new Map<string, { name: string; catName: string; subCatName: string; unit: string; qty: number }>();
    transactions
      .filter(t => t.type === TransactionType.IMPORT && t.note.startsWith(`${viewingReceipt.code} (`))
      .forEach(t => {
        const product = products.find(p => p.id === t.productId);
        if (!product) return;
        const baseName = product.name.split(' (')[0];
        let catId = '', subCatId = '';
        const sub = subCategories.find(s => s.id === product.categoryId);
        if (sub) { subCatId = sub.id; catId = sub.parentId; }
        else { catId = product.categoryId; }
        const key = `${baseName}-${catId}-${subCatId}-${product.unit}`;
        const existing = map.get(key);
        if (existing) existing.qty += t.quantity;
        else {
          const cat = categories.find(c => c.id === catId);
          map.set(key, { name: baseName, catName: cat?.name || 'N/A', subCatName: sub?.name || '---', unit: product.unit, qty: t.quantity });
        }
      });
    return Array.from(map.values());
  }, [transactions, viewingReceipt, products, categories, subCategories]);

  const individualDevices = useMemo(() => {
    if (!viewingReceipt) return [];
    return transactions
      .filter(t => t.type === TransactionType.IMPORT && t.note.startsWith(`${viewingReceipt.code} (`))
      .map(t => {
        const product = products.find(p => p.id === t.productId);
        if (!product) return null;

        const sub = subCategories.find(s => s.id === product.categoryId);
        const cat = categories.find(c => c.id === (sub ? sub.parentId : product.categoryId));

        const customFields = (product as any).customFields || [];
        
        const manufacturer = customFields.find((f: any) => f.label === 'Hãng sản xuất')?.value || 
                            product.note?.match(/Hãng: ([^.]+)/)?.[1] || 'N/A';
        const model = customFields.find((f: any) => f.label === 'Model')?.value || 
                     product.note?.match(/Model: ([^.]+)/)?.[1] || 'N/A';
        const serial = customFields.find((f: any) => f.label === 'Số serial')?.value || 
                      product.name.match(/\(([^)]+)\)$/)?.[1] || 'N/A';
        
        const otherFields = customFields.filter((f: any) => !['Hãng sản xuất', 'Model', 'Số serial'].includes(f.label));

        return {
          sku: product.sku || 'N/A',
          name: product.name.split(' (')[0] || 'N/A',
          catName: cat?.name || 'N/A',
          subCatName: sub?.name || '---',
          serial,
          manufacturer,
          model,
          note: product.note?.split('Ghi chú: ')[1] || '',
          otherFields,
          fullNote: t.note
        };
      }).filter(Boolean) as any[];
  }, [transactions, viewingReceipt, products, categories, subCategories]);

  const dynamicHeaders = useMemo(() => {
    const headers = new Set<string>();
    individualDevices.forEach((dev: any) => {
      dev.otherFields?.forEach((f: any) => {
        if (f.value && f.value.trim() !== '') {
          headers.add(f.label);
        }
      });
    });
    return Array.from(headers);
  }, [individualDevices]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
           <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
             <Package className="text-indigo-600" />
             {view === 'list' ? 'Quản lý Nhập kho' : (isEditing ? `Sửa phiếu nhập: ${originalCode}` : 'Lập phiếu nhập kho')}
           </h2>
           <p className="text-xs text-slate-400 mt-1">
             {view === 'list' ? 'Danh sách các đợt nhập kho vật tư.' : 'Khai báo thiết bị định danh với SKU và Serial riêng biệt.'}
           </p>
        </div>
        <div className="flex items-center gap-3">
          {view === 'list' ? (
            <button onClick={() => { resetForm(); setView('form'); }} className="flex items-center gap-2 px-6 py-2.5 bg-[#059669] hover:bg-[#047857] text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">
              <Plus size={18} /> Lập phiếu nhập
            </button>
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
              <Search size={22} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Tìm theo mã phiếu, kho hoặc nhà cung cấp..." className="w-full pl-14 pr-6 py-3.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-400 transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/80 text-[11px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">MÃ PHIẾU</th>
                    <th className="px-8 py-5">NGÀY NHẬP</th>
                    <th className="px-8 py-5">KHO NHẬP</th>
                    <th className="px-8 py-5">NGUỒN NHẬP / NCC</th>
                    <th className="px-8 py-5 text-center">TỔNG THIẾT BỊ</th>
                    <th className="px-8 py-5 text-center">THAO TÁC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredReceipts.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5 font-bold"><span className="text-indigo-600 font-mono tracking-tight">{r.code}</span></td>
                      <td className="px-8 py-5 text-slate-500 font-medium">{r.date}</td>
                      <td className="px-8 py-5 text-slate-700 font-bold">{r.warehouseName}</td>
                      <td className="px-8 py-5">
                        <p className="text-[10px] font-black text-slate-400 uppercase">{r.sourceType}</p>
                        <p className="text-sm font-bold text-slate-600 italic">"{r.sourceName}"</p>
                      </td>
                      <td className="px-8 py-5 text-center font-bold text-slate-800">{r.itemsCount} thiết bị</td>
                      <td className="px-8 py-5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => setViewingReceipt(r)} className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-colors" title="Xem chi tiết"><Eye size={16}/> Xem chi tiết</button>
                          <button onClick={() => handleEditReceipt(r)} className="p-2 text-slate-400 hover:text-blue-600 transition-colors" title="Sửa phiếu"><Edit2 size={18}/></button>
                          <button onClick={() => { setReceiptToDelete(r.code); setIsDeleteConfirmOpen(true); }} className="p-2 text-slate-400 hover:text-rose-600 transition-colors"><Trash2 size={18}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredReceipts.length === 0 && (
                    <tr><td colSpan={6} className="px-8 py-20 text-center text-slate-300 italic font-medium">Không tìm thấy dữ liệu</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="animate-in slide-in-from-right-4 duration-300 space-y-6">
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden p-10 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-6 md:col-span-2">
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Số phiếu *</label>
                      <div className="flex gap-2">
                        <input type="text" readOnly={isEditing} value={receiptCode} onChange={e => setReceiptCode(e.target.value)} className={`flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none ${isEditing ? 'opacity-60' : 'focus:ring-2 focus:ring-indigo-500'}`} />
                        {!isEditing && <button onClick={() => setReceiptCode(generateNewReceiptCode())} className="p-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all border border-slate-200" title="Tạo mã mới"><RotateCcw size={18} /></button>}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Calendar size={12}/> Ngày nhập kho *</label>
                      <input type="date" value={importDate} onChange={e => setImportDate(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <SearchableSelect label="Kho tiếp nhận *" options={warehouses.map(w => ({ value: w.id, label: w.name }))} value={warehouseId} onChange={setWarehouseId} placeholder="Chọn kho" />
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Truck size={12}/> Nguồn nhập *</label>
                      <select value={sourceType} onChange={e => setSourceType(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500">
                        <option value="Mua mới">Mua mới (Hóa đơn)</option>
                        <option value="Thu hồi">Thu hồi từ khoa phòng</option>
                        <option value="Chuyển kho">Nhập chuyển kho nội bộ</option>
                      </select>
                    </div>
                    {sourceType === 'Mua mới' ? (
                      <SearchableSelect label="Nhà cung cấp *" options={suppliers.map(s => ({ value: s.id, label: s.name }))} value={supplierId} onChange={setSupplierId} placeholder="Chọn nhà cung cấp" />
                    ) : (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nguồn nhập chi tiết</label>
                        <input type="text" value={supplierId} onChange={e => setSupplierId(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700" placeholder="Tên khoa phòng hoặc đơn vị chuyển..." />
                      </div>
                    )}
                 </div>
              </div>
              <div className="space-y-6">
                <textarea rows={6} value={note} onChange={e => setNote(e.target.value)} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-[1.5rem] text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none shadow-inner" placeholder="Ghi chú chi tiết phiếu nhập..." />
              </div>
            </div>
            {/* Tabs Steps logic */}
            <div className="space-y-8 pt-6 border-t border-slate-100">
               <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl w-fit">
                  <button onClick={() => setFormSubTab('items')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all ${formSubTab === 'items' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-white/50'}`}><ListTree size={16} /> 1. DANH MỤC VẬT TƯ</button>
                  <button onClick={() => setFormSubTab('details')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black transition-all ${formSubTab === 'details' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:bg-white/50'}`}><Settings2 size={16} /> 2. CHI TIẾT THIẾT BỊ ({unitDetails.length})</button>
               </div>
               {formSubTab === 'items' ? (
                 <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex justify-between items-center"><h3 className="font-bold text-slate-700 uppercase text-[10px] tracking-[0.2em] border-l-4 border-indigo-500 pl-3">BƯỚC 1: KHAI BÁO TỔNG QUAN HÀNG HÓA</h3><button onClick={handleAddItem} className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-lg active:scale-95 transition-all"><Plus size={16} /> THÊM DÒNG MỚI</button></div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[1000px]">
                        <thead>
                          <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                            <th className="px-4 py-4 w-12 text-center">STT</th>
                            <th className="px-4 py-4 w-56">NHÓM DANH MỤC *</th>
                            <th className="px-4 py-4 w-56">DANH MỤC CON</th>
                            <th className="px-4 py-4 w-64">TÊN VẬT TƯ HÀNG HÓA</th>
                            <th className="px-4 py-4 w-44">HÃNG SẢN XUẤT</th>
                            <th className="px-4 py-4 w-44">MODEL</th>
                            <th className="px-4 py-4 w-24 text-center">ĐVT</th>
                            <th className="px-4 py-4 w-28 text-center">SỐ LƯỢNG</th>
                            <th className="px-4 py-4 w-12"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {items.map((item, index) => (
                            <tr key={item.id} className="group hover:bg-slate-50/50 transition-colors">
                              <td className="px-4 py-4 text-center text-xs text-slate-300 font-bold">{index + 1}</td>
                              <td className="px-4 py-4">
                                <SearchableSelect 
                                  label="" 
                                  placeholder="Chọn nhóm" 
                                  options={categories.map(c => ({ value: c.id, label: c.name }))} 
                                  value={item.categoryId} 
                                  onChange={val => updateItem(item.id, 'categoryId', val)} 
                                />
                              </td>
                              <td className="px-4 py-4">
                                <SearchableSelect 
                                  label="" 
                                  placeholder="Thuộc nhóm chính" 
                                  options={subCategories.filter(s => s.parentId === item.categoryId).map(s => ({ value: s.id, label: s.name }))} 
                                  value={item.subCategoryId} 
                                  onChange={val => updateItem(item.id, 'subCategoryId', val)} 
                                />
                              </td>
                              <td className="px-4 py-4">
                                <input 
                                  type="text" 
                                  value={item.name} 
                                  onChange={e => updateItem(item.id, 'name', e.target.value)} 
                                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500" 
                                  placeholder="Tên vật tư..." 
                                />
                              </td>
                              <td className="px-4 py-4">
                                <input 
                                  type="text" 
                                  value={item.manufacturer} 
                                  onChange={e => updateItem(item.id, 'manufacturer', e.target.value)} 
                                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500" 
                                  placeholder="Hãng SX..." 
                                />
                              </td>
                              <td className="px-4 py-4">
                                <input 
                                  type="text" 
                                  value={item.model} 
                                  onChange={e => updateItem(item.id, 'model', e.target.value)} 
                                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500" 
                                  placeholder="Model..." 
                                />
                              </td>
                              <td className="px-4 py-4 text-center">
                                <input 
                                  type="text" 
                                  value={item.unit} 
                                  onChange={e => updateItem(item.id, 'unit', e.target.value)} 
                                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-center font-medium outline-none" 
                                />
                              </td>
                              <td className="px-4 py-4">
                                <input 
                                  type="number" 
                                  min="0" 
                                  value={item.quantity} 
                                  onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)} 
                                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-center font-black text-indigo-600 focus:ring-2 focus:ring-indigo-500 outline-none" 
                                />
                              </td>
                              <td className="px-4 py-4 text-center">
                                <button onClick={() => handleRemoveItem(item.id)} className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors">
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="p-5 bg-indigo-50 rounded-2xl border border-indigo-100 flex items-center gap-4"><div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg"><Info size={20}/></div><p className="text-xs text-indigo-700 font-medium leading-relaxed">Sau khi khai báo số lượng, vui lòng chuyển sang tab <span className="font-bold">"2. CHI TIẾT THIẾT BỊ"</span> để nhập Mã SKU riêng và Serial cho từng đơn vị.</p></div>
                 </div>
               ) : (
                 <div className="space-y-6 animate-in fade-in duration-300">
                    <div className="flex justify-between items-center"><h3 className="font-bold text-slate-700 uppercase text-[10px] tracking-[0.2em] border-l-4 border-indigo-500 pl-3">BƯỚC 2: KHAI BÁO ĐỊNH DANH TỪNG THIẾT BỊ</h3><div className="flex items-center gap-2"><button onClick={handleAddColumn} className="flex items-center gap-2 px-4 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[10px] font-black hover:bg-amber-100 transition-all uppercase"><Columns size={14}/> THÊM CỘT THÔNG TIN</button><p className="text-[10px] font-black text-slate-400 bg-slate-100 px-3 py-1 rounded-lg uppercase">Tổng thiết bị: {unitDetails.length}</p></div></div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[1000px]">
                        <thead><tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100"><th className="px-4 py-4 w-12 text-center">STT</th><th className="px-4 py-4 w-44">TÊN HÀNG HÓA</th><th className="px-4 py-4 w-44">MÃ SKU RIÊNG *</th><th className="px-4 py-4 w-44">SERIAL NUMBER (S/N)</th><th className="px-4 py-4 w-44">MODEL / PART NO</th>{extraColumns.map(col => <th key={col} className="px-4 py-4 w-44 text-indigo-600">{col}</th>)}<th className="px-4 py-4">GHI CHÚ RIÊNG</th></tr></thead>
                        <tbody className="divide-y divide-slate-50">
                          {unitDetails.map((detail, index) => (
                            <tr key={detail.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-4 py-4 text-center text-xs text-slate-300 font-bold">{index + 1}</td>
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <div className="p-1.5 bg-slate-100 rounded text-slate-400 shrink-0">
                                    <Cpu size={14}/>
                                  </div>
                                  <input 
                                    type="text" 
                                    value={detail.name} 
                                    onChange={e => updateUnitDetail(detail.id, 'name', e.target.value)} 
                                    className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-xs font-bold text-slate-700 outline-none focus:ring-1 focus:ring-indigo-500" 
                                    placeholder="Tên hàng hóa..." 
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="relative group">
                                  <input type="text" value={detail.sku} onChange={e => updateUnitDetail(detail.id, 'sku', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-800 outline-none pr-8" placeholder="Mã SKU duy nhất..." />
                                  <button onClick={() => setScanningField({ id: detail.id, field: 'sku' })} className="absolute right-1 top-1/2 -translate-y-1/2 p-1 text-slate-300 hover:text-indigo-600 transition-colors"><Scan size={14}/></button>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="relative group">
                                  <input type="text" value={detail.serial} onChange={e => updateUnitDetail(detail.id, 'serial', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold text-indigo-600 outline-none pr-8" placeholder="Nhập S/N..." />
                                  <button onClick={() => setScanningField({ id: detail.id, field: 'serial' })} className="absolute right-1 top-1/2 -translate-y-1/2 p-1 text-slate-300 hover:text-indigo-600 transition-colors"><Scan size={14}/></button>
                                </div>
                              </td>
                              <td className="px-4 py-4"><input type="text" value={detail.model} onChange={e => updateUnitDetail(detail.id, 'model', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none" placeholder="LBP2900..." /></td>
                              {extraColumns.map(col => <td key={col} className="px-4 py-4"><input type="text" value={detail.extraValues?.[col] || ''} onChange={e => updateExtraValue(detail.id, col, e.target.value)} className="w-full px-3 py-2 bg-white border border-indigo-100 rounded-lg text-xs outline-none" placeholder={`${col}...`} /></td>)}
                              <td className="px-4 py-4"><input type="text" value={detail.note} onChange={e => updateUnitDetail(detail.id, 'note', e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs outline-none" placeholder="..." /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                 </div>
               )}
            </div>
            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100"><button onClick={() => { resetForm(); setView('list'); }} className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-sm font-bold hover:bg-slate-100 transition-all shadow-sm">Hủy bỏ</button><button onClick={handleSave} className="flex items-center gap-2 px-14 py-3 bg-[#059669] hover:bg-[#047857] text-white rounded-2xl text-sm font-black shadow-xl transition-all active:scale-95"><Save size={20} /> {isEditing ? 'CẬP NHẬT PHIẾU' : 'XÁC NHẬN NHẬP KHO'}</button></div>
          </div>
        </div>
      )}

      {/* VIEW DETAILS MODAL */}
      {viewingReceipt && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-xl w-full max-w-[1200px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <FileText className="text-slate-700" size={20} />
                <h3 className="text-lg font-bold text-slate-800">
                  Chi tiết phiếu nhập kho - <span className="bg-indigo-500 text-white px-3 py-1 rounded-lg text-sm font-bold font-mono tracking-tighter">{viewingReceipt.code}</span>
                </h3>
              </div>
              <button onClick={() => setViewingReceipt(null)} className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg transition-all shadow-sm">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-8 overflow-y-auto custom-scrollbar flex-1 bg-[#f1f5f9]/30">
              {/* THÔNG TIN PHIẾU NHẬP */}
              <div className="space-y-4">
                <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest"><Info size={14} /> THÔNG TIN PHIẾU NHẬP</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">SỐ PHIẾU</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right font-mono">{viewingReceipt.code}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{new Date(viewingReceipt.date).toLocaleDateString('vi-VN')}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">NHÀ CUNG CẤP / NGUỒN</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right font-black">{viewingReceipt.sourceName}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">KHO NHẬP</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right font-black">{viewingReceipt.warehouseName}</div></div>
                  <div className="grid grid-cols-2 bg-white"><div className="px-4 py-3 bg-slate-50/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-r border-slate-100 flex items-center">TỔNG SẢN PHẨM</div><div className="px-4 py-3 text-sm font-bold text-slate-700 text-right">{viewingReceipt.itemsCount} thiết bị</div></div>
                </div>
              </div>

              {/* TỔNG HỢP MẶT HÀNG */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest"><Layers size={14} /> DANH SÁCH MẶT HÀNG TỔNG HỢP</h4>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50/80 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-100">
                      <tr>
                        <th className="px-4 py-4 w-12 text-center">STT</th>
                        <th className="px-4 py-4 w-48">TÊN THIẾT BỊ</th>
                        <th className="px-4 py-4 w-48">NHÓM DANH MỤC</th>
                        <th className="px-4 py-4 w-48">DANH MỤC CON</th>
                        <th className="px-4 py-4 w-24 text-center">ĐVT</th>
                        <th className="px-4 py-4 w-28 text-center">SỐ LƯỢNG</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {groupedDetailItems.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-4 py-4 text-center text-xs text-slate-400 font-bold">{i + 1}</td>
                          <td className="px-4 py-4"><span className="text-xs font-bold text-indigo-600">{item.name}</span></td>
                          <td className="px-4 py-4"><span className="text-xs font-bold text-slate-700">{item.catName}</span></td>
                          <td className="px-4 py-4"><span className="text-xs font-medium text-slate-500 italic">{item.subCatName}</span></td>
                          <td className="px-4 py-4 text-center text-xs text-slate-500 italic">{item.unit}</td>
                          <td className="px-4 py-4 text-center"><span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-black">{item.qty}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* CHI TIẾT THIẾT BỊ ĐỊNH DANH */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="flex items-center gap-2 text-[11px] font-black text-indigo-500 uppercase tracking-widest"><Monitor size={14} /> CHI TIẾT THIẾT BỊ ĐỊNH DANH (SERIAL/SKU)</h4>
                  <button onClick={() => handleExportReceiptExcel(viewingReceipt)} className="flex items-center gap-2 px-4 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-all shadow-sm"><FileSpreadsheet size={16} /> Xuất Excel Đầy Đủ</button>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50/80 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-100">
                      <tr>
                        <th className="px-4 py-4 w-12 text-center">STT</th>
                        <th className="px-4 py-4">NHÓM / DANH MỤC</th>
                        <th className="px-4 py-4">TÊN THIẾT BỊ</th>
                        <th className="px-4 py-4">MÃ SKU RIÊNG</th>
                        <th className="px-4 py-4">SERIAL (S/N)</th>
                        <th className="px-4 py-4">HÃNG SX</th>
                        <th className="px-4 py-4">MODEL / P/N</th>
                        {dynamicHeaders.map(header => (
                          <th key={header} className="px-4 py-4 text-indigo-600">{header.toUpperCase()}</th>
                        ))}
                        <th className="px-4 py-4 w-32">TRẠNG THÁI SỬ DỤNG</th>
                        <th className="px-4 py-4">GHI CHÚ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {individualDevices.map((dev: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-4 py-4 text-center text-xs text-slate-400 font-bold">{i + 1}</td>
                          <td className="px-4 py-4">
                            <div className="text-[10px] font-bold text-slate-800 uppercase">{dev.catName}</div>
                            <div className="text-[9px] text-slate-400 italic">{dev.subCatName}</div>
                          </td>
                          <td className="px-4 py-4 text-xs font-bold text-slate-700">{dev.name}</td>
                          <td className="px-4 py-4 text-xs font-mono font-bold text-indigo-600">{dev.sku}</td>
                          <td className="px-4 py-4 text-xs font-mono font-bold text-slate-600">{dev.serial}</td>
                          <td className="px-4 py-4 text-xs text-slate-600 font-medium">{dev.manufacturer}</td>
                          <td className="px-4 py-4 text-xs text-slate-600 font-medium">{dev.model}</td>
                          {dynamicHeaders.map(header => (
                            <td key={header} className="px-4 py-4 text-xs text-indigo-600 font-bold">
                              {dev.otherFields?.find((f: any) => f.label === header)?.value || '---'}
                            </td>
                          ))}
                          <td className="px-4 py-4">
                            {dev.fullNote?.includes('[Có sử dụng]') ? (
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded text-[9px] font-black uppercase">Có sử dụng</span>
                            ) : dev.fullNote?.includes('[Không sử dụng]') ? (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-600 rounded text-[9px] font-black uppercase">Không sử dụng</span>
                            ) : (
                              <span className="text-slate-300">---</span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-xs text-slate-400 italic">{dev.note || '---'}</td>
                        </tr>
                      ))}
                      {individualDevices.length === 0 && (<tr><td colSpan={7 + dynamicHeaders.length} className="p-8 text-center text-slate-300 italic">Chưa có dữ liệu nào được ghi nhận</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 sticky bottom-0">
               <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95"><Printer size={18} /> In phiếu</button>
               <button onClick={() => setViewingReceipt(null)} className="px-8 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all">Đóng</button>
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

      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle className="text-rose-500" size={32} /></div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Xác nhận xóa phiếu</h3>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">Việc xóa phiếu nhập này sẽ xóa toàn bộ <span className="font-bold text-slate-800">các vật tư (thiết bị)</span> định danh đã tạo ra từ hệ thống. Bạn có chắc chắn?</p>
            <div className="flex flex-col gap-3">
              <button onClick={handleDeleteReceipt} className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-100 transition-all active:scale-95 flex items-center justify-center gap-2"><Trash2 size={16} /> Tiếp tục xóa</button>
              <button onClick={() => { setIsDeleteConfirmOpen(false); setReceiptToDelete(null); }} className="w-full py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Hủy bỏ</button>
            </div>
          </div>
        </div>
      )}

      {reasonModal.show && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden p-8 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center shadow-inner">
                <FileText size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Lý do hủy phiếu</h3>
                <p className="text-xs text-slate-500">Vui lòng nhập lý do để lưu vào danh sách phiếu hủy</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Nội dung lý do *</label>
                <textarea 
                  autoFocus
                  rows={4}
                  value={reasonModal.reason}
                  onChange={e => setReasonModal({ ...reasonModal, reason: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                  placeholder="Nhập lý do xóa phiếu..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  onClick={() => { setReasonModal({ show: false, reason: '' }); setReceiptToDelete(null); }}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-200 transition-all"
                >
                  Quay lại
                </button>
                <button 
                  onClick={executeDeleteReceipt}
                  disabled={!reasonModal.reason.trim()}
                  className="flex-1 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Xác nhận hủy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {successModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-10 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce"><CheckCircle2 size={48} /></div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Thành công!</h3>
            <p className="text-sm text-slate-500">Thông tin nhập kho đã được lưu đồng bộ hệ thống.</p>
          </div>
        </div>
      )}

      {/* Scanner Modal */}
      {scanningField && (
        <Scanner 
          onScan={handleScanSuccess} 
          onClose={() => setScanningField(null)} 
          title={`Quét ${scanningField.field === 'sku' ? 'mã SKU' : 'số Serial'}`}
        />
      )}
    </div>
  );
};

export default StockImport;
