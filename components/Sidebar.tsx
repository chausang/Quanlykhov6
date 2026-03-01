
import React from 'react';
import { MENU_ITEMS } from '../constants';
import { AppSettings, User, Role, UserRole } from '../types';
import { Settings as SettingsIcon, ShieldCheck } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (id: string) => void;
  settings: AppSettings;
  currentUser: User;
  roles: Role[];
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, settings, currentUser, roles }) => {
  const currentUserRole = roles.find(r => r.id === currentUser.roleId);

  const hasPermission = (permissionId: string) => {
    if (!currentUserRole) return false;
    if (currentUserRole.type === UserRole.ADMIN) return true;
    return currentUserRole.permissions.includes(permissionId);
  };

  const canAccessTab = (tabId: string) => {
    switch (tabId) {
      case 'dashboard':
      case 'inventory-overview':
      case 'stock-card':
        return hasPermission('inv_view');
      case 'import':
      case 'export':
      case 'audit':
      case 'transfer':
        return hasPermission('inv_create');
      case 'maintenance':
      case 'reclaimed':
        return hasPermission('maint_view');
      case 'categories':
      case 'products':
      case 'computers':
      case 'equipments':
      case 'suppliers':
      case 'departments':
      case 'export-types':
      case 'condition-types':
      case 'processing-statuses':
      case 'warehouses':
      case 'zones':
      case 'department-zones':
        return hasPermission('inv_view') || hasPermission('asset_view');
      case 'reports':
      case 'alerts':
        return hasPermission('report_view');
      case 'settings':
        return hasPermission('settings_manage');
      case 'users':
        return hasPermission('users_manage');
      default:
        return true;
    }
  };

  // Filter menu items based on individual visibility AND permissions
  const filteredMenuItems = MENU_ITEMS.map(group => ({
    ...group,
    items: group.items.filter(item => settings.visibleItemIds.includes(item.id) && canAccessTab(item.id))
  })).filter(group => group.items.length > 0);

  return (
    <aside className="w-64 sidebar-gradient h-screen flex flex-col shrink-0 text-white/80 shadow-2xl z-20">
      {/* Brand */}
      <div className="p-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
             <span className="text-white font-black">{settings.programName.charAt(0)}</span>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">
            {settings.programName.includes('Pro') 
              ? <>{settings.programName.replace('Pro', '')}<span className="text-amber-400">Pro</span></>
              : settings.programName}
          </span>
        </div>
        <p className="text-[10px] text-white/50 font-medium uppercase tracking-wider">{settings.slogan}</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto custom-scrollbar px-4 pb-10">
        {filteredMenuItems.map((group, idx) => {
          const groupLabel = settings.customGroupLabels?.[group.group] || group.group;
          return (
            <div key={idx} className="mb-6">
              <h3 className="px-3 mb-2 text-[10px] font-bold tracking-widest text-white/40 uppercase">
                {groupLabel}
              </h3>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const itemLabel = settings.customItemLabels?.[item.id] || item.label;
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => onTabChange(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                          activeTab === item.id 
                            ? 'bg-white/10 text-white shadow-sm ring-1 ring-white/20' 
                            : 'hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`${activeTab === item.id ? 'text-amber-400' : 'text-white/40 group-hover:text-white/70'}`}>
                            {item.icon}
                          </span>
                          <span className="text-sm font-medium">{itemLabel}</span>
                        </div>
                        {item.badge && (
                          <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {/* Static Settings Tab at bottom of scrollable area */}
        <div className="mt-4 pt-4 border-t border-white/10 space-y-1">
          {hasPermission('users_manage') && (
            <button
              onClick={() => onTabChange('users')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                activeTab === 'users' 
                  ? 'bg-white/10 text-white shadow-sm ring-1 ring-white/20' 
                  : 'hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className={`${activeTab === 'users' ? 'text-amber-400' : 'text-white/40 group-hover:text-white/70'}`}>
                <ShieldCheck size={20} />
              </span>
              <span className="text-sm font-medium">Quản lý người dùng</span>
            </button>
          )}
          
          {hasPermission('settings_manage') && (
            <button
              onClick={() => onTabChange('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                activeTab === 'settings' 
                  ? 'bg-white/10 text-white shadow-sm ring-1 ring-white/20' 
                  : 'hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className={`${activeTab === 'settings' ? 'text-amber-400' : 'text-white/40 group-hover:text-white/70'}`}>
                <SettingsIcon size={20} />
              </span>
              <span className="text-sm font-medium">Cài đặt hệ thống</span>
            </button>
          )}
        </div>
      </nav>

      {/* Footer Branding */}
      <div className="p-6 mt-auto border-t border-white/10">
        <div className="bg-white/5 rounded-xl p-3 border border-white/10">
          <p className="text-[10px] text-white/40 mb-1">Product by</p>
          <div className="text-xs font-semibold text-white/80 whitespace-pre-line leading-tight">
            {settings.brandName}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
