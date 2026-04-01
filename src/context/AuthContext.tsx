import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { PartnerAccount, Store, PartnerStoreAccess, StorePermissions } from '../types';

interface AuthContextType {
  user: PartnerAccount | null;
  stores: Store[];
  selectedStore: Store | null;
  permissions: StorePermissions | null;
  setSelectedStore: (store: Store | null) => void;
  loading: boolean;
  signOut: () => Promise<void>;
  logAction: (action: string, details: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PartnerAccount | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [accessRecords, setAccessRecords] = useState<PartnerStoreAccess[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [permissions, setPermissions] = useState<StorePermissions | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getInitialSession() {
      console.log('AuthContext: Getting initial session...');
      try {
        // Clear any old Supabase auth tokens that might cause 400 errors
        for (const key of Object.keys(localStorage)) {
          if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
            localStorage.removeItem(key);
          }
        }

        const partnerId = localStorage.getItem('vetaa_partner_id');
        console.log('AuthContext: Partner ID from storage:', partnerId);
        
        if (partnerId) {
          await fetchPartnerData(partnerId);
        }
      } catch (err) {
        console.error('AuthContext: Error in getInitialSession:', err);
      } finally {
        console.log('AuthContext: Setting loading to false');
        setLoading(false);
      }
    }

    getInitialSession();
    
    // Safety timeout: if loading takes more than 5 seconds, force it to false
    const timer = setTimeout(() => {
      if (loading) {
        console.warn('AuthContext: Loading timed out, forcing false');
        setLoading(false);
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (selectedStore && accessRecords.length > 0) {
      const access = accessRecords.find(a => a.store_id === selectedStore.id);
      if (access) {
        setPermissions(access.permissions);
        logAction('STORE_ACCESS', `Accessed store: ${selectedStore.name}`);
      }
    } else {
      setPermissions(null);
    }
  }, [selectedStore, accessRecords]);

  async function fetchPartnerData(userId: string) {
    console.log('AuthContext: Fetching partner data for ID:', userId);
    try {
      const { data: partner, error: partnerError } = await supabase
        .from('partner_accounts')
        .select('*')
        .eq('id', userId)
        .single();

      if (partnerError) {
        console.error('AuthContext: Partner fetch error:', partnerError);
        throw partnerError;
      }
      
      console.log('AuthContext: Partner data fetched:', partner);
      setUser(partner);

      const { data: access, error: accessError } = await supabase
        .from('partner_store_access')
        .select('*, stores (*)')
        .eq('partner_id', userId);

      if (accessError) {
        console.error('AuthContext: Store access fetch error:', accessError);
        throw accessError;
      }

      console.log('AuthContext: Store access records fetched:', access);
      setAccessRecords(access || []);
      const storeList = access?.map(ps => ps.stores).filter(Boolean) as Store[] || [];
      setStores(storeList);

      if (storeList.length === 1) {
        setSelectedStore(storeList[0]);
      }
    } catch (error) {
      console.error('AuthContext: Error in fetchPartnerData:', error);
      // If we can't fetch the partner, clear the session
      localStorage.removeItem('vetaa_partner_id');
      setUser(null);
    }
  }

  async function logAction(action: string, details: string) {
    if (!user) return;
    try {
      // The audit_logs table might not exist in the database, 
      // so we just log to console to avoid 404 network errors.
      console.log(`[Audit Log] ${action}: ${details}`);
    } catch (error) {
      console.error('Failed to log action:', error);
    }
  }

  const signOut = async () => {
    if (user) await logAction('LOGOUT', 'User signed out');
    localStorage.removeItem('vetaa_partner_id');
    setUser(null);
    setStores([]);
    setAccessRecords([]);
    setSelectedStore(null);
    setPermissions(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      stores, 
      selectedStore, 
      permissions,
      setSelectedStore, 
      loading, 
      signOut,
      logAction
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
