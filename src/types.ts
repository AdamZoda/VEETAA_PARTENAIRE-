export interface PartnerAccount {
  id: string;
  email: string;
  password?: string;
  permissions: StorePermissions;
  is_active: boolean;
  created_at: string;
  max_stores: number;
  current_stores_count: number;
  deleted_at?: string | null;
  deletion_reason?: string | null;
}

export interface Store {
  id: string;
  category_id: string;
  name: string;
  type: string;
  image_url?: string;
  menu_image_url?: string;
  is_open: boolean;
  rating: number;
  delivery_time_min: number;
  delivery_fee: number;
  description?: string;
  maps_url?: string;
  created_at: string;
  is_active: boolean;
  is_featured: boolean;
  has_products: boolean;
  is_new: boolean;
  sub_category?: string;
  latitude?: number;
  longitude?: number;
  user_visible_fields?: string[];
  user_field_labels?: Record<string, string>;
  is_deleted: boolean;
}

export interface StorePermissions {
  manage_products: boolean;
  manage_orders: boolean;
  edit_profile: boolean;
  view_stats: boolean;
}

export interface PartnerStoreAccess {
  id: string;
  partner_id: string;
  store_id: string;
  permissions: StorePermissions;
  assigned_at: string;
  stores?: Store;
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  price: number;
  image_url?: string;
  description?: string;
  is_available: boolean;
  created_at: string;
  product_images?: string[];
  price_editable: boolean;
  user_visible_fields?: string[];
  user_field_labels?: Record<string, string>;
}

export interface Order {
  id: string;
  user_id?: string;
  store_id?: string;
  status: string;
  total_products: number;
  delivery_fee: number;
  total_final: number;
  payment_method: string;
  payment_receipt_base64?: string;
  prescription_base64?: string;
  text_order_notes?: string;
  delivery_lat?: number;
  delivery_lng?: number;
  store_rating?: number;
  driver_rating?: number;
  customer_name?: string;
  store_name?: string;
  category_name?: string;
  items: any; // jsonb
  assigned_driver_id?: string;
  created_at: string;
  status_history?: any[];
  phone?: string;
  is_archived: boolean;
  delivery_note?: string;
  store_invoice_base64?: string;
  custom_images_base64?: string[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  store_id?: string;
  store_name?: string;
  product_id?: string;
  product_name?: string;
  price: number;
  quantity: number;
  note?: string;
  images_base64?: string[];
  created_at: string;
}

export interface SupportTicket {
  id: string;
  driver_id: string;
  driver_name?: string;
  driver_phone?: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
  admin_reply?: string;
  responded_at?: string;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_type: 'driver' | 'admin';
  message: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  partner_id: string;
  store_id?: string;
  action: string;
  details: string;
  ip_address?: string;
  created_at: string;
}

export interface DashboardStats {
  dailySales: number;
  orderCount24h: number;
  orderCount7d: number;
  orderCount30d: number;
  customerCount: number;
  topItems: { name: string; sales: number }[];
  salesHistory: { date: string; amount: number }[];
}
