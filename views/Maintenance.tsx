
import React, { useState } from 'react';
import { useAppStore } from '../store';
import { MaintenanceRecord, AssetStatus } from '../types';

const Maintenance: React.FC<{ store: ReturnType<typeof useAppStore> }> = ({ store }) => {
  const { state, setState, addLog } = store;
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<MaintenanceRecord | null>(null);
  const [updateForm, setUpdateForm] = useState({ status: '', note: '', cost: 0 });

  // Fixed: Update form initialization to use valid properties and statuses
  const [form, setForm] = useState<Partial<MaintenanceRecord>>({
    assetId: '',
    title: '',
    description: '',
    status: 'PENDING',
    priority: 'MEDIUM',
    cost: 0,
    replacedMaterials: []
  });

  const openUpdateModal = (ticket: MaintenanceRecord) => {
    setSelectedTicket(ticket);
    setUpdateForm({
      status: ticket.status,
      note: '',
      cost: ticket.cost || 0
    });
    setShowUpdateModal(true);
  };

  const openHistoryModal = (ticket: MaintenanceRecord) => {
    setSelectedTicket(ticket);
    setShowHistoryModal(true);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;

    const historyEntry = {
      timestamp: new Date().toISOString(),
      user: state.currentUser?.fullName || 'System',
      action: 'Cập nhật phiếu',
      details: `Cập nhật trạng thái thành ${updateForm.status === 'COMPLETED' ? 'Hoàn tất' : updateForm.status === 'IN_PROGRESS' ? 'Đang sửa' : 'Chờ xử lý'}. Ghi chú: ${updateForm.note}`
    };

    const updatedTicket = {
      ...selectedTicket,
      status: updateForm.status as any,
      cost: updateForm.cost,
      history: [historyEntry, ...(selectedTicket.history || [])]
    };

    setState(prev => ({
      ...prev,
      maintenance: prev.maintenance.map(t => t.id === selectedTicket.id ? updatedTicket : t)
    }));

    if (updateForm.status === 'COMPLETED') {
      setState(prev => ({
        ...prev,
        assets: prev.assets.map(a => a.id === selectedTicket.assetId ? { ...a, status: AssetStatus.IN_USE } : a)
      }));
    } else {
      setState(prev => ({
        ...prev,
        assets: prev.assets.map(a => a.id === selectedTicket.assetId ? { ...a, status: AssetStatus.MAINTENANCE } : a)
      }));
    }

    addLog('Update Maintenance Ticket', `Updated ticket ${selectedTicket.id} to status ${updateForm.status}`);
    setShowUpdateModal(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTicket: MaintenanceRecord = {
      ...form,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      equipmentId: form.assetId || '',
      type: 'repair',
      reportedDate: new Date().toISOString().split('T')[0],
      reporter: state.currentUser?.fullName || 'System',
      errorDescription: form.description || '',
      repairUnit: 'Nội bộ',
      parts: [],
      note: '',
      replacedMaterials: form.replacedMaterials || [],
      history: [{
        timestamp: new Date().toISOString(),
        user: state.currentUser?.fullName || 'System',
        action: 'Tạo phiếu',
        details: `Tạo phiếu bảo trì mới với trạng thái ${form.status === 'COMPLETED' ? 'Hoàn tất' : form.status === 'IN_PROGRESS' ? 'Đang sửa' : 'Chờ xử lý'}`
      }]
    } as MaintenanceRecord;

    setState(prev => ({
      ...prev,
      maintenance: [newTicket, ...prev.maintenance]
    }));
    
    // Auto update asset status to repair if not completed
    if (form.status !== 'COMPLETED') {
       setState(prev => ({
        ...prev,
        assets: prev.assets.map(a => a.id === form.assetId ? { ...a, status: AssetStatus.MAINTENANCE } : a)
      }));
    }

    addLog('Create Maintenance Ticket', `Ticket for asset ${form.assetId}: ${form.title}`);
    setShowModal(false);
  };

  const getPriorityColor = (p: string) => {
    switch (p) {
      case 'HIGH': return 'text-red-600 bg-red-100';
      case 'MEDIUM': return 'text-amber-600 bg-amber-100';
      default: return 'text-blue-600 bg-blue-100';
    }
  };

  const getStatusIcon = (s: string) => {
    switch (s) {
      case 'COMPLETED': return <i className="fas fa-check-circle text-green-500"></i>;
      case 'IN_PROGRESS': return <i className="fas fa-spinner fa-spin text-blue-500"></i>;
      case 'CANCELLED': return <i className="fas fa-times-circle text-gray-400"></i>;
      default: return <i className="fas fa-clock text-amber-500"></i>;
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Quản lý Bảo trì - Sửa chữa</h1>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm"
        >
          <i className="fas fa-plus mr-2"></i> Tạo phiếu mới
        </button>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-600 border-b">
              <tr>
                <th className="px-6 py-4">Mã phiếu</th>
                <th className="px-6 py-4">Thiết bị</th>
                <th className="px-6 py-4">Nội dung</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4">Ngày tạo</th>
                <th className="px-6 py-4 text-center">Lịch sử</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {state.maintenance.map(ticket => {
                const asset = state.assets.find(a => a.id === ticket.assetId || a.id === ticket.equipmentId);
                return (
                  <tr key={ticket.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs font-bold text-gray-500">{ticket.id}</span>
                      <div className={`mt-1 inline-block px-2 py-0.5 rounded text-[10px] font-black tracking-tighter ${getPriorityColor(ticket.priority || 'MEDIUM')}`}>
                        {ticket.priority}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{asset?.name || 'Không xác định'}</div>
                      <div className="text-xs text-gray-500 font-mono">{asset?.sku} - {asset?.serial}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{ticket.title}</div>
                      <div className="text-xs text-gray-500 line-clamp-1 max-w-xs">{ticket.description || ticket.errorDescription}</div>
                      <div className="text-xs font-bold text-indigo-600 mt-1">
                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(ticket.cost)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(ticket.status)}
                        <span className="text-xs font-medium">
                          {ticket.status === 'COMPLETED' ? 'Hoàn tất' : ticket.status === 'IN_PROGRESS' ? 'Đang sửa' : 'Chờ xử lý'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500">
                      {new Date(ticket.createdAt!).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button 
                        onClick={() => openHistoryModal(ticket)}
                        className="text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center"
                      >
                        <i className="fas fa-history mr-1.5"></i> Xem lịch sử
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button className="text-gray-400 hover:text-indigo-600 p-2 rounded-lg hover:bg-indigo-50 transition-colors" title="Chi tiết">
                        <i className="fas fa-eye"></i>
                      </button>
                      {ticket.status !== 'COMPLETED' && (
                        <button 
                          onClick={() => openUpdateModal(ticket)}
                          className="text-gray-400 hover:text-amber-600 p-2 rounded-lg hover:bg-amber-50 transition-colors" title="Cập nhật"
                        >
                          <i className="fas fa-edit"></i>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {state.maintenance.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400 italic bg-gray-50">
                    <i className="fas fa-tools text-3xl mb-3 opacity-20 block"></i>
                    Chưa có phiếu bảo trì nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showHistoryModal && selectedTicket && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Lịch sử thay đổi: {selectedTicket.id}</h3>
              <button onClick={() => setShowHistoryModal(false)} className="text-gray-400 hover:text-gray-600">
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            <div className="space-y-4">
              {selectedTicket.history && selectedTicket.history.length > 0 ? (
                <div className="relative border-l-2 border-indigo-100 ml-3 space-y-6">
                  {selectedTicket.history.map((h, idx) => (
                    <div key={idx} className="relative pl-6">
                      <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-indigo-500 border-4 border-white"></div>
                      <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-sm text-gray-900">{h.action}</span>
                          <span className="text-xs text-gray-500">{new Date(h.timestamp).toLocaleString('vi-VN')}</span>
                        </div>
                        <p className="text-sm text-gray-600 mb-2">{h.details}</p>
                        <div className="flex items-center text-xs text-gray-500 font-medium">
                          <i className="fas fa-user mr-1"></i> {h.user}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-gray-400 italic">
                  Chưa có lịch sử thay đổi nào.
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button 
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {showUpdateModal && selectedTicket && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Cập nhật phiếu: {selectedTicket.id}</h3>
              <button onClick={() => setShowUpdateModal(false)} className="text-gray-400 hover:text-gray-600">
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                <select 
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={updateForm.status}
                  onChange={e => setUpdateForm({...updateForm, status: e.target.value})}
                  required
                >
                  <option value="PENDING">Chờ xử lý</option>
                  <option value="IN_PROGRESS">Đang sửa</option>
                  <option value="COMPLETED">Hoàn tất</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Chi phí (VNĐ)</label>
                <input 
                  type="number"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={updateForm.cost}
                  onChange={e => setUpdateForm({...updateForm, cost: parseInt(e.target.value) || 0})}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú cập nhật</label>
                <textarea 
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none h-24"
                  value={updateForm.note}
                  onChange={e => setUpdateForm({...updateForm, note: e.target.value})}
                  placeholder="Nhập nội dung đã thực hiện..."
                  required
                />
              </div>
              <div className="flex space-x-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowUpdateModal(false)}
                  className="flex-1 px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                >
                  Cập nhật
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showModal && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Tạo phiếu bảo trì mới</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Thiết bị</label>
                <select 
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={form.assetId}
                  onChange={e => setForm({...form, assetId: e.target.value})}
                  required
                >
                  <option value="">Chọn thiết bị...</option>
                  {state.assets.map(a => (
                    <option key={a.id} value={a.id}>{a.sku} - {a.name} ({a.serial})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                <input 
                  type="text"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={form.title}
                  onChange={e => setForm({...form, title: e.target.value})}
                  placeholder="Vd: Sửa màn hình, Nâng cấp ổ cứng..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                  <select 
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={form.status}
                    onChange={e => setForm({...form, status: e.target.value as any})}
                  >
                    <option value="PENDING">Chờ xử lý</option>
                    <option value="IN_PROGRESS">Đang sửa</option>
                    <option value="COMPLETED">Hoàn tất</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ưu tiên</label>
                  <select 
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={form.priority}
                    onChange={e => setForm({...form, priority: e.target.value as any})}
                  >
                    <option value="LOW">Thấp</option>
                    <option value="MEDIUM">Trung bình</option>
                    <option value="HIGH">Cao</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả chi tiết</label>
                <textarea 
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none h-24"
                  value={form.description}
                  onChange={e => setForm({...form, description: e.target.value})}
                  placeholder="Chi tiết lỗi và phương án xử lý..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Dự chi (VNĐ)</label>
                <input 
                  type="number"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={form.cost}
                  onChange={e => setForm({...form, cost: parseInt(e.target.value) || 0})}
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                >
                  Lưu phiếu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Maintenance;
