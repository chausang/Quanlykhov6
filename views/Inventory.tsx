
import React, { useState } from 'react';
import { useAppStore } from '../store';
import { Product, Warehouse, Transaction, TransactionType } from '../types';

interface InventoryProps {
  store: ReturnType<typeof useAppStore>;
  tab?: 'warehouses' | 'materials' | 'transactions';
}

const Inventory: React.FC<InventoryProps> = ({ store, tab = 'warehouses' }) => {
  const { state, performTransaction } = store;
  const [activeTab, setActiveTab] = useState(tab);
  const [showModal, setShowModal] = useState<string | null>(null);

  // Form states for simple transaction - use TransactionType enum
  const [txForm, setTxForm] = useState({
    type: TransactionType.IN,
    materialId: '',
    fromWarehouseId: '',
    toWarehouseId: '',
    quantity: 1,
    note: ''
  });

  const handleTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txForm.materialId || txForm.quantity <= 0) return;
    
    // Fixed: Use correct properties defined in updated Transaction type
    performTransaction({
      type: txForm.type,
      productId: txForm.materialId,
      materialId: txForm.materialId,
      fromWarehouseId: txForm.type === TransactionType.IN ? undefined : txForm.fromWarehouseId,
      toWarehouseId: txForm.type === TransactionType.OUT ? undefined : txForm.toWarehouseId,
      quantity: txForm.quantity,
      note: txForm.note,
      user: state.currentUser?.fullName || 'System'
    } as any);
    setShowModal(null);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Kho & Vật tư</h1>
        <div className="flex space-x-2">
          <button 
            onClick={() => { setShowModal('transaction'); setTxForm(prev => ({ ...prev, type: TransactionType.IN })) }}
            className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 shadow-sm"
          >
            <i className="fas fa-plus-circle mr-2"></i> Nhập kho
          </button>
          <button 
            onClick={() => { setShowModal('transaction'); setTxForm(prev => ({ ...prev, type: TransactionType.OUT })) }}
            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 shadow-sm"
          >
            <i className="fas fa-minus-circle mr-2"></i> Xuất kho
          </button>
          <button 
            onClick={() => { setShowModal('transaction'); setTxForm(prev => ({ ...prev, type: TransactionType.TRANSFER })) }}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm"
          >
            <i className="fas fa-exchange-alt mr-2"></i> Chuyển kho
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 border-b mb-6">
        <button 
          onClick={() => setActiveTab('warehouses')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'warehouses' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Danh sách kho & Tồn kho
        </button>
        <button 
          onClick={() => setActiveTab('materials')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'materials' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Danh mục vật tư
        </button>
        <button 
          onClick={() => setActiveTab('transactions')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'transactions' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Lịch sử giao dịch
        </button>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        {activeTab === 'warehouses' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-600">
                <tr>
                  <th className="px-6 py-4">Vật tư</th>
                  {state.warehouses.map(wh => <th key={wh.id} className="px-6 py-4">{wh.name}</th>)}
                  <th className="px-6 py-4">Tổng cộng</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm">
                {state.materials.map(m => {
                  let total = 0;
                  return (
                    <tr key={m.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{m.name}</div>
                        <div className="text-xs text-gray-500">{m.sku}</div>
                      </td>
                      {state.warehouses.map(wh => {
                        const qty = state.inventory.find(i => i.warehouseId === wh.id && i.materialId === m.id)?.quantity || 0;
                        total += qty;
                        return <td key={wh.id} className="px-6 py-4 font-mono">{qty}</td>;
                      })}
                      <td className="px-6 py-4 font-bold text-indigo-600 font-mono">{total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-600">
                <tr>
                  <th className="px-6 py-4">Mã</th>
                  <th className="px-6 py-4">Tên vật tư</th>
                  <th className="px-6 py-4">Nhóm</th>
                  <th className="px-6 py-4">ĐVT</th>
                  <th className="px-6 py-4">Loại</th>
                  <th className="px-6 py-4">Mức tồn tối thiểu</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm">
                {state.materials.map(m => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono">{m.sku}</td>
                    <td className="px-6 py-4 font-medium">{m.name}</td>
                    <td className="px-6 py-4 text-gray-500">
                      {state.categories.find(c => c.id === m.categoryId)?.name}
                    </td>
                    <td className="px-6 py-4">{m.unit}</td>
                    <td className="px-6 py-4">
                      {m.isComponent ? (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">Linh kiện</span>
                      ) : (
                        <span className="px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">Tiêu hao</span>
                      )}
                    </td>
                    <td className="px-6 py-4">{m.minThreshold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-600">
                <tr>
                  <th className="px-6 py-4">Thời gian</th>
                  <th className="px-6 py-4">Loại</th>
                  <th className="px-6 py-4">Vật tư</th>
                  <th className="px-6 py-4">Từ</th>
                  <th className="px-6 py-4">Đến</th>
                  <th className="px-6 py-4">Số lượng</th>
                  <th className="px-6 py-4">Ghi chú</th>
                  <th className="px-6 py-4">Người thực hiện</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm">
                {state.transactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">{new Date(tx.date).toLocaleString('vi-VN')}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        tx.type === TransactionType.IN ? 'bg-green-100 text-green-800' : 
                        tx.type === TransactionType.OUT ? 'bg-red-100 text-red-800' : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {tx.type === TransactionType.IN ? 'Nhập' : tx.type === TransactionType.OUT ? 'Xuất' : 'Chuyển'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {state.materials.find(m => m.id === (tx.productId || tx.materialId))?.name}
                    </td>
                    <td className="px-6 py-4">{state.warehouses.find(w => w.id === tx.fromWarehouseId)?.name || '-'}</td>
                    <td className="px-6 py-4">{state.warehouses.find(w => w.id === tx.toWarehouseId)?.name || '-'}</td>
                    <td className="px-6 py-4 font-mono">{tx.quantity}</td>
                    <td className="px-6 py-4 text-gray-500">{tx.note}</td>
                    <td className="px-6 py-4">{tx.user || tx.createdBy}</td>
                  </tr>
                ))}
                {state.transactions.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-gray-500 italic">Chưa có giao dịch nào được ghi lại.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Modal */}
      {showModal === 'transaction' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">
                {txForm.type === TransactionType.IN ? 'Nhập kho' : txForm.type === TransactionType.OUT ? 'Xuất kho' : 'Chuyển kho'}
              </h3>
              <button onClick={() => setShowModal(null)} className="text-gray-400 hover:text-gray-600">
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <form onSubmit={handleTransaction} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vật tư</label>
                <select 
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={txForm.materialId}
                  onChange={e => setTxForm({...txForm, materialId: e.target.value})}
                  required
                >
                  <option value="">Chọn vật tư...</option>
                  {state.materials.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({m.sku})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {(txForm.type === TransactionType.OUT || txForm.type === TransactionType.TRANSFER) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Từ kho</label>
                    <select 
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={txForm.fromWarehouseId}
                      onChange={e => setTxForm({...txForm, fromWarehouseId: e.target.value})}
                      required
                    >
                      <option value="">Chọn kho...</option>
                      {state.warehouses.map(wh => (
                        <option key={wh.id} value={wh.id}>{wh.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                {(txForm.type === TransactionType.IN || txForm.type === TransactionType.TRANSFER) && (
                  <div className={txForm.type === TransactionType.TRANSFER ? '' : 'col-span-2'}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Đến kho</label>
                    <select 
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={txForm.toWarehouseId}
                      onChange={e => setTxForm({...txForm, toWarehouseId: e.target.value})}
                      required
                    >
                      <option value="">Chọn kho...</option>
                      {state.warehouses.map(wh => (
                        <option key={wh.id} value={wh.id}>{wh.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng</label>
                  <input 
                    type="number"
                    min="1"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    value={txForm.quantity}
                    onChange={e => setTxForm({...txForm, quantity: parseInt(e.target.value) || 0})}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">&nbsp;</label>
                  <span className="block py-2 text-sm text-gray-500">
                    {state.materials.find(m => m.id === txForm.materialId)?.unit || 'Đơn vị'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
                <textarea 
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none h-20"
                  value={txForm.note}
                  onChange={e => setTxForm({...txForm, note: e.target.value})}
                  placeholder="Lý do nhập/xuất/chuyển..."
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button 
                  type="button"
                  onClick={() => setShowModal(null)}
                  className="flex-1 px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                >
                  Xác nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
