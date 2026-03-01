
import React, { useState, useMemo } from 'react';
import { 
  Trash2, 
  Search, 
  Calendar, 
  User, 
  FileText, 
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Filter,
  RefreshCcw
} from 'lucide-react';
import { CancelledReceipt } from '../types';

interface CancelledReceiptsProps {
  cancelledReceipts: CancelledReceipt[];
}

const CancelledReceipts: React.FC<CancelledReceiptsProps> = ({ cancelledReceipts }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'IMPORT' | 'EXPORT'>('ALL');

  const filteredReceipts = useMemo(() => {
    return cancelledReceipts.filter(r => {
      const matchesSearch = r.receiptCode.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           r.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           r.cancelledBy.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = typeFilter === 'ALL' || r.receiptType === typeFilter;
      return matchesSearch && matchesType;
    }).sort((a, b) => new Date(b.cancelledDate).getTime() - new Date(a.cancelledDate).getTime());
  }, [cancelledReceipts, searchTerm, typeFilter]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <Trash2 className="text-rose-600" />
            Danh sách phiếu hủy
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Lịch sử các phiếu nhập kho và xuất kho đã bị hủy hoặc xóa khỏi hệ thống.
          </p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="relative group flex-1 w-full">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm theo mã phiếu, lý do hoặc người hủy..." 
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-rose-400 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Filter size={16} className="text-slate-400" />
            <select 
              className="bg-transparent text-sm font-bold text-slate-600 outline-none cursor-pointer"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
            >
              <option value="ALL">Tất cả loại phiếu</option>
              <option value="IMPORT">Phiếu nhập kho</option>
              <option value="EXPORT">Phiếu xuất kho</option>
            </select>
          </div>
          <button 
            onClick={() => { setSearchTerm(''); setTypeFilter('ALL'); }}
            className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all border border-slate-200"
            title="Làm mới bộ lọc"
          >
            <RefreshCcw size={18} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                <th className="px-8 py-5">MÃ PHIẾU HỦY</th>
                <th className="px-8 py-5">LOẠI PHIẾU</th>
                <th className="px-8 py-5">LÝ DO HỦY</th>
                <th className="px-8 py-5">NGÀY HỦY</th>
                <th className="px-8 py-5">NGƯỜI HỦY</th>
                <th className="px-8 py-5">GHI CHÚ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredReceipts.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${r.receiptType === 'IMPORT' ? 'bg-indigo-50 text-indigo-600' : 'bg-orange-50 text-orange-600'}`}>
                        {r.receiptType === 'IMPORT' ? <ArrowDownCircle size={14} /> : <ArrowUpCircle size={14} />}
                      </div>
                      <span className="font-mono font-bold text-slate-700">{r.receiptCode}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                      r.receiptType === 'IMPORT' ? 'bg-indigo-100 text-indigo-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {r.receiptType === 'IMPORT' ? 'NHẬP KHO' : 'XUẤT KHO'}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                      <AlertCircle size={14} />
                      {r.reason}
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                      <Calendar size={14} />
                      {new Date(r.cancelledDate).toLocaleString('vi-VN')}
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2 text-slate-700 text-sm font-bold">
                      <User size={14} className="text-slate-400" />
                      {r.cancelledBy}
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2 text-slate-400 italic text-xs">
                      <FileText size={14} />
                      {r.note || '---'}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredReceipts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                        <Trash2 size={32} />
                      </div>
                      <p className="text-slate-300 italic font-medium">Không tìm thấy phiếu hủy nào</p>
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

export default CancelledReceipts;
