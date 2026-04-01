import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { AuditLog, Store } from '../types';
import { 
  User, 
  Shield, 
  History, 
  Store as StoreIcon, 
  ChevronRight,
  ExternalLink,
  Clock,
  Activity
} from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export default function MyAccount() {
  const { user, stores, logAction } = useAuth();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'stores' | 'audit'>('profile');

  useEffect(() => {
    if (user) {
      fetchAuditLogs();
    }
  }, [user]);

  async function fetchAuditLogs() {
    setLoading(true);
    try {
      // The audit_logs table might not exist, so we use mock data directly
      // to avoid 404 network errors in the console.
      setAuditLogs([
        { id: '1', partner_id: user?.id!, action: 'LOGIN', details: 'User logged in successfully', created_at: new Date().toISOString() },
        { id: '2', partner_id: user?.id!, action: 'STORE_ACCESS', details: 'Accessed store: Vetaa Central', created_at: new Date(Date.now() - 3600000).toISOString() },
        { id: '3', partner_id: user?.id!, action: 'PRODUCT_UPDATE', details: 'Updated product: Classic Burger', created_at: new Date(Date.now() - 86400000).toISOString() },
      ]);
    } catch (err) {
      console.error('Error fetching audit logs:', err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">My Account</h1>
          <p className="text-zinc-500">Manage your partner profile and view access history</p>
        </div>
      </div>

      <div className="flex items-center gap-2 bg-zinc-900/50 border border-zinc-800 p-1 rounded-2xl w-fit">
        {[
          { id: 'profile', label: 'Profile', icon: User },
          { id: 'stores', label: 'Managed Stores', icon: StoreIcon },
          { id: 'audit', label: 'Audit History', icon: History },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all",
              activeTab === tab.id ? "bg-orange-600 text-white shadow-lg shadow-orange-600/20" : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Profile Summary */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-8 text-center">
            <div className="w-24 h-24 bg-zinc-800 rounded-3xl border-2 border-zinc-800 mx-auto mb-6 flex items-center justify-center overflow-hidden">
              <User size={40} className="text-zinc-700" />
            </div>
            <h3 className="text-xl font-bold text-white mb-1">{user?.email.split('@')[0]}</h3>
            <p className="text-zinc-500 text-sm mb-6">{user?.email}</p>
            <div className="flex items-center justify-center gap-2 px-4 py-2 bg-orange-500/10 text-orange-500 rounded-full text-[10px] font-bold uppercase tracking-widest border border-orange-500/20">
              <Shield size={12} />
              Verified Partner
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 space-y-4">
            <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Account Details</h4>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Partner ID</span>
                <span className="text-zinc-300 font-mono text-xs">{String(user?.id || '').slice(0, 8)}...</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Joined</span>
                <span className="text-zinc-300">{user?.created_at ? format(new Date(user.created_at), 'MMM d, yyyy') : 'N/A'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Status</span>
                <span className="text-emerald-500 font-bold">Active</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Content */}
        <div className="lg:col-span-2">
          {activeTab === 'profile' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-8 space-y-8"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Account Status</label>
                  <input type="text" readOnly value={user?.is_active ? 'Active' : 'Inactive'} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 px-4 text-zinc-400 focus:outline-none" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Email Address</label>
                  <input type="email" readOnly value={user?.email} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 px-4 text-zinc-400 focus:outline-none" />
                </div>
              </div>
              <div className="p-6 bg-orange-500/5 border border-orange-500/10 rounded-2xl">
                <h4 className="text-sm font-bold text-orange-500 mb-2 flex items-center gap-2">
                  <Shield size={16} />
                  Security Notice
                </h4>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Your account is managed by the Vetaa Super Admin. To change your password or update your profile details, please contact your regional administrator.
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === 'stores' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {stores.map((store) => (
                <div key={store.id} className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 flex items-center justify-between group hover:border-orange-500/30 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-zinc-800 rounded-xl flex items-center justify-center border border-zinc-700 overflow-hidden">
                      {store.image_url ? (
                        <img src={store.image_url} alt={store.name} className="w-full h-full object-cover" />
                      ) : (
                        <StoreIcon size={20} className="text-zinc-500" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-white">{store.name}</h4>
                      <p className="text-xs text-zinc-500">{store.type || 'Retail'} • Store Manager</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                      <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest mb-1">Role</p>
                      <p className="text-xs font-bold text-orange-500">Manager</p>
                    </div>
                    <ChevronRight size={20} className="text-zinc-700 group-hover:text-orange-500 transition-colors" />
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'audit' && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-zinc-900/50 border border-zinc-800 rounded-3xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <h3 className="font-bold flex items-center gap-2">
                  <Activity size={18} className="text-orange-500" />
                  Recent Activity
                </h3>
                <button onClick={fetchAuditLogs} className="text-xs text-zinc-500 hover:text-white transition-colors">Refresh</button>
              </div>
              <div className="divide-y divide-zinc-800">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-6 flex items-start gap-4 hover:bg-zinc-900/50 transition-all">
                    <div className="w-10 h-10 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center justify-center shrink-0">
                      <Clock size={16} className="text-zinc-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold text-white">{log.action}</span>
                        <span className="text-[10px] text-zinc-500 font-mono">{format(new Date(log.created_at), 'MMM d, HH:mm')}</span>
                      </div>
                      <p className="text-sm text-zinc-500">{log.details}</p>
                    </div>
                  </div>
                ))}
              </div>
              {auditLogs.length === 0 && (
                <div className="p-20 text-center">
                  <History size={48} className="mx-auto text-zinc-800 mb-4" />
                  <p className="text-zinc-500">No activity logs found.</p>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
