
import React from 'react';
import { useAppStore } from '../store';
import { TransactionType } from '../types';

const Reports: React.FC<{ store: ReturnType<typeof useAppStore> }> = ({ store }) => {
  const { state } = store;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold">Báo cáo & Thống kê</h1>
          <p className="text-gray-500">Truy xuất dữ liệu tồn kho và tài sản</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <ReportLink icon="fa-boxes-stacked" title="Báo cáo tồn kho hiện tại" desc="Chi tiết số lượng tồn kho theo từng kho" />
        <ReportLink icon="fa-history" title="Báo cáo Xuất-Nhập-Tồn" desc="Thống kê biến động vật tư trong khoảng thời gian" />
        <ReportLink icon="fa-id-card" title="Thẻ kho vật tư" desc="Lịch sử chi tiết từng vật tư cụ thể" />
        <ReportLink icon="fa-laptop-code" title="Danh mục tài sản" desc="Báo cáo chi tiết tất cả thiết bị IT hiện có" />
        <ReportLink icon="fa-tools" title="Tổng hợp chi phí bảo trì" desc="Báo cáo chi phí sửa chữa theo phòng ban/thiết bị" />
        <ReportLink icon="fa-user-tag" title="Báo cáo cấp phát" desc="Lịch sử bàn giao và thu hồi thiết bị" />
      </div>

      <div className="mt-12">
        <h3 className="text-lg font-bold mb-6">Mẫu in phiếu gần đây</h3>
        <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
           <table className="w-full text-left text-sm">
             <thead className="bg-gray-50 uppercase text-xs font-semibold text-gray-500">
               <tr>
                 <th className="px-6 py-4">Mã số phiếu</th>
                 <th className="px-6 py-4">Loại</th>
                 <th className="px-6 py-4">Ngày tạo</th>
                 <th className="px-6 py-4">Người lập</th>
                 <th className="px-6 py-4 text-right">In / Xuất</th>
               </tr>
             </thead>
             <tbody className="divide-y">
               {state.transactions.slice(0, 5).map(tx => (
                 <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono">#{tx.id}</td>
                    <td className="px-6 py-4">
                      {/* Simplified comparison using enum values */}
                      {tx.type === TransactionType.IMPORT ? 'Nhập kho' : 
                       tx.type === TransactionType.EXPORT ? 'Xuất kho' : 'Điều chuyển'}
                    </td>
                    <td className="px-6 py-4">{new Date(tx.date).toLocaleDateString('vi-VN')}</td>
                    <td className="px-6 py-4">{tx.user || tx.createdBy}</td>
                    <td className="px-6 py-4 text-right space-x-3">
                       <button className="text-indigo-600 hover:text-indigo-800" title="In phiếu">
                         <i className="fas fa-print"></i>
                       </button>
                       <button className="text-red-600 hover:text-red-800" title="Xuất PDF">
                         <i className="fas fa-file-pdf"></i>
                       </button>
                       <button className="text-green-600 hover:text-green-800" title="Xuất Excel">
                         <i className="fas fa-file-excel"></i>
                       </button>
                    </td>
                 </tr>
               ))}
               {state.transactions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-gray-400 italic">Chưa có dữ liệu giao dịch để hiển thị</td>
                  </tr>
               )}
             </tbody>
           </table>
        </div>
      </div>
    </div>
  );
};

const ReportLink: React.FC<{ icon: string, title: string, desc: string }> = ({ icon, title, desc }) => (
  <button className="flex items-start p-6 bg-white border rounded-xl hover:border-indigo-600 hover:shadow-md transition-all text-left group">
    <div className="w-12 h-12 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 text-xl mr-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
      <i className={`fas ${icon}`}></i>
    </div>
    <div>
      <h4 className="font-bold text-gray-900 mb-1">{title}</h4>
      <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
    </div>
  </button>
);

export default Reports;
