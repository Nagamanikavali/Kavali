import React, { useState, useEffect } from 'react';
import { Product, Order, CartItem, OrderStatus, Category, User } from '../types';
import { store } from '../services/store';
import { ShoppingCart, MapPin, Search, Star, Bike, ShoppingBag, Utensils, Pill, Store, Gift, CloudRain, Zap, Box, ExternalLink, CreditCard, Banknote, Smartphone, Check, Loader2, X } from 'lucide-react';

interface Props {
  userId: string;
}

export const CustomerView: React.FC<Props> = ({ userId }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeTab, setActiveTab] = useState<'shop' | 'orders' | 'wallet'>('shop');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // Payment Modal State
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'COD'>('UPI');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 3000); 
    return () => clearInterval(interval);
  }, []);

  const refreshData = () => {
    setProducts(store.getProducts());
    setMyOrders(store.getOrders().filter(o => o.customerId === userId).reverse());
    setCurrentUser(store.getCurrentUser());
  };

  const addToCart = (product: Product) => {
    if (cart.length > 0 && cart[0].vendorId !== product.vendorId) {
        if(!confirm("Start new cart? You can only order from one vendor at a time.")) return;
        setCart([]);
    }

    setCart(prev => {
      const existing = prev.find(p => p.id === product.id);
      if (existing) {
        return prev.map(p => p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const initiateOrder = () => {
      if (cart.length === 0) return;
      setShowPayment(true);
  };

  const finalizeOrder = (method: string, paymentId?: string) => {
    const itemTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const vendorId = cart[0].vendorId; 
    
    try {
        const order = store.createOrder(userId, cart, itemTotal, vendorId, method);
        // You could attach the paymentId to the order object if your type supported it
        console.log("Order Created:", order.id, paymentId);
        
        setCart([]);
        setShowPayment(false);
        setActiveTab('orders');
    } catch (e: any) {
        alert(e.message);
    } finally {
        setIsProcessing(false);
    }
  };

  const confirmPaymentAndOrder = () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    
    // Calculate total amount for Razorpay (in paise)
    const currentItemTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    // Discount Logic
    const cartVendor = store.getUsers().find(u => u.id === cart[0].vendorId || u.id === 'v1');
    const isDiscountActive = cartVendor?.isDiscountEnabled;
    const discountAmount = isDiscountActive ? Math.round(currentItemTotal * 0.10) : 0;
    const finalItemTotal = currentItemTotal - discountAmount;
    const totalAmount = finalItemTotal + 25; // Including delivery & platform fee approx

    if (paymentMethod === 'COD') {
        // Simple timeout for COD
        setTimeout(() => {
            finalizeOrder('COD');
        }, 1500);
    } else {
        // Razorpay Integration
        const options = {
            key: "rzp_test_YOUR_KEY_HERE", // REPLACE THIS WITH YOUR ACTUAL TEST KEY FROM RAZORPAY DASHBOARD
            amount: totalAmount * 100, // Amount in paise
            currency: "INR",
            name: "Kavali One",
            description: "Hyper-local Delivery Order",
            image: "https://cdn-icons-png.flaticon.com/512/3075/3075977.png",
            handler: function (response: any) {
                // Payment Success
                finalizeOrder(paymentMethod, response.razorpay_payment_id);
            },
            prefill: {
                name: currentUser?.name || 'Customer',
                contact: currentUser?.phone || '',
            },
            theme: {
                color: "#ea580c"
            },
            modal: {
                ondismiss: function() {
                    setIsProcessing(false);
                }
            }
        };

        try {
            const rzp = new (window as any).Razorpay(options);
            rzp.on('payment.failed', function (response: any){
                alert("Payment Failed: " + response.error.description);
                setIsProcessing(false);
            });
            rzp.open();
        } catch (e) {
            console.error("Razorpay Error", e);
            alert("Payment Gateway Error. Is the script loaded? Using Mock Success.");
            setTimeout(() => finalizeOrder(paymentMethod, 'MOCK_PAY_ID'), 1000);
        }
    }
  };

  const handleRating = (orderId: string, rating: number) => {
      store.rateOrder(orderId, rating);
      refreshData();
  };
  
  const trackOnMap = (order: Order) => {
      if (order.deliveryLat && order.deliveryLng) {
          window.open(`https://www.google.com/maps/search/?api=1&query=${order.deliveryLat},${order.deliveryLng}`, '_blank');
      }
  };

  const itemTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  // Determine if current cart vendor has discounts
  const cartVendor = cart.length > 0 ? store.getUsers().find(u => u.id === cart[0].vendorId || u.id === 'v1') : null;
  const isDiscountActive = cartVendor?.isDiscountEnabled;
  const discountAmount = isDiscountActive ? Math.round(itemTotal * 0.10) : 0;
  const finalItemTotal = itemTotal - discountAmount;
  const totalToPay = finalItemTotal + 25; // +5 platform + ~20 delivery base approx for display

  // Filter Products
  const filteredProducts = products.filter(p => {
      const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
  });

  const CategoryIcon = ({ cat }: { cat: Category }) => {
      switch(cat) {
          case Category.FOOD: return <Utensils size={18} />;
          case Category.GROCERY: return <ShoppingBag size={18} />;
          case Category.MEDICINE: return <Pill size={18} />;
          case Category.RIDES: return <Bike size={18} />;
          case Category.WHOLESALE: return <Box size={18} />;
          default: return <Store size={18} />;
      }
  };

  return (
    <div className="space-y-4 pb-20 relative">
        {/* Top Nav */}
        <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-100">
             <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2 text-gray-500">
                    <MapPin size={18} className="text-orange-600" />
                    <span className="text-sm font-medium truncate max-w-[150px]">Kavali, Nellore Dist.</span>
                </div>
                <div onClick={() => setActiveTab('wallet')} className="bg-orange-50 px-3 py-1 rounded-full text-orange-700 font-bold text-sm cursor-pointer flex items-center gap-2">
                    <span>₹{currentUser?.walletBalance.toFixed(0) || 0}</span>
                </div>
            </div>
        </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-gray-200">
        {['shop', 'orders', 'wallet'].map((tab) => (
             <button 
                key={tab}
                onClick={() => setActiveTab(tab as any)} 
                className={`pb-2 px-4 font-medium capitalize transition ${activeTab === tab ? 'text-orange-600 border-b-2 border-orange-600' : 'text-gray-400 hover:text-gray-600'}`}
            >
                {tab}
            </button>
        ))}
      </div>

      {activeTab === 'shop' && (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="sticky top-0 z-10 bg-gray-50 pt-2 pb-2">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                        type="text" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search biryani, medicines, groceries..."
                        className="w-full bg-white border border-gray-200 pl-10 pr-4 py-3 rounded-xl shadow-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none text-sm transition"
                    />
                </div>
            </div>

             {/* Categories */}
             <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                <button 
                    onClick={() => setSelectedCategory('ALL')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap text-sm font-bold transition ${selectedCategory === 'ALL' ? 'bg-gray-800 text-white shadow-lg' : 'bg-white border text-gray-600'}`}
                >
                    All
                </button>
                {Object.values(Category).map(cat => (
                    <button 
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap text-sm font-bold transition ${selectedCategory === cat ? 'bg-orange-600 text-white shadow-lg' : 'bg-white border text-gray-600'}`}
                    >
                        <CategoryIcon cat={cat} /> {cat}
                    </button>
                ))}
             </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Products Grid */}
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredProducts.length === 0 && (
                    <div className="col-span-full text-center py-10 text-gray-400">
                        <ShoppingBag size={48} className="mx-auto mb-2 opacity-20"/>
                        <p>No products found for "{searchQuery}"</p>
                    </div>
                )}
                {filteredProducts.map(product => (
                <div key={product.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex gap-4 hover:shadow-md transition">
                    <div className="w-24 h-24 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col flex-1">
                        <div className="flex justify-between items-start">
                             <div>
                                <h3 className="font-bold text-gray-800 line-clamp-1">{product.name}</h3>
                                <p className="text-xs text-gray-500 line-clamp-2 mb-1">{product.description}</p>
                             </div>
                             {product.category === Category.WHOLESALE && (
                                 <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">Wholesale</span>
                             )}
                        </div>
                        <div className="mt-auto flex justify-between items-center">
                            <span className="font-bold text-lg text-gray-900">₹{product.price}</span>
                            <button 
                                onClick={() => addToCart(product)}
                                className="bg-orange-100 text-orange-700 px-4 py-1.5 rounded-lg text-sm font-bold hover:bg-orange-200 active:scale-95 transition"
                            >
                                {product.isService ? 'Book' : 'ADD'}
                            </button>
                        </div>
                    </div>
                </div>
                ))}
            </div>

            {/* Cart */}
            {cart.length > 0 && (
                <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 shadow-[0_-5px_20px_rgba(0,0,0,0.1)] md:relative md:shadow-none md:border-none md:bg-transparent md:p-0 z-40">
                  <div className="bg-white md:p-4 md:rounded-xl md:shadow-sm md:border md:border-gray-200">
                    <div className="flex justify-between items-center mb-3">
                         <h2 className="font-bold text-lg flex items-center gap-2">
                            <ShoppingCart size={20} /> Cart ({cart.length})
                        </h2>
                        <button onClick={() => setCart([])} className="text-xs text-red-500 font-medium">Clear</button>
                    </div>
                   
                    <div className="space-y-2 mb-4 max-h-40 overflow-y-auto">
                        {cart.map(item => (
                            <div key={item.id} className="flex justify-between text-sm">
                                <span>{item.quantity}x {item.name}</span>
                                <span className="font-medium">₹{item.price * item.quantity}</span>
                            </div>
                        ))}
                    </div>

                    <div className="space-y-1 pt-3 border-t border-dashed text-sm mb-4">
                        <div className="flex justify-between text-gray-500">
                            <span>Item Total</span>
                            <span>₹{itemTotal}</span>
                        </div>
                        {isDiscountActive && (
                            <div className="flex justify-between text-green-600 font-medium">
                                <span>Festival Discount (10%)</span>
                                <span>- ₹{discountAmount}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-gray-500">
                             <span>Platform Fee</span>
                             <span>₹5</span>
                        </div>
                         <div className="flex justify-between font-bold text-lg text-gray-900 pt-2">
                             <span>To Pay (Approx)</span>
                             <span>₹{finalItemTotal + 25}</span>
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1">*Delivery fee calculated based on distance</p>
                    </div>

                    <button 
                        onClick={initiateOrder}
                        className="w-full bg-green-600 text-white py-3 rounded-xl font-bold text-lg shadow-lg hover:bg-green-700 transition"
                    >
                        Pay & Order
                    </button>
                  </div>
                </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayment && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-4">
              <div className="bg-white w-full max-w-md rounded-2xl p-6 relative animate-slide-up md:animate-scale-up">
                  <button onClick={() => setShowPayment(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X /></button>
                  
                  <h2 className="text-xl font-bold mb-4">Select Payment Method</h2>
                  <div className="bg-gray-50 p-4 rounded-lg mb-6 flex justify-between items-center">
                      <span className="text-gray-600">Amount to Pay</span>
                      <span className="text-2xl font-bold text-gray-900">₹{totalToPay}</span>
                  </div>

                  <div className="space-y-3 mb-6">
                      <button 
                        onClick={() => setPaymentMethod('UPI')}
                        className={`w-full flex items-center p-4 border rounded-xl transition ${paymentMethod === 'UPI' ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500' : 'border-gray-200 hover:border-gray-300'}`}
                      >
                          <div className="bg-blue-100 p-2 rounded-full mr-3 text-blue-600"><Smartphone size={20}/></div>
                          <div className="flex-1 text-left">
                              <p className="font-bold text-gray-800">UPI</p>
                              <p className="text-xs text-gray-500">Google Pay, PhonePe, Paytm</p>
                          </div>
                          {paymentMethod === 'UPI' && <Check className="text-orange-500" />}
                      </button>

                      <button 
                        onClick={() => setPaymentMethod('CARD')}
                        className={`w-full flex items-center p-4 border rounded-xl transition ${paymentMethod === 'CARD' ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500' : 'border-gray-200 hover:border-gray-300'}`}
                      >
                          <div className="bg-purple-100 p-2 rounded-full mr-3 text-purple-600"><CreditCard size={20}/></div>
                          <div className="flex-1 text-left">
                              <p className="font-bold text-gray-800">Credit / Debit Card</p>
                              <p className="text-xs text-gray-500">Visa, Mastercard, RuPay</p>
                          </div>
                           {paymentMethod === 'CARD' && <Check className="text-orange-500" />}
                      </button>

                      <button 
                        onClick={() => setPaymentMethod('COD')}
                        className={`w-full flex items-center p-4 border rounded-xl transition ${paymentMethod === 'COD' ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500' : 'border-gray-200 hover:border-gray-300'}`}
                      >
                          <div className="bg-green-100 p-2 rounded-full mr-3 text-green-600"><Banknote size={20}/></div>
                          <div className="flex-1 text-left">
                              <p className="font-bold text-gray-800">Cash on Delivery</p>
                              <p className="text-xs text-gray-500">Pay when you receive the order</p>
                          </div>
                           {paymentMethod === 'COD' && <Check className="text-orange-500" />}
                      </button>
                  </div>

                  <button 
                    onClick={confirmPaymentAndOrder}
                    disabled={isProcessing}
                    className="w-full bg-orange-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:bg-orange-700 transition flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                      {isProcessing ? (
                          <>
                            <Loader2 className="animate-spin" /> Processing...
                          </>
                      ) : (
                          `Pay ₹${totalToPay}`
                      )}
                  </button>
                  <p className="text-center text-[10px] text-gray-400 mt-4">Safe & Secure Payment via Razorpay</p>
              </div>
          </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {myOrders.length === 0 && <p className="text-gray-500 text-center py-10">No active orders.</p>}
          {myOrders.map(order => (
            <div key={order.id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
               <div className="flex justify-between items-start mb-4">
                 <div>
                    <h3 className="font-bold text-lg">#{order.id}</h3>
                    <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleString()}</p>
                 </div>
                 <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                    ${order.status === OrderStatus.DELIVERED ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}
                 `}>
                    {order.status}
                 </span>
               </div>
               
               <div className="flex justify-between text-sm mb-2 text-gray-600">
                   <span>Items</span>
                   <span>₹{order.itemTotal - order.discountAmount}</span>
               </div>
               <div className="flex justify-between text-sm mb-2 text-gray-600">
                   <div className="flex items-center gap-1">
                       <span>Delivery ({order.distanceKm} km)</span>
                       {order.rainyMode && <CloudRain size={12} className="text-blue-500"/>}
                       {order.peakMode && <Zap size={12} className="text-yellow-500"/>}
                   </div>
                   <span>₹{order.deliveryFee}</span>
               </div>
               <div className="flex justify-between font-bold text-lg border-t pt-2 mt-2">
                   <span>Total Paid ({order.paymentMethod})</span>
                   <span>₹{order.totalAmount}</span>
               </div>
               
               {/* Track on Map for Customer */}
               {order.status !== OrderStatus.DELIVERED && order.status !== OrderStatus.CANCELLED && (
                   <button 
                       onClick={() => trackOnMap(order)}
                       className="w-full mt-3 bg-gray-50 text-blue-600 py-2 rounded-lg font-bold text-sm border border-gray-200 hover:bg-gray-100 flex items-center justify-center gap-2"
                   >
                       <MapPin size={16} /> Track Order on Map
                   </button>
               )}

               {(order.status === OrderStatus.OUT_FOR_DELIVERY || order.status === OrderStatus.READY) && (
                 <div className="mt-4 bg-orange-50 border border-orange-100 p-3 rounded-lg flex justify-between items-center">
                    <span className="text-sm text-orange-800">Share OTP with delivery partner</span>
                    <span className="text-xl font-bold tracking-widest text-orange-900">{order.otp}</span>
                 </div>
               )}

               {order.status === OrderStatus.DELIVERED && !order.rating && (
                   <div className="mt-4 text-center">
                       <p className="text-sm text-gray-500 mb-2">Rate your experience</p>
                       <div className="flex justify-center gap-2">
                           {[1, 2, 3, 4, 5].map(star => (
                               <button key={star} onClick={() => handleRating(order.id, star)}>
                                   <Star size={24} className="text-gray-300 hover:text-yellow-400 hover:fill-yellow-400 transition" />
                               </button>
                           ))}
                       </div>
                   </div>
               )}
               {order.rating && (
                   <div className="mt-4 text-center text-sm text-yellow-600 font-bold">
                       You rated: {order.rating}★
                   </div>
               )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'wallet' && (
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-xl border border-gray-200 text-center">
                <h2 className="text-gray-500 font-medium mb-2">Current Balance</h2>
                <div className="text-4xl font-bold text-gray-900 mb-6">₹{currentUser?.walletBalance.toFixed(2)}</div>
                
                <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => alert("Payment Gateway (Razorpay/Paytm) would open here.")} className="bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition">
                        + Add Money
                    </button>
                    <button className="bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition">
                        History
                    </button>
                </div>
            </div>
            
            <div className="bg-gradient-to-r from-purple-500 to-indigo-600 p-6 rounded-xl text-white flex justify-between items-center">
                <div>
                    <h3 className="font-bold text-lg flex items-center gap-2"><Gift /> Refer & Earn</h3>
                    <p className="text-sm opacity-90">Invite friends to KAVALI ONE</p>
                </div>
                <button onClick={() => alert("Referral Code: KAVALI2024 copied!")} className="bg-white text-purple-600 px-4 py-2 rounded-lg font-bold text-sm shadow-lg">
                    Invite Now
                </button>
            </div>
          </div>
      )}
    </div>
  );
};