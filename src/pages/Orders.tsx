import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Order } from '../types';
import { 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight,
  MoreHorizontal,
  Package,
  ArrowRight,
  ShoppingBag,
  X,
  Image as ImageIcon,
  Phone,
  MapPin,
  User,
  Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';

export default function Orders() {
  const { selectedStore, permissions } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const canManage = permissions?.manage_orders;

  useEffect(() => {
    if (selectedStore) {
      fetchOrders();
      
      // Real-time subscription
      const subscription = supabase
        .channel(`orders-${selectedStore.id}`)
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'orders',
          filter: `store_id=eq.${selectedStore.id}`
        }, () => {
          fetchOrders();
        })
        .subscribe();

      return () => {
        subscription.unsubscribe();
      };
    }
  }, [selectedStore]);

  async function fetchOrders() {
    setLoading(true);
    try {
      // Try to fetch with driver info, if table doesn't exist it will throw
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('store_id', selectedStore?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const { data: products } = await supabase
        .from('products')
        .select('id, name, price, image_url')
        .eq('store_id', selectedStore?.id);

      const productMap: Record<string, any> = {};
      products?.forEach(p => {
        if (p.id) productMap[p.id] = p;
        if (p.name) productMap[p.name] = p;
      });

      // Merge JSONB items with related products
      const processedOrders = (data || []).map(order => ({
        ...order,
        items: (Array.isArray(order.items) ? order.items : []).map((item: any) => {
            const product = productMap[item.product_id] || productMap[item.product_name];
            return {
              ...item,
              price: item.price || item.unit_price || product?.price || 0,
              image_url: item.image_url || product?.image_url
            };
          })
      }));

      setOrders(processedOrders);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  }

  async function updateOrderStatus(orderId: string, currentStatus: string) {
    const statusFlow: Record<string, string> = {
      'pending': 'preparing',
      'preparing': 'ready',
      'ready': 'on_the_way',
      'on_the_way': 'delivered',
      'delivered': 'delivered'
    };

    const nextStatus = statusFlow[currentStatus] || currentStatus;
    if (nextStatus === currentStatus) return;

    try {
      console.log(`Updating order ${orderId} status from ${currentStatus} to ${nextStatus}`);
      const { data, error } = await supabase
        .from('orders')
        .update({ status: nextStatus })
        .eq('id', orderId)
        .select();

      if (error) {
        console.error('Supabase update error details:', error);
        throw error;
      }
      
      console.log('Update successful:', data);
      
      // Update local state
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(prev => prev ? { ...prev, status: nextStatus } : null);
      }
    } catch (err: any) {
      console.error('Error updating order status:', err.message || err);
      alert(`Erreur lors de la mise à jour de la commande: ${err.message || 'Erreur inconnue'}`);
    }
  }

  const statusColors = {
    pending: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
    preparing: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    ready: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
    on_the_way: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
    delivered: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    cancelled: 'bg-red-500/10 text-red-500 border-red-500/20',
  };

  const safeFormatDate = (dateStr: string | undefined, formatStr: string) => {
    if (!dateStr) return '--:--';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return '--:--';
      return format(date, formatStr);
    } catch (e) {
      return '--:--';
    }
  };

  const filteredOrders = filter === 'all' ? orders : orders.filter(o => o.status === filter);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">My Orders</h1>
          <p className="text-zinc-500">Manage incoming orders in real-time</p>
        </div>
                <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-1 rounded-xl overflow-x-auto max-w-full">
          {['all', 'pending', 'preparing', 'ready', 'on_the_way', 'delivered'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap",
                filter === f ? "bg-zinc-800 text-white" : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              {String(f || '').replace('_', ' ') || f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[40vh]">
          <div className="w-8 h-8 border-4 border-orange-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order, index) => (
            <motion.div
              layout
              key={order.id || index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-700 transition-all group"
            >
              <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                <div className="flex-1 flex items-center gap-6">
                  <div className="w-12 h-12 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center justify-center text-zinc-500">
                    <Package size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-lg font-bold text-white">#{String(order.id || '').slice(0, 8) || 'N/A'}</h3>
                      <span className={cn(
                        "px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                        statusColors[order.status as keyof typeof statusColors] || 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'
                      )}>
                        {String(order.status || '').replace('_', ' ') || order.status || 'Unknown'}
                      </span>
                    </div>
                    <p className="text-zinc-500 text-sm">
                      {order.customer_name || 'Unknown Customer'} • {safeFormatDate(order.created_at, 'HH:mm')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-8 px-8 border-l border-zinc-800 hidden lg:flex">
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mb-1">Items</p>
                    <p className="text-sm font-bold text-white">{order.items?.length || 0} items</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mb-1">Total</p>
                    <p className="text-sm font-bold text-orange-500">{formatCurrency(order.total_final)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setSelectedOrder(order)}
                    className="flex-1 lg:flex-none px-6 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold rounded-xl transition-all"
                  >
                    Details
                  </button>
                  {canManage && order.status !== 'delivered' && order.status !== 'cancelled' && (
                    <button 
                      onClick={() => updateOrderStatus(order.id, order.status)}
                      className="flex-1 lg:flex-none px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                    >
                      Update Status
                      <ArrowRight size={16} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}

          {filteredOrders.length === 0 && (
            <div className="text-center py-20 bg-zinc-900/30 border border-dashed border-zinc-800 rounded-3xl">
              <ShoppingBag size={48} className="mx-auto text-zinc-800 mb-4" />
              <h3 className="text-xl font-bold text-zinc-500">No orders found</h3>
              <p className="text-zinc-600">Orders will appear here as they come in.</p>
            </div>
          )}
        </div>
      )}

      {/* Order Details Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] print-only"
            >
              {/* Header */}
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50 backdrop-blur-md sticky top-0 z-10 no-print">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-xl font-bold text-white">Order #{String(selectedOrder.id || '').slice(0, 8) || 'N/A'}</h2>
                    <span className={cn(
                      "px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                      statusColors[selectedOrder.status as keyof typeof statusColors] || 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20'
                    )}>
                      {String(selectedOrder.status || '').replace('_', ' ') || selectedOrder.status || 'Unknown'}
                    </span>
                  </div>
                  <p className="text-zinc-500 text-xs">Placed on {safeFormatDate(selectedOrder.created_at, 'MMMM d, yyyy • HH:mm')}</p>
                </div>
                <button 
                  onClick={() => setSelectedOrder(null)}
                  className="p-2 hover:bg-zinc-800 rounded-xl text-zinc-500 hover:text-white transition-all"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Print Header */}
              <div className="hidden print:block p-8 border-b-2 border-zinc-200 mb-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-3xl font-black uppercase tracking-tighter mb-2">{selectedStore?.name}</h1>
                    <p className="text-sm font-bold">BON DE COMMANDE #{String(selectedOrder.id || '').slice(0, 8) || 'N/A'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-1">Date</p>
                    <p className="text-sm font-bold">{safeFormatDate(selectedOrder.created_at, 'dd/MM/yyyy HH:mm')}</p>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Invoice Button (if available) */}
                {selectedOrder.store_invoice_base64 && (
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Package className="text-orange-500" size={20} />
                      <p className="text-sm font-bold text-white">Invoice available for this order</p>
                    </div>
                    <button 
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = `data:application/pdf;base64,${selectedOrder.store_invoice_base64}`;
                        link.download = `invoice-${String(selectedOrder.id || '').slice(0, 8)}.pdf`;
                        link.click();
                      }}
                      className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-lg transition-all"
                    >
                      Download PDF
                    </button>
                  </div>
                )}
                {/* Customer & Delivery Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Customer Information</h3>
                    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center text-zinc-500">
                          <User size={16} />
                        </div>
                        <div>
                          <p className="text-xs text-zinc-500 uppercase font-bold tracking-widest">Customer</p>
                          <p className="text-sm font-bold text-white">{selectedOrder.customer_name}</p>
                        </div>
                      </div>
                      {selectedOrder.phone && (
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center text-zinc-500">
                            <Phone size={16} />
                          </div>
                          <div>
                            <p className="text-xs text-zinc-500 uppercase font-bold tracking-widest">Phone</p>
                            <p className="text-sm text-zinc-400">{selectedOrder.phone}</p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center text-zinc-500 shrink-0">
                          <MapPin size={16} />
                        </div>
                        <div>
                          <p className="text-xs text-zinc-500 uppercase font-bold tracking-widest">Delivery Address / Note</p>
                          <p className="text-sm text-zinc-400 leading-relaxed">
                            {selectedOrder.delivery_note || 'No delivery instructions provided.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Livreur (Driver)</h3>
                    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                      {selectedOrder.assigned_driver_id ? (
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-orange-500/10 border border-orange-500/20 rounded-xl flex items-center justify-center text-orange-500">
                            <Truck size={24} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white">Driver Assigned</p>
                            <p className="text-xs text-zinc-500 mb-2">ID: {String(selectedOrder.assigned_driver_id || '').slice(0, 8)}</p>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-500 text-[8px] font-bold uppercase rounded-full border border-emerald-500/20">Active</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-4 text-center">
                          <Truck size={32} className="text-zinc-800 mb-2" />
                          <p className="text-sm text-zinc-500 font-medium">En attente d'un livreur...</p>
                          <p className="text-[10px] text-zinc-600">Le statut passera à "On the way" une fois assigné.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Order Items</h3>
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-zinc-900/50 border-b border-zinc-800">
                        <tr>
                          <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest w-16">Image</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Product</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-center">Qty</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-right">Price</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {selectedOrder.items?.map((item: any, index: number) => (
                          <tr key={item.id || index}>
                            <td className="px-4 py-4">
                              <div className="w-12 h-12 bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800 flex items-center justify-center">
                                {(() => {
                                  const imgData = item.image_url || (item.images_base64 && item.images_base64.length > 0 ? item.images_base64[0] : null);
                                  if (!imgData) return <ImageIcon size={16} className="text-zinc-700" />;
                                  
                                  const src = imgData.startsWith('http') || imgData.startsWith('data:') 
                                    ? imgData 
                                    : `data:image/png;base64,${imgData}`;
                                    
                                  return (
                                    <img 
                                      src={src} 
                                      alt={item.product_name || 'Product'} 
                                      className="w-full h-full object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  );
                                })()}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <p className="text-sm font-bold text-white">{item.product_name}</p>
                              {item.note && <p className="text-[10px] text-zinc-500 mt-1 italic">"{item.note}"</p>}
                            </td>
                            <td className="px-4 py-4 text-center">
                              <span className="px-2 py-1 bg-zinc-900 rounded-lg text-xs font-bold text-white">
                                x{item.quantity}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-right text-sm text-zinc-400">
                              {formatCurrency(item.price || item.unit_price || 0)}
                            </td>
                            <td className="px-4 py-4 text-right text-sm font-bold text-white">
                              {formatCurrency((item.price || item.unit_price || 0) * (item.quantity || 1))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Summary */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Payment Summary</h3>
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500">Subtotal</span>
                      <span className="text-white font-medium">{formatCurrency(selectedOrder.total_products)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500">Delivery Fee</span>
                      <span className="text-white font-medium">{formatCurrency(selectedOrder.delivery_fee)}</span>
                    </div>
                    <div className="pt-4 border-t border-zinc-800 flex justify-between items-center">
                      <span className="text-sm font-bold text-white uppercase tracking-widest">Total Final</span>
                      <span className="text-2xl font-bold text-orange-500">{formatCurrency(selectedOrder.total_final)}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <div className="px-3 py-1 bg-zinc-900 rounded-lg text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                        Paid via {String(selectedOrder.payment_method || '').replace('_', ' ') || selectedOrder.payment_method || 'Unknown'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-6 border-t border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky bottom-0 z-10 flex gap-4 no-print">
                {canManage && selectedOrder.status !== 'delivered' && selectedOrder.status !== 'cancelled' && (
                  <button 
                    onClick={() => updateOrderStatus(selectedOrder.id, selectedOrder.status)}
                    className="flex-1 bg-orange-600 hover:bg-orange-500 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-orange-600/20"
                  >
                    Update to {
                      selectedOrder.status === 'pending' ? 'Preparing' : 
                      selectedOrder.status === 'preparing' ? 'Ready' : 
                      selectedOrder.status === 'ready' ? 'On the Way' : 'Delivered'
                    }
                    <ArrowRight size={20} />
                  </button>
                )}
                  <button 
                    onClick={() => window.print()}
                    className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-4 rounded-2xl font-bold transition-all"
                  >
                    Print Order
                  </button>
                  <button 
                    onClick={() => setSelectedOrder(null)}
                    className="flex-1 bg-zinc-700 hover:bg-zinc-600 text-white py-4 rounded-2xl font-bold transition-all"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
}
