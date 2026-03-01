
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useAppStore } from '../store';
import { AssetStatus } from '../types';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const Dashboard: React.FC<{ store: ReturnType<typeof useAppStore> }> = ({ store }) => {
  const { state } = store;

  const stats = useMemo(() => {
    const totalAssets = state.assets.length;
    const inUseAssets = state.assets.filter(a => a.status === AssetStatus.IN_USE).length;
    // Corrected comparison with AssetStatus enum member
    const repairAssets = state.assets.filter(a => a.status === AssetStatus.UNDER_REPAIR).length;
    const pendingTickets = state.maintenance.filter(t => t.status !== 'COMPLETED').length;
    
    const lowStockMaterials = state.materials.filter(m => {
      const totalInStock = state.inventory
        .filter(i => i.materialId === m.id)
        .reduce((sum, item) => sum + item.quantity, 0);
      return totalInStock < m.minStock;
    });

    return { totalAssets, inUseAssets, repairAssets, pendingTickets, lowStock: lowStockMaterials.length };
  }, [state]);

  const assetTypeData = useMemo(() => {
    const types: Record<string, number> = {};
    state.assets.forEach(a => {
      types[a.type] = (types[a.type] || 0) + 1;
    });
    return Object.entries(types).map(([name, value]) => ({ name, value }));
  }, [state.assets]);

  const maintenanceCostData = useMemo(() => {
    // Last 6 months simplified for mock
    return [
      { month: 'T8', cost: 1200000 },
      { month: 'T9', cost: 3500000 },
      { month: 'T10', cost: 800000 },
      { month: 'T11', cost: 2400000 },
      { month: 'T12', cost: 1800000 },
      { month: 'T1', cost: 3100000 },
    ];
  }, []);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold">Tổng quan hệ thống</h1>
          <p className="text-gray-500">Xin chào, {state.currentUser?.fullName}</p>
        </div>
        <div className="flex space-x-3">
          <button className="bg-white border px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 shadow-sm">
            <i className="fas fa-download mr-2"></i> Xuất báo cáo
          </button>
          <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm">
            <i className="fas fa-plus mr-2"></i> Thêm thiết bị
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard icon="fa-laptop" color="bg-blue-500" label="Tổng thiết bị" value={stats.totalAssets} subLabel={`${stats.inUseAssets} đang sử dụng`} />
        <StatCard icon="fa-tools" color="bg-amber-500" label="Đang sửa chữa" value={stats.repairAssets} subLabel={`${stats.pendingTickets} phiếu bảo trì`} />
        <StatCard icon="fa-boxes-stacked" color="bg-red-500" label="Cảnh báo tồn" value={stats.lowStock} subLabel="Dưới mức tối thiểu" />
        <StatCard icon="fa-wallet" color="bg-green-500" label="Chi phí bảo trì" value="12.8M" subLabel="Tháng hiện tại" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Cost Chart */}
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <h3 className="text-lg font-semibold mb-6">Chi phí bảo trì (6 tháng)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={maintenanceCostData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip 
                  formatter={(value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)}
                />
                <Bar dataKey="cost" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Asset Distribution */}
        <div className="bg-white p-6 rounded-xl border shadow-sm">
          <h3 className="text-lg font-semibold mb-6">Cơ cấu thiết bị</h3>
          <div className="h-[300px] flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={assetTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {assetTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-1/3 space-y-2">
              {assetTypeData.map((item, idx) => (
                <div key={item.name} className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                  <span className="text-sm font-medium">{item.name}</span>
                  <span className="text-xs text-gray-500">({item.value})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mt-8 bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-6 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold">Hoạt động gần đây</h3>
          <button className="text-indigo-600 text-sm font-medium">Xem tất cả</button>
        </div>
        <div className="divide-y">
          {state.logs.slice(0, 5).map((log) => (
            <div key={log.id} className="p-4 flex items-start space-x-4">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                <i className="fas fa-history text-xs"></i>
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-semibold">{log.action}</span>: {log.details}
                </p>
                <p className="text-xs text-gray-400 mt-1">{new Date(log.timestamp).toLocaleString('vi-VN')}</p>
              </div>
            </div>
          ))}
          {state.logs.length === 0 && (
            <div className="p-8 text-center text-gray-500 italic">Chưa có hoạt động nào được ghi lại.</div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ icon: string, color: string, label: string, value: string | number, subLabel: string }> = ({ icon, color, label, value, subLabel }) => (
  <div className="bg-white p-6 rounded-xl border shadow-sm flex items-center space-x-4">
    <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center text-white text-xl shadow-lg shadow-gray-200`}>
      <i className={`fas ${icon}`}></i>
    </div>
    <div>
      <p className="text-sm text-gray-500 font-medium">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-gray-400 mt-1">{subLabel}</p>
    </div>
  </div>
);

export default Dashboard;
