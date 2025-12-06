import React, { useState, useEffect } from 'react';
import { User, Order, OrderStatus, Role } from '../types';
import { store } from '../services/store';
import { Users, Shield, Ban, CheckCircle, Wallet, LayoutDashboard } from 'lucide-react';

interface Props {
  user: User;
}

export const AdminDashboard: React.FC<Props> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'users' | 'revenue'>('revenue');
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 3000);
    return () => clearInterval(interval);
  }, []);

  const refreshData = () => {
    setAllUsers(store.getUsers());
    setOrders(store.getOrders());
  };

  const toggleBlockUser = (targetUser: User) => {
      store.updateUser(targetUser.id, { isBlocked: !targetUser.isBlocked });
      refreshData();
  };

  const totalRevenue = user.walletBalance;
  const totalOrders = orders.filter(o => o.status === OrderStatus.DELIVERED).length;

  return (
    <div className="space-y-6">
        {/* Admin Stats */}
        <div className="grid grid-cols-2 gap-4">
             <div className="bg-gray-900 text-white p-6 rounded-2xl shadow-lg">
                <div className="flex items-center gap-2 mb-2 text-gray-400">
                    <Wallet size={20} />
                    <span className="text-sm font-medium">Total Revenue</span>
                </div>
                <h2 className="text-3xl font-bold">₹{totalRevenue.toFixed(2)}</h2>
                <p className="text-xs text-gray-500 mt-2">Marketing Fund</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-2 text-gray-500">
                    <LayoutDashboard size={20} />
                    <span className="text-sm font-medium">Total Orders</span>
                </div>
                <h2 className="text-3xl font-bold text-gray-900">{totalOrders}</h2>
                <p className="text-xs text-green-600 mt-2">+12% this week</p>
            </div>
        </div>

      <div className="flex space-x-2 border-b border-gray-200">
        <button onClick={() => setActiveTab('revenue')} className={`pb-2 px-4 font-bold ${activeTab === 'revenue' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-gray-400'}`}>Overview</button>
        <button onClick={() => setActiveTab('users')} className={`pb-2 px-4 font-bold ${activeTab === 'users' ? 'text-orange-600 border-b-2 border-orange-600' : 'text-gray-400'}`}>User Management</button>
      </div>

      {activeTab === 'users' && (
        <div className="space-y-4">
            {allUsers.filter(u => u.role !== Role.ADMIN).map(u => (
                <div key={u.id} className="bg-white p-4 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${u.role === Role.VENDOR ? 'bg-purple-500' : u.role === Role.DELIVERY ? 'bg-orange-500' : 'bg-blue-500'}`}>
                            {u.role[0]}
                        </div>
                        <div>
                            <p className="font-bold text-gray-900 flex items-center gap-2">
                                {u.name}
                                {u.kycVerified && <CheckCircle size={14} className="text-green-500" />}
                                {u.isBlocked && <span className="text-xs bg-red-100 text-red-600 px-2 rounded">BLOCKED</span>}
                            </p>
                            <p className="text-xs text-gray-500">{u.role} • {u.phone}</p>
                        </div>
                    </div>
                    
                    <div className="flex gap-2">
                        {u.role === Role.VENDOR && (
                            <div className="text-right mr-4">
                                <p className="text-xs text-gray-400">Rating</p>
                                <p className="font-bold">{u.averageRating}★</p>
                            </div>
                        )}
                        <button 
                            onClick={() => toggleBlockUser(u)}
                            className={`p-2 rounded-lg transition ${u.isBlocked ? 'bg-green-100 text-green-700' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                            title={u.isBlocked ? "Unblock" : "Block"}
                        >
                            {u.isBlocked ? <Shield size={20} /> : <Ban size={20} />}
                        </button>
                    </div>
                </div>
            ))}
        </div>
      )}

      {activeTab === 'revenue' && (
          <div className="bg-white p-4 rounded-xl border border-gray-100">
              <h3 className="font-bold mb-4">Recent Transactions</h3>
              <p className="text-gray-500 text-sm">Revenue is generated from:</p>
              <ul className="list-disc list-inside text-sm text-gray-600 mt-2 space-y-1">
                  <li>₹5 Platform Fee from Customer per order</li>
                  <li>₹5 Commission from Vendor per order</li>
              </ul>
          </div>
      )}
    </div>
  );
};