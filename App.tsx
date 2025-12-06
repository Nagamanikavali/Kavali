import React, { useState, useEffect } from 'react';
import { User, Role } from './types';
import { store } from './services/store';
import Auth from './components/Auth';
import Layout from './components/Layout';
import { CustomerView } from './components/CustomerView';
import { VendorDashboard } from './components/VendorDashboard';
import { DeliveryDashboard } from './components/DeliveryDashboard';
import { AdminDashboard } from './components/AdminDashboard';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Load user from storage on mount
  useEffect(() => {
    // Request notification permission
    if ("Notification" in window && Notification.permission !== 'granted') {
      Notification.requestPermission();
    }

    const currentUser = store.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }
    setLoading(false);

    // Listen to storage events to sync across tabs (simulating realtime DB)
    const handleStorageChange = () => {
        const updatedUser = store.getCurrentUser();
        if (updatedUser && user && updatedUser.id === user.id) {
            setUser(updatedUser);
        }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [user]); 

  const handleLogin = (phone: string, role: Role) => {
    try {
        const loggedInUser = store.login(phone, role);
        setUser(loggedInUser);
    } catch (e: any) {
        alert(e.message);
    }
  };

  const handleLogout = () => {
    store.logout();
    setUser(null);
  };

  // Allow switching roles easily for testing the whole flow
  const handleSwitchRole = (newRole: Role) => {
    if (!user) return;
    try {
        const newUser = store.login(user.phone, newRole);
        setUser(newUser);
    } catch(e: any) {
        alert(e.message);
    }
  };

  if (loading) return null;

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <Layout user={user} onLogout={handleLogout} onSwitchRole={handleSwitchRole}>
      {user.role === Role.CUSTOMER && <CustomerView userId={user.id} />}
      {user.role === Role.VENDOR && <VendorDashboard user={user} />}
      {user.role === Role.DELIVERY && <DeliveryDashboard user={user} />}
      {user.role === Role.ADMIN && <AdminDashboard user={user} />}
    </Layout>
  );
};

export default App;