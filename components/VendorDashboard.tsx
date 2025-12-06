import React, { useState, useEffect } from 'react';
import { User, Product, Order, OrderStatus, Category, FEES } from '../types';
import { store } from '../services/store';
import { generateProductDescription } from '../services/geminiService';
import { Plus, Loader2, DollarSign, Sparkles, Upload, Image as ImageIcon, ShieldCheck, Tag, Info } from 'lucide-react';

interface Props {
  user: User;
}

export const VendorDashboard: React.FC<Props> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProd, setNewProd] = useState({ name: '', price: '', category: Category.FOOD, description: '', image: '' });
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // KYC State
  const [kycData, setKycData] = useState({ aadhaar: '', pan: '' });

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 3000);
    return () => clearInterval(interval);
  }, [user.id]);

  const refreshData = () => {
    setOrders(store.getOrders().filter(o => o.vendorId === user.id || (user.id === 'v1' && o.vendorId === 'v1')).reverse());
    setProducts(store.getProducts().filter(p => p.vendorId === user.id));
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    store.updateOrderStatus(orderId, status);
    refreshData();
  };

  const toggleDiscount = () => {
      store.updateUser(user.id, { isDiscountEnabled: !user.isDiscountEnabled });
      // Force reload user in parent or assume store syncs eventually, 
      // but for instant UI feedback we might need to rely on the parent user prop updating via the storage event
  };

  const handleGenerateDescription = async () => {
    if (!newProd.name) return;
    setIsGeneratingAI(true);
    const desc = await generateProductDescription(newProd.name, newProd.category);
    setNewProd(prev => ({ ...prev, description: desc }));
    setIsGeneratingAI(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setNewProd(prev => ({...prev, image: reader.result as string}));
        };
        reader.readAsDataURL(file);
    }
  };

  const submitKYC = () => {
      if(kycData.aadhaar && kycData.pan) {
          store.updateUserKYC(user.id, kycData);
          alert("KYC Submitted! You are now verified.");
          window.location.reload();
      }
  };

  const showVerifiedBadge = user.kycVerified && user.totalOrdersCompleted >= 50 && user.averageRating >= 4.5;

  return (
    <div className="space-y-6">
       {/* Vendor Header Stats */}
       <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
           <div className="flex justify-between items-center mb-4">
               <div>
                   <h2 className="text-xl font-bold flex items-center gap-2">
                       {user.shopName || "My Shop"}
                       {showVerifiedBadge && <ShieldCheck className="text-blue-500 fill-blue-100" size={24} />}
                   </h2>
                   <p className="text-xs text-gray-500">
                       Orders: {user.totalOrdersCompleted} • Rating: {user.averageRating}★
                   </p>
               </div>
               <div className="text-right">
                   <p className="text-xs text-gray-500">Wallet</p>
                   <p className="text-2xl font-bold text-gray-900">₹{user.walletBalance.toFixed(2)}</p>
               </div>
           </div>
           
           {!user.kycVerified && (
               <div className="bg-red-50 text-red-700 p-2 rounded text-xs flex justify-between items-center cursor-pointer" onClick={() => setActiveTab('profile')}>
                   <span>⚠️ KYC Pending. Commission rates may be higher.</span>
                   <span className="font-bold underline">Fix Now</span>
               </div>
           )}
           {user.isBlocked && (
               <div className="bg-red-600 text-white p-2 rounded text-center mt-2 font-bold">
                   ACCOUNT BLOCKED - CONTACT ADMIN
               </div>
           )}
       </div>

      <div className="flex space-x-4 border-b border-gray-200 pb-2 overflow-x-auto">
        {['orders', 'products', 'profile'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab as any)} className={`pb-2 px-4 font-medium capitalize ${activeTab === tab ? 'text-orange-600 border-b-2 border-orange-600' : 'text-gray-500'}`}>
                {tab}
            </button>
        ))}
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-4">
            {orders.length === 0 && <p className="text-center text-gray-500 py-10">No orders yet.</p>}
            {orders.map(order => (
                <div key={order.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-lg">#{order.id}</span>
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded font-bold uppercase">{order.status}</span>
                    </div>
                    <div className="text-sm text-gray-600 mb-3 border-b pb-2">
                         {order.items.map(i => (
                             <div key={i.id} className="flex justify-between">
                                 <span>{i.quantity}x {i.name}</span>
                                 <span>₹{i.price * i.quantity}</span>
                             </div>
                         ))}
                         {order.discountAmount > 0 && (
                            <div className="flex justify-between text-green-600 text-xs">
                                <span>Discount</span>
                                <span>- ₹{order.discountAmount}</span>
                            </div>
                         )}
                         <div className="flex justify-between font-bold pt-1 mt-1">
                             <span>Total Bill</span>
                             <span>₹{order.itemTotal - order.discountAmount}</span>
                         </div>
                         <div className="flex justify-between text-xs text-gray-400 mt-1">
                             <span>Platform Commission</span>
                             <span>- ₹{FEES.ADMIN_COMMISSION_FROM_VENDOR}</span>
                         </div>
                    </div>
                    
                    <div className="flex gap-2">
                        {order.status === OrderStatus.PENDING && (
                            <button onClick={() => updateOrderStatus(order.id, OrderStatus.ACCEPTED)} className="flex-1 bg-orange-600 text-white py-2 rounded-lg font-bold">Accept Order</button>
                        )}
                        {order.status === OrderStatus.ACCEPTED && (
                            <button onClick={() => updateOrderStatus(order.id, OrderStatus.READY)} className="flex-1 bg-green-600 text-white py-2 rounded-lg font-bold">Mark Ready</button>
                        )}
                         {order.status === OrderStatus.READY && (
                            <p className="text-sm text-center w-full text-orange-600 font-medium animate-pulse">Waiting for Pickup...</p>
                        )}
                    </div>
                </div>
            ))}
        </div>
      )}

      {activeTab === 'products' && (
        <div>
            {!showAddForm ? (
                <button onClick={() => setShowAddForm(true)} className="w-full border-2 border-dashed border-gray-300 rounded-xl p-6 text-gray-500 hover:border-orange-500 hover:text-orange-500 transition flex items-center justify-center gap-2 mb-6 group">
                    <Plus className="group-hover:scale-110 transition"/> Add Product
                </button>
            ) : (
                <div className="bg-white p-6 rounded-xl border border-orange-200 shadow-lg mb-6">
                    <h3 className="font-bold text-lg mb-4 text-gray-800">Add Item</h3>
                    
                    <div className="flex gap-4 mb-4">
                        <div className="w-24 h-24 bg-gray-100 rounded-lg flex-shrink-0 border border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative group">
                            {newProd.image ? (
                                <img src={newProd.image} alt="Preview" className="w-full h-full object-cover" />
                            ) : (
                                <ImageIcon className="text-gray-400" />
                            )}
                            <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                        </div>
                        <div className="flex-1 space-y-2">
                             <input className="border p-2 rounded-lg w-full" placeholder="Name" value={newProd.name} onChange={e => setNewProd({...newProd, name: e.target.value})} />
                             <div className="flex gap-2">
                                <input className="border p-2 rounded-lg flex-1" placeholder="Price" type="number" value={newProd.price} onChange={e => setNewProd({...newProd, price: e.target.value})} />
                                <select className="border p-2 rounded-lg flex-1" value={newProd.category} onChange={e => setNewProd({...newProd, category: e.target.value as Category})}>
                                    {Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                             </div>
                        </div>
                    </div>
                    
                    <div className="mb-4 flex gap-2">
                        <textarea className="border p-2 rounded-lg w-full text-sm h-20" placeholder="Description..." value={newProd.description} onChange={e => setNewProd({...newProd, description: e.target.value})} />
                        <button onClick={handleGenerateDescription} disabled={isGeneratingAI || !newProd.name} className="bg-purple-100 text-purple-700 px-3 rounded-lg flex flex-col items-center justify-center hover:bg-purple-200 transition">
                            {isGeneratingAI ? <Loader2 className="animate-spin" size={18}/> : <Sparkles size={18} />}
                        </button>
                    </div>

                    <div className="flex justify-end gap-2">
                        <button onClick={() => setShowAddForm(false)} className="px-4 py-2 text-gray-500">Cancel</button>
                        <button onClick={() => {
                             if (!newProd.name || !newProd.price) return;
                             store.addProduct({
                                 id: Math.random().toString(36).substr(2, 9),
                                 vendorId: user.id,
                                 name: newProd.name,
                                 price: parseFloat(newProd.price),
                                 description: newProd.description,
                                 image: newProd.image || `https://picsum.photos/200/200?random=${Math.random()}`,
                                 category: newProd.category,
                                 isService: newProd.category === Category.RIDES
                             });
                             setShowAddForm(false);
                             refreshData();
                        }} className="bg-orange-600 text-white px-6 py-2 rounded-lg font-medium">Save</button>
                    </div>
                </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products.map(p => (
                    <div key={p.id} className="flex bg-white p-3 rounded-lg border border-gray-100 shadow-sm items-center">
                        <img src={p.image} className="w-16 h-16 rounded object-cover" alt={p.name} />
                        <div className="ml-3 flex-1">
                            <h4 className="font-bold">{p.name}</h4>
                            <div className="flex justify-between items-center">
                                <p className="font-bold text-orange-600">₹{p.price}</p>
                                <span className="text-[10px] bg-gray-100 px-1 rounded">{p.category}</span>
                            </div>
                        </div>
                        <button className="text-gray-400 hover:text-red-500 px-2">Edit</button>
                    </div>
                ))}
            </div>
        </div>
      )}

      {activeTab === 'profile' && (
          <div className="bg-white p-6 rounded-xl border border-gray-200">
              <h3 className="font-bold text-lg mb-4">KYC Verification</h3>
              {user.kycVerified ? (
                  <div className="text-green-600 flex items-center gap-2 bg-green-50 p-4 rounded-lg mb-6">
                      <ShieldCheck size={24} />
                      <span className="font-bold">Your Account is Verified</span>
                  </div>
              ) : (
                  <div className="space-y-4 mb-6">
                      <p className="text-sm text-gray-500">Please provide your Aadhaar and PAN details to activate your wallet withdrawals and verified badge.</p>
                      <div>
                          <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Aadhaar Number</label>
                          <input type="text" className="w-full border p-2 rounded" placeholder="1234 5678 9123" value={kycData.aadhaar} onChange={e => setKycData({...kycData, aadhaar: e.target.value})} />
                      </div>
                      <div>
                          <label className="block text-xs font-bold text-gray-700 uppercase mb-1">PAN Number</label>
                          <input type="text" className="w-full border p-2 rounded" placeholder="ABCDE1234F" value={kycData.pan} onChange={e => setKycData({...kycData, pan: e.target.value})} />
                      </div>
                      <button onClick={submitKYC} className="w-full bg-gray-900 text-white py-3 rounded-lg font-bold hover:bg-black">Submit Documents</button>
                  </div>
              )}
              
              <div className="mt-8 pt-6 border-t">
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Tag size={20}/> Shop Settings</h3>
                  <div 
                      className="flex items-center justify-between p-4 border rounded-lg bg-gray-50 cursor-pointer hover:bg-gray-100 transition"
                      onClick={toggleDiscount}
                  >
                      <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-800">Enable Festival Offers (10% Off)</span>
                          <span className="text-xs text-gray-500">Customers will see discounted prices on your items.</span>
                      </div>
                      <div className={`w-12 h-6 rounded-full relative transition duration-300 ${user.isDiscountEnabled ? 'bg-green-500' : 'bg-gray-300'}`}>
                          <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 shadow-sm transition-all duration-300 ${user.isDiscountEnabled ? 'right-0.5' : 'left-0.5'}`}></div>
                      </div>
                  </div>
                  
                  <div className="mt-4 p-4 bg-blue-50 rounded-lg text-xs text-blue-700 flex gap-2">
                       <Info size={16} />
                       <p>To get the <span className="font-bold">Verified Badge</span>, complete 50 orders and maintain a 4.5+ rating.</p>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};