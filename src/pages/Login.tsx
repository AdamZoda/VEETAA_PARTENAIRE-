import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { motion } from 'motion/react';
import { LogIn, Mail, Lock, Loader2 } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Query the partner_accounts table directly as requested
      const { data: partner, error: partnerError } = await supabase
        .from('partner_accounts')
        .select('*')
        .eq('email', email)
        .eq('password', password)
        .single();

      if (partnerError || !partner) {
        console.error('Manual Auth Error:', partnerError);
        throw new Error('Identifiants invalides dans la table partner_accounts.');
      }
      
      if (!partner.id) {
        console.error('Login Error: Partner ID is missing');
        throw new Error('Erreur interne: ID du partenaire manquant.');
      }
      
      console.log('Login successful (Manual Table):', partner);
      
      // Persist the session manually since we are bypassing Supabase Auth
      localStorage.setItem('vetaa_partner_id', partner.id);
      
      // Force a reload to trigger AuthContext update
      window.location.href = '/';
    } catch (err: any) {
      console.error('Login catch error:', err);
      
      let errorMessage = err.message || 'Failed to login';
      
      if (errorMessage.includes('Identifiants invalides')) {
        errorMessage = 'Email ou mot de passe incorrect dans la table des partenaires.';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white tracking-tighter mb-2">VETAA</h1>
          <p className="text-zinc-400 uppercase text-xs tracking-[0.2em]">Partner Portal</p>
        </div>

        <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-2xl backdrop-blur-xl">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
                  placeholder="partner@vetaa.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center mt-8 text-zinc-500 text-sm">
          Protected by Vetaa Security. Access restricted to authorized partners.
        </p>
      </motion.div>
    </div>
  );
}
