import React from 'react';
import { User, Role } from '../types';
import { LogOut, LayoutDashboard, ShoppingBag, Truck, Shield } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
  onSwitchRole: (role: Role) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, onSwitchRole }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-orange-600 text-white shadow-lg sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-orange-600 font-bold text-xl">
              K
            </div>
            <span className="font-bold text-lg tracking-tight">KAVALI ONE</span>
          </div>

          {user && (
            <div className="flex items-center space-x-4">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-sm font-medium">{user.name}</span>
                <span className="text-xs bg-orange-700 px-2 py-0.5 rounded-full capitalize">{user.role.toLowerCase()}</span>
              </div>
              <button onClick={onLogout} className="p-2 hover:bg-orange-700 rounded-full transition">
                <LogOut size={20} />
              </button>
            </div>
          )}
        </div>
        
        {/* Role Switcher Tab (Mobile friendly) */}
        {user && (
            <div className="bg-orange-700 overflow-x-auto no-scrollbar">
                <div className="flex max-w-4xl mx-auto px-2">
                     <button 
                        onClick={() => onSwitchRole(Role.CUSTOMER)}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-4 transition ${user.role === Role.CUSTOMER ? 'border-white text-white' : 'border-transparent text-orange-200 hover:text-white'}`}
                     >
                        <ShoppingBag size={16} /> Customer
                     </button>
                     <button 
                        onClick={() => onSwitchRole(Role.VENDOR)}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-4 transition ${user.role === Role.VENDOR ? 'border-white text-white' : 'border-transparent text-orange-200 hover:text-white'}`}
                     >
                        <LayoutDashboard size={16} /> Vendor
                     </button>
                     <button 
                        onClick={() => onSwitchRole(Role.DELIVERY)}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-4 transition ${user.role === Role.DELIVERY ? 'border-white text-white' : 'border-transparent text-orange-200 hover:text-white'}`}
                     >
                        <Truck size={16} /> Delivery
                     </button>
                     <button 
                        onClick={() => onSwitchRole(Role.ADMIN)}
                        className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 border-b-4 transition ${user.role === Role.ADMIN ? 'border-white text-white' : 'border-transparent text-orange-200 hover:text-white'}`}
                     >
                        <Shield size={16} /> Admin
                     </button>
                </div>
            </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-4xl mx-auto w-full px-4 py-6">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-gray-400 py-6 text-center text-sm">
        <p>© 2024 Kavali One. Hyper-local Delivery.</p>
        <p className="text-xs mt-1 text-gray-600">Mock Mode Active</p>
      </footer>
    </div>
  );
};

export default Layout;