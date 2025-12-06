export enum Role {
  CUSTOMER = 'CUSTOMER',
  VENDOR = 'VENDOR',
  DELIVERY = 'DELIVERY',
  ADMIN = 'ADMIN',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  READY = 'READY',
  OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

export enum Category {
  FOOD = 'Food',
  GROCERY = 'Grocery',
  MEDICINE = 'Medicine',
  RETAIL = 'Retail',
  WHOLESALE = 'Wholesale',
  RIDES = 'Rides',
}

export interface Product {
  id: string;
  vendorId: string;
  name: string;
  price: number;
  description: string;
  image: string;
  category: string;
  isService?: boolean; // For rides/services
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Order {
  id: string;
  customerId: string;
  vendorId: string;
  deliveryPartnerId?: string;
  items: CartItem[];
  itemTotal: number;
  discountAmount: number; // For vendor offers
  deliveryFee: number;
  platformFee: number; // ₹5
  rainyMode?: boolean;
  peakMode?: boolean;
  totalAmount: number;
  status: OrderStatus;
  otp: string;
  createdAt: number;
  customerName: string;
  deliveryAddress: string;
  deliveryLat?: number;
  deliveryLng?: number;
  distanceKm: number; // For delivery calc
  rating?: number; // 1-5
  paymentMethod?: string; // UPI, COD, CARD
}

export interface User {
  id: string;
  phone: string;
  name: string;
  role: Role;
  walletBalance: number;
  isBlocked?: boolean;
  
  // Vendor/Delivery Specifics
  kycVerified: boolean;
  kycDocs?: {
    aadhaar?: string;
    pan?: string;
    dl?: string;
    rc?: string;
  };
  bankDetails?: {
    accountNumber: string;
    ifsc: string;
    holderName: string;
  };
  totalOrdersCompleted: number;
  averageRating: number;
  shopName?: string; // For vendors
  isDiscountEnabled?: boolean; // Vendor promo
}

// Economics Config
export const FEES = {
  ADMIN_COMMISSION_FROM_VENDOR: 5,
  PLATFORM_FEE_FROM_CUSTOMER: 5,
  DELIVERY_BASE_PAY: 20,
  DELIVERY_PER_KM: 5,
  RAINY_BONUS: 10,
  PEAK_BONUS: 5,
};