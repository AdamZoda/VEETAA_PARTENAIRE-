import React from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { Store as StoreIcon, ChevronRight, LayoutGrid } from 'lucide-react';

export default function StoreSelector() {
  const { stores, setSelectedStore } = useAuth();

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center">
            <LayoutGrid className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Select a Store</h1>
            <p className="text-zinc-500 text-sm">Choose the store you want to manage today</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stores.map((store, index) => (
            <motion.button
              key={store.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => setSelectedStore(store)}
              className="group relative bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl hover:border-orange-500/50 transition-all text-left overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity">
                <ChevronRight className="text-orange-500 w-6 h-6" />
              </div>
              
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-zinc-800 rounded-xl flex items-center justify-center overflow-hidden border border-zinc-700">
                  {store.image_url ? (
                    <img src={store.image_url} alt={store.name} className="w-full h-full object-cover" />
                  ) : (
                    <StoreIcon className="text-zinc-500 w-8 h-8" />
                  )}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-lg font-bold text-white group-hover:text-orange-500 transition-colors">
                      {store.name}
                    </h3>
                    <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full uppercase tracking-widest font-bold">
                      {store.category_id || 'Retail'}
                    </span>
                  </div>
                  <p className="text-zinc-500 text-sm line-clamp-2 mb-3">
                    {store.description || 'Manage products, orders, and profile for this location.'}
                  </p>
                  <div className="flex items-center gap-4">
                    <span className="text-[10px] uppercase tracking-widest text-zinc-600 font-bold">
                      {store.is_active ? '● Active' : '○ Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-zinc-600 text-xs uppercase tracking-[0.2em]">
            Vetaa Multi-Store Management System
          </p>
        </div>
      </div>
    </div>
  );
}
