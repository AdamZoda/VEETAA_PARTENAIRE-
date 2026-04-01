import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { DashboardStats } from '../types';
import { 
  TrendingUp, 
  ShoppingBag, 
  Users, 
  DollarSign,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { formatCurrency, cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { selectedStore } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (selectedStore) {
      fetchDashboardData();
    }
  }, [selectedStore]);

  async function fetchDashboardData() {
    if (!selectedStore) return;
    setLoading(true);
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

      // Daily Sales
      const { data: dailyOrders, error: dailyError } = await supabase
        .from('orders')
        .select('total_final')
        .eq('store_id', selectedStore.id)
        .gte('created_at', oneDayAgo);
      
      if (dailyError) throw dailyError;
      const dailySales = dailyOrders?.reduce((sum, order) => sum + (Number(order.total_final) || 0), 0) || 0;

      // Order Counts
      const { count: orderCount24h, error: count24Error } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('store_id', selectedStore.id)
        .gte('created_at', oneDayAgo);
      
      if (count24Error) throw count24Error;

      const { count: orderCount7d, error: count7Error } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('store_id', selectedStore.id)
        .gte('created_at', sevenDaysAgo);
      
      if (count7Error) throw count7Error;

      const { count: orderCount30d, error: count30Error } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('store_id', selectedStore.id)
        .gte('created_at', thirtyDaysAgo);
      
      if (count30Error) throw count30Error;

      // Sales History (Last 7 days)
      const { data: historyOrders, error: historyError } = await supabase
        .from('orders')
        .select('total_final, created_at, items')
        .eq('store_id', selectedStore.id)
        .gte('created_at', sevenDaysAgo)
        .order('created_at', { ascending: true });

      if (historyError) throw historyError;

      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const salesByDay: Record<string, number> = {};
      
      // Initialize last 7 days with 0
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        salesByDay[days[d.getDay()]] = 0;
      }

      historyOrders?.forEach(order => {
        const d = new Date(order.created_at);
        const dayName = days[d.getDay()];
        if (salesByDay[dayName] !== undefined) {
          salesByDay[dayName] += Number(order.total_final) || 0;
        }
      });

      const salesHistory = Object.entries(salesByDay).map(([date, amount]) => ({ date, amount }));

      // Top Items
      const itemCounts: Record<string, number> = {};
      
      historyOrders?.forEach(order => {
        if (Array.isArray(order.items)) {
          order.items.forEach((item: any) => {
            const name = item.product_name || item.name || 'Unknown Item';
            itemCounts[name] = (itemCounts[name] || 0) + (Number(item.quantity) || 1);
          });
        }
      });

      const topItems = Object.entries(itemCounts)
        .map(([name, sales]) => ({ name, sales }))
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5);

      // Customer Count (Unique user_id)
      const { data: customers, error: customerError } = await supabase
        .from('orders')
        .select('user_id')
        .eq('store_id', selectedStore.id);
      
      if (customerError) throw customerError;
      const uniqueCustomers = new Set(customers?.map(c => c.user_id).filter(Boolean)).size;

      setStats({
        dailySales,
        orderCount24h: orderCount24h || 0,
        orderCount7d: orderCount7d || 0,
        orderCount30d: orderCount30d || 0,
        customerCount: uniqueCustomers || 0,
        topItems: topItems.length > 0 ? topItems : [
          { name: 'No data yet', sales: 0 }
        ],
        salesHistory
      });
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-orange-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const cards = [
    { label: 'Daily Sales', value: formatCurrency(stats?.dailySales || 0), icon: DollarSign, trend: '+12.5%', trendUp: true, color: 'text-emerald-500' },
    { label: 'Orders (24h)', value: stats?.orderCount24h || 0, icon: ShoppingBag, trend: '+8.2%', trendUp: true, color: 'text-orange-500' },
    { label: 'Active Customers', value: stats?.customerCount.toLocaleString() || '0', icon: Users, trend: '-2.4%', trendUp: false, color: 'text-blue-500' },
    { label: 'Orders (30d)', value: stats?.orderCount30d.toLocaleString() || '0', icon: TrendingUp, trend: '+4.1%', trendUp: true, color: 'text-purple-500' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Dashboard</h1>
        <p className="text-zinc-500">Overview of {selectedStore?.name} performance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-2 rounded-xl bg-zinc-950 border border-zinc-800", card.color)}>
                <card.icon size={20} />
              </div>
              <div className={cn("flex items-center gap-1 text-xs font-bold", card.trendUp ? "text-emerald-500" : "text-red-500")}>
                {card.trendUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {card.trend}
              </div>
            </div>
            <p className="text-zinc-500 text-xs uppercase tracking-widest font-bold mb-1">{card.label}</p>
            <h3 className="text-2xl font-bold text-white">{card.value}</h3>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sales Chart */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="lg:col-span-2 bg-zinc-900/50 border border-zinc-800 p-8 rounded-3xl"
        >
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-bold">Sales Overview</h3>
              <p className="text-zinc-500 text-sm">Weekly revenue performance</p>
            </div>
            <select className="bg-zinc-950 border border-zinc-800 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-orange-500">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.salesHistory}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#18181b" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#52525b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                />
                <YAxis 
                  stroke="#52525b" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="amount" 
                  stroke="#ea580c" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorSales)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Top Items */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-3xl"
        >
          <h3 className="text-lg font-bold mb-6">Top Selling Items</h3>
          <div className="space-y-6">
            {stats?.topItems.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center text-xs font-bold text-zinc-500">
                    0{index + 1}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{item.name}</p>
                    <p className="text-xs text-zinc-500">{item.sales} sales</p>
                  </div>
                </div>
                  <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-x-hidden">
                    <div 
                      className="h-full bg-orange-600 rounded-full" 
                      style={{ width: `${stats.topItems[0].sales > 0 ? (item.sales / stats.topItems[0].sales) * 100 : 0}%` }}
                    ></div>
                  </div>
              </div>
            ))}
          </div>
          
          <button className="w-full mt-8 py-3 border border-zinc-800 rounded-xl text-sm font-bold text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all">
            View Full Report
          </button>
        </motion.div>
      </div>
    </div>
  );
}
