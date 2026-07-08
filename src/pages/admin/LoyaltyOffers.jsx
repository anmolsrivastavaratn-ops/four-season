import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { Plus, Trash, Search, Gift, Users, Award, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const LoyaltyOffers = () => {
  const { restaurant } = useAuth();
  const { showToast } = useToast();

  // View States
  const [activeTab, setActiveTab] = useState('customers'); // 'customers' | 'offers'
  const [customers, setCustomers] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Offer Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pointsRequired, setPointsRequired] = useState('0');
  const [visitsRequired, setVisitsRequired] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const fetchLoyaltyData = useCallback(async (isBackground = false) => {
    if (!restaurant) {
      setLoading(false);
      return;
    }
    if (!isBackground) {
      setLoading(true);
    }
    try {
      // 1. Fetch customers
      const { data: custs } = await supabase
        .from('customers')
        .select('*')
        .eq('restaurant_id', restaurant.id);
      
      let custsWithPoints = [];
      // Load points info for each customer
      if (custs) {
        custsWithPoints = await Promise.all(
          custs.map(async (c) => {
            const { data: pts } = await supabase
              .from('loyalty_points')
              .select('*')
              .eq('restaurant_id', restaurant.id)
              .eq('customer_id', c.id)
              .single();
            return {
              ...c,
              points: pts ? pts.points : 0,
              visits: pts ? pts.visits_count : 0
            };
          })
        );
        setCustomers(custsWithPoints);
      }

      // 2. Fetch offers
      const { data: offs } = await supabase
        .from('offers')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false });
      setOffers(offs || []);

      localStorage.setItem(`admin_loyalty_custs_${restaurant.id}`, JSON.stringify(custsWithPoints));
      localStorage.setItem(`admin_loyalty_offs_${restaurant.id}`, JSON.stringify(offs || []));

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [restaurant]);

  useEffect(() => {
    if (restaurant) {
      const cachedCusts = localStorage.getItem(`admin_loyalty_custs_${restaurant.id}`);
      const cachedOffs = localStorage.getItem(`admin_loyalty_offs_${restaurant.id}`);
      if (cachedCusts && cachedOffs) {
        try {
          setCustomers(JSON.parse(cachedCusts));
          setOffers(JSON.parse(cachedOffs));
          setLoading(false);
          fetchLoyaltyData(true);
          return;
        } catch (e) {
          console.error(e);
        }
      }
      fetchLoyaltyData(false);
    }
  }, [restaurant, fetchLoyaltyData]);

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    if (!title || !restaurant) return;
    setSubmitting(true);

    try {
      const { error } = await supabase
        .from('offers')
        .insert({
          restaurant_id: restaurant.id,
          title,
          description,
          points_required: parseInt(pointsRequired) || 0,
          visits_required: parseInt(visitsRequired) || 0,
          is_active: true
        });

      if (error) throw error;
      showToast('Offer created successfully!', 'success');
      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setPointsRequired('0');
      setVisitsRequired('0');
      fetchLoyaltyData(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOffer = async (offerId) => {
    if (!window.confirm('Are you sure you want to delete this offer?')) return;
    
    try {
      const { error } = await supabase
        .from('offers')
        .delete()
        .eq('id', offerId);

      if (error) throw error;
      showToast('Offer deleted.', 'success');
      fetchLoyaltyData(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleOfferStatus = async (offer) => {
    try {
      const nextVal = !offer.is_active;
      const { error } = await supabase
        .from('offers')
        .update({ is_active: nextVal })
        .eq('id', offer.id);

      if (error) throw error;
      setOffers(prev => prev.map(o => o.id === offer.id ? { ...o, is_active: nextVal } : o));
      showToast(`Offer is now ${nextVal ? 'Active' : 'Draft'}`, 'info');
    } catch (err) {
      console.error('Failed to update offer status:', err);
      showToast('Failed to update offer status', 'error');
    }
  };

  const handleRedeemReset = async (customer) => {
    if (!window.confirm(`Are you sure you want to redeem rewards and reset loyalty balance (Points/Visits) to 0 for ${customer.name}?`)) {
      return;
    }

    try {
      // Reset points and visits in the loyalty_points table
      const { error } = await supabase
        .from('loyalty_points')
        .update({
          points: 0,
          visits_count: 0,
          updated_at: new Date().toISOString()
        })
        .eq('restaurant_id', restaurant.id)
        .eq('customer_id', customer.id);

      if (error) throw error;

      showToast(`Success! Milestone redeemed. Points/Visits reset to 0 for ${customer.name}.`, 'success');
      fetchLoyaltyData(true);
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Failed to redeem and reset loyalty status.', 'error');
    }
  };

  // Filter customers by search query
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.phone.includes(searchQuery)
  );

  if (loading) {
    return <PageLoader message="Loading loyalty schemes..." />;
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">Loyalty & Offers</h2>
          <p className="text-sm text-slate-400 mt-1">Manage customer points directories and publish milestone rewards</p>
        </div>
        {activeTab === 'offers' && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-3 rounded-2xl bg-brand-500 hover:bg-brand-400 text-dark-950 font-bold text-sm flex items-center gap-1.5 shadow-lg shadow-brand-500/10 transition-transform active:scale-95 shrink-0"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Create Offer</span>
          </button>
        )}
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-dark-800 gap-1">
        <button
          onClick={() => { setActiveTab('customers'); setSearchQuery(''); }}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all relative shrink-0 flex items-center gap-2
            ${activeTab === 'customers' 
              ? 'text-brand-400 bg-brand-500/10' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-dark-900/40'
            }
          `}
        >
          <Users className="w-4 h-4" />
          <span>Customer Directory ({customers.length})</span>
        </button>
        <button
          onClick={() => { setActiveTab('offers'); setSearchQuery(''); }}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all relative shrink-0 flex items-center gap-2
            ${activeTab === 'offers' 
              ? 'text-brand-400 bg-brand-500/10' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-dark-900/40'
            }
          `}
        >
          <Gift className="w-4 h-4" />
          <span>Milestone Offers ({offers.length})</span>
        </button>
      </div>

      {/* Content Renderers */}
      {activeTab === 'customers' ? (
        /* Customer Database view */
        <div className="space-y-4">
          {/* Search bar */}
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-3.5 text-slate-500 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search customers by name or phone..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 glass-input"
            />
          </div>

          <div className="glass-panel border border-dark-800/40 rounded-2xl overflow-hidden shadow-xl">
            {filteredCustomers.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <Users className="w-12 h-12 text-slate-650 mx-auto mb-3" />
                <p className="text-sm font-medium">No Customers Found</p>
                <p className="text-xs text-slate-650 mt-1">Diners appear here when they join loyalty on mobile menus.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-dark-900/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-dark-800">
                      <th className="p-5">Diner Profile</th>
                      <th className="p-5">Mobile Contact</th>
                      <th className="p-5 text-center">Visits Counter</th>
                      <th className="p-5 text-right">Points Balance</th>
                      <th className="p-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-800/40">
                    {filteredCustomers.map((cust) => (
                      <tr key={cust.id} className="hover:bg-dark-900/10 transition-colors">
                        <td className="p-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-brand-500/10 text-brand-400 font-display font-bold flex items-center justify-center text-sm border border-brand-500/15">
                              {cust.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-200 text-sm">{cust.name}</span>
                          </div>
                        </td>
                        <td className="p-5 font-mono text-xs text-slate-400">{cust.phone}</td>
                        <td className="p-5 text-center text-sm font-semibold text-slate-300">{cust.visits}</td>
                        <td className="p-5 text-right font-display font-bold text-base text-amber-400">
                          <span className="flex items-center justify-end gap-1.5">
                            <Sparkles className="w-4 h-4" />
                            <span>{cust.points} pts</span>
                          </span>
                        </td>
                        <td className="p-5 text-right">
                          <button
                            onClick={() => handleRedeemReset(cust)}
                            disabled={cust.points === 0 && cust.visits === 0}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all
                              ${cust.points > 0 || cust.visits > 0
                                ? 'bg-amber-500 hover:bg-amber-600 text-dark-950 shadow-md shadow-amber-500/10'
                                : 'bg-dark-850 text-slate-500 border border-dark-750 cursor-not-allowed'
                              }
                            `}
                          >
                            Redeem & Reset
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Milestone Offers view */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {offers.length === 0 ? (
              <div className="col-span-full py-16 text-center text-slate-500 bg-dark-900/10 border border-dark-800/40 rounded-2xl p-6">
                <Gift className="w-12 h-12 text-slate-650 mx-auto mb-3" />
                <p className="text-sm font-medium">No Active Loyalty Offers</p>
                <p className="text-xs text-slate-650 mt-1">Create offers like Free Milkshake (requires 5 visits) to engage diners.</p>
              </div>
            ) : (
              offers.map((offer) => (
                <motion.div
                  key={offer.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="glass-card flex flex-col justify-between border border-dark-800/40 hover:border-dark-700/60 p-5 group"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="p-2.5 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400">
                        <Award className="w-5 h-5" />
                      </div>
                      
                      <button
                        onClick={() => handleToggleOfferStatus(offer)}
                        className={`text-[9px] font-bold px-2.5 py-1 rounded-md border transition-colors 
                          ${offer.is_active
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-dark-850 text-slate-500 border-dark-700 hover:bg-dark-800'
                          }
                        `}
                      >
                        {offer.is_active ? 'Active' : 'Draft'}
                      </button>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-200">{offer.title}</h4>
                      <p className="text-xs text-slate-500 leading-snug mt-1">{offer.description || 'No description added.'}</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-dark-800/40 mt-5 flex justify-between items-center">
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Milestone Rule</p>
                      <p className="text-xs font-bold text-brand-400">
                        {offer.points_required > 0 ? `${offer.points_required} Points` : ''}
                        {offer.visits_required > 0 ? ` ${offer.visits_required} Visits` : ''}
                      </p>
                    </div>

                    <button
                      onClick={() => handleDeleteOffer(offer.id)}
                      className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500 hover:text-dark-950 text-rose-400 transition-colors opacity-0 group-hover:opacity-100"
                      title="Delete Offer"
                    >
                      <Trash className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Offer creator modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Loyalty Offer"
        size="md"
      >
        <form onSubmit={handleCreateOffer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Offer Title</label>
            <input
              type="text"
              placeholder="e.g. Free Strawberry Shake"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Description / Rules</label>
            <textarea
              placeholder="e.g. Visit 5 times to claim a free strawberry or chocolate milkshake on your next order."
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Points Required</label>
              <input
                type="number"
                placeholder="e.g. 100"
                value={pointsRequired}
                onChange={(e) => setPointsRequired(e.target.value)}
                className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Visits Required</label>
              <input
                type="number"
                placeholder="e.g. 5"
                value={visitsRequired}
                onChange={(e) => setVisitsRequired(e.target.value)}
                className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>
          </div>
          <p className="text-[10px] text-slate-500 leading-relaxed">Tip: Set points to 0 if the offer is strictly based on visit milestones, or visits to 0 if it is strictly points-redeemed.</p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-gradient-to-tr from-brand-600 to-amber-500 hover:from-brand-500 hover:to-amber-400 text-dark-950 font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-brand-500/10"
          >
            {submitting ? (
              <div className="w-4 h-4 border-2 border-dark-950/20 border-t-dark-950 rounded-full animate-spin" />
            ) : (
              <span>Publish Milestone Reward</span>
            )}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default LoyaltyOffers;
