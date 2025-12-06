import React, { useState, useEffect } from 'react';
import { User, Order, OrderStatus, FEES } from '../types';
import { store } from '../services/store';
import { MapPin, PackageCheck, Check, DollarSign, Bike, Navigation, Landmark, CreditCard, ArrowDownCircle } from 'lucide-react';

interface Props {
  user: User;
}

export const DeliveryDashboard: React.FC<Props> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'available' | 'active' | 'earnings'>('available');
  const [orders, setOrders] = useState<Order[]>([]);
  const [otpInput, setOtpInput] = useState('');
  
  // KYC State
  const [kycData, setKycData] = useState({ aadhaar: '', dl: '', rc: '' });
  
  // Bank & Withdraw State
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [bankData, setBankData] = useState({ accountNumber: user.bankDetails?.accountNumber || '', ifsc: user.bankDetails?.ifsc || '', holderName: user.bankDetails?.holderName || '' });

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 3000);
    return () => clearInterval(interval);
  }, [user.id]);

  const refreshData = () => {
    setOrders(store.getOrders());
  };

  const acceptDelivery = (orderId: string) => {
    if (!user.kycVerified && orders.filter(o => o.deliveryPartnerId === user.id).length > 2) {
        alert("Please complete KYC to accept more orders.");
        setActiveTab('earnings'); // redirect to KYC area ideally
        return;
    }
    store.updateOrderStatus(orderId, OrderStatus.OUT_FOR_DELIVERY, user.id);
    setActiveTab('active');
  };

  const verifyDelivery = (order: Order) => {
    if (otpInput === order.otp) {
        store.updateOrderStatus(order.id, OrderStatus.DELIVERED);
        alert(`Order Delivered! ₹${order.deliveryFee} added to your wallet.`);
        setOtpInput('');
    } else {
        alert('Invalid OTP.');
    }
  };

  const submitKYC = () => {
      if(kycData.aadhaar && kycData.dl) {
          store.updateUserKYC(user.id, kycData);
          alert("Documents Uploaded! Account Verified.");
          window.location.reload();
      }
  };

  const handleWithdraw = () => {
      if (!user.bankDetails && (!bankData.accountNumber || !bankData.ifsc)) {
          alert("Please enter bank details first.");
          return;
      }
      
      if (!user.bankDetails) {
          store.updateUserBankDetails(user.id, bankData);
      }
      
      try {
          // Withdraw everything above 0
          const amount = Math.floor(user.walletBalance);
          if (amount < 100) throw new Error("Minimum withdrawal amount is ₹100");
          
          store.withdrawWallet(user.id, amount);
          alert(`Withdrawal of ₹${amount} successful! It will reflect in your bank account shortly.`);
          setShowWithdraw(false);
          window.location.reload(); // Refresh to see updated balance immediately
      } catch (e: any) {
          alert(e.message);
      }
  };
  
  const openGoogleMaps = (lat?: number, lng?: number, address?: string) => {
    if (lat && lng) {
        // Use 'dir' to start navigation from current location
        window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
    } else {
        window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address || '')}`, '_blank');
    }
  };
  
  const viewLocationOnMap = (lat?: number, lng?: number) => {
      if (lat && lng) {
          window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
      }
  };

  const availableOrders = orders.filter(o => o.status === OrderStatus.READY);
  const myActiveOrders = orders.filter(o => o.deliveryPartnerId === user.id && o.status === OrderStatus.OUT_FOR_DELIVERY);
  const myCompletedOrders = orders.filter(o => o.deliveryPartnerId === user.id && o.status === OrderStatus.DELIVERED);

  return (
    <div className="space-y-6">
        <div className="bg-gray-800 text-white p-6 rounded-2xl shadow-lg flex justify-between items-center relative overflow-hidden">
            <div className="relative z-10">
                <p className="text-gray-400 text-sm font-medium mb-1">Total Earnings</p>
                <h2 className="text-3xl font-bold">₹{user.walletBalance.toFixed(2)}</h2>
                <div className="flex gap-2 mt-2 text-xs text-gray-400">
                    <span className="bg-gray-700 px-2 py-1 rounded">Base Pay: ₹{FEES.DELIVERY_BASE_PAY}</span>
                    <span className="bg-gray-700 px-2 py-1 rounded">Rate: ₹{FEES.DELIVERY_PER_KM}/km</span>
                </div>
            </div>
            <div className="bg-green-500/20 p-4 rounded-full relative z-10">
                <DollarSign size={32} className="text-green-400" />
            </div>
        </div>
        
        {!user.kycVerified && (
            <div className="bg-orange-50 border border-orange-200 p-4 rounded-xl">
                 <h3 className="font-bold text-orange-800 mb-2">⚠️ Complete KYC to Earn More</h3>
                 <div className="space-y-2">
                     <input placeholder="Driving License Number" className="w-full p-2 border rounded text-sm" value={kycData.dl} onChange={e => setKycData({...kycData, dl: e.target.value})} />
                     <input placeholder="Aadhaar Number" className="w-full p-2 border rounded text-sm" value={kycData.aadhaar} onChange={e => setKycData({...kycData, aadhaar: e.target.value})} />
                     <button onClick={submitKYC} className="w-full bg-orange-600 text-white py-2 rounded font-bold text-sm">Submit Docs</button>
                 </div>
            </div>
        )}

      <div className="flex space-x-2 bg-gray-100 p-1 rounded-lg">
        {['available', 'active', 'earnings'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab as any)} className={`flex-1 py-2 rounded-md text-sm font-bold capitalize transition ${activeTab === tab ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                {tab}
            </button>
        ))}
      </div>

      {activeTab === 'available' && (
        <div className="space-y-4">
            {availableOrders.length === 0 && <div className="text-center py-10 text-gray-500">No orders nearby. Relax for now. ☕</div>}
            {availableOrders.map(order => (
                <div key={order.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm relative overflow-hidden">
                    <div className="flex justify-between mb-4">
                        <div>
                            <h3 className="font-bold text-lg">Order #{order.id}</h3>
                            <p className="text-sm text-gray-500 flex items-center gap-1"><Navigation size={12}/> {order.distanceKm} km trip</p>
                        </div>
                        <div className="text-right">
                             <p className="text-green-600 font-bold text-2xl">₹{order.deliveryFee}</p>
                        </div>
                    </div>
                    <div className="flex items-center justify-between text-sm text-gray-600 mb-4 bg-gray-50 p-2 rounded">
                        <div className="flex items-center gap-2 overflow-hidden">
                            <MapPin size={16} className="flex-shrink-0" />
                            <span className="truncate">{order.deliveryAddress}</span>
                        </div>
                        <button onClick={() => viewLocationOnMap(order.deliveryLat, order.deliveryLng)} className="text-blue-600 hover:text-blue-800 p-1">
                            <MapPin size={18} />
                        </button>
                    </div>
                    <button onClick={() => acceptDelivery(order.id)} className="w-full bg-orange-600 text-white py-3 rounded-lg font-bold hover:bg-orange-700 transition flex items-center justify-center gap-2">
                        <Bike size={20} /> Accept Ride
                    </button>
                </div>
            ))}
        </div>
      )}

      {activeTab === 'active' && (
         <div className="space-y-4">
            {myActiveOrders.length === 0 && <div className="text-center py-10 text-gray-500">No active deliveries.</div>}
            {myActiveOrders.map(order => (
                <div key={order.id} className="bg-white p-5 rounded-xl border-l-4 border-orange-500 shadow-md">
                    <h3 className="font-bold text-lg mb-2">Delivering Order #{order.id}</h3>
                    <div className="mb-4 text-sm text-gray-600">
                        <p className="flex items-center gap-2 mb-1"><PackageCheck size={16}/> Customer: {order.customerName}</p>
                        <p className="flex items-center gap-2"><MapPin size={16}/> {order.deliveryAddress}</p>
                    </div>
                    
                    <button 
                        onClick={() => openGoogleMaps(order.deliveryLat, order.deliveryLng, order.deliveryAddress)}
                        className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition flex items-center justify-center gap-2 mb-4 shadow-sm"
                    >
                        <Navigation size={20} /> Start Navigation
                    </button>
                    
                    <div className="bg-orange-50 p-4 rounded-lg">
                        <label className="block text-xs font-bold text-orange-800 uppercase mb-2">Ask Customer for OTP</label>
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                className="flex-1 border border-orange-200 rounded-lg p-2 text-center tracking-widest font-bold text-lg outline-none"
                                maxLength={4}
                                placeholder="----"
                                value={otpInput}
                                onChange={(e) => setOtpInput(e.target.value)}
                            />
                            <button onClick={() => verifyDelivery(order)} className="bg-green-600 text-white px-4 rounded-lg font-bold hover:bg-green-700"><Check /></button>
                        </div>
                    </div>
                </div>
            ))}
         </div>
      )}

      {activeTab === 'earnings' && (
        <div className="space-y-4">
            {/* Withdraw Section */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <Landmark className="text-blue-600"/> Bank Account
                </h3>
                
                {user.bankDetails ? (
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 mb-4">
                        <p className="text-xs text-blue-600 uppercase font-bold mb-1">Linked Account</p>
                        <p className="font-bold text-gray-800 text-lg tracking-widest">•••• {user.bankDetails.accountNumber.slice(-4)}</p>
                        <p className="text-sm text-gray-600">{user.bankDetails.holderName}</p>
                        <p className="text-xs text-gray-500 mt-1">IFSC: {user.bankDetails.ifsc}</p>
                    </div>
                ) : (
                    <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-100 mb-4 text-sm text-yellow-800">
                        Link your bank account to withdraw earnings.
                    </div>
                )}
                
                {!showWithdraw ? (
                     <button 
                        onClick={() => setShowWithdraw(true)}
                        className="w-full bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition flex items-center justify-center gap-2"
                     >
                         <ArrowDownCircle size={20} /> Withdraw Money
                     </button>
                ) : (
                    <div className="animate-fade-in bg-gray-50 p-4 rounded-lg border border-gray-200">
                        {!user.bankDetails && (
                            <div className="space-y-3 mb-4">
                                <input placeholder="Account Holder Name" className="w-full p-2 border rounded" value={bankData.holderName} onChange={e => setBankData({...bankData, holderName: e.target.value})} />
                                <input placeholder="Account Number" className="w-full p-2 border rounded" value={bankData.accountNumber} onChange={e => setBankData({...bankData, accountNumber: e.target.value})} />
                                <input placeholder="IFSC Code" className="w-full p-2 border rounded" value={bankData.ifsc} onChange={e => setBankData({...bankData, ifsc: e.target.value})} />
                            </div>
                        )}
                        <div className="flex gap-2">
                            <button onClick={() => setShowWithdraw(false)} className="flex-1 py-2 text-gray-500 font-medium">Cancel</button>
                            <button onClick={handleWithdraw} className="flex-1 bg-green-600 text-white py-2 rounded font-bold">Confirm Withdraw</button>
                        </div>
                    </div>
                )}
            </div>

            <h3 className="font-bold text-gray-800 px-1">Order History</h3>
            {myCompletedOrders.length === 0 && <p className="text-gray-400 text-center py-4">No completed orders yet.</p>}
            {myCompletedOrders.map(order => (
                <div key={order.id} className="bg-white p-4 rounded-lg flex justify-between items-center border border-gray-100">
                    <div>
                        <p className="font-bold text-gray-800">Order #{order.id}</p>
                        <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleDateString()} • {order.distanceKm} km</p>
                    </div>
                    <span className="text-green-600 font-bold">+₹{order.deliveryFee}</span>
                </div>
            ))}
        </div>
      )}
    </div>
  );
};