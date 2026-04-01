import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { SupportTicket, SupportMessage } from '../types';
import { 
  LifeBuoy, 
  Plus, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ChevronRight,
  Send,
  X,
  ArrowLeft,
  User,
  ShieldCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

export default function Support() {
  const { user, selectedStore } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState({
    message: ''
  });

  useEffect(() => {
    if (user?.id) {
      fetchTickets();
      
      // Subscribe to real-time changes for the tickets list
      const ticketsChannel = supabase
        .channel('public:support_tickets')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'support_tickets'
          },
          () => {
            fetchTickets();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(ticketsChannel);
      };
    }
  }, [user?.id]);

  useEffect(() => {
    if (selectedTicket) {
      fetchMessages(selectedTicket.id);
      
      // Subscribe to real-time messages
      const channel = supabase
        .channel(`ticket-${selectedTicket.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'support_messages',
            filter: `ticket_id=eq.${selectedTicket.id}`
          },
          (payload) => {
            setMessages(prev => [...prev, payload.new as SupportMessage]);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [selectedTicket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  async function fetchTickets() {
    if (!user?.id) return;
    setLoading(true);
    try {
      const username = user.email?.split('@')[0];
      
      // Build the OR query dynamically to avoid matching everything if username is empty
      let orQuery = `driver_id.eq.${user.id}`;
      
      if (user.email) {
        orQuery += `,driver_name.eq.${user.email}`;
      }
      
      if (username) {
        // ilike is case-insensitive, so we don't need a separate uppercase check
        orQuery += `,driver_name.ilike.%${username}%`;
      }

      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .or(orQuery)
        .order('created_at', { ascending: false });

      if (error) throw error;
      console.log('Tickets found:', data?.length);
      setTickets(data || []);
    } catch (err) {
      console.error('Error fetching tickets:', err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchMessages(ticketId: string) {
    try {
      const { data, error } = await supabase
        .from('support_messages')
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);

    const displayName = user.email?.split('@')[0]?.toUpperCase() || user.email || 'Partner';

    try {
      const { error } = await supabase
        .from('support_tickets')
        .insert({
          driver_id: user.id,
          driver_name: displayName,
          description: formData.message,
          status: 'open',
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      setSuccess(true);
      setTimeout(() => {
        setShowNewTicketModal(false);
        setSuccess(false);
        setFormData({
          message: ''
        });
        fetchTickets();
      }, 2000);
    } catch (err) {
      console.error('Error submitting ticket:', err);
      alert('Failed to submit ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !selectedTicket || !newMessage.trim()) return;
    
    // Only allow sending if status is open or in_progress
    if (selectedTicket.status !== 'open' && selectedTicket.status !== 'in_progress') {
      alert('This ticket is closed. You cannot send more messages.');
      return;
    }

    const messageToSend = newMessage.trim();
    setNewMessage('');

    try {
      const { error } = await supabase
        .from('support_messages')
        .insert({
          ticket_id: selectedTicket.id,
          sender_type: 'driver',
          message: messageToSend,
          created_at: new Date().toISOString()
        });

      if (error) throw error;
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message.');
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <Clock size={14} className="text-blue-500" />;
      case 'in_progress': return <MessageSquare size={14} className="text-orange-500" />;
      case 'resolved': return <CheckCircle2 size={14} className="text-emerald-500" />;
      case 'closed': return <X size={14} className="text-zinc-500" />;
      default: return <AlertCircle size={14} className="text-zinc-500" />;
    }
  };

  const getStatusLabel = (status: string) => {
    return status.replace('_', ' ').toUpperCase();
  };

  return (
    <div className="space-y-8 h-[calc(100vh-160px)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Support & Assistance</h1>
          <p className="text-zinc-500">Need help? Open a ticket to contact our team.</p>
        </div>
        <button 
          onClick={() => setShowNewTicketModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-orange-600/20"
        >
          <Plus size={20} />
          Open New Ticket
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 min-h-0">
        {/* Left Column: Stats & Ticket List */}
        <div className={cn(
          "lg:col-span-1 flex flex-col gap-6 overflow-hidden",
          selectedTicket ? "hidden lg:flex" : "flex"
        )}>
          <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl shrink-0">
            <div className="w-12 h-12 bg-orange-600/10 border border-orange-600/20 rounded-xl flex items-center justify-center text-orange-600 mb-4">
              <LifeBuoy size={24} />
            </div>
            <h3 className="text-lg font-bold mb-2">How can we help?</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Our support team is available Monday to Friday, 9:00 AM - 6:00 PM.
            </p>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Your Recent Tickets</h3>
              <button 
                onClick={fetchTickets}
                className="text-[10px] font-bold text-orange-600 hover:text-orange-500 transition-colors uppercase tracking-widest flex items-center gap-1"
              >
                <Clock size={12} />
                Refresh
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
              {loading ? (
                <div className="flex items-center justify-center h-48">
                  <div className="w-6 h-6 border-2 border-orange-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : tickets.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 bg-zinc-900/30 border border-zinc-800 border-dashed rounded-3xl text-center p-8">
                  <MessageSquare size={32} className="text-zinc-700 mb-4" />
                  <h3 className="text-lg font-bold text-zinc-400">No tickets yet</h3>
                  <p className="text-zinc-500 text-sm mb-4">If you just created one, click below.</p>
                  <button 
                    onClick={fetchTickets}
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition-all"
                  >
                    Check again
                  </button>
                </div>
              ) : (
                tickets.map((ticket) => (
                  <motion.div
                    key={ticket.id}
                    onClick={() => setSelectedTicket(ticket)}
                    className={cn(
                      "bg-zinc-900/50 border p-5 rounded-2xl transition-all group cursor-pointer",
                      selectedTicket?.id === ticket.id ? "border-orange-600/50 bg-orange-600/5" : "border-zinc-800 hover:border-zinc-700"
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">#{ticket.id.slice(0, 8)}</span>
                      <div className="flex items-center gap-2 px-2 py-1 bg-zinc-950 border border-zinc-800 rounded-lg text-[10px] font-bold">
                        {getStatusIcon(ticket.status)}
                        <span className="text-zinc-300">{getStatusLabel(ticket.status)}</span>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-white group-hover:text-orange-500 transition-all line-clamp-1 mb-2">
                      {ticket.description}
                    </p>
                    <div className="text-[10px] text-zinc-500 font-bold">
                      {ticket.created_at ? format(new Date(ticket.created_at), 'MMM d, yyyy') : 'No date'}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Chat View */}
        <div className={cn(
          "lg:col-span-2 bg-zinc-950 border border-zinc-800 rounded-3xl flex flex-col overflow-hidden relative",
          !selectedTicket ? "hidden lg:flex items-center justify-center text-center p-12" : "flex"
        )}>
          {!selectedTicket ? (
            <div className="space-y-4">
              <div className="w-20 h-20 bg-zinc-900 border border-zinc-800 rounded-3xl flex items-center justify-center text-zinc-700 mx-auto">
                <MessageSquare size={40} />
              </div>
              <h3 className="text-xl font-bold text-zinc-400">Select a ticket to view chat</h3>
              <p className="text-zinc-600 text-sm max-w-xs mx-auto">Select one of your support tickets from the list to see the conversation and send messages.</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="p-6 border-b border-zinc-900 bg-zinc-900/30 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setSelectedTicket(null)}
                    className="lg:hidden p-2 hover:bg-zinc-800 rounded-xl text-zinc-400 transition-all"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-white">Ticket Support</h3>
                      <span className="text-xs text-zinc-500 font-mono">#{selectedTicket.id.slice(0, 8)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 px-2 py-0.5 bg-zinc-950 border border-zinc-800 rounded-full text-[10px] font-bold">
                        {getStatusIcon(selectedTicket.status)}
                        <span className="text-zinc-400">{getStatusLabel(selectedTicket.status)}</span>
                      </div>
                      <span className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                        Created {selectedTicket.created_at ? format(new Date(selectedTicket.created_at), 'MMM d, HH:mm') : 'No date'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center text-zinc-500">
                    <ShieldCheck size={20} />
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {/* Initial Description */}
                <div className="flex flex-col items-start max-w-[85%]">
                  <div className="flex items-center gap-2 mb-2 ml-1">
                    <div className="w-6 h-6 bg-zinc-800 rounded-lg flex items-center justify-center text-[10px] font-bold text-zinc-400">
                      <User size={12} />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">You (Initial Request)</span>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl rounded-tl-none text-sm text-zinc-200 leading-relaxed">
                    {selectedTicket.description}
                  </div>
                  <span className="text-[10px] text-zinc-600 mt-2 ml-1">
                    {selectedTicket.created_at ? format(new Date(selectedTicket.created_at), 'HH:mm') : ''}
                  </span>
                </div>

                {/* Chat Messages */}
                {messages.map((msg) => {
                  const isMe = msg.sender_type === 'driver';
                  return (
                    <div 
                      key={msg.id}
                      className={cn(
                        "flex flex-col max-w-[85%]",
                        isMe ? "ml-auto items-end" : "items-start"
                      )}
                    >
                      <div className={cn(
                        "flex items-center gap-2 mb-2",
                        isMe ? "flex-row-reverse mr-1" : "ml-1"
                      )}>
                        <div className={cn(
                          "w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold",
                          isMe ? "bg-orange-600 text-white" : "bg-zinc-800 text-zinc-400"
                        )}>
                          {isMe ? <User size={12} /> : <ShieldCheck size={12} />}
                        </div>
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                          {isMe ? 'You' : 'VETAA Support'}
                        </span>
                      </div>
                      <div className={cn(
                        "p-4 rounded-2xl text-sm leading-relaxed",
                        isMe 
                          ? "bg-orange-600 text-white rounded-tr-none shadow-lg shadow-orange-600/10" 
                          : "bg-zinc-900 border border-zinc-800 text-zinc-200 rounded-tl-none"
                      )}>
                        {msg.message}
                      </div>
                      <span className={cn(
                        "text-[10px] text-zinc-600 mt-2",
                        isMe ? "mr-1" : "ml-1"
                      )}>
                        {msg.created_at ? format(new Date(msg.created_at), 'HH:mm') : ''}
                      </span>
                    </div>
                  );
                })}

                {/* Admin Reply (Legacy field from support_tickets) */}
                {selectedTicket.admin_reply && (
                  <div className="flex flex-col items-start max-w-[85%]">
                    <div className="flex items-center gap-2 mb-2 ml-1">
                      <div className="w-6 h-6 bg-zinc-800 rounded-lg flex items-center justify-center text-[10px] font-bold text-zinc-400">
                        <ShieldCheck size={12} />
                      </div>
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">VETAA Support (Official Reply)</span>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl rounded-tl-none text-sm text-zinc-200 leading-relaxed italic">
                      {selectedTicket.admin_reply}
                    </div>
                    {selectedTicket.responded_at && (
                      <span className="text-[10px] text-zinc-600 mt-2 ml-1">
                        {selectedTicket.responded_at ? format(new Date(selectedTicket.responded_at), 'HH:mm') : ''}
                      </span>
                    )}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="p-6 border-t border-zinc-900 bg-zinc-900/30 shrink-0">
                {(selectedTicket.status === 'open' || selectedTicket.status === 'in_progress') ? (
                  <form onSubmit={handleSendMessage} className="flex items-center gap-4">
                    <input 
                      type="text"
                      placeholder="Type your message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-2xl px-6 py-4 text-sm text-white focus:outline-none focus:border-orange-600 transition-all"
                    />
                    <button 
                      type="submit"
                      disabled={!newMessage.trim()}
                      className="w-14 h-14 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl flex items-center justify-center transition-all shadow-lg shadow-orange-600/20"
                    >
                      <Send size={24} />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-center gap-2 p-4 bg-zinc-950 border border-zinc-800 rounded-2xl text-zinc-500 text-sm font-medium">
                    <AlertCircle size={18} />
                    This ticket is closed and cannot receive new messages.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* New Ticket Modal */}
      <AnimatePresence>
        {showNewTicketModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !submitting && setShowNewTicketModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-orange-600/10 border border-orange-600/20 rounded-2xl flex items-center justify-center text-orange-600">
                      <Plus size={24} />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">Open New Ticket</h2>
                      <p className="text-zinc-500 text-sm">Describe your issue and we'll help you out.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowNewTicketModal(false)}
                    disabled={submitting}
                    className="p-2 hover:bg-zinc-900 rounded-xl text-zinc-500 transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                {success ? (
                  <div className="py-12 flex flex-col items-center justify-center text-center">
                    <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center text-emerald-500 mb-6">
                      <CheckCircle2 size={40} />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">Ticket Submitted!</h3>
                    <p className="text-zinc-400">We've received your request and will get back to you soon.</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Message</label>
                      <textarea
                        required
                        rows={5}
                        placeholder="Describe your issue in detail..."
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-orange-500 transition-all resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full flex items-center justify-center gap-2 py-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold transition-all shadow-lg shadow-orange-600/20"
                    >
                      {submitting ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <Send size={18} />
                          Send Ticket
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
