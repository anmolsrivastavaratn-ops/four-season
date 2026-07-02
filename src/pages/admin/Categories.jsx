import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { Plus, Trash, Edit3, ArrowUpDown, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Categories = () => {
  const { restaurant } = useAuth();
  const { showToast } = useToast();
  
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async (isBackground = false) => {
    if (!restaurant) {
      setLoading(false);
      return;
    }
    if (!isBackground) {
      setLoading(true);
    }
    try {
      const { data, error } = await supabase
        .from('menu_categories')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .order('sort_order', { ascending: true });

      if (!error && data) {
        setCategories(data);
        localStorage.setItem(`admin_categories_${restaurant.id}`, JSON.stringify(data));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (restaurant) {
      const cached = localStorage.getItem(`admin_categories_${restaurant.id}`);
      if (cached) {
        try {
          setCategories(JSON.parse(cached));
          setLoading(false);
          fetchCategories(true);
          return;
        } catch (e) {
          console.error(e);
        }
      }
      fetchCategories(false);
    }
  }, [restaurant]);

  const handleOpenCreate = () => {
    setEditCategory(null);
    setName('');
    setSortOrder((categories.length + 1).toString());
    setIsModalOpen(true);
  };

  const handleOpenEdit = (category) => {
    setEditCategory(category);
    setName(category.name);
    setSortOrder(category.sort_order.toString());
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !restaurant) return;
    setSubmitting(true);

    try {
      if (editCategory) {
        // Update
        const { error } = await supabase
          .from('menu_categories')
          .update({
            name,
            sort_order: parseInt(sortOrder) || 0
          })
          .eq('id', editCategory.id);

        if (error) throw error;
        showToast('Category updated!', 'success');
      } else {
        // Insert
        const { error } = await supabase
          .from('menu_categories')
          .insert({
            restaurant_id: restaurant.id,
            name,
            sort_order: parseInt(sortOrder) || 0
          });

        if (error) throw error;
        showToast('Category created!', 'success');
      }

      setIsModalOpen(false);
      fetchCategories(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (catId) => {
    if (!window.confirm('Are you sure you want to delete this category? All dishes in this category will be detached or deleted.')) return;
    
    try {
      const { error } = await supabase
        .from('menu_categories')
        .delete()
        .eq('id', catId);

      if (error) throw error;
      showToast('Category deleted successfully.', 'success');
      fetchCategories(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return <PageLoader message="Loading food categories..." />;
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">Menu Categories</h2>
          <p className="text-sm text-slate-400 mt-1">Structure food types to anchor scrolling on your mobile customer view</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="px-5 py-3 rounded-2xl bg-brand-500 hover:bg-brand-400 text-dark-950 font-bold text-sm flex items-center gap-1.5 shadow-lg shadow-brand-500/10 transition-transform active:scale-95 shrink-0"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Grid of Categories */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl">
        <AnimatePresence mode="popLayout">
          {categories.length === 0 ? (
            <div className="col-span-full py-12 text-center text-stone-500 bg-stone-50 border border-stone-200/60 rounded-2xl p-6">
              <Tag className="w-10 h-10 text-stone-400 mx-auto mb-2" />
              <p className="text-sm font-bold">No Categories Configured</p>
              <p className="text-xs text-stone-500 mt-1">Create categories like Mains, Appetizers, Drinks to organize your menu items.</p>
            </div>
          ) : (
            categories.map((cat, index) => (
              <motion.div
                key={cat.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', duration: 0.3 }}
                className="bg-white rounded-2xl flex items-center justify-between border border-stone-250 hover:border-orange-200 hover:shadow-md p-6 group transition-all"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="cat-priority-badge w-12 h-12 rounded-xl bg-[#DA291C] flex items-center justify-center font-display font-black text-lg shrink-0 shadow-sm shadow-[#DA291C]/25">
                    {cat.sort_order}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xl font-black text-[#DA291C] truncate">{cat.name}</h4>
                    <p className="text-xs text-stone-500 font-bold tracking-widest uppercase mt-1">Priority Order</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(cat)}
                    className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
                    title="Edit Category"
                  >
                    <Edit3 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 transition-colors"
                    title="Delete Category"
                  >
                    <Trash className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Reusable Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editCategory ? 'Edit Category' : 'Create Category'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Category Name</label>
            <input
              type="text"
              placeholder="e.g. Shakes & Mocktails"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Sorting Order (Sort Priority)</label>
            <input
              type="number"
              placeholder="e.g. 1"
              required
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
            />
            <p className="text-[10px] text-slate-500 mt-1">Lower numbers appear first on the digital menu page.</p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-gradient-to-tr from-brand-600 to-amber-500 hover:from-brand-500 hover:to-amber-400 text-dark-950 font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-brand-500/10"
          >
            {submitting ? (
              <div className="w-4 h-4 border-2 border-dark-950/20 border-t-dark-950 rounded-full animate-spin" />
            ) : (
              <span>Save Category Settings</span>
            )}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default Categories;
