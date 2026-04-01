import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import StoreSelector from './pages/StoreSelector';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Profile from './pages/Profile';
import MyAccount from './pages/MyAccount';
import Support from './pages/Support';

import ErrorBoundary from './components/ErrorBoundary';

function AppContent() {
  try {
    const { user, selectedStore, loading, stores } = useAuth();
    
    console.log('App: State:', { user: user?.email, selectedStore: selectedStore?.name, loading, storesCount: stores.length });

    if (loading) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-orange-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }

    if (!user) {
      return <Login />;
    }

    if (!selectedStore) {
      return <StoreSelector />;
    }

    return (
      <Layout>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/account" element={<MyAccount />} />
            <Route path="/support" element={<Support />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
      </Layout>
    );
  } catch (error) {
    console.error('App: Crash in AppContent:', error);
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center text-white p-6 text-center">
        <div>
          <h1 className="text-2xl font-bold mb-4">Une erreur est survenue lors du chargement de l'application.</h1>
          <p className="text-zinc-500 mb-6">{error instanceof Error ? error.message : 'Erreur inconnue'}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-orange-600 px-6 py-2 rounded-lg font-bold"
          >
            Recharger la page
          </button>
        </div>
      </div>
    );
  }
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}
