
import React, { useState, useMemo } from 'react';
import { Computer, Equipment, Product, AssetStatus, Warehouse, Department } from '../types';
import { 
  History, 
  Search, 
  FileSpreadsheet, 
  Printer, 
  Monitor, 
  PcCase, 
  Package, 
  Calendar, 
  MapPin, 
  Building2,
  Trash2,
  RotateCcw,
  Info
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface ReclaimedListProps {
  computers: Computer[];
  equipments: Equipment[];
  products: Product[];
  warehouses: Warehouse[];
  departments: Department[];
}

const ReclaimedList: React.FC<ReclaimedListProps> = ({ 
  computers, 
  equipments, 
  products, 
  warehouses, 
  departments 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'computer' | 'equipment' | 'material'>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');

  const reclaimedItems = useMemo(() => {
    const reclaimedComputers = computers
      .filter(c => c.status === 'RECLAIMED')
      .map(c => ({
        id: c.id,
        name: c.pcName,
        sku: c.managementCode,
        type: 'Máy tính',
        originalType: c.pcType,
        reclaimDate: c.reclaimDate || '---',
        reclaimReason: c.reclaimReason || '---',
        reportStatus: c.reclaimReportStatus || 'chưa gởi',
        reportDate: c.reclaimReportDate || '---',
        processingStatus: 'Đã thu hồi',
        warehouseId: c.warehouseId || c.reclaimWarehouseId,
        department: c.previousDepartment || c.department,
        departmentId: c.previousDepartmentId || c.departmentId,
        icon: <PcCase size={16} className="text-indigo-500" />
      }));

    const reclaimedEquipments = equipments
      .filter(e => e.status === AssetStatus.SCRAPPED || e.status === AssetStatus.RETIRED || e.status === AssetStatus.IN_STOCK)
      .filter(e => e.previousDepartmentId || e.previousDepartment) // Only show if it was reclaimed
      .map(e => ({
        id: e.id,
        name: e.name,
        sku: e.sku,
        type: 'Thiết bị',
        originalType: e.type,
        reclaimDate: '---', 
        reclaimReason: 'Thu hồi/Thanh lý',
        reportStatus: '---',
        reportDate: '---',
        processingStatus: 'Đã thu hồi',
        warehouseId: e.warehouseId,
        department: e.previousDepartment || departments.find(d => d.id === e.previousDepartmentId)?.name || '---',
        departmentId: e.previousDepartmentId,
        icon: <Monitor size={16} className="text-sky-500" />
      }));

    const reclaimedMaterials = products
      .filter(p => p.status === 'inactive' && !p.isComputer && !p.isEquipment)
      .map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        type: 'Vật tư',
        originalType: 'Vật tư tiêu hao',
        reclaimDate: '---',
        reclaimReason: 'Ngừng sử dụng/Thu hồi',
        reportStatus: '---',
        reportDate: '---',
        processingStatus: 'Đã thu hồi',
        warehouseId: p.warehouseId,
        department: departments.find(d => d.id === p.departmentId)?.name || '---',
        departmentId: p.departmentId,
        icon: <Package size={16} className="text-amber-500" />
      }));

    return [...reclaimedComputers, ...reclaimedEquipments, ...reclaimedMaterials].filter(item => {
      const matchesSearch = 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.reclaimReason.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = 
        typeFilter === 'all' || 
        (typeFilter === 'computer' && item.type === 'Máy tính') ||
        (typeFilter === 'equipment' && item.type === 'Thiết bị') ||
        (typeFilter === 'material' && item.type === 'Vật tư');

      const matchesDepartment = 
        departmentFilter === 'all' || 
        item.departmentId === departmentFilter ||
        (item.type === 'Máy tính' && departments.find(d => d.name === item.department)?.id === departmentFilter);

      return matchesSearch && matchesType && matchesDepartment;
    });
  }, [computers, equipments, products, searchTerm, typeFilter, departmentFilter, departments]);

  const handleExportExcel = () => {
    const data = reclaimedItems.map((item, idx) => ({
      'STT': idx + 1,
      'Mã quản lý/SKU': item.sku,
      'Tên tài sản': item.name,
      'Loại': item.type,
      'Phân loại chi tiết': item.originalType,
      'Ngày thu hồi': item.reclaimDate,
      'Lý do thu hồi': item.reclaimReason,
      'Biên bản thu hồi': item.reportStatus === 'đã gởi' ? `Đã gởi (${item.reportDate})` : 'Chưa gởi',
      'Trạng thái xử lý': item.processingStatus,
      'Kho lưu trữ': warehouses.find(w => w.id === item.warehouseId)?.name || 'N/A',
      'Đơn vị cũ': item.department
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "ThietBiThuHoi");
    XLSX.writeFile(wb, `DanhSachThietBiThuHoi_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header & Filters */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6 no-print">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-rose-600 text-white rounded-lg">
              <History size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Danh sách thiết bị thu hồi</h2>
              <p className="text-xs text-slate-400">Quản lý tập trung các máy tính, thiết bị và vật tư đã thu hồi từ các khoa phòng</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleExportExcel}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-all shadow-sm border border-emerald-100"
            >
              <FileSpreadsheet size={16} /> Xuất Excel
            </button>
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all shadow-sm"
            >
              <Printer size={16} /> In danh sách
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-slate-50">
          <div className="relative flex-1 min-w-[300px]">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Tìm kiếm theo tên, mã hoặc lý do thu hồi..." 
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-500 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button 
              onClick={() => setTypeFilter('all')}
              className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${typeFilter === 'all' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Tất cả
            </button>
            <button 
              onClick={() => setTypeFilter('computer')}
              className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${typeFilter === 'computer' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Máy tính
            </button>
            <button 
              onClick={() => setTypeFilter('equipment')}
              className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${typeFilter === 'equipment' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Thiết bị
            </button>
            <button 
              onClick={() => setTypeFilter('material')}
              className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${typeFilter === 'material' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Vật tư
            </button>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            <Building2 size={16} className="text-slate-400" />
            <select 
              className="bg-transparent text-xs font-bold text-slate-600 outline-none min-w-[150px]"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
            >
              <option value="all">Tất cả khoa phòng</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-6 py-4 w-12 text-center">STT</th>
                <th className="px-6 py-4">Thông tin tài sản</th>
                <th className="px-6 py-4">Loại tài sản</th>
                <th className="px-6 py-4">Ngày thu hồi</th>
                <th className="px-6 py-4">Lý do thu hồi</th>
                <th className="px-6 py-4">Biên bản thu hồi</th>
                <th className="px-6 py-4">Kho lưu trữ</th>
                <th className="px-6 py-4">Đơn vị cũ</th>
                <th className="px-6 py-4 text-center">Trạng thái xử lý</th>
                <th className="px-6 py-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {reclaimedItems.length > 0 ? reclaimedItems.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4 text-center text-slate-400 font-medium">{idx + 1}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-white transition-colors">
                        {item.icon}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800">{item.name}</div>
                        <div className="text-[10px] font-mono font-bold text-rose-600 uppercase">{item.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-black uppercase">
                      {item.type}
                    </span>
                    <div className="text-[10px] text-slate-400 mt-1">{item.originalType}</div>
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar size={12} className="text-slate-300" />
                      {item.reclaimDate}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="max-w-[200px] truncate italic text-slate-500" title={item.reclaimReason}>
                      {item.reclaimReason}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase w-fit ${item.reportStatus === 'đã gởi' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                        {item.reportStatus}
                      </span>
                      {item.reportStatus === 'đã gởi' && (
                        <span className="text-[9px] text-slate-400 font-medium">{item.reportDate}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 font-bold text-slate-700">
                      <MapPin size={12} className="text-rose-400" />
                      {warehouses.find(w => w.id === item.warehouseId)?.name || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Building2 size={12} className="text-slate-300" />
                      {item.department}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-bold border border-indigo-100">
                      {item.processingStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2">
                      <button className="p-1.5 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-100" title="Xem chi tiết">
                        <Info size={14} />
                      </button>
                      <button className="p-1.5 bg-slate-50 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all border border-slate-100" title="Khôi phục trạng thái">
                        <RotateCcw size={14} />
                      </button>
                      <button className="p-1.5 bg-slate-50 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all border border-slate-100" title="Thanh lý vĩnh viễn">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={10} className="py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-300">
                      <History size={48} className="opacity-20 mb-4" />
                      <p className="text-sm font-medium italic">Không có thiết bị thu hồi nào trong danh sách</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ReclaimedList;
