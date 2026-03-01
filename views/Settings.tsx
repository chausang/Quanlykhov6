
import React from 'react';
import { useAppStore } from '../store';

const Settings: React.FC<{ store: ReturnType<typeof useAppStore> }> = ({ store }) => {
  const { state } = store;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-8">Thiết lập hệ thống</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="text-lg font-bold mb-6">Quản lý người dùng</h3>
            <div className="divide-y">
              {state.users.map(u => (
                <div key={u.id} className="py-4 flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                      {u.fullName.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold">{u.fullName}</p>
                      <p className="text-xs text-gray-500">{u.username} • {u.department}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-[10px] font-bold rounded uppercase tracking-widest">{u.role}</span>
                    <button className="text-gray-400 hover:text-indigo-600 p-2"><i className="fas fa-cog"></i></button>
                  </div>
                </div>
              ))}
            </div>
            <button className="mt-4 w-full py-2 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 hover:bg-gray-50 hover:border-indigo-300 hover:text-indigo-600 transition-all text-sm font-medium">
              <i className="fas fa-plus mr-2"></i> Thêm người dùng mới
            </button>
          </section>

          <section className="bg-white p-6 rounded-xl border shadow-sm">
            <h3 className="text-lg font-bold mb-6">Cấu hình kho bãi</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.warehouses.map(wh => (
                <div key={wh.id} className="p-4 border rounded-lg bg-gray-50">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-gray-800">{wh.name}</h4>
                    <button className="text-gray-400 hover:text-red-500"><i className="fas fa-trash-alt text-xs"></i></button>
                  </div>
                  <p className="text-xs text-gray-500"><i className="fas fa-map-marker-alt mr-1"></i> {wh.location || wh.address}</p>
                </div>
              ))}
              <button className="flex items-center justify-center p-4 border-2 border-dashed rounded-lg text-gray-400 hover:border-indigo-300 hover:text-indigo-600 transition-all">
                <i className="fas fa-plus-circle text-2xl"></i>
              </button>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="bg-indigo-600 p-6 rounded-xl text-white shadow-lg shadow-indigo-100">
            <h3 className="font-bold mb-2">Đăng ký bản quyền</h3>
            <p className="text-sm text-indigo-100 mb-6">Bạn đang sử dụng phiên bản Professional dành cho doanh nghiệp.</p>
            <div className="p-4 bg-indigo-700 rounded-lg mb-6">
              <div className="flex justify-between text-xs mb-1">
                <span>Dung lượng SQLite/Cloud</span>
                <span>45%</span>
              </div>
              <div className="w-full h-2 bg-indigo-800 rounded-full overflow-hidden">
                <div className="h-full bg-white w-[45%]"></div>
              </div>
            </div>
            <button className="w-full bg-white text-indigo-600 font-bold py-2 rounded-lg hover:bg-indigo-50 transition-colors text-sm">Nâng cấp gói Cloud</button>
          </section>

          <section className="bg-white p-6 rounded-xl border shadow-sm">
             <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4">Thông tin phần mềm</h3>
             <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Phiên bản</span>
                  <span className="font-mono">v1.2.4-stable</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Cơ sở dữ liệu</span>
                  <span className="font-medium">Local SQLite</span>
                </div>
                <div className="flex justify-between text-sm">
                   <span className="text-gray-500">Lần cuối sao lưu</span>
                   <span className="text-xs font-medium">Hôm nay, 08:30</span>
                </div>
             </div>
             <button className="mt-6 w-full py-2 border rounded-lg text-sm font-semibold hover:bg-gray-50">
               Kiểm tra cập nhật
             </button>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Settings;
