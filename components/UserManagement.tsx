
import React, { useState } from 'react';
import { User, Role, Permission, UserRole } from '../types';
import { PERMISSIONS, DEFAULT_ROLES } from '../constants';
import { Shield, UserPlus, Users, Key, Trash2, Edit2, Check, X } from 'lucide-react';

interface UserManagementProps {
  users: User[];
  roles: Role[];
  onUpdateUsers: (users: User[]) => void;
  onUpdateRoles: (roles: Role[]) => void;
  onSelectUser?: (user: User) => void;
}

const UserManagement: React.FC<UserManagementProps> = ({ users, roles, onUpdateUsers, onUpdateRoles, onSelectUser }) => {
  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newUser, setNewUser] = useState<Partial<User>>({
    status: 'active',
    department: 'IT',
    password: ''
  });

  const handleAddUser = () => {
    if (newUser.username && newUser.fullName && newUser.roleId && newUser.password) {
      const userToAdd: User = {
        id: `u_${Date.now()}`,
        username: newUser.username!,
        password: newUser.password!,
        fullName: newUser.fullName!,
        roleId: newUser.roleId!,
        department: newUser.department || 'IT',
        status: 'active'
      };
      onUpdateUsers([...users, userToAdd]);
      setIsAddingUser(false);
      setNewUser({ status: 'active', department: 'IT', password: '' });
    } else {
      alert('Vui lòng điền đầy đủ thông tin, bao gồm cả mật khẩu.');
    }
  };

  const handleUpdateUser = () => {
    if (editingUser && editingUser.username && editingUser.fullName && editingUser.roleId) {
      const updatedUsers = users.map(u => u.id === editingUser.id ? editingUser : u);
      onUpdateUsers(updatedUsers);
      setEditingUser(null);
    } else {
      alert('Vui lòng điền đầy đủ thông tin.');
    }
  };

  const handleDeleteUser = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xóa người dùng này?')) {
      onUpdateUsers(users.filter(u => u.id !== id));
    }
  };

  const getRoleName = (roleId: string) => {
    return roles.find(r => r.id === roleId)?.name || 'N/A';
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quản lý người dùng & Phân quyền</h1>
          <p className="text-slate-500">Quản lý tài khoản truy cập và thiết lập quyền hạn chi tiết</p>
        </div>
        <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'users' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Người dùng
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'roles' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Vai trò & Quyền
          </button>
        </div>
      </div>

      {activeTab === 'users' ? (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              onClick={() => setIsAddingUser(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
            >
              <UserPlus size={18} />
              <span>Thêm người dùng</span>
            </button>
          </div>

          {isAddingUser && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-4">
              <h3 className="text-lg font-semibold mb-4">Thêm người dùng mới</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Tên đăng nhập</label>
                  <input
                    type="text"
                    value={newUser.username || ''}
                    onChange={e => setNewUser({ ...newUser, username: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="admin_it"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Mật khẩu</label>
                  <input
                    type="password"
                    value={newUser.password || ''}
                    onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="••••••••"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Họ và tên</label>
                  <input
                    type="text"
                    value={newUser.fullName || ''}
                    onChange={e => setNewUser({ ...newUser, fullName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Nguyễn Văn A"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Vai trò</label>
                  <select
                    value={newUser.roleId || ''}
                    onChange={e => setNewUser({ ...newUser, roleId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">Chọn vai trò</option>
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Khoa / Phòng</label>
                  <input
                    type="text"
                    value={newUser.department || ''}
                    onChange={e => setNewUser({ ...newUser, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Phòng CNTT"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setIsAddingUser(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={handleAddUser}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Lưu người dùng
                </button>
              </div>
            </div>
          )}

          {editingUser && (
            <div className="bg-white p-6 rounded-2xl border border-indigo-200 shadow-lg animate-in fade-in slide-in-from-top-4 mb-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Edit2 size={20} className="text-indigo-600" />
                Chỉnh sửa người dùng: {editingUser.fullName}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Tên đăng nhập</label>
                  <input
                    type="text"
                    value={editingUser.username}
                    onChange={e => setEditingUser({ ...editingUser, username: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Mật khẩu mới (để trống nếu không đổi)</label>
                  <input
                    type="password"
                    value={editingUser.password || ''}
                    onChange={e => setEditingUser({ ...editingUser, password: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="••••••••"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Họ và tên</label>
                  <input
                    type="text"
                    value={editingUser.fullName}
                    onChange={e => setEditingUser({ ...editingUser, fullName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Vai trò</label>
                  <select
                    value={editingUser.roleId}
                    onChange={e => setEditingUser({ ...editingUser, roleId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Khoa / Phòng</label>
                  <input
                    type="text"
                    value={editingUser.department}
                    onChange={e => setEditingUser({ ...editingUser, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Trạng thái</label>
                  <select
                    value={editingUser.status}
                    onChange={e => setEditingUser({ ...editingUser, status: e.target.value as 'active' | 'inactive' })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="active">Đang hoạt động</option>
                    <option value="inactive">Tạm khóa</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={handleUpdateUser}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Cập nhật người dùng
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-bottom border-slate-200">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Người dùng</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Vai trò</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Khoa / Phòng</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(user => (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                          {user.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{user.fullName}</p>
                          <p className="text-xs text-slate-500">@{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                        <Shield size={12} />
                        {getRoleName(user.roleId)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{user.department}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        user.status === 'active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}>
                        {user.status === 'active' ? 'Đang hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {onSelectUser && (
                          <button 
                            onClick={() => onSelectUser(user)}
                            title="Đăng nhập bằng tài khoản này"
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Key size={16} />
                          </button>
                        )}
                        <button 
                          onClick={() => setEditingUser(user)}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 px-2">Danh sách vai trò</h3>
            <div className="space-y-2">
              {roles.map(role => (
                <button
                  key={role.id}
                  className="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 hover:shadow-md transition-all group text-left"
                >
                  <div>
                    <h4 className="font-bold text-slate-900">{role.name}</h4>
                    <p className="text-xs text-slate-500">{role.permissions.length} quyền hạn được gán</p>
                  </div>
                  <Shield size={20} className="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-slate-900">Chi tiết quyền hạn</h3>
                <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                  Đang chỉnh sửa: Administrator
                </span>
              </div>

              <div className="space-y-8">
                {['inventory', 'maintenance', 'assets', 'reports', 'settings', 'users'].map(module => (
                  <div key={module}>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">
                      Module: {module.charAt(0).toUpperCase() + module.slice(1)}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {PERMISSIONS.filter(p => p.module === module).map(permission => (
                        <label
                          key={permission.id}
                          className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
                        >
                          <div className="relative flex items-center">
                            <input
                              type="checkbox"
                              checked={true} // Simplified for demo
                              readOnly
                              className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">{permission.name}</p>
                            <p className="text-[10px] text-slate-500 uppercase tracking-tighter">{permission.action}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end mt-8 pt-6 border-t border-slate-100">
                <button className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors shadow-sm font-medium">
                  Lưu thay đổi quyền hạn
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
