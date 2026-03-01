
import React, { useState, useEffect } from 'react';
import { 
  Package, 
  AlertTriangle, 
  Wrench,
  Clock,
  User,
  Sparkles
} from 'lucide-react';
import { DashboardStats, Product, Transaction, Category, MaintenanceRecord } from '../types';
import { getInventoryInsights } from '../services/geminiService';

interface DashboardProps {
  stats: DashboardStats;
  products: Product[];
  transactions: Transaction[];
  categories: Category[];
  maintenanceRecords: MaintenanceRecord[];
}

const Dashboard: React.FC<DashboardProps> = ({ stats, products, transactions, categories, maintenanceRecords }) => {
  const [aiInsight, setAiInsight] = useState<string>("Đang phân tích dữ liệu...");

  useEffect(() => {
    const fetchInsight = async () => {
      const insight = await getInventoryInsights(products, transactions);
      setAiInsight(insight);
    };
    fetchInsight();
  }, [products, transactions]);

  const upcomingMaintenance = (products.filter(p => (p as any).nextMaintenance) as any[]).filter(p => {
      const nextDate = new Date(p.nextMaintenance);
      const today = new Date();
      const diffTime = nextDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays >= -7 && diffDays <= 30;
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard title="Tổng hàng hóa" value={stats.totalProducts.toLocaleString()} trend={`+${stats.changeTrends.products}%`} trendPositive={true} icon={<Package className="text-blue-600" size={24} />} iconBg="bg-blue-50" />
        <StatCard title="Cảnh báo tồn kho" value={stats.lowStockCount.toString()} trend="Hàng sắp hết" trendPositive={false} icon={<AlertTriangle className="text-amber-600" size={24} />} iconBg="bg-amber-50" />
        <StatCard title="Sửa chữa chờ xử lý" value={maintenanceRecords.filter(r => r.status === 'waiting' || r.status === 'repairing').length.toString()} trend="Cần tiếp nhận" trendPositive={null} icon={<Wrench className="text-purple-600" size={24} />} iconBg="bg-purple-50" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden group">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <Sparkles size={24} className="text-amber-300" />
                <h3 className="font-bold text-lg">PHÂN TÍCH AI THÔNG MINH</h3>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                <p className="text-sm leading-relaxed text-indigo-50">{aiInsight}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 h-full">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center justify-between">
              Nhắc bảo trì thiết bị
              <Clock size={16} className="text-amber-500" />
            </h3>
            <div className="space-y-3">
              {upcomingMaintenance.length > 0 ? upcomingMaintenance.map((item, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-amber-500 shadow-sm">
                    <Wrench size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                    <div className="flex items-center justify-between mt-1">
                        <p className="text-[10px] text-amber-600 font-semibold">Hạn: {item.nextMaintenance}</p>
                        <p className="text-[9px] text-slate-400 flex items-center gap-1"><User size={10}/> {item.maintenanceInCharge || 'Chưa gán'}</p>
                    </div>
                  </div>
                </div>
              )) : (
                <p className="text-xs text-slate-400 text-center py-4 italic">Không có thiết bị sắp đến hạn</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: string;
  trend: string;
  trendPositive: boolean | null;
  icon: React.ReactNode;
  iconBg: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, trend, trendPositive, icon, iconBg }) => (
  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-start gap-4 hover:shadow-md transition-all">
    <div className={`p-3 rounded-xl ${iconBg} shrink-0`}>{icon}</div>
    <div className="flex-1 min-w-0">
      <p className="text-xs font-medium text-slate-400 mb-1">{title}</p>
      <h4 className="text-2xl font-bold text-slate-800 truncate">{value}</h4>
      <p className={`text-[10px] mt-2 font-semibold ${trendPositive === true ? 'text-emerald-500' : trendPositive === false ? 'text-rose-500' : 'text-slate-400'}`}>
        {trend}
      </p>
    </div>
  </div>
);

export default Dashboard;
