export type UserRole = 'customer' | 'dealer' | 'admin';

export type DealerStatus = 'pending' | 'approved' | 'rejected';

export type ProductCategory =
  | 'ro_purifier'
  | 'uv_purifier'
  | 'alkaline_purifier'
  | 'commercial_plant'
  | 'spare_filter';

export type BuyerRole = 'customer' | 'dealer';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'upi_transfer' | 'razorpay';

export type PaymentStatus =
  | 'pending'
  | 'verification_pending'
  | 'paid'
  | 'failed'
  | 'refunded';

export type IssueType =
  | 'installation'
  | 'filter_replacement'
  | 'routine_maintenance'
  | 'repair'
  | 'amc_renewal';

export type ServiceSlot = 'morning' | 'afternoon' | 'evening';

export type ServiceStatus =
  | 'requested'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface SavedAddress extends Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  isDefault?: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  dealerStatus: DealerStatus | null;
  companyName?: string;
  gstNumber?: string;
  businessAddress?: string;
  serviceArea?: string;
  address?: Address;
  savedAddresses?: SavedAddress[];
  fcmTokens?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DealerApplication {
  id: string;
  userId: string;
  applicantName: string;
  email: string;
  phone: string;
  companyName: string;
  gstNumber: string;
  businessAddress: string;
  city: string;
  state: string;
  estimatedMonthlyVolume: number;
  status: DealerStatus;
  reviewNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSpecifications {
  purificationStages: number;
  capacityLitersPerHour: number;
  storageCapacityLiters: number;
  warrantyMonths: number;
  tdsRange?: string;
  highlights: string[];
}

export interface Product {
  productId: string;
  name: string;
  sku: string;
  category: ProductCategory;
  description: string;
  customerPrice: number;
  mrpPrice?: number;
  stock: number;
  imageUrl: string;
  specifications: ProductSpecifications;
  active: boolean;
  featured?: boolean;
  isBestSeller?: boolean;
  rating?: number;
  reviewCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface DealerPricing {
  productId: string;
  dealerPrice: number;
  minimumOrderQuantity: number;
  updatedAt?: string;
}

export interface CatalogProduct extends Product {
  dealerPricing?: DealerPricing;
}

export interface CartItem {
  product: CatalogProduct;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface ShippingAddress extends Address {
  fullName: string;
  phone: string;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  buyerRole: BuyerRole;
  items: OrderItem[];
  subtotal: number;
  taxAmount?: number;
  shippingCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  razorpayOrderId?: string;
  orderStatus: OrderStatus;
  shippingAddress: ShippingAddress;
  notes?: string;
  statusHistory: OrderStatusEvent[];
  createdAt: string;
  updatedAt?: string;
}

export interface ServiceRequest {
  requestId: string;
  ticketNumber?: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  productName: string;
  issueType: IssueType;
  description: string;
  preferredDate: string;
  preferredSlot?: ServiceSlot;
  address: Address;
  status: ServiceStatus;
  assignedTechnician?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}
