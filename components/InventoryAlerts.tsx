
import React, { useState, useMemo } from 'react';
import { Product, Equipment } from '../types';
import { 
  AlertTriangle, 
  RefreshCw, 
  Info, 
  AlertCircle,
  Calendar,
  Wrench
} from 'lucide-react';

interface InventoryAlertsProps {
  products: Product[];
}

type AlertType = 'all' | 'critical' | 'warning' | 'info';

interface AlertItem {
  id: string;
  type: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  time: string;
}

const InventoryAlerts: React.FC<InventoryAlertsProps> = ({ products }) => {
  const [activeFilter, setActiveFilter] = useState<AlertType>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Generate alerts dynamically from product data
  const alerts: AlertItem[] = useMemo(() => {
    const list: AlertItem[] = [];
    const today = new Date();

    products.forEach(p => {
      // Stock Alerts
      if (p.quantity <= 1 || p.quantity <= p.minThreshold / 2) {
        list.push({
          id: `crit-${p.id}`,
          type: 'critical',
          title: 'Tồn kho thấp',
          description: `Sản phẩm ${p.name} (${p.sku}) còn ${p.quantity} - dưới mức tối thiểu ${p.minThreshold}`,
          time: 'Vừa cập nhật'
        });
      } 
      else if (p.quantity <= p.minThreshold) {
        list.push({
          id: `warn-${p.id}`,
          type: 'warning',
          title: 'Sắp hết hàng',
          description: `Sản phẩm ${p.name} (${p.sku}) còn ${p.quantity} - nên nhập thêm hàng`,
          time: 'Vừa cập nhật'
        });
      }

      // Maintenance Alerts (for Equipments and Computers)
      const asset = p as any as Equipment;
      if (asset.nextMaintenance) {
        const nextDate = new Date(asset.nextMaintenance);
        const diffTime = nextDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays <= 0) {
          list.push({
            id: `maint-overdue-${p.id}`,
            type: 'critical',
            title: 'Quá hạn bảo trì',
            description: `Thiết bị ${p.name} (${p.sku}) đã quá hạn bảo trì từ ngày ${asset.nextMaintenance}`,
            time: 'Cần xử lý ngay'
          });
        } else if (diffDays <= 7) {
          list.push({
            id: `maint-due-${p.id}`,
            type: 'warning',
            title: 'Sắp đến hạn bảo trì',
            description: `Thiết bị ${p.name} (${p.sku}) có lịch bảo trì vào ngày ${asset.nextMaintenance} (còn ${diffDays} ngày)`,
            time: 'Sắp đến hạn'
          });
        }
      }
    });

    return list;
  }, [products]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    // Simulate a brief refresh delay for visual feedback
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const filteredAlerts = useMemo(() => {
    if (activeFilter === 'all') return alerts;
    return alerts.filter(a => a.type === activeFilter);
  }, [alerts, activeFilter]);

  const counts = {
    all: alerts.length,
    critical: alerts.filter(a => a.type === 'critical').length,
    warning: alerts.filter(a => a.type === 'warning').length,
    info: alerts.filter(a => a.type === 'info').length
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">Cảnh báo hệ thống</h2>
        <button 
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-100 transition-all active:scale-95 disabled:opacity-70"
        >
          <RefreshCw size={16} className={`${isRefreshing ? 'animate-spin' : ''}`} /> 
          {isRefreshing ? 'Đang làm mới...' : 'Làm mới'}
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <FilterButton 
          label={`Tất cả (${counts.all})`} 
          active={activeFilter === 'all'} 
          onClick={() => setActiveFilter('all')} 
        />
        <FilterButton 
          label={`Nghiêm trọng (${counts.critical})`} 
          active={activeFilter === 'critical'} 
          onClick={() => setActiveFilter('critical')} 
        />
        <FilterButton 
          label={`Cảnh báo (${counts.warning})`} 
          active={activeFilter === 'warning'} 
          onClick={() => setActiveFilter('warning')} 
        />
        <FilterButton 
          label={`Thông tin (${counts.info})`} 
          active={activeFilter === 'info'} 
          onClick={() => setActiveFilter('info')} 
        />
      </div>

      {/* Alert List */}
      <div className={`space-y-3 overflow-y-auto max-h-[70vh] pr-2 custom-scrollbar transition-opacity duration-300 ${isRefreshing ? 'opacity-40' : 'opacity-100'}`}>
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert) => (
            <AlertCard key={alert.id} alert={alert} />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400">
            <Info size={48} className="opacity-20 mb-4" />
            <p className="text-sm font-medium">Không có cảnh báo nào hiện tại</p>
          </div>
        )}
      </div>
    </div>
  );
};

interface FilterButtonProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

const FilterButton: React.FC<FilterButtonProps> = ({ label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
      active 
        ? 'bg-indigo-50 text-indigo-600 shadow-sm border border-indigo-100' 
        : 'text-slate-500 hover:bg-slate-50 border border-transparent'
    }`}
  >
    {label}
  </button>
);

const AlertCard: React.FC<{ alert: AlertItem }> = ({ alert }) => {
  const styles = {
    critical: {
      border: 'border-l-4 border-l-rose-500',
      bg: 'bg-rose-50/30',
      iconBg: 'bg-rose-100',
      iconColor: 'text-rose-500',
      icon: <AlertCircle size={18} />
    },
    warning: {
      border: 'border-l-4 border-l-orange-500',
      bg: 'bg-orange-50/30',
      iconBg: 'bg-orange-100',
      iconColor: 'text-orange-500',
      icon: <AlertTriangle size={18} />
    },
    info: {
      border: 'border-l-4 border-l-blue-500',
      bg: 'bg-blue-50/30',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-500',
      icon: <Info size={18} />
    }
  };

  const currentStyle = styles[alert.type];

  return (
    <div className={`p-5 rounded-2xl border border-slate-200 transition-all hover:shadow-md flex items-center gap-5 animate-in fade-in slide-in-from-right-4 duration-300 ${currentStyle.bg} ${currentStyle.border}`}>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${currentStyle.iconBg} ${currentStyle.iconColor}`}>
        {currentStyle.icon}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-bold text-slate-800 mb-1">{alert.title}</h4>
        <p className="text-xs text-slate-500 leading-relaxed truncate md:whitespace-normal">
          {alert.description}
        </p>
        <span className="text-[10px] text-slate-400 mt-2 block font-medium">{alert.time}</span>
      </div>
    </div>
  );
};

export default InventoryAlerts;
