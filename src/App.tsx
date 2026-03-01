import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ArrowLeftRight, 
  Users, 
  Plus, 
  Search, 
  TrendingUp, 
  AlertTriangle, 
  ArrowUpRight, 
  ArrowDownLeft,
  Filter,
  MoreVertical,
  Download,
  Settings,
  Bell,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { Product, Transaction, Category } from './types';
import { cn, formatCurrency, formatDate } from './utils';

// Mock Data
const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'MacBook Pro 14"', sku: 'MBP14-001', category: 'Electronics', quantity: 15, minStock: 5, price: 45000000, supplier: 'Apple Inc.', lastUpdated: new Date().toISOString() },
  { id: '2', name: 'Herman Miller Aeron', sku: 'HM-AER-02', category: 'Furniture', quantity: 8, minStock: 10, price: 32000000, supplier: 'Herman Miller', lastUpdated: new Date().toISOString() },
  { id: '3', name: 'Dell UltraSharp 27"', sku: 'DELL-U27-03', category: 'Electronics', quantity: 24, minStock: 8, price: 12500000, supplier: 'Dell Vietnam', lastUpdated: new Date().toISOString() },
  { id: '4', name: 'Logitech MX Master 3S', sku: 'LOGI-MX3S', category: 'Electronics', quantity: 45, minStock: 15, price: 2500000, supplier: 'Logitech', lastUpdated: new Date().toISOString() },
  { id: '5', name: 'Standing Desk Pro', sku: 'SD-PRO-05', category: 'Furniture', quantity: 4, minStock: 5, price: 8500000, supplier: 'ErgoLife', lastUpdated: new Date().toISOString() },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 't1', productId: '1', productName: 'MacBook Pro 14"', type: 'IN', quantity: 10, date: '2024-02-28T10:00:00Z', user: 'Admin' },
  { id: 't2', productId: '2', productName: 'Herman Miller Aeron', type: 'OUT', quantity: 2, date: '2024-02-29T14:30:00Z', user: 'Staff-01' },
  { id: 't3', productId: '4', productName: 'Logitech MX Master 3S', type: 'IN', quantity: 20, date: '2024-03-01T09:15:00Z', user: 'Admin' },
];

const CHART_DATA = [
  { name: 'T2', in: 400, out: 240 },
  { name: 'T3', in: 300, out: 139 },
  { name: 'T4', in: 200, out: 980 },
  { name: 'T5', in: 278, out: 390 },
  { name: 'T6', in: 189, out: 480 },
  { name: 'T7', in: 239, out: 380 },
  { name: 'CN', in: 349, out: 430 },
];

type View = 'dashboard' | 'inventory' | 'transactions' | 'suppliers';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Stats
  const totalValue = useMemo(() => products.reduce((acc, p) => acc + (p.price * p.quantity), 0), [products]);
  const lowStockCount = useMemo(() => products.filter(p => p.quantity <= p.minStock).length, [products]);
  const totalItems = useMemo(() => products.reduce((acc, p) => acc + p.quantity, 0), [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [products, searchQuery]);

  const SidebarItem = ({ icon: Icon, label, view }: { icon: any, label: string, view: View }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={cn(
        "flex items-center w-full gap-3 px-4 py-3 rounded-xl transition-all duration-200",
        currentView === view 
          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      )}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transition-transform duration-300 lg:relative lg:translate-x-0",
          !isSidebarOpen && "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center gap-3 mb-10 px-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-indigo-200 shadow-lg">
              <Package size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">KhoX</h1>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Warehouse Pro</p>
            </div>
          </div>

          <nav className="flex-1 space-y-2">
            <SidebarItem icon={LayoutDashboard} label="Tổng quan" view="dashboard" />
            <SidebarItem icon={Package} label="Kho hàng" view="inventory" />
            <SidebarItem icon={ArrowLeftRight} label="Giao dịch" view="transactions" />
            <SidebarItem icon={Users} label="Nhà cung cấp" view="suppliers" />
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-100 space-y-2">
            <button className="flex items-center w-full gap-3 px-4 py-3 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors">
              <Settings size={20} />
              <span className="font-medium">Cài đặt</span>
            </button>
            <button className="flex items-center w-full gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-colors">
              <LogOut size={20} />
              <span className="font-medium">Đăng xuất</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-bottom border-slate-200 flex items-center justify-between px-8 sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg"
            >
              <Menu size={24} />
            </button>
            <h2 className="text-2xl font-bold text-slate-900 capitalize">
              {currentView === 'dashboard' ? 'Tổng quan hệ thống' : 
               currentView === 'inventory' ? 'Quản lý kho hàng' : 
               currentView === 'transactions' ? 'Lịch sử giao dịch' : 'Nhà cung cấp'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center bg-slate-100 px-4 py-2 rounded-full border border-slate-200 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
              <Search size={18} className="text-slate-400" />
              <input 
                type="text" 
                placeholder="Tìm kiếm nhanh..." 
                className="bg-transparent border-none focus:outline-none ml-2 text-sm w-64"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-full relative transition-colors">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="w-10 h-10 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center overflow-hidden cursor-pointer">
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="Avatar" referrerPolicy="no-referrer" />
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {currentView === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard 
                    title="Tổng giá trị kho" 
                    value={formatCurrency(totalValue)} 
                    trend="+12.5%" 
                    icon={TrendingUp} 
                    color="indigo" 
                  />
                  <StatCard 
                    title="Tổng mặt hàng" 
                    value={totalItems.toString()} 
                    trend="+3" 
                    icon={Package} 
                    color="emerald" 
                  />
                  <StatCard 
                    title="Sắp hết hàng" 
                    value={lowStockCount.toString()} 
                    trend={lowStockCount > 0 ? "Cần nhập" : "An toàn"} 
                    icon={AlertTriangle} 
                    color={lowStockCount > 0 ? "amber" : "slate"} 
                  />
                  <StatCard 
                    title="Giao dịch hôm nay" 
                    value="12" 
                    trend="+5" 
                    icon={ArrowLeftRight} 
                    color="blue" 
                  />
                </div>

                {/* Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">Lưu lượng hàng hóa</h3>
                        <p className="text-sm text-slate-500">Thống kê nhập/xuất trong 7 ngày qua</p>
                      </div>
                      <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
                        <option>7 ngày qua</option>
                        <option>30 ngày qua</option>
                      </select>
                    </div>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={CHART_DATA}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            cursor={{ fill: '#f8fafc' }}
                          />
                          <Bar dataKey="in" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Nhập kho" />
                          <Bar dataKey="out" fill="#10b981" radius={[4, 4, 0, 0]} name="Xuất kho" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900 mb-6">Cảnh báo tồn kho</h3>
                    <div className="space-y-4">
                      {products.filter(p => p.quantity <= p.minStock).map(p => (
                        <div key={p.id} className="flex items-center justify-between p-4 bg-amber-50 rounded-2xl border border-amber-100">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
                              <AlertTriangle size={20} />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-900">{p.name}</p>
                              <p className="text-xs text-amber-700 font-medium">Còn lại: {p.quantity} / Tối thiểu: {p.minStock}</p>
                            </div>
                          </div>
                          <button className="text-xs font-bold text-amber-700 hover:underline">Nhập hàng</button>
                        </div>
                      ))}
                      {lowStockCount === 0 && (
                        <div className="text-center py-10">
                          <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mx-auto mb-4">
                            <Package size={32} />
                          </div>
                          <p className="text-slate-500 text-sm font-medium">Mọi thứ đều ổn định!</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Recent Transactions */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">Giao dịch gần đây</h3>
                    <button 
                      onClick={() => setCurrentView('transactions')}
                      className="text-sm font-bold text-indigo-600 hover:text-indigo-700"
                    >
                      Xem tất cả
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {transactions.slice(0, 5).map(t => (
                      <div key={t.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center",
                            t.type === 'IN' ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
                          )}>
                            {t.type === 'IN' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900">{t.productName}</p>
                            <p className="text-xs text-slate-500 font-medium">{formatDate(t.date)} • {t.user}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            "text-sm font-bold",
                            t.type === 'IN' ? "text-emerald-600" : "text-red-600"
                          )}>
                            {t.type === 'IN' ? '+' : '-'}{t.quantity}
                          </p>
                          <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{t.type === 'IN' ? 'Nhập' : 'Xuất'}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {currentView === 'inventory' && (
              <motion.div 
                key="inventory"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-sm focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
                      <Search size={18} className="text-slate-400" />
                      <input 
                        type="text" 
                        placeholder="Tìm theo tên, SKU..." 
                        className="bg-transparent border-none focus:outline-none ml-2 text-sm w-full sm:w-64"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <button className="p-2.5 bg-white border border-slate-200 rounded-2xl text-slate-600 hover:bg-slate-50 shadow-sm transition-colors">
                      <Filter size={20} />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-slate-700 font-bold text-sm hover:bg-slate-50 shadow-sm transition-colors">
                      <Download size={18} />
                      Xuất báo cáo
                    </button>
                    <button className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95">
                      <Plus size={18} />
                      Thêm mặt hàng
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mặt hàng</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Danh mục</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tồn kho</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Đơn giá</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredProducts.map(p => (
                          <tr key={p.id} className="hover:bg-slate-50/50 transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-500 transition-colors">
                                  <Package size={20} />
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-900">{p.name}</p>
                                  <p className="text-xs text-slate-400 font-mono">{p.sku}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">
                                {p.category}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm font-bold text-slate-900">{p.quantity}</p>
                              <p className="text-xs text-slate-400 font-medium">Min: {p.minStock}</p>
                            </td>
                            <td className="px-6 py-4">
                              <p className="text-sm font-bold text-slate-900">{formatCurrency(p.price)}</p>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className={cn(
                                  "w-2 h-2 rounded-full",
                                  p.quantity <= p.minStock ? "bg-red-500 animate-pulse" : "bg-emerald-500"
                                )}></div>
                                <span className={cn(
                                  "text-xs font-bold",
                                  p.quantity <= p.minStock ? "text-red-600" : "text-emerald-600"
                                )}>
                                  {p.quantity <= p.minStock ? 'Cần nhập hàng' : 'Đang ổn định'}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                                <MoreVertical size={18} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {filteredProducts.length === 0 && (
                    <div className="p-20 text-center">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-4">
                        <Search size={40} />
                      </div>
                      <h4 className="text-lg font-bold text-slate-900">Không tìm thấy kết quả</h4>
                      <p className="text-slate-500 text-sm">Thử thay đổi từ khóa tìm kiếm của bạn.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {(currentView === 'transactions' || currentView === 'suppliers') && (
              <motion.div 
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20 text-center"
              >
                <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-500 mb-6">
                  {currentView === 'transactions' ? <ArrowLeftRight size={48} /> : <Users size={48} />}
                </div>
                <h3 className="text-2xl font-bold text-slate-900">Tính năng đang phát triển</h3>
                <p className="text-slate-500 max-w-md mt-2">
                  Chúng tôi đang nỗ lực hoàn thiện phân hệ {currentView === 'transactions' ? 'Giao dịch' : 'Nhà cung cấp'}. Vui lòng quay lại sau!
                </p>
                <button 
                  onClick={() => setCurrentView('dashboard')}
                  className="mt-8 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
                >
                  Quay lại Tổng quan
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function StatCard({ title, value, trend, icon: Icon, color }: { 
  title: string, 
  value: string, 
  trend: string, 
  icon: any, 
  color: 'indigo' | 'emerald' | 'amber' | 'slate' | 'blue' 
}) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    slate: "bg-slate-50 text-slate-600 border-slate-100",
    blue: "bg-blue-50 text-blue-600 border-blue-100",
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 group">
      <div className="flex items-center justify-between mb-4">
        <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center border transition-transform group-hover:scale-110", colors[color])}>
          <Icon size={24} />
        </div>
        <span className={cn(
          "text-xs font-bold px-2 py-1 rounded-lg",
          trend.startsWith('+') ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"
        )}>
          {trend}
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h4 className="text-2xl font-bold text-slate-900 tracking-tight">{value}</h4>
      </div>
    </div>
  );
}
