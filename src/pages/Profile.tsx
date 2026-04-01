import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { 
  Store as StoreIcon, 
  Mail, 
  Phone, 
  MapPin, 
  Globe, 
  Camera,
  Save,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';

export default function Profile() {
  const { selectedStore, user, permissions } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: selectedStore?.name || '',
    description: selectedStore?.description || '',
    maps_url: selectedStore?.maps_url || '',
    image_url: selectedStore?.image_url || '',
    delivery_time_min: selectedStore?.delivery_time_min || 25,
    delivery_fee: selectedStore?.delivery_fee || 15.00,
  });

  const canEdit = permissions?.edit_profile;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('stores')
        .update({
          name: formData.name,
          description: formData.description,
          maps_url: formData.maps_url,
          image_url: formData.image_url,
          delivery_time_min: formData.delivery_time_min,
          delivery_fee: formData.delivery_fee,
        })
        .eq('id', selectedStore?.id);

      if (error) throw error;
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error updating store profile:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Store Profile</h1>
        <p className="text-zinc-500">Manage your store's public information and settings</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-8 text-center">
            <div className="relative w-32 h-32 mx-auto mb-6">
              <div className="w-full h-full bg-zinc-800 rounded-3xl border-2 border-zinc-800 overflow-hidden flex items-center justify-center">
                {selectedStore?.image_url ? (
                  <img src={selectedStore.image_url} alt={selectedStore.name} className="w-full h-full object-cover" />
                ) : (
                  <StoreIcon size={48} className="text-zinc-700" />
                )}
              </div>
              {canEdit && (
                <button className="absolute -bottom-2 -right-2 w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center text-white border-4 border-zinc-950 hover:bg-orange-500 transition-all">
                  <Camera size={18} />
                </button>
              )}
            </div>
            <h3 className="text-xl font-bold text-white mb-1">{selectedStore?.name}</h3>
            <p className="text-zinc-500 text-sm mb-6">Store ID: {selectedStore?.id}</p>
            
            <div className="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-500 rounded-full text-xs font-bold uppercase tracking-widest border border-emerald-500/20">
              <CheckCircle2 size={14} />
              Verified Partner
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-6 space-y-4">
            <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Quick Stats</h4>
            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-400">Total Products</span>
              <span className="text-sm font-bold text-white">124</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-400">Total Orders</span>
              <span className="text-sm font-bold text-white">1,842</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-zinc-400">Rating</span>
              <span className="text-sm font-bold text-orange-500">4.9/5.0</span>
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSave} className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Store Name</label>
                <div className="relative">
                  <StoreIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input 
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    disabled={!canEdit}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-orange-500 disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Google Maps URL</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input 
                    type="url" 
                    value={formData.maps_url}
                    onChange={(e) => setFormData({...formData, maps_url: e.target.value})}
                    disabled={!canEdit}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-orange-500 disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Delivery Time (min)</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input 
                    type="number" 
                    value={formData.delivery_time_min}
                    onChange={(e) => setFormData({...formData, delivery_time_min: parseInt(e.target.value)})}
                    disabled={!canEdit}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-orange-500 disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Delivery Fee (DH)</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input 
                    type="number" 
                    step="0.01"
                    value={formData.delivery_fee}
                    onChange={(e) => setFormData({...formData, delivery_fee: parseFloat(e.target.value)})}
                    disabled={!canEdit}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-orange-500 disabled:opacity-50"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Logo URL</label>
                <div className="relative">
                  <Camera className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} />
                  <input 
                    type="url" 
                    value={formData.image_url}
                    onChange={(e) => setFormData({...formData, image_url: e.target.value})}
                    disabled={!canEdit}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-orange-500 disabled:opacity-50"
                    placeholder="https://example.com/logo.png"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Store Description</label>
              <textarea 
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                disabled={!canEdit}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-orange-500 disabled:opacity-50 resize-none"
                placeholder="Tell customers about your store..."
              />
            </div>

            {canEdit && (
              <div className="flex items-center justify-between pt-6 border-t border-zinc-800">
                <p className="text-xs text-zinc-500 italic">Last updated: March 26, 2026</p>
                <button 
                  type="submit"
                  disabled={loading}
                  className="bg-orange-600 hover:bg-orange-500 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-orange-600/20 disabled:opacity-50"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                  {success ? 'Saved!' : 'Save Changes'}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
