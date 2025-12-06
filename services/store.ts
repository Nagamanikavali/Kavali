import { Order, OrderStatus, Product, Role, User, Category, FEES, CartItem } from '../types';

// Initial Mock Data
const INITIAL_PRODUCTS: Product[] = [
  { id: 'p1', vendorId: 'v1', name: 'Chicken Biryani', price: 250, description: 'Spicy dum biryani with raita. 🍗', image: 'https://picsum.photos/200/200?random=1', category: Category.FOOD },
  { id: 'p2', vendorId: 'v1', name: 'Paneer Butter Masala', price: 220, description: 'Creamy rich gravy. 🥘', image: 'https://picsum.photos/200/200?random=2', category: Category.FOOD },
  { id: 'p3', vendorId: 'v2', name: 'Fresh Tomatoes (1kg)', price: 40, description: 'Farm fresh red tomatoes. 🍅', image: 'https://picsum.photos/200/200?random=3', category: Category.GROCERY },
  { id: 'p4', vendorId: 'v2', name: 'Aashirvaad Atta (5kg)', price: 280, description: 'Whole wheat flour. 🌾', image: 'https://picsum.photos/200/200?random=4', category: Category.GROCERY },
  { id: 'p5', vendorId: 'v3', name: 'Paracetamol 650', price: 30, description: 'Fever reducer. 💊', image: 'https://picsum.photos/200/200?random=5', category: Category.MEDICINE },
  { id: 'p6', vendorId: 'v4', name: 'Bike Taxi', price: 40, description: 'Quick drop to nearby. 🏍️', image: 'https://picsum.photos/200/200?random=6', category: Category.RIDES, isService: true },
  { id: 'p7', vendorId: 'v4', name: 'Auto Rickshaw', price: 80, description: 'Safe ride for family. 🛺', image: 'https://picsum.photos/200/200?random=7', category: Category.RIDES, isService: true },
  { id: 'p8', vendorId: 'v5', name: 'Sona Masoori Rice (25kg)', price: 1200, description: 'Wholesale rice bag. 🍚', image: 'https://picsum.photos/200/200?random=8', category: Category.WHOLESALE },
  { id: 'p9', vendorId: 'v5', name: 'Kanchipuram Saree', price: 4500, description: 'Pure silk saree. 👘', image: 'https://picsum.photos/200/200?random=9', category: Category.RETAIL },
];

class StoreService {
  private usersKey = 'kavali_users';
  private productsKey = 'kavali_products';
  private ordersKey = 'kavali_orders';
  private currentUserKey = 'kavali_current_user';

  constructor() {
    if (!localStorage.getItem(this.productsKey)) {
      localStorage.setItem(this.productsKey, JSON.stringify(INITIAL_PRODUCTS));
    }
    if (!localStorage.getItem(this.ordersKey)) {
      localStorage.setItem(this.ordersKey, JSON.stringify([]));
    }
    this.ensureAdminExists();
  }

  private ensureAdminExists() {
      const users = this.getUsers();
      if (!users.find(u => u.role === Role.ADMIN)) {
          users.push({
              id: 'admin_001',
              phone: '9999999999',
              name: 'Super Admin',
              role: Role.ADMIN,
              walletBalance: 0, // Revenue wallet
              kycVerified: true,
              totalOrdersCompleted: 0,
              averageRating: 0
          });
          this.saveUsers(users);
      }
  }

  private sendNotification(title: string, body: string) {
    if (!("Notification" in window)) return;
    
    if (Notification.permission === "granted") {
       try {
        new Notification("KAVALI ONE: " + title, { body, icon: 'https://cdn-icons-png.flaticon.com/512/3075/3075977.png' });
       } catch (e) {
           console.log("Notification error", e);
       }
    } else if (Notification.permission !== "denied") {
       Notification.requestPermission().then(permission => {
           if (permission === "granted") {
               new Notification("KAVALI ONE: " + title, { body });
           }
       });
    }
  }

  // --- Auth & User ---
  login(phone: string, role: Role): User {
    const users = this.getUsers();
    let user = users.find(u => u.phone === phone && u.role === role);
    
    if (user?.isBlocked) {
        throw new Error("Account Blocked by Admin. Contact Support.");
    }

    if (!user) {
      user = {
        id: Math.random().toString(36).substr(2, 9),
        phone,
        name: `${role.charAt(0) + role.slice(1).toLowerCase()}`,
        role,
        walletBalance: role === Role.CUSTOMER ? 2000 : 0, // Give customer some starter money
        kycVerified: false,
        totalOrdersCompleted: 0,
        averageRating: 5.0,
        shopName: role === Role.VENDOR ? 'My Super Shop' : undefined
      };
      users.push(user);
      this.saveUsers(users);
    }
    localStorage.setItem(this.currentUserKey, JSON.stringify(user));
    return user;
  }

  getCurrentUser(): User | null {
    const u = localStorage.getItem(this.currentUserKey);
    return u ? JSON.parse(u) : null;
  }

  logout() {
    localStorage.removeItem(this.currentUserKey);
  }

  getUsers(): User[] {
    return JSON.parse(localStorage.getItem(this.usersKey) || '[]');
  }

  saveUsers(users: User[]) {
    localStorage.setItem(this.usersKey, JSON.stringify(users));
    const current = this.getCurrentUser();
    if (current) {
      const updated = users.find(u => u.id === current.id);
      if (updated) localStorage.setItem(this.currentUserKey, JSON.stringify(updated));
    }
  }

  updateUser(userId: string, updates: Partial<User>) {
      const users = this.getUsers();
      const idx = users.findIndex(u => u.id === userId);
      if (idx !== -1) {
          users[idx] = { ...users[idx], ...updates };
          this.saveUsers(users);
      }
  }

  updateUserKYC(userId: string, docs: { aadhaar?: string; pan?: string; dl?: string; rc?: string }) {
      const users = this.getUsers();
      const idx = users.findIndex(u => u.id === userId);
      if (idx !== -1) {
          users[idx] = {
              ...users[idx],
              kycVerified: true,
              kycDocs: { ...(users[idx].kycDocs || {}), ...docs }
          };
          this.saveUsers(users);
      }
  }

  updateUserBankDetails(userId: string, bankDetails: { accountNumber: string; ifsc: string; holderName: string }) {
      const users = this.getUsers();
      const idx = users.findIndex(u => u.id === userId);
      if (idx !== -1) {
          users[idx] = {
              ...users[idx],
              bankDetails: bankDetails
          };
          this.saveUsers(users);
      }
  }

  withdrawWallet(userId: string, amount: number) {
      const users = this.getUsers();
      const idx = users.findIndex(u => u.id === userId);
      if (idx === -1) throw new Error("User not found");
      
      if (users[idx].walletBalance < amount) throw new Error("Insufficient Balance");
      
      users[idx].walletBalance -= amount;
      this.saveUsers(users);
  }

  // --- Products ---
  getProducts(): Product[] {
    return JSON.parse(localStorage.getItem(this.productsKey) || '[]');
  }

  addProduct(product: Product) {
    const products = this.getProducts();
    products.push(product);
    localStorage.setItem(this.productsKey, JSON.stringify(products));
  }

  // --- Orders ---
  getOrders(): Order[] {
    return JSON.parse(localStorage.getItem(this.ordersKey) || '[]');
  }

  saveOrders(orders: Order[]) {
    localStorage.setItem(this.ordersKey, JSON.stringify(orders));
    window.dispatchEvent(new Event('storage'));
  }

  createOrder(customerId: string, items: CartItem[], rawItemTotal: number, vendorId: string, paymentMethod: string): Order {
    const users = this.getUsers();
    const vendor = users.find(u => u.id === vendorId || u.id === 'v1'); // Fallback to v1 for mock data matching

    // Check discounts
    let discountAmount = 0;
    if (vendor?.isDiscountEnabled) {
        discountAmount = Math.round(rawItemTotal * 0.10); // 10% Discount
    }
    const finalItemTotal = rawItemTotal - discountAmount;

    // Delivery Calc
    const distanceKm = Math.floor(Math.random() * 9) + 1;
    let deliveryFee = FEES.DELIVERY_BASE_PAY + (distanceKm * FEES.DELIVERY_PER_KM);
    
    // Random Bonus Simulation
    const isRainy = Math.random() > 0.8;
    const isPeak = Math.random() > 0.7;

    if (isRainy) deliveryFee += FEES.RAINY_BONUS;
    if (isPeak) deliveryFee += FEES.PEAK_BONUS;

    const platformFee = FEES.PLATFORM_FEE_FROM_CUSTOMER;
    const totalAmount = finalItemTotal + deliveryFee + platformFee;

    const customer = users.find(u => u.id === customerId);
    if (customer && paymentMethod !== 'COD') {
        // If simulated wallet payment, check balance (optional based on requirement, but for this mock we treat external payments as success)
        // For simplicity in this new payment flow, we assume payment gateway success adds "money" or just validates.
        // If we want to use internal wallet:
        // if (customer.walletBalance < totalAmount) { throw new Error("Insufficient Wallet Balance"); }
        // customer.walletBalance -= totalAmount;
    }

    // Generate Mock Location near Kavali
    const KAVALI_LAT = 14.9132;
    const KAVALI_LNG = 79.9930;
    const latOffset = (Math.random() - 0.5) * 0.04;
    const lngOffset = (Math.random() - 0.5) * 0.04;

    const orders = this.getOrders();
    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      customerId,
      vendorId, 
      items,
      itemTotal: rawItemTotal, // Store original price
      discountAmount,
      deliveryFee,
      platformFee,
      rainyMode: isRainy,
      peakMode: isPeak,
      totalAmount,
      status: OrderStatus.PENDING,
      otp: Math.floor(1000 + Math.random() * 9000).toString(),
      createdAt: Date.now(),
      customerName: customer?.name || 'Guest',
      deliveryAddress: '123, Mock Street, Kavali',
      deliveryLat: KAVALI_LAT + latOffset,
      deliveryLng: KAVALI_LNG + lngOffset,
      distanceKm,
      paymentMethod
    };
    orders.push(newOrder);
    this.saveOrders(orders);
    
    // Notify Vendor (Simulated)
    this.sendNotification("New Order Alert 🛍️", `Order #${newOrder.id} received! Value: ₹${newOrder.totalAmount}`);

    return newOrder;
  }

  updateOrderStatus(orderId: string, status: OrderStatus, deliveryPartnerId?: string) {
    const orders = this.getOrders();
    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) return;

    const order = orders[orderIndex];
    const prevStatus = order.status;
    order.status = status;
    if (deliveryPartnerId) order.deliveryPartnerId = deliveryPartnerId;

    if (status === OrderStatus.DELIVERED) {
        this.processWalletsAfterDelivery(order);
    }

    orders[orderIndex] = order;
    this.saveOrders(orders);

    // Notifications for Status Changes
    if (prevStatus !== status) {
        if (status === OrderStatus.ACCEPTED) {
            this.sendNotification("Order Accepted ✅", `Order #${orderId} has been accepted by the vendor.`);
        } else if (status === OrderStatus.READY) {
            // Notification for Delivery Partners in a real app, here acting as a general system alert
             this.sendNotification("Order Ready 🥡", `Order #${orderId} is ready for pickup.`);
        } else if (status === OrderStatus.OUT_FOR_DELIVERY) {
            this.sendNotification("Out for Delivery 🚴", `Order #${orderId} is on the way!`);
        } else if (status === OrderStatus.DELIVERED) {
            this.sendNotification("Delivered 📦", `Order #${orderId} has been delivered. Please rate your experience.`);
        }
    }
  }

  rateOrder(orderId: string, rating: number) {
      const orders = this.getOrders();
      const order = orders.find(o => o.id === orderId);
      if (order) {
          order.rating = rating;
          this.saveOrders(orders);
          
          // Update Vendor Rating
          const users = this.getUsers();
          const vendor = users.find(u => u.id === order.vendorId || u.id === 'v1');
          if (vendor) {
             // Simple moving average for mock
             const oldRating = vendor.averageRating || 5;
             vendor.averageRating = parseFloat(((oldRating + rating) / 2).toFixed(1));
             this.saveUsers(users);
          }
      }
  }

  private processWalletsAfterDelivery(order: Order) {
    const users = this.getUsers();
    
    // 1. Credit Vendor: (Item Total - Discount) - Admin Commission (₹5)
    const effectiveItemTotal = order.itemTotal - order.discountAmount;
    const vendor = users.find(u => u.id === order.vendorId || u.id === 'v1'); 
    if (vendor) {
        const vendorEarnings = effectiveItemTotal - FEES.ADMIN_COMMISSION_FROM_VENDOR;
        vendor.walletBalance += vendorEarnings;
        vendor.totalOrdersCompleted += 1;
    }

    // 2. Credit Delivery Partner
    if (order.deliveryPartnerId) {
        const partner = users.find(u => u.id === order.deliveryPartnerId);
        if (partner) {
            partner.walletBalance += order.deliveryFee;
            partner.totalOrdersCompleted += 1;
        }
    }

    // 3. Credit Admin: ₹5 from Vendor + ₹5 Platform Fee
    const admin = users.find(u => u.role === Role.ADMIN);
    if (admin) {
        admin.walletBalance += (FEES.ADMIN_COMMISSION_FROM_VENDOR + FEES.PLATFORM_FEE_FROM_CUSTOMER);
    }
    
    this.saveUsers(users);
  }
}

export const store = new StoreService();