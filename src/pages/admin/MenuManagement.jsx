import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageLoader } from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import { Plus, Trash, Edit3, Search, Utensils, Check, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';



const MenuManagement = () => {
  const { restaurant, settings } = useAuth();
  const { showToast } = useToast();

  // Data states
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal controllers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [variants, setVariants] = useState([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const fetchMenuData = async (isBackground = false) => {
    if (!restaurant) {
      setLoading(false);
      return;
    }
    if (!isBackground) {
      setLoading(true);
    }
    try {
      // 1. Categories (for linking items)
      const { data: cats } = await supabase
        .from('menu_categories')
        .select('*')
        .eq('restaurant_id', restaurant.id);
      setCategories(cats || []);

      // 2. Menu items
      const { data: menu } = await supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false });
      setItems(menu || []);

      localStorage.setItem(`admin_menu_cats_${restaurant.id}`, JSON.stringify(cats || []));
      localStorage.setItem(`admin_menu_items_${restaurant.id}`, JSON.stringify(menu || []));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (restaurant) {
      const cachedCats = localStorage.getItem(`admin_menu_cats_${restaurant.id}`);
      const cachedItems = localStorage.getItem(`admin_menu_items_${restaurant.id}`);
      if (cachedCats && cachedItems) {
        try {
          setCategories(JSON.parse(cachedCats));
          setItems(JSON.parse(cachedItems));
          setLoading(false);
          fetchMenuData(true);
          return;
        } catch (e) {
          console.error(e);
        }
      }
      fetchMenuData(false);
    }
  }, [restaurant]);

  const handleOpenCreate = () => {
    setEditItem(null);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setDescription('');
    setPrice('');
    setVariants([]);
    setIsAvailable(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditItem(item);
    setName(item.name);
    setCategoryId(item.category_id);
    setDescription(item.description || '');
    setPrice(item.price.toString());
    setVariants(item.variants || []);
    setIsAvailable(item.is_available);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !categoryId || !restaurant) return;
    if (variants.length === 0 && !price) return;
    setSubmitting(true);

    const priceNum = parseFloat(price);
    if (variants.length === 0 && (isNaN(priceNum) || priceNum < 0)) {
      showToast('Please enter a valid positive price.', 'warning');
      setSubmitting(false);
      return;
    }

    const finalPrice = variants.length > 0 
      ? Math.min(...variants.map(v => parseFloat(v.price) || 0))
      : priceNum;

    try {
      if (editItem) {
        // Update
        const { error } = await supabase
          .from('menu_items')
          .update({
            category_id: categoryId,
            name,
            description,
            price: finalPrice,
            variants,
            is_available: isAvailable
          })
          .eq('id', editItem.id);

        if (error) throw error;
        showToast('Dish updated!', 'success');
      } else {
        // Insert
        const { error } = await supabase
          .from('menu_items')
          .insert({
            restaurant_id: restaurant.id,
            category_id: categoryId,
            name,
            description,
            price: finalPrice,
            variants,
            is_available: isAvailable
          });

        if (error) throw error;
        showToast('Dish added to menu!', 'success');
      }

      setIsModalOpen(false);
      fetchMenuData(true);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      const nextVal = !item.is_available;
      const { error } = await supabase
        .from('menu_items')
        .update({ is_available: nextVal })
        .eq('id', item.id);

      if (error) throw error;
      
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_available: nextVal } : i));
      showToast(`${item.name} is now ${nextVal ? 'Available' : 'Sold Out'}`, 'info');
    } catch (err) {
      showToast('Failed to update availability', 'error');
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to remove this item from your menu?')) return;
    
    try {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;
      showToast('Item deleted successfully.', 'success');
      fetchMenuData(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Filter items based on search query
  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getCategoryName = (catId) => {
    const cat = categories.find(c => c.id === catId);
    return cat ? cat.name : 'Unknown';
  };

  // Group items by category
  const groupedItems = useMemo(() => {
    const groups = {};
    categories.forEach(cat => {
      groups[cat.id] = [];
    });
    groups['uncategorized'] = [];
    filteredItems.forEach(item => {
      if (item.category_id && groups[item.category_id]) {
        groups[item.category_id].push(item);
      } else {
        groups['uncategorized'].push(item);
      }
    });
    return groups;
  }, [filteredItems, categories]);

  if (loading) {
    return <PageLoader message="Loading restaurant menu list..." />;
  }

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">Menu Management</h2>
          <p className="text-sm text-slate-400 mt-1">Manage dishes, price items, toggle instant availability</p>
        </div>
        
        {categories.length === 0 ? (
          <div className="flex items-center gap-2 p-3 bg-rose-500/10 border border-rose-500/25 rounded-2xl text-rose-400 text-xs font-semibold max-w-xs">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Create a Category under "Categories" first to build menu items!</span>
          </div>
        ) : (
          <button
            onClick={handleOpenCreate}
            className="px-5 py-3 rounded-2xl bg-brand-500 hover:bg-brand-400 text-dark-950 font-bold text-sm flex items-center gap-1.5 shadow-lg shadow-brand-500/10 transition-transform active:scale-95 shrink-0"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Add Menu Item</span>
          </button>
        )}
      </div>

      {/* Search Filter bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-3.5 text-slate-500 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Filter dishes by name or description..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 glass-input"
        />
      </div>

      {/* Grouped Dishes Grid */}
      <div className="space-y-10">
        {filteredItems.length === 0 ? (
          <div className="py-16 text-center text-slate-500 bg-stone-50 border border-stone-200/50 rounded-2xl p-6">
            <Utensils className="w-10 h-10 text-stone-400 mx-auto mb-2" />
            <p className="text-sm font-bold">No Food Items Found</p>
            <p className="text-xs text-stone-500 mt-1">Click "Add Menu Item" to start building your digital QR menu.</p>
          </div>
        ) : (
          <>
            {categories.map((cat) => {
              const catItems = groupedItems[cat.id] || [];
              if (catItems.length === 0) return null;

              return (
                <div key={cat.id} className="space-y-4">
                  {/* Category Title Header */}
                  <div className="border-b border-[#DA291C]/15 pb-2">
                    <h3 className="text-2xl font-black text-[#DA291C] uppercase tracking-wide flex items-center gap-2">
                      <span className="w-1.5 h-6 bg-[#DA291C] rounded-full shrink-0" />
                      {cat.name}
                      <span className="text-xs font-bold text-stone-600 bg-stone-100 border border-stone-200 px-2.5 py-0.5 rounded-full lowercase">
                        {catItems.length} {catItems.length === 1 ? 'item' : 'items'}
                      </span>
                    </h3>
                  </div>

                  {/* Grid for this category */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5">
                    {catItems.map((item) => (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ type: 'spring', duration: 0.3 }}
                        className="bg-white rounded-xl flex flex-col justify-between border border-stone-200/50 hover:border-orange-100 hover:shadow-sm p-3.5 group relative overflow-hidden transition-all h-full"
                      >
                        {/* Available Status tag */}
                        <div className="absolute top-3.5 right-3.5 z-10">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border 
                            ${item.is_available 
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                              : 'bg-rose-50 text-rose-500 border-rose-200 animate-pulse'
                            }
                          `}>
                            {item.is_available ? 'Available' : 'Sold Out'}
                          </span>
                        </div>

                        <div className="flex gap-3 items-start w-full pr-14">
                          {/* Detail text */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <h4 className="text-base font-black text-stone-900 truncate transition-colors">{item.name}</h4>
                            <p className="text-xs text-stone-600 leading-snug">{item.description || 'No description added.'}</p>
                          </div>
                        </div>

                        {/* Bottom detail action tray */}
                        <div className="pt-3 border-t border-stone-150 mt-3 flex items-center justify-between">
                          <div className="space-y-0.5">
                            <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Price</p>
                            <p className="text-base font-black text-[#DA291C]">
                              {item.variants?.length > 0 && <span className="text-xs text-stone-500 font-medium">From </span>}
                              {settings?.currency === 'USD' ? '$' : '₹'}{item.price.toFixed(2)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Availability toggle switch */}
                            <button
                              onClick={() => handleToggleAvailability(item)}
                              className={`text-xs font-bold px-3 py-2 rounded-lg border transition-colors 
                                ${item.is_available
                                  ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                                  : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                                }
                              `}
                            >
                              {item.is_available ? 'Mark Out' : 'Mark In'}
                            </button>

                            {/* Edit button */}
                            <button
                              onClick={() => handleOpenEdit(item)}
                              className="p-2 rounded-lg bg-stone-50 border border-stone-200 text-stone-500 hover:text-stone-850 hover:bg-stone-100 transition-colors"
                              title="Edit Item"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            
                            {/* Delete button */}
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-500 hover:bg-rose-100 transition-colors"
                              title="Delete Item"
                            >
                              <Trash className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Uncategorized Group */}
            {groupedItems['uncategorized'] && groupedItems['uncategorized'].length > 0 && (
              <div className="space-y-4">
                {/* Category Title Header */}
                <div className="border-b border-[#DA291C]/15 pb-2">
                  <h3 className="text-lg font-black text-[#DA291C] uppercase tracking-wide flex items-center gap-2">
                    <span className="w-1.5 h-5 bg-[#DA291C] rounded-full shrink-0" />
                    Uncategorized Items
                    <span className="text-[10px] font-bold text-stone-500 bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full lowercase">
                      {groupedItems['uncategorized'].length} items
                    </span>
                  </h3>
                </div>

                {/* Grid for uncategorized */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5">
                  {groupedItems['uncategorized'].map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ type: 'spring', duration: 0.3 }}
                      className="bg-white rounded-xl flex flex-col justify-between border border-stone-200/50 hover:border-orange-100 hover:shadow-sm p-3.5 group relative overflow-hidden transition-all h-full"
                    >
                      {/* Available Status tag */}
                      <div className="absolute top-3.5 right-3.5 z-10">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border 
                          ${item.is_available 
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                            : 'bg-rose-50 text-rose-500 border-rose-200 animate-pulse'
                          }
                        `}>
                          {item.is_available ? 'Available' : 'Sold Out'}
                        </span>
                      </div>

                      <div className="flex gap-3 items-start w-full pr-14">
                        {/* Detail text */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <h4 className="text-base font-black text-stone-900 truncate transition-colors">{item.name}</h4>
                          <p className="text-xs text-stone-600 leading-snug">{item.description || 'No description added.'}</p>
                        </div>
                      </div>

                      {/* Bottom detail action tray */}
                      <div className="pt-3 border-t border-stone-150 mt-3 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <p className="text-[10px] text-stone-500 font-bold uppercase tracking-wider">Price</p>
                          <p className="text-base font-black text-[#DA291C]">
                            {item.variants?.length > 0 && <span className="text-xs text-stone-500 font-medium">From </span>}
                            {settings?.currency === 'USD' ? '$' : '₹'}{item.price.toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Availability toggle switch */}
                          <button
                            onClick={() => handleToggleAvailability(item)}
                            className={`text-xs font-bold px-3 py-2 rounded-lg border transition-colors 
                              ${item.is_available
                                ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100'
                              }
                            `}
                          >
                            {item.is_available ? 'Mark Out' : 'Mark In'}
                          </button>

                          {/* Edit button */}
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-2 rounded-lg bg-stone-50 border border-stone-200 text-stone-500 hover:text-stone-850 hover:bg-stone-100 transition-colors"
                            title="Edit Item"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          
                          {/* Delete button */}
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-500 hover:bg-rose-100 transition-colors"
                            title="Delete Item"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Item create/edit Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editItem ? 'Edit Menu Item' : 'Add Menu Item'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Dish Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Dish Name</label>
              <input
                type="text"
                placeholder="e.g. Sizzling Garlic Noodles"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>

            {/* Category linking */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Category</label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            {/* Price (Hidden if variants exist) */}
            {variants.length === 0 && (
              <div className="mb-4">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Base Price</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 12.99"
                  required={variants.length === 0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
                />
              </div>
            )}

            {/* Variants Section */}
            <div className="bg-dark-950/60 p-4 border border-dark-800 rounded-xl mb-4">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Sizes / Variations</label>
                <button
                  type="button"
                  onClick={() => setVariants([...variants, { name: '', price: '' }])}
                  className="text-xs text-brand-500 hover:text-brand-400 font-bold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add Variant
                </button>
              </div>
              
              {variants.length === 0 ? (
                <p className="text-xs text-slate-500">No variations added. Using base price.</p>
              ) : (
                <div className="space-y-2">
                  {variants.map((v, i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Name (e.g. Half, Full)"
                        required
                        value={v.name}
                        onChange={(e) => {
                          const newV = [...variants];
                          newV[i].name = e.target.value;
                          setVariants(newV);
                        }}
                        className="flex-1 text-sm p-2 bg-dark-950 border border-dark-800 rounded-lg text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Price"
                        required
                        value={v.price}
                        onChange={(e) => {
                          const newV = [...variants];
                          newV[i].price = e.target.value;
                          setVariants(newV);
                        }}
                        className="w-24 text-sm p-2 bg-dark-950 border border-dark-800 rounded-lg text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const newV = variants.filter((_, idx) => idx !== i);
                          setVariants(newV);
                        }}
                        className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Description / Ingredients</label>
            <textarea
              placeholder="e.g. Wok tossed noodles, soy sauces, fresh bean sprouts, cabbage, and homemade garlic paste oil..."
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
            />
          </div>

          {/* Availability Toggle */}
          <div className="flex items-center justify-between bg-dark-950/60 p-4 border border-dark-800 rounded-xl">
            <div className="space-y-0.5">
              <h5 className="text-sm font-bold text-slate-200">Available For Ordering</h5>
              <p className="text-xs text-slate-500">Uncheck to mark as sold-out instantly on customer mobile menu pages.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-dark-850 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-500 peer-checked:after:bg-dark-950 peer-checked:after:border-brand-500"></div>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-gradient-to-tr from-brand-600 to-amber-500 hover:from-brand-500 hover:to-amber-400 text-dark-950 font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-brand-500/10"
          >
            {submitting ? (
              <div className="w-4 h-4 border-2 border-dark-950/20 border-t-dark-950 rounded-full animate-spin" />
            ) : (
              <span>Save Menu Item</span>
            )}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default MenuManagement;
