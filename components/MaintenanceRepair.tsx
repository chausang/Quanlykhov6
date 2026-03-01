
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  Wrench, 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Search, 
  Monitor, 
  Calendar, 
  User, 
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Hammer,
  Clock,
  ExternalLink,
  ChevronRight,
  Package,
  History,
  Settings2,
  CalendarCheck,
  Info,
  AlertCircle,
  Building2,
  Warehouse as WarehouseIcon,
  ChevronDown,
  FileSpreadsheet,
  Download,
  Filter,
  Lock,
  Unlock
} from 'lucide-react';
import { Equipment, Product, MaintenanceRecord, RepairStatus, ReplacementPart, Transaction, TransactionType, Warehouse, Department, ProcessingStatus } from '../types';
import * as XLSX from 'xlsx';

interface MaintenanceRepairProps {
  equipments: Equipment[];
  setEquipments: React.Dispatch<React.SetStateAction<Equipment[]>>;
  products: Product[]; 
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  records: MaintenanceRecord[];
  setRecords: React.Dispatch<React.SetStateAction<MaintenanceRecord[]>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  warehouses: Warehouse[];
  departments: Department[];
  processingStatuses: ProcessingStatus[];
}

// Component SearchableSelect dùng chung cho tìm kiếm nhanh trong Modal
const SearchableSelect = ({ 
  options, 
  value, 
  onChange, 
  placeholder, 
  label,
  icon,
  required = false
}: { 
  options: { value: string; label: string }[], 
  value: string, 
  onChange: (val: string) => void, 
  placeholder: string, 
  label: string,
  icon?: React.ReactNode,
  required?: boolean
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
        {icon} {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 cursor-pointer hover:border-indigo-400 transition-all shadow-sm"
      >
        <span className={selectedOption ? "text-slate-800" : "text-slate-400"}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[100] w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                autoFocus
                type="text" 
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Gõ để tìm..."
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
                  className={`px-4 py-2 text-xs cursor-pointer hover:bg-indigo-50 transition-colors border-b border-slate-50 last:border-0 ${value === opt.value ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-600'}`}
                >
                  {opt.label}
                </div>
              ))
            ) : (
              <div className="px-4 py-3 text-xs text-slate-400 italic text-center">Không tìm thấy</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const MaintenanceRepair: React.FC<MaintenanceRepairProps> = ({ 
  equipments, setEquipments, products, setProducts, records, setRecords, transactions, setTransactions, warehouses, departments, processingStatuses
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'tickets' | 'schedule' | 'history'>('tickets');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPartModalOpen, setIsPartModalOpen] = useState(false);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState('');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedTicketForHistory, setSelectedTicketForHistory] = useState<MaintenanceRecord | null>(null);
  const [successModal, setSuccessModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // List Filters
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  // Modal Filters (cho việc chọn thiết bị)
  const [modalDeptId, setModalDeptId] = useState('');
  const [modalWhId, setModalWhId] = useState('');

  // Error Modal State
  const [errorModal, setErrorModal] = useState<{ show: boolean; title: string; message: string }>({ 
    show: false, 
    title: '', 
    message: '' 
  });

  // Form states
  const [editingRecord, setEditingRecord] = useState<Partial<MaintenanceRecord> | null>(null);
  const [selectedEquipId, setSelectedEquipId] = useState('');
  const [selectedPartId, setSelectedPartId] = useState('');
  const [partQty, setPartQty] = useState(1);
  const [oldPartAction, setOldPartAction] = useState<string>('disposed');
  const [customOldPartAction, setCustomOldPartAction] = useState<string>('');

  // Schedule Management State
  const [targetEquip, setTargetEquip] = useState<Equipment | null>(null);
  const [scheduleData, setScheduleData] = useState({
    schedule: 'none' as any,
    lastMaintenance: '',
    inCharge: '',
    tasks: ''
  });

  const stats = useMemo(() => ({
    total: records.length,
    pending: records.filter(r => r.status === 'waiting' || r.status === 'repairing').length,
    completed: records.filter(r => r.status === 'completed').length,
    cost: records.reduce((acc, r) => acc + (r.cost || 0), 0)
  }), [records]);

  // Logic lọc dữ liệu chung
  const searchLower = searchTerm.toLowerCase();

  const filteredRecords = useMemo(() => {
    return records.filter(record => {
      const equip = equipments.find(e => e.id === record.equipmentId);
      
      const matchesSearch = record.id.toLowerCase().includes(searchLower) ||
        (equip?.name || '').toLowerCase().includes(searchLower) ||
        (equip?.sku || '').toLowerCase().includes(searchLower);

      const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
      const matchesDept = deptFilter === 'all' || equip?.departmentId === deptFilter;
      const matchesType = typeFilter === 'all' || record.type === typeFilter;

      return matchesSearch && matchesStatus && matchesDept && matchesType;
    });
  }, [records, searchLower, equipments, statusFilter, deptFilter, typeFilter]);

  const filteredEquipments = useMemo(() => {
    return equipments.filter(e => 
      e.name.toLowerCase().includes(searchLower) || 
      e.sku.toLowerCase().includes(searchLower)
    );
  }, [equipments, searchLower]);

  // Lọc thiết bị cho Modal lập phiếu dựa trên Dept/Wh
  const modalFilteredEquipments = useMemo(() => {
    return equipments.filter(e => {
        const matchesDept = !modalDeptId || e.departmentId === modalDeptId;
        const matchesWh = !modalWhId || e.warehouseId === modalWhId;
        return matchesDept && matchesWh;
    });
  }, [equipments, modalDeptId, modalWhId]);

  const handleOpenAdd = (type: 'repair' | 'preventive' = 'repair', equipId: string = '') => {
    setEditingRecord({
      id: `MR${Math.floor(Math.random() * 90000) + 10000}`,
      type: type,
      reportedDate: new Date().toISOString().split('T')[0],
      reporter: 'Hệ thống',
      status: 'waiting',
      cost: 0,
      parts: [],
      errorDescription: type === 'preventive' ? 'Bảo trì định kỳ theo lịch' : '',
      repairUnit: 'Nội bộ',
      note: ''
    });
    setSelectedEquipId(equipId);
    setModalDeptId('');
    setModalWhId('');
    setIsModalOpen(true);
  };

  const handleAddPart = () => {
    if (!selectedPartId || partQty <= 0) {
      setErrorModal({ show: true, title: "Thông tin vật tư không hợp lệ", message: "Vui lòng chọn vật tư từ kho và nhập số lượng cần sử dụng lớn hơn 0." });
      return;
    }

    const prod = products.find(p => p.id === selectedPartId);
    if (!prod || prod.quantity < partQty) {
      setErrorModal({ show: true, title: "Tồn kho không đủ", message: `Vật tư "${prod?.name || 'Không xác định'}" hiện không còn đủ trong kho để thực hiện thay thế.` });
      return;
    }

    const finalAction = oldPartAction === 'keep' ? `Giữ lại: ${customOldPartAction || 'Khác'}` : oldPartAction;

    const newPart: ReplacementPart = {
      productId: prod.id,
      sku: prod.sku,
      name: prod.name,
      quantity: partQty,
      unit: prod.unit,
      oldPartAction: finalAction
    };

    setEditingRecord(prev => ({ ...prev, parts: [...(prev?.parts || []), newPart] }));
    setIsPartModalOpen(false);
    setCustomOldPartAction('');
    setOldPartAction('disposed');
    setSelectedPartId(''); 
  };

  const handleSaveRecord = () => {
    if (!selectedEquipId) {
      setErrorModal({ show: true, title: "Chưa chọn thiết bị", message: "Vui lòng xác định thiết bị cần báo hỏng hoặc thực hiện bảo trì kỹ thuật." });
      return;
    }

    if (!editingRecord?.errorDescription || editingRecord.errorDescription.trim() === '') {
      setErrorModal({ show: true, title: "Thiếu mô tả kỹ thuật", message: "Bạn cần nhập nội dung mô tả lỗi hoặc các hạng mục bảo trì để tiếp tục." });
      return;
    }

    const completionDate = editingRecord.status === 'completed' ? new Date().toISOString().split('T')[0] : '';
    const finalRecord = { ...editingRecord, equipmentId: selectedEquipId, completionDate, locked: editingRecord.status === 'completed' } as MaintenanceRecord;
    const targetEquip = equipments.find(e => e.id === selectedEquipId);
    const pxCode = `PX-SC-${finalRecord.id}`;
    
    let deptId = targetEquip?.departmentId || '';
    let deptName = targetEquip?.department || '';

    if (!deptId && deptName) {
      const foundDept = departments.find(d => d.name.toLowerCase() === deptName.toLowerCase());
      if (foundDept) deptId = foundDept.id;
    }

    if (deptId && !deptName) {
      const foundDept = departments.find(d => d.id === deptId);
      if (foundDept) deptName = foundDept.name;
    }

    if (!deptName) deptName = 'Khoa phòng sử dụng';

    if (finalRecord.status === 'completed' || finalRecord.status === 'repairing') {
      const updatedProducts = [...products];
      const newTransactions: Transaction[] = [];

      // 1. Xử lý hoàn trả linh kiện nếu bị xóa khỏi danh sách (đã xuất kho trước đó)
      const previousExports = transactions.filter(t => 
        t.type === TransactionType.EXPORT && 
        t.note.includes(pxCode)
      );

      previousExports.forEach(t => {
        const isStillInList = finalRecord.parts.some(p => p.productId === t.productId);
        const isAlreadyReturned = transactions.some(rt => 
          rt.type === TransactionType.IMPORT && 
          rt.productId === t.productId && 
          rt.note.includes(`Hoàn trả từ ${pxCode}`)
        );

        if (!isStillInList && !isAlreadyReturned) {
          const pIdx = updatedProducts.findIndex(p => p.id === t.productId);
          if (pIdx > -1) {
            // Kiểm tra nếu tồn kho hiện tại = 0 (đã xuất hết) thì mới thực hiện thu hồi
            if (updatedProducts[pIdx].quantity === 0) {
              updatedProducts[pIdx].quantity += t.quantity;
              newTransactions.push({
                id: `t_${Math.random().toString(36).substr(2, 9)}`,
                type: TransactionType.IMPORT,
                date: new Date().toISOString(),
                productId: t.productId,
                quantity: t.quantity,
                note: `PNK-TH-${pxCode} (Thu hồi): Thu hồi linh kiện từ phiếu sửa chữa ${pxCode}`,
                user: 'Hệ thống',
                supplierId: deptName,
                warehouseId: t.warehouseId,
                price: 0
              });
            }
          }
        }
      });

      // 2. Xử lý xuất kho linh kiện mới
      finalRecord.parts.forEach(part => {
        // Kiểm tra xem linh kiện này đã được xuất kho cho phiếu này chưa
        const isAlreadyExported = transactions.some(t => 
          t.productId === part.productId && 
          t.type === TransactionType.EXPORT && 
          t.note.includes(pxCode)
        );

        const pIdx = updatedProducts.findIndex(p => p.id === part.productId);
        if (pIdx > -1 && !isAlreadyExported) {
          const prod = updatedProducts[pIdx];
          
          // Kiểm tra tồn kho trước khi xuất
          if (prod.quantity > 0) {
            prod.quantity -= part.quantity;

            newTransactions.push({
              id: `t_${Math.random().toString(36).substr(2, 9)}`,
              type: TransactionType.EXPORT,
              date: new Date().toISOString(),
              productId: part.productId,
              quantity: part.quantity,
              note: `${pxCode}: Xuất linh kiện thay thế cho ${targetEquip?.name || 'Thiết bị'}. Xử lý cũ: ${part.oldPartAction}`,
              user: deptName,
              departmentId: deptId,
              warehouseId: prod.warehouseId,
              price: 0
            });
          }
        }
      });

      // 3. Khi hoàn thành, đối soát và ghi chú "Có sử dụng" / "Không sử dụng" cho các giao dịch liên quan
      if (finalRecord.status === 'completed') {
        setTransactions(prev => {
          // Kết hợp cả giao dịch cũ và giao dịch mới vừa tạo (nếu có)
          const allCurrentTrans = [...prev, ...newTransactions];
          
          return allCurrentTrans.map(t => {
            // Chỉ xử lý các giao dịch liên quan đến phiếu sửa chữa này
            if (t.note.includes(pxCode)) {
              // Kiểm tra xem linh kiện của giao dịch này có nằm trong danh sách sử dụng cuối cùng không
              const isUsed = finalRecord.parts.some(p => p.productId === t.productId);
              const statusTag = isUsed ? " [Có sử dụng]" : " [Không sử dụng]";
              
              // Xóa tag cũ nếu có và thêm tag mới
              let cleanNote = t.note.replace(/ \[(Có|Không) sử dụng\]/g, "");
              return { ...t, note: cleanNote + statusTag };
            }
            return t;
          });
        });
        
        // Nếu có giao dịch mới, ta đã gộp vào setTransactions ở trên rồi, 
        // nên không cần gọi setTransactions(prev => [...prev, ...newTransactions]) nữa để tránh trùng lặp.
        if (newTransactions.length > 0) {
          setProducts(updatedProducts);
        }
      } else if (newTransactions.length > 0) {
        // Nếu không phải 'completed' nhưng có giao dịch mới (ví dụ 'repairing')
        setProducts(updatedProducts);
        setTransactions(prev => [...prev, ...newTransactions]);
      }
    }

    if (finalRecord.status === 'completed' && finalRecord.type === 'preventive') {
      const today = new Date().toISOString().split('T')[0];
      setEquipments(prev => prev.map(e => {
          if (e.id === finalRecord.equipmentId) {
              let next = new Date();
              if (e.maintenanceSchedule === 'monthly') next.setMonth(next.getMonth() + 1);
              else if (e.maintenanceSchedule === 'quarterly') next.setMonth(next.getMonth() + 3);
              else if (e.maintenanceSchedule === 'yearly') next.setFullYear(next.getFullYear() + 1);
              return { ...e, lastMaintenance: today, nextMaintenance: next.toISOString().split('T')[0] };
          }
          return e;
      }));
    }

    const historyEntry = {
      timestamp: new Date().toISOString(),
      user: 'Hệ thống',
      action: editingRecord?.id?.startsWith('MR') ? 'Cập nhật phiếu' : 'Tạo phiếu',
      details: `Trạng thái: ${finalRecord.status}. Ghi chú: ${finalRecord.note || 'Không có'}`
    };
    finalRecord.history = [historyEntry, ...(editingRecord?.history || [])];

    setRecords(prev => {
      const exists = prev.findIndex(r => r.id === finalRecord.id);
      if (exists > -1) return prev.map((r, i) => i === exists ? finalRecord : r);
      return [finalRecord, ...prev];
    });

    setIsModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 2000);
  };

  const handleOpenScheduleEdit = (equip: Equipment) => {
    setTargetEquip(equip);
    setScheduleData({ 
      schedule: equip.maintenanceSchedule || 'none', 
      lastMaintenance: equip.lastMaintenance || '', 
      inCharge: equip.maintenanceInCharge || '',
      tasks: (equip.maintenanceTasks || []).join(', ')
    });
    setIsScheduleModalOpen(true);
  };

  const handleSaveSchedule = () => {
    if (!targetEquip) return;
    if (scheduleData.schedule !== 'none' && !scheduleData.lastMaintenance) {
      setErrorModal({ show: true, title: "Thiếu thông tin lịch", message: "Vui lòng chọn ngày bảo trì cuối cùng để hệ thống có thể tính toán ngày bảo trì tiếp theo." });
      return;
    }
    
    let nextDateStr = '';
    if (scheduleData.schedule !== 'none' && scheduleData.lastMaintenance) {
        const last = new Date(scheduleData.lastMaintenance);
        if (scheduleData.schedule === 'weekly') last.setDate(last.getDate() + 7);
        else if (scheduleData.schedule === 'monthly') last.setMonth(last.getMonth() + 1);
        else if (scheduleData.schedule === 'quarterly') last.setMonth(last.getMonth() + 3);
        else if (scheduleData.schedule === 'yearly') last.setFullYear(last.getFullYear() + 1);
        nextDateStr = last.toISOString().split('T')[0];
    }

    const tasksArray = scheduleData.tasks.split(',').map(t => t.trim()).filter(t => t !== '');

    setEquipments(prev => prev.map(e => e.id === targetEquip.id ? { 
      ...e, 
      maintenanceSchedule: scheduleData.schedule, 
      lastMaintenance: scheduleData.lastMaintenance, 
      nextMaintenance: nextDateStr, 
      maintenanceInCharge: scheduleData.inCharge,
      maintenanceTasks: tasksArray
    } : e));
    setIsScheduleModalOpen(false);
    setSuccessModal(true);
    setTimeout(() => setSuccessModal(false), 1500);
  };

  const handleExportExcel = (mode: 'all' | 'filtered') => {
    const dataToExport = mode === 'all' ? records : filteredRecords;
    
    const excelData = dataToExport.map((record, index) => {
      const equip = equipments.find(e => e.id === record.equipmentId);
      const dept = departments.find(d => d.id === equip?.departmentId);
      const wh = warehouses.find(w => w.id === equip?.warehouseId);
      
      const statusMap = {
        waiting: 'Chờ tiếp nhận',
        repairing: 'Đang sửa',
        completed: 'Đã sửa xong',
        unrepairable: 'Không sửa được'
      };

      return {
        "STT": index + 1,
        "MÃ PHIẾU": record.id,
        "TÊN THIẾT BỊ": equip?.name || 'N/A',
        "MÃ THIẾT BỊ": equip?.sku || 'N/A',
        "ĐƠN VỊ SỬ DỤNG / KHO": dept?.name || wh?.name || 'N/A',
        "NGÀY BÁO": record.reportedDate,
        "NGÀY XỬ LÝ": record.completionDate || '---',
        "PHÂN LOẠI": record.type === 'preventive' ? 'Bảo trì' : 'Sửa chữa',
        "ĐƠN VỊ SỬA": record.repairUnit,
        "TRẠNG THÁI": statusMap[record.status as keyof typeof statusMap] || record.status,
        "CHI PHÍ": record.cost,
        "GHI CHÚ": record.note
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Records");
    XLSX.writeFile(workbook, `BaoCaoKyThuat_${mode === 'all' ? 'TatCa' : 'Loc'}_${new Date().getTime()}.xlsx`);
  };

  const handleUnlock = () => {
    if (!unlockReason.trim()) {
      setErrorModal({ show: true, title: "Thiếu lý do", message: "Vui lòng nhập lý do mở khóa phiếu." });
      return;
    }
    setEditingRecord(prev => prev ? { ...prev, locked: false, unlockReason: unlockReason } : null);
    setIsUnlockModalOpen(false);
    setUnlockReason('');
  };

  const renderStatusBadge = (status: RepairStatus) => {
    const dynamicStatus = processingStatuses.find(s => s.id === status || s.name === status);
    if (dynamicStatus) {
      return <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase bg-indigo-100 text-indigo-600">{dynamicStatus.name}</span>;
    }

    const map = {
      waiting: { label: 'Chờ tiếp nhận', color: 'bg-slate-100 text-slate-600' },
      repairing: { label: 'Đang sửa', color: 'bg-indigo-100 text-indigo-600' },
      completed: { label: 'Đã sửa xong', color: 'bg-emerald-100 text-emerald-600' },
      unrepairable: { label: 'Không sửa được', color: 'bg-rose-100 text-rose-600' }
    };
    return <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${map[status as keyof typeof map]?.color || 'bg-slate-100 text-slate-600'}`}>{map[status as keyof typeof map]?.label || status}</span>;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-10">
      {/* Header & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Tổng phiếu kỹ thuật</p>
            <p className="text-2xl font-black text-slate-800">{stats.total}</p>
         </div>
         <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-amber-500 uppercase mb-1">Đang xử lý</p>
            <p className="text-2xl font-black text-slate-800">{stats.pending}</p>
         </div>
         <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-emerald-500 uppercase mb-1">Đã hoàn thành</p>
            <p className="text-2xl font-black text-slate-800">{stats.completed}</p>
         </div>
         <div className="bg-indigo-600 p-6 rounded-2xl shadow-lg shadow-indigo-100 text-white">
            <p className="text-[10px] font-black text-indigo-200 uppercase mb-1">Thiết bị đang bảo trì</p>
            <p className="text-2xl font-black">{equipments.filter(e => e.status === 'MAINTENANCE').length}</p>
         </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-fit">
           <button onClick={() => {setActiveSubTab('tickets'); setSearchTerm('');}} className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeSubTab === 'tickets' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>Phiếu sửa chữa</button>
           <button onClick={() => {setActiveSubTab('schedule'); setSearchTerm('');}} className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeSubTab === 'schedule' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>Lịch bảo trì</button>
           <button onClick={() => {setActiveSubTab('history'); setSearchTerm('');}} className={`px-6 py-2 rounded-xl text-xs font-bold transition-all ${activeSubTab === 'history' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}>Lịch sử thiết bị</button>
        </div>

        <div className="flex-1 max-w-2xl bg-white p-2.5 rounded-2xl border border-slate-100 shadow-sm flex items-center">
            <div className="relative w-full group">
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orange-400 transition-colors" />
              <input type="text" placeholder={activeSubTab === 'tickets' ? "Tìm theo mã phiếu hoặc thiết bị..." : "Tìm thiết bị theo tên hoặc mã..."} className="w-full pl-12 pr-4 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
        {activeSubTab === 'tickets' && (
          <div className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
               <h3 className="font-bold text-slate-800 flex items-center gap-2 shrink-0"><ClipboardList size={20} /> Danh sách phiếu sửa chữa</h3>
               
               {/* Advanced Filters */}
               <div className="flex flex-wrap items-center gap-3 w-full justify-end">
                  <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <Filter size={14} className="text-slate-400" />
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-transparent text-[11px] font-bold text-slate-600 outline-none cursor-pointer">
                        <option value="all">TẤT CẢ TRẠNG THÁI</option>
                        {processingStatuses.length > 0 ? (
                          processingStatuses.map(s => (
                            <option key={s.id} value={s.id}>{s.name.toUpperCase()}</option>
                          ))
                        ) : (
                          <>
                            <option value="waiting">ĐANG CHỜ</option>
                            <option value="repairing">ĐANG SỬ LÝ</option>
                            <option value="completed">HOÀN THÀNH</option>
                            <option value="unrepairable">KHÔNG SỬA ĐƯỢC</option>
                          </>
                        )}
                    </select>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <Building2 size={14} className="text-slate-400" />
                    <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} className="bg-transparent text-[11px] font-bold text-slate-600 outline-none cursor-pointer max-w-[150px]">
                        <option value="all">TẤT CẢ KHOA PHÒNG</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name.toUpperCase()}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                    <Settings2 size={14} className="text-slate-400" />
                    <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-transparent text-[11px] font-bold text-slate-600 outline-none cursor-pointer">
                        <option value="all">TẤT CẢ PHÂN LOẠI</option>
                        <option value="repair">SỬA CHỮA</option>
                        <option value="preventive">BẢO TRÌ</option>
                    </select>
                  </div>
                  
                  <div className="h-8 w-[1px] bg-slate-200 mx-2 hidden md:block"></div>
                  
                  {/* Export Excel Button with Dropdown */}
                  <div className="relative group">
                    <button className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-lg transition-all active:scale-95">
                       <FileSpreadsheet size={16} /> Xuất Excel <ChevronDown size={14} />
                    </button>
                    <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-[100]">
                       <button onClick={() => handleExportExcel('filtered')} className="w-full text-left px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-2">
                          <Download size={14} className="text-indigo-500" /> Xuất theo kết quả lọc
                       </button>
                       <button onClick={() => handleExportExcel('all')} className="w-full text-left px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-2 border-t border-slate-100">
                          <Download size={14} className="text-emerald-500" /> Xuất toàn bộ dữ liệu
                       </button>
                    </div>
                  </div>

                  <button onClick={() => handleOpenAdd()} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95">
                    <Plus size={16} /> Tạo phiếu mới
                  </button>
               </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                    <th className="px-6 py-4">Mã Phiếu</th>
                    <th className="px-6 py-4">Thiết bị</th>
                    <th className="px-6 py-4">Đơn vị SD / Kho</th>
                    <th className="px-6 py-4">Ngày báo</th>
                    <th className="px-6 py-4">Ngày xử lý</th>
                    <th className="px-6 py-4">Phân loại</th>
                    <th className="px-6 py-4">Đơn vị sửa</th>
                    <th className="px-6 py-4">Mô tả lỗi / Hiện trạng</th>
                    <th className="px-6 py-4">Trạng thái</th>
                    <th className="px-6 py-4 text-center">Lịch sử</th>
                    <th className="px-6 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredRecords.length > 0 ? filteredRecords.map(record => {
                    const equip = equipments.find(e => e.id === record.equipmentId);
                    const deptName = equip?.departmentId ? departments.find(d => d.id === equip.departmentId)?.name : null;
                    const whName = !deptName ? warehouses.find(w => w.id === equip?.warehouseId)?.name : null;
                    
                    return (
                      <tr key={record.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-4 font-mono font-bold text-indigo-600">{record.id}</td>
                        <td className="px-6 py-4">
                           <p className="text-sm font-bold text-slate-700">{equip?.name || 'Sản phẩm đã xóa'}</p>
                           <p className="text-[10px] text-slate-400">{equip?.sku || 'N/A'}</p>
                        </td>
                        <td className="px-6 py-4">
                           {deptName ? (
                             <div className="flex items-center gap-1.5 text-blue-600 bg-blue-50 px-2 py-1 rounded-lg w-fit">
                               <Building2 size={12} />
                               <span className="text-[10px] font-black uppercase">{deptName}</span>
                             </div>
                           ) : (
                             <div className="flex items-center gap-1.5 text-slate-500 bg-slate-50 px-2 py-1 rounded-lg w-fit">
                               <WarehouseIcon size={12} />
                               <span className="text-[10px] font-black uppercase">{whName || 'N/A'}</span>
                             </div>
                           )}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">{record.reportedDate}</td>
                        <td className="px-6 py-4 text-sm text-emerald-600 font-bold">{record.completionDate || '---'}</td>
                        <td className="px-6 py-4">
                           <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${record.type === 'preventive' ? 'bg-amber-100 text-amber-600' : 'bg-rose-50 text-rose-500'}`}>
                              {record.type === 'preventive' ? 'Bảo trì' : 'Sửa chữa'}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-slate-700">{record.repairUnit}</td>
                        <td className="px-6 py-4 text-xs text-slate-500 max-w-[200px] truncate" title={record.errorDescription}>{record.errorDescription}</td>
                        <td className="px-6 py-4">{renderStatusBadge(record.status)}</td>
                        <td className="px-6 py-4 text-center">
                           <button 
                             onClick={() => {setSelectedTicketForHistory(record); setShowHistoryModal(true);}}
                             className="text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center"
                           >
                             <History size={14} className="mr-1.5" /> Xem
                           </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                           <button onClick={() => {setEditingRecord(record); setSelectedEquipId(record.equipmentId); setIsModalOpen(true);}} className="p-2 hover:bg-slate-200 rounded-lg text-slate-400 transition-colors"><ChevronRight size={18}/></button>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={10} className="py-20 text-center text-slate-300 italic font-medium">Không tìm thấy phiếu kỹ thuật phù hợp với bộ lọc hiện tại</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeSubTab === 'schedule' && (
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-slate-800 flex items-center gap-2"><Clock size={20} /> Lịch bảo trì định kỳ</h3>
                <div className="flex items-center gap-2 text-xs text-slate-400 italic"><Info size={14} /> Chọn thiết bị để thiết lập chu kỳ</div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEquipments.length > 0 ? filteredEquipments.map(equip => {
                const hasSchedule = equip.maintenanceSchedule && equip.maintenanceSchedule !== 'none';
                const isNear = hasSchedule && equip.nextMaintenance && new Date(equip.nextMaintenance!) <= new Date(new Date().setDate(new Date().getDate() + 7));
                
                return (
                  <div key={equip.id} className={`p-6 rounded-3xl border-2 transition-all group ${hasSchedule ? (isNear ? 'border-amber-200 bg-amber-50/20' : 'border-slate-100 bg-white hover:border-indigo-100') : 'border-dashed border-slate-200 bg-slate-50/30'}`}>
                    <div className="flex items-start justify-between mb-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${hasSchedule ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'}`}><Monitor size={24} /></div>
                      <div className="flex flex-col items-end gap-1">
                        {hasSchedule ? (
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${equip.maintenanceSchedule === 'weekly' ? 'bg-blue-100 text-blue-600' : equip.maintenanceSchedule === 'monthly' ? 'bg-indigo-100 text-indigo-600' : equip.maintenanceSchedule === 'quarterly' ? 'bg-purple-100 text-purple-600' : 'bg-amber-100 text-amber-600'}`}>
                                {equip.maintenanceSchedule === 'weekly' ? 'Hàng tuần' : equip.maintenanceSchedule === 'monthly' ? 'Hàng tháng' : equip.maintenanceSchedule === 'quarterly' ? 'Hàng quý' : 'Hàng năm'}
                            </span>
                        ) : (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-400 rounded-lg text-[10px] font-bold uppercase tracking-widest">Chưa thiết lập</span>
                        )}
                        <button onClick={() => handleOpenScheduleEdit(equip)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition-all"><Settings2 size={16} /></button>
                      </div>
                    </div>

                    <h4 className="font-bold text-slate-800 mb-1 line-clamp-1">{equip.name}</h4>
                    <p className="text-[10px] text-slate-400 font-mono mb-4">{equip.sku}</p>
                    
                    {hasSchedule ? (
                        <div className="space-y-3">
                            <div className="bg-white/60 p-3 rounded-2xl border border-slate-100 space-y-2">
                                <div className="flex justify-between text-xs items-center"><span className="text-slate-400 font-medium">Người phụ trách:</span><span className="font-bold text-slate-700 flex items-center gap-1"><User size={12} className="text-slate-300"/> {equip.maintenanceInCharge || 'Chưa gán'}</span></div>
                                <div className="flex justify-between text-xs items-center"><span className="text-slate-400 font-medium">Lần cuối:</span><span className="font-bold text-slate-700">{equip.lastMaintenance || '---'}</span></div>
                                <div className="flex justify-between text-xs items-center pt-2 border-t border-slate-50"><span className="text-slate-400 font-black uppercase text-[10px]">Dự kiến tiếp theo:</span><span className={`font-black ${isNear ? 'text-rose-500' : 'text-indigo-600'}`}>{equip.nextMaintenance}</span></div>
                                {equip.maintenanceTasks && equip.maintenanceTasks.length > 0 && (
                                  <div className="pt-2 border-t border-slate-50">
                                    <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Tác vụ:</p>
                                    <div className="flex flex-wrap gap-1">
                                      {equip.maintenanceTasks.map((t, i) => (
                                        <span key={i} className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[8px] font-bold">{t}</span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                            </div>
                            <button onClick={() => handleOpenAdd('preventive', equip.id)} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 active:scale-95 flex items-center justify-center gap-2"><CalendarCheck size={14} /> Tạo phiếu bảo trì nhanh</button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-6 border border-dashed border-slate-200 rounded-2xl opacity-40">
                             <Clock size={24} className="mb-2" />
                             <p className="text-[10px] font-bold uppercase">Thiết lập chu kỳ bảo trì</p>
                        </div>
                    )}
                  </div>
                );
              }) : (
                <div className="col-span-full py-20 text-center text-slate-400 italic">Không tìm thấy thiết bị nào khớp với từ khóa</div>
              )}
            </div>
          </div>
        )}

        {activeSubTab === 'history' && (
           <div className="p-6">
              <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-6"><History size={20} /> Lịch sử thiết bị</h3>
              <div className="space-y-4">
                 {filteredEquipments.length > 0 ? filteredEquipments.map(equip => {
                    const equipRecords = records.filter(r => r.equipmentId === equip.id);
                    if (equipRecords.length === 0) return null;
                    return (
                       <div key={equip.id} className="border border-slate-200 rounded-2xl p-6 hover:border-indigo-200 transition-colors group">
                          <div className="flex items-center justify-between mb-4">
                             <div className="flex items-center gap-4">
                                <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors"><Monitor size={20} className="text-slate-600" /></div>
                                <div>
                                   <p className="font-bold text-slate-800">{equip.name}</p>
                                   <p className="text-xs text-slate-400 font-mono">{equip.sku}</p>
                                </div>
                             </div>
                             <div className="text-right">
                                <p className="text-[10px] font-black text-slate-400 uppercase">Tổng chi phí tích lũy</p>
                                <p className="text-lg font-black text-indigo-600">{equipRecords.reduce((acc, r) => acc + r.cost, 0).toLocaleString()} đ</p>
                             </div>
                          </div>
                          <div className="space-y-2">
                             {equipRecords.map(r => (
                                <div key={r.id} className="flex items-center justify-between bg-slate-50 px-4 py-3 rounded-xl border border-slate-100 hover:bg-white hover:border-slate-200 transition-all">
                                   <div className="flex items-center gap-6">
                                      <span className="text-[10px] font-bold text-slate-400 w-20">{r.completionDate || r.reportedDate}</span>
                                      <div className="flex items-center gap-2">
                                          <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${r.type === 'preventive' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-500'}`}>{r.type === 'preventive' ? 'PM' : 'Repair'}</span>
                                          <span className="text-xs font-bold text-slate-700">{r.errorDescription}</span>
                                      </div>
                                   </div>
                                   <div className="flex items-center gap-4">
                                      <div className="flex gap-1">
                                         {r.parts.map((p, i) => <span key={i} className="px-1.5 py-0.5 bg-indigo-50 text-indigo-500 rounded text-[9px] font-bold">+{p.name}</span>)}
                                      </div>
                                      <span className="text-xs font-black text-slate-800">{r.cost.toLocaleString()} đ</span>
                                   </div>
                                </div>
                             ))}
                          </div>
                       </div>
                    );
                 }) : (
                   <div className="py-20 text-center text-slate-400 italic font-medium">Không tìm thấy lịch sử cho thiết bị yêu cầu</div>
                 )}
              </div>
           </div>
        )}
      </div>

      {/* Modal Lịch sử thay đổi */}
      {showHistoryModal && selectedTicketForHistory && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <History size={18} className="text-indigo-600" /> 
                Lịch sử thay đổi: {selectedTicketForHistory.id}
              </h3>
              <button onClick={() => setShowHistoryModal(false)} className="text-slate-400 hover:text-rose-500 transition-colors"><X size={20}/></button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              {selectedTicketForHistory.history && selectedTicketForHistory.history.length > 0 ? (
                <div className="relative border-l-2 border-indigo-100 ml-3 space-y-6">
                  {selectedTicketForHistory.history.map((h, idx) => (
                    <div key={idx} className="relative pl-6">
                      <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-indigo-500 border-4 border-white"></div>
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-sm text-slate-800">{h.action}</span>
                          <span className="text-xs text-slate-500">{new Date(h.timestamp).toLocaleString('vi-VN')}</span>
                        </div>
                        <p className="text-sm text-slate-600 mb-2">{h.details}</p>
                        <div className="flex items-center text-xs text-slate-500 font-medium">
                          <User size={12} className="mr-1" /> {h.user}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-slate-400 italic">
                  Chưa có lịch sử thay đổi nào.
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button onClick={() => setShowHistoryModal(false)} className="px-6 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 transition-colors">Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lập phiếu sửa chữa */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300 flex flex-col">
          <div className="bg-white rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${editingRecord?.type === 'preventive' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-500'}`}>
                    {editingRecord?.type === 'preventive' ? <CalendarCheck size={20}/> : <Hammer size={20}/>}
                </div>
                <h3 className="font-bold text-slate-800 text-lg uppercase tracking-tight">{editingRecord?.type === 'preventive' ? 'Lập phiếu bảo trì định kỳ' : 'Lập phiếu báo hỏng - sửa chữa'}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-rose-500"><X size={24} /></button>
            </div>
            
            <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
              {editingRecord?.locked && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center gap-3 text-amber-700">
                    <Lock size={20} />
                    <div>
                      <p className="text-sm font-bold">Phiếu này đã được khóa</p>
                      <p className="text-[10px] font-medium opacity-80 uppercase tracking-wider">Trạng thái hoàn thành tự động khóa phiếu để bảo vệ dữ liệu</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsUnlockModalOpen(true)}
                    className="px-4 py-2 bg-white border border-amber-200 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-all shadow-sm flex items-center gap-2"
                  >
                    <Unlock size={14} /> Mở khóa để chỉnh sửa
                  </button>
                </div>
              )}

              <div className={`grid grid-cols-1 md:grid-cols-2 gap-8 ${editingRecord?.locked ? 'pointer-events-none opacity-60' : ''}`}>
                {/* Cột 1: Lọc và chọn thiết bị */}
                <div className="space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                      <SearchableSelect 
                        label="Lọc theo Khoa phòng" 
                        icon={<Building2 size={12}/>}
                        options={[{ value: '', label: 'Tất cả Khoa phòng' }, ...departments.map(d => ({ value: d.id, label: d.name }))]} 
                        value={modalDeptId} 
                        onChange={val => { setModalDeptId(val); setSelectedEquipId(''); }} 
                        placeholder="Chọn khoa..." 
                      />
                      <SearchableSelect 
                        label="Lọc theo Kho hàng" 
                        icon={<WarehouseIcon size={12}/>}
                        options={[{ value: '', label: 'Tất cả Kho hàng' }, ...warehouses.map(w => ({ value: w.id, label: w.name }))]} 
                        value={modalWhId} 
                        onChange={val => { setModalWhId(val); setSelectedEquipId(''); }} 
                        placeholder="Chọn kho..." 
                      />
                   </div>

                   <div>
                     <SearchableSelect 
                        label="Thiết bị cần xử lý" 
                        icon={<Monitor size={12}/>}
                        required={true}
                        options={modalFilteredEquipments.map(e => ({ 
                          value: e.id, 
                          label: `${e.sku} - ${e.name} (${e.assignedTo || 'Tại kho'})` 
                        }))} 
                        value={selectedEquipId} 
                        onChange={val => setSelectedEquipId(val)} 
                        placeholder={modalFilteredEquipments.length > 0 ? `Gõ tìm trong ${modalFilteredEquipments.length} thiết bị...` : 'Không có thiết bị phù hợp'} 
                      />
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ngày lập phiếu</label>
                        <input type="date" value={editingRecord?.reportedDate} onChange={e => setEditingRecord({...editingRecord, reportedDate: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Trạng thái xử lý</label>
                        <select value={editingRecord?.status} onChange={e => setEditingRecord({...editingRecord, status: e.target.value as RepairStatus})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm">
                           {processingStatuses.length > 0 ? (
                             processingStatuses.map(s => (
                               <option key={s.id} value={s.id}>{s.name}</option>
                             ))
                           ) : (
                             <>
                               <option value="waiting">Chờ tiếp nhận</option>
                               <option value="repairing">Đang xử lý</option>
                               <option value="completed">Đã hoàn thành</option>
                               <option value="unrepairable">Không xử lý được</option>
                             </>
                           )}
                        </select>
                      </div>
                   </div>
                </div>

                {/* Cột 2: Nội dung xử lý */}
                <div className="space-y-4">
                   <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Đơn vị thực hiện</label>
                     <input type="text" value={editingRecord?.repairUnit} onChange={e => setEditingRecord({...editingRecord, repairUnit: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 shadow-sm" placeholder="Phòng CNTT / Đơn vị ngoài..." />
                   </div>
                   <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Người báo / Người lập</label>
                     <input type="text" value={editingRecord?.reporter} onChange={e => setEditingRecord({...editingRecord, reporter: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 shadow-sm" placeholder="Họ tên người báo hỏng..." />
                   </div>
                   <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">{editingRecord?.type === 'preventive' ? 'Mô tả hạng mục bảo trì *' : 'Mô tả lỗi / Hiện trạng *'}</label>
                      <textarea rows={3} value={editingRecord?.errorDescription} onChange={e => setEditingRecord({...editingRecord, errorDescription: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none shadow-inner focus:ring-2 focus:ring-indigo-500 transition-all" placeholder="Chi tiết lỗi hoặc các công việc bảo trì..." />
                   </div>
                </div>
              </div>

              {/* Quản lý linh kiện thay thế */}
              <div className={`pt-6 border-t border-slate-100 ${editingRecord?.locked ? 'pointer-events-none opacity-60' : ''}`}>
                 <div className="flex items-center justify-between mb-4">
                    <h4 className="text-xs font-black text-slate-800 uppercase flex items-center gap-2"><Package size={16} className="text-indigo-600"/> Linh kiện thay thế / Vật tư tiêu hao</h4>
                    {editingRecord?.status !== 'completed' && (
                      <button onClick={() => setIsPartModalOpen(true)} className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-black hover:bg-indigo-100 transition-all border border-indigo-100">+ THÊM VẬT TƯ TỪ KHO</button>
                    )}
                 </div>
                 <div className="bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-4 min-h-[100px]">
                    {editingRecord?.parts && editingRecord.parts.length > 0 ? (
                      <div className="space-y-2">
                        {editingRecord.parts.map((part, idx) => (
                          <div key={idx} className="bg-white px-4 py-3 rounded-xl border border-slate-100 flex items-center justify-between shadow-sm animate-in slide-in-from-left-2 duration-200">
                             <div className="flex items-center gap-4">
                                <span className="font-bold text-xs text-slate-700">{part.name}</span>
                                <span className="px-2 py-0.5 bg-slate-100 rounded text-[9px] font-black text-slate-500 uppercase">{part.oldPartAction}</span>
                             </div>
                             <div className="flex items-center gap-4">
                                <span className="text-xs font-black text-indigo-600">{part.quantity} {part.unit}</span>
                                {editingRecord?.status !== 'completed' && (
                                  <button onClick={() => setEditingRecord(p => ({...p, parts: p?.parts?.filter((_, i) => i !== idx)}))} className="text-rose-400 hover:text-rose-600 p-1 rounded-lg transition-colors"><Trash2 size={14}/></button>
                                )}
                             </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-6 text-slate-400 opacity-40"><Hammer size={32} /><p className="text-[10px] font-bold uppercase mt-2">Chưa có vật tư sử dụng</p></div>
                    )}
                 </div>
              </div>

              <div className={editingRecord?.locked ? 'pointer-events-none opacity-60' : ''}>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ghi chú bổ sung</label>
                <textarea rows={2} value={editingRecord?.note} onChange={e => setEditingRecord({...editingRecord, note: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none resize-none shadow-inner focus:ring-2 focus:ring-indigo-500" placeholder="..." />
              </div>
            </div>

            <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0">
               <button onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold">Hủy bỏ</button>
               {!editingRecord?.locked && (
                 <button onClick={handleSaveRecord} className="flex items-center gap-2 px-10 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black shadow-xl active:scale-95 transition-all"><Save size={18} /> LƯU PHIẾU</button>
               )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Mở khóa */}
      {isUnlockModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden p-8 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
              <Unlock size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2 text-center">Mở khóa phiếu sửa chữa</h3>
            <p className="text-slate-500 text-sm mb-6 text-center">Vui lòng nhập lý do mở khóa để tiếp tục chỉnh sửa phiếu đã hoàn thành.</p>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Lý do mở khóa *</label>
                <textarea 
                  rows={3} 
                  value={unlockReason} 
                  onChange={e => setUnlockReason(e.target.value)} 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-amber-500 shadow-inner resize-none"
                  placeholder="Nhập lý do tại đây..."
                  autoFocus
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => { setIsUnlockModalOpen(false); setUnlockReason(''); }} className="flex-1 px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">Hủy bỏ</button>
                <button onClick={handleUnlock} className="flex-1 px-6 py-3 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 shadow-lg shadow-amber-200 transition-all">Xác nhận mở khóa</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chọn linh kiện thay thế */}
      {isPartModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-8 animate-in zoom-in-95 duration-200">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2"><Package size={20} className="text-indigo-600" /> Chọn vật tư sử dụng</h3>
              <div className="space-y-4">
                 <div>
                    <SearchableSelect 
                      label="Vật tư trong kho" 
                      icon={<Package size={12}/>}
                      required={true}
                      options={products
                        .filter(p => !editingRecord?.parts?.some(ep => ep.productId === p.id))
                        .map(p => ({ 
                          value: p.id, 
                          label: `${p.name} (Tồn: ${p.quantity})` 
                        }))} 
                      value={selectedPartId} 
                      onChange={val => setSelectedPartId(val)} 
                      placeholder="Gõ để tìm nhanh vật tư..." 
                    />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Số lượng</label>
                       <input type="number" min="1" value={partQty} onChange={e => setPartQty(Number(e.target.value))} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 shadow-sm" />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Xử lý đồ cũ</label>
                       <select value={oldPartAction} onChange={e => setOldPartAction(e.target.value)} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 shadow-sm">
                          <option value="Hỏng bỏ">Hỏng bỏ</option>
                          <option value="Trả kho">Trả kho</option>
                          <option value="Gửi bảo hành">Gửi bảo hành</option>
                          <option value="keep">Giữ lại...</option>
                       </select>
                    </div>
                 </div>
                 {oldPartAction === 'keep' && (
                    <div className="animate-in slide-in-from-top-2 duration-200">
                       <label className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block mb-1.5">Nội dung giữ lại (Gõ thêm)</label>
                       <input type="text" value={customOldPartAction} onChange={e => setCustomOldPartAction(e.target.value)} className="w-full px-4 py-2.5 bg-indigo-50 border border-indigo-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" placeholder="Nhập lý do hoặc nơi lưu trữ..." autoFocus />
                    </div>
                 )}
              </div>
              <div className="flex gap-3 mt-8">
                 <button onClick={() => { setIsPartModalOpen(false); setOldPartAction('disposed'); setCustomOldPartAction(''); setSelectedPartId(''); }} className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold transition-all hover:bg-slate-50">Hủy</button>
                 <button onClick={handleAddPart} className="flex-1 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-100 active:scale-95 transition-all">Xác nhận</button>
              </div>
           </div>
        </div>
      )}

      {/* Modal Cấu hình lịch bảo trì */}
      {isScheduleModalOpen && targetEquip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
              <div className="px-8 py-6 bg-indigo-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Settings2 size={20} />
                    <h3 className="font-bold uppercase tracking-tight">Thiết lập lịch bảo trì</h3>
                </div>
                <button onClick={() => setIsScheduleModalOpen(false)}><X size={24} /></button>
              </div>
              <div className="p-8 space-y-5">
                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Tên thiết bị</label>
                    <p className="text-sm font-bold text-slate-800 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">{targetEquip.name}</p>
                </div>
                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Chu kỳ bảo trì</label>
                    <select value={scheduleData.schedule} onChange={e => setScheduleData({...scheduleData, schedule: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner">
                        <option value="none">Không bảo trì định kỳ</option>
                        <option value="weekly">Bảo trì Hàng tuần</option>
                        <option value="monthly">Bảo trì Hàng tháng</option>
                        <option value="quarterly">Bảo trì Hàng quý</option>
                        <option value="yearly">Bảo trì Hàng năm</option>
                    </select>
                </div>
                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Các tác vụ cụ thể (phân cách bằng dấu phẩy)</label>
                    <textarea rows={2} value={scheduleData.tasks} onChange={e => setScheduleData({...scheduleData, tasks: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner" placeholder="Vệ sinh, Kiểm tra phần mềm, Thay keo tản nhiệt..." />
                </div>
                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Ngày bảo trì cuối cùng</label>
                    <input type="date" value={scheduleData.lastMaintenance} onChange={e => setScheduleData({...scheduleData, lastMaintenance: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner" />
                </div>
                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Người phụ trách chính</label>
                    <input type="text" value={scheduleData.inCharge} onChange={e => setScheduleData({...scheduleData, inCharge: e.target.value})} className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner" placeholder="Nhập tên người phụ trách..." />
                </div>
                
                <div className="pt-4 flex gap-3">
                   <button onClick={() => setIsScheduleModalOpen(false)} className="flex-1 py-3 bg-white border border-slate-200 text-slate-500 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all">Hủy</button>
                   <button onClick={handleSaveSchedule} className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-black shadow-lg shadow-indigo-100 transition-all">LƯU CẤU HÌNH</button>
                </div>
              </div>
           </div>
        </div>
      )}

      {/* ERROR MODAL */}
      {errorModal.show && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden p-8 text-center animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-rose-100 text-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={48} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">{errorModal.title}</h3>
            <p className="text-sm text-slate-500 mb-8 whitespace-pre-line leading-relaxed">{errorModal.message}</p>
            <button onClick={() => setErrorModal({ ...errorModal, show: false })} className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95">Tôi đã hiểu</button>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {successModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl w-full max-sm shadow-2xl overflow-hidden p-10 text-center animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce"><CheckCircle2 size={48} /></div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Thành công!</h3>
            <p className="text-sm text-slate-500">Hệ thống đã ghi nhận thông tin kỹ thuật và thực hiện xuất kho linh kiện liên quan.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaintenanceRepair;
