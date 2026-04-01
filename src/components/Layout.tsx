import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  Store as StoreIcon, 
  LogOut, 
  ChevronDown,
  Bell,
  Search,
  Menu,
  X,
  User as UserIcon,
  Settings,
  LifeBuoy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, stores, selectedStore, setSelectedStore, signOut, permissions } = useAuth();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const [isStoreSwitcherOpen, setIsStoreSwitcherOpen] = React.useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState(false);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/', show: permissions?.view_stats },
    { icon: Package, label: 'My Products', path: '/products', show: permissions?.manage_products },
    { icon: ShoppingBag, label: 'My Orders', path: '/orders', show: permissions?.manage_orders },
    { icon: StoreIcon, label: 'Store Profile', path: '/profile', show: permissions?.edit_profile },
    { icon: UserIcon, label: 'My Account', path: '/account', show: true },
    { icon: LifeBuoy, label: 'Support', path: '/support', show: true },
  ].filter(item => item.show);

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 80 }}
        className="fixed inset-y-0 left-0 bg-zinc-950 border-r border-zinc-900 z-50 hidden lg:flex flex-col"
      >
        <div className="p-6 flex items-center justify-between">
          <Link to="/" className={cn("font-bold tracking-tighter transition-all", isSidebarOpen ? "text-2xl" : "text-xl")}>
            {isSidebarOpen ? 'VETAA' : 'V'}
          </Link>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-zinc-500 hover:text-white transition-colors">
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex items-center gap-4 px-4 py-3 rounded-xl transition-all group",
                  isActive 
                    ? "bg-orange-600 text-white shadow-lg shadow-orange-600/20" 
                    : "text-zinc-500 hover:bg-zinc-900 hover:text-white"
                )}
              >
                <item.icon size={20} className={cn("shrink-0", isActive ? "text-white" : "group-hover:text-white")} />
                {isSidebarOpen && <span className="font-medium">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-900">
          <button 
            onClick={signOut}
            className="flex items-center gap-4 px-4 py-3 rounded-xl text-zinc-500 hover:bg-red-500/10 hover:text-red-500 transition-all w-full"
          >
            <LogOut size={20} className="shrink-0" />
            {isSidebarOpen && <span className="font-medium">Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className={cn("flex-1 transition-all", isSidebarOpen ? "lg:ml-[280px]" : "lg:ml-[80px]")}>
        {/* Header */}
        <header className="h-20 border-b border-zinc-900 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-40 px-8 flex items-center justify-between">
          <div className="flex items-center gap-6">
            {/* Store Switcher */}
            <div className="relative">
              <button 
                onClick={() => setIsStoreSwitcherOpen(!isStoreSwitcherOpen)}
                className="flex items-center gap-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-4 py-2 rounded-xl transition-all"
              >
                <div className="w-6 h-6 bg-orange-600 rounded flex items-center justify-center">
                  <StoreIcon size={14} className="text-white" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest leading-none mb-1">Store</p>
                  <p className="text-sm font-bold text-white leading-none">{selectedStore?.name}</p>
                </div>
                <ChevronDown size={16} className={cn("text-zinc-500 transition-transform", isStoreSwitcherOpen && "rotate-180")} />
              </button>

              <AnimatePresence>
                {isStoreSwitcherOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full left-0 mt-2 w-64 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-2 overflow-hidden"
                  >
                    {stores.map((store) => (
                      <button
                        key={store.id}
                        onClick={() => {
                          setSelectedStore(store);
                          setIsStoreSwitcherOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-left",
                          selectedStore?.id === store.id 
                            ? "bg-orange-600/10 text-orange-500" 
                            : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                        )}
                      >
                        <StoreIcon size={16} />
                        <span className="font-medium text-sm">{store.name}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="hidden md:flex items-center bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 w-64">
              <Search size={16} className="text-zinc-600" />
              <input 
                type="text" 
                placeholder="Search portal..." 
                className="bg-transparent border-none focus:ring-0 text-sm ml-2 w-full text-zinc-300"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-xl transition-all relative">
              <Bell size={20} />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-orange-500 rounded-full border-2 border-zinc-950"></span>
            </button>
            <div className="relative flex items-center gap-3 pl-4 border-l border-zinc-900">
              <button 
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-3 hover:bg-zinc-900 p-1 rounded-xl transition-all"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-white">{user?.email?.split('@')[0] || 'User'}</p>
                  <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest">Partner</p>
                </div>
                <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center border border-zinc-700 overflow-hidden">
                  <span className="text-sm font-bold text-zinc-400">
                    {user?.email?.[0]?.toUpperCase() || 'U'}
                  </span>
                </div>
                <ChevronDown size={14} className={cn("text-zinc-500 transition-transform", isUserMenuOpen && "rotate-180")} />
              </button>

              <AnimatePresence>
                {isUserMenuOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full right-0 mt-2 w-56 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-2 z-50"
                  >
                    <Link 
                      to="/account" 
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all text-sm"
                    >
                      <UserIcon size={16} />
                      My Account
                    </Link>
                    <Link 
                      to="/support" 
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all text-sm"
                    >
                      <LifeBuoy size={16} />
                      Support
                    </Link>
                    <Link 
                      to="/settings" 
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl text-zinc-400 hover:bg-zinc-800 hover:text-white transition-all text-sm"
                    >
                      <Settings size={16} />
                      Settings
                    </Link>
                    <div className="h-px bg-zinc-800 my-2 mx-2" />
                    <button 
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 hover:bg-red-500/10 transition-all text-sm text-left"
                    >
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
