
import React, { useState } from 'react';
import { useAppStore } from '../store';
import { Equipment, AssetStatus, TransactionType } from '../types';

const Assets: React.FC<{ store: ReturnType<typeof useAppStore> }> = ({ store }) => {
  const { state, setState, addLog, performTransaction } = store;
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<'create' | 'component' | 'assign' | null>(null);

  const selectedAsset = state.assets.find(a => a.id === selectedAssetId);

  const getStatusBadge = (status: AssetStatus) => {
    switch (status) {
      case AssetStatus.IN_USE: return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">Đang sử dụng</span>;
      case AssetStatus.AVAILABLE: return <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">Sẵn sàng</span>;
      case AssetStatus.UNDER_REPAIR: return <span className="px-2 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-semibold">Đang sửa</span>;
      case AssetStatus.RETIRED: return <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-semibold">Hết hạn</span>;
      default: return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">Thất lạc</span>;
    }
  };

  const handleInstallComponent = (materialId: string, warehouseId: string) => {
    if (!selectedAssetId) return;

    // 1. Transaction: OUT of Warehouse
    performTransaction({
      type: TransactionType.OUT,
      productId: materialId,
      materialId: materialId,
      fromWarehouseId: warehouseId,
      quantity: 1,
      note: `Lắp vào thiết bị: ${selectedAsset?.code}`,
      user: state.currentUser?.fullName || 'System'
    } as any);

    // 2. Add to Asset
    setState(prev => ({
      ...prev,
      assets: prev.assets.map(a => a.id === selectedAssetId ? {
        ...a,
        installedComponents: [
          ...(a.installedComponents || []),
          { materialId, installedAt: new Date().toISOString() }
        ]
      } : a)
    }));
    
    addLog('Install Component', `Material ${materialId} installed in Asset ${selectedAssetId}`);
    setShowModal(null);
  };

  const handleRemoveComponent = (idx: number, warehouseId: string) => {
    if (!selectedAsset) return;
    const component = (selectedAsset.installedComponents || [])[idx];
    if (!component) return;

    // 1. Transaction: IN to Warehouse
    performTransaction({
      type: TransactionType.IN,
      productId: component.materialId,
      materialId: component.materialId,
      toWarehouseId: warehouseId,
      quantity: 1,
      note: `Gỡ từ thiết bị: ${selectedAsset.code}`,
      user: state.currentUser?.fullName || 'System'
    } as any);

    // 2. Remove from Asset
    setState(prev => ({
      ...prev,
      assets: prev.assets.map(a => a.id === selectedAssetId ? {
        ...a,
        installedComponents: (a.installedComponents || []).filter((_, i) => i !== idx)
      } : a)
    }));

    addLog('Remove Component', `Material ${component.materialId} removed from Asset ${selectedAssetId}`);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Danh sách thiết bị IT</h1>
        <button 
          onClick={() => setShowModal('create')}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm"
        >
          <i className="fas fa-plus mr-2"></i> Thêm mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Assets Table */}
        <div className="lg:col-span-2 bg-white rounded-xl border shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-xs uppercase font-semibold text-gray-600">
              <tr>
                <th className="px-4 py-4">Mã / Tên</th>
                <th className="px-4 py-4">Serial</th>
                <th className="px-4 py-4">Trạng thái</th>
                <th className="px-4 py-4">Người dùng</th>
                <th className="px-4 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {state.assets.map(asset => (
                <tr 
                  key={asset.id} 
                  className={`hover:bg-indigo-50 cursor-pointer transition-colors ${selectedAssetId === asset.id ? 'bg-indigo-50' : ''}`}
                  onClick={() => setSelectedAssetId(asset.id)}
                >
                  <td className="px-4 py-4">
                    <div className="font-semibold text-gray-900">{asset.name}</div>
                    <div className="text-xs text-gray-500">{asset.code} - {asset.model}</div>
                  </td>
                  <td className="px-4 py-4 font-mono text-xs">{asset.serial}</td>
                  <td className="px-4 py-4">{getStatusBadge(asset.status)}</td>
                  <td className="px-4 py-4">
                    {asset.userId ? (
                      <div>
                        <div className="font-medium text-gray-700">{state.users.find(u => u.id === asset.userId)?.fullName}</div>
                        <div className="text-xs text-gray-500">{asset.department}</div>
                      </div>
                    ) : (
                      <span className="text-gray-400 italic">Chưa cấp phát</span>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <button className="text-gray-400 hover:text-indigo-600 p-1">
                      <i className="fas fa-ellipsis-v"></i>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Details & Components Sidebar */}
        <div className="bg-white rounded-xl border shadow-sm p-6">
          {selectedAsset ? (
            <div>
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-lg font-bold">Chi tiết thiết bị</h3>
                <div className="flex space-x-2">
                  <button className="text-gray-400 hover:text-indigo-600" title="Chỉnh sửa">
                    <i className="fas fa-edit"></i>
                  </button>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Mã thiết bị</span>
                  <span className="font-medium">{selectedAsset.code}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Loại</span>
                  <span className="font-medium">{selectedAsset.type}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Model</span>
                  <span className="font-medium">{selectedAsset.model}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Serial</span>
                  <span className="font-mono font-medium">{selectedAsset.serial}</span>
                </div>
              </div>

              <div className="pt-6 border-t">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-gray-500">Linh kiện gắn trong</h4>
                  <button 
                    onClick={() => setShowModal('component')}
                    className="text-indigo-600 text-xs font-bold hover:underline"
                  >
                    <i className="fas fa-plus mr-1"></i> Gắn linh kiện
                  </button>
                </div>
                
                <div className="space-y-3">
                  {(selectedAsset.installedComponents || []).map((comp, idx) => {
                    const material = state.materials.find(m => m.id === comp.materialId);
                    return (
                      <div key={idx} className="group bg-gray-50 p-3 rounded-lg border border-transparent hover:border-indigo-200 transition-colors relative">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm font-semibold">{material?.name}</p>
                            <p className="text-xs text-gray-400">Ngày lắp: {new Date(comp.installedAt).toLocaleDateString('vi-VN')}</p>
                          </div>
                          <button 
                            onClick={() => handleRemoveComponent(idx, state.warehouses[0].id)}
                            className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Tháo về kho"
                          >
                            <i className="fas fa-sign-out-alt"></i>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {(!selectedAsset.installedComponents || selectedAsset.installedComponents.length === 0) && (
                    <div className="text-center py-6 border-2 border-dashed rounded-lg text-gray-400 text-xs italic">
                      Chưa có linh kiện được gắn.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-6 border-t mt-6">
                 <button 
                  onClick={() => setShowModal('assign')}
                  className="w-full bg-indigo-50 text-indigo-600 font-semibold py-2 rounded-lg hover:bg-indigo-100 transition-colors text-sm"
                >
                  {selectedAsset.userId ? 'Điều chuyển người dùng' : 'Cấp phát thiết bị'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-20">
              <i className="fas fa-mouse-pointer text-4xl mb-4 opacity-20"></i>
              <p className="text-sm">Chọn một thiết bị để xem chi tiết</p>
            </div>
          )}
        </div>
      </div>

      {/* Attach Component Modal */}
      {showModal === 'component' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl">
             <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Gắn linh kiện cho {selectedAsset?.code}</h3>
              <button onClick={() => setShowModal(null)} className="text-gray-400 hover:text-gray-600">
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            <div className="space-y-4">
              <p className="text-sm text-gray-500">Chọn linh kiện từ kho để lắp vào thiết bị này.</p>
              <div className="max-h-60 overflow-y-auto border rounded-lg divide-y">
                {state.materials.filter(m => m.isComponent).map(m => {
                  const qty = state.inventory
                    .filter(i => i.materialId === m.id)
                    .reduce((sum, item) => sum + item.quantity, 0);
                  
                  return (
                    <div key={m.id} className="p-3 flex justify-between items-center hover:bg-gray-50">
                      <div>
                        <p className="text-sm font-medium">{m.name}</p>
                        <p className="text-xs text-gray-400">Tồn kho: {qty} {m.unit}</p>
                      </div>
                      <button 
                        disabled={qty === 0}
                        onClick={() => handleInstallComponent(m.id, state.inventory.find(i => i.materialId === m.id)?.warehouseId || state.warehouses[0].id)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold ${qty > 0 ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                      >
                        Lắp
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assets;
