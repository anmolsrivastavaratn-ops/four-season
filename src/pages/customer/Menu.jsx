import React, { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabaseClient';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import confetti from 'canvas-confetti';
import Modal from '../../components/Modal';
import { 
  Phone, 
  MapPin, 
  Plus, 
  Minus, 
  X, 
  Gift, 
  ArrowRight, 
  Sparkles, 
  Search,
  MessageSquare,
  CheckCircle2,
  Clock,
  Utensils
} from 'lucide-react';

const loadingPhrases = [
  "Setting up tables...",
  "Heating up the ovens...",
  "Slicing fresh veggies...",
  "Washing the glasses...",
  "Preparing the menu..."
];

// Helper to map category names to hand-drawn sketch vector watermarks
const getCategoryTheme = (categoryName = '') => {
  const name = categoryName.toLowerCase();
  
  // Shakes / Drinks / Beverages
  if (name.includes('shake') || name.includes('drink') || name.includes('beverage') || name.includes('juice') || name.includes('soda') || name.includes('mocktail') || name.includes('coffee') || name.includes('tea')) {
    return {
      illustrationRight: (
        <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v3M8 5h8M8 5v14c0 1.66 1.79 3 4 3s4-1.34 4-3V5M8 9h8M8 13h8M8 17h8" />
          <path d="M9.5 5c0-1.5 1-2.5 2.5-2.5s2.5 1 2.5 2.5c0 .8-.5 1.5-1 1.8M15.5 4.5l2-2.5" />
        </svg>
      ),
      illustrationLeft: (
        <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="2" width="14" height="20" rx="2" />
          <path d="M5 8h14M5 14h14M10 2v20M15 2v20" />
        </svg>
      )
    };
  }
  
  // Pizza
  if (name.includes('pizza') || name.includes('garlic bread')) {
    return {
      illustrationRight: (
        <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2C6.48 2 2 6.48 2 12c0 2.22.73 4.27 1.96 5.93L12 12V2z" />
          <path d="M12 2c5.52 0 10 4.48 10 10 0 2.22-.73 4.27-1.96 5.93L12 12V2z" />
          <circle cx="8" cy="8" r="1.5" />
          <circle cx="16" cy="8" r="1.5" />
          <circle cx="12" cy="16" r="1.5" />
          <path d="M3.96 17.93A9.957 9.957 0 0 0 12 22a9.957 9.957 0 0 0 8.04-4.07" />
        </svg>
      ),
      illustrationLeft: (
        <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22c0-5.52-4.48-10-10-10 0 5.52 4.48 10 10 10zM12 2c0 5.52 4.48 10 10 10 0-5.52-4.48-10-10-10zM12 2v20" />
        </svg>
      )
    };
  }
  
  // Burger
  if (name.includes('burger') || name.includes('sandwich') || name.includes('slider') || name.includes('bun')) {
    return {
      illustrationRight: (
        <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11c0-3.3 2.7-6 6-6h6c3.3 0 6 2.7 6 6v1H3v-1z" />
          <path d="M2 12h20v2H2v-2z" />
          <path d="M4 14c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2" />
          <path d="M3 17c0 2.2 1.8 4 4 4h10c2.2 0 4-1.8 4-4v-1H3v1z" />
          <path d="M7 8h.01M10 7h.01M13 8h.01M16 7h.01M11 9h.01" />
        </svg>
      ),
      illustrationLeft: (
        <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 10V22h14V10" />
          <path d="M8 10V4M12 10V2M16 10V4" />
          <path d="M5 10c1.5 0 2.5-1 3.5-1s2 1 3.5 1 2-1 3.5-1 2 1 3.5 1" />
        </svg>
      )
    };
  }

  // Chinese / Noodles / Pasta / Starters
  if (name.includes('noodle') || name.includes('chinese') || name.includes('momo') || name.includes('soup') || name.includes('pasta') || name.includes('spaghetti') || name.includes('macaroni') || name.includes('chow') || name.includes('starter') || name.includes('appetizer')) {
    return {
      illustrationRight: (
        <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10H2a10 10 0 0 0 10 10h0a10 10 0 0 0 10-10z" />
          <path d="M2 10c1.5 0 2.5-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2.5-2 4-2" />
          <path d="M12 10V5M8 10V6M16 10V6" />
          <path d="M5 2l11 11M3 3l14 11" />
        </svg>
      ),
      illustrationLeft: (
        <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a4 4 0 0 0-4 4c0 4.5 4 8 4 12a4 4 0 0 0 4-4c0-4.5-4-8-4-12z" />
          <path d="M12 2V1M8 14s2-1 4-1 4 1 4 1" />
        </svg>
      )
    };
  }

  // Desserts / Ice Cream / Waffles
  if (name.includes('dessert') || name.includes('sweet') || name.includes('waffle') || name.includes('cake') || name.includes('ice cream') || name.includes('chocolate') || name.includes('bakery')) {
    return {
      illustrationRight: (
        <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 14h12l-1 8H7z" />
          <path d="M12 2C8.5 2 6 4.5 6 8c0 3 2 4 6 6 4-2 6-3 6-6 0-3.5-2.5-6-6-6z" />
          <circle cx="12" cy="2" r="1" />
          <path d="M6 8c2.5 0 3.5 1 6 1s3.5-1 6-1" />
        </svg>
      ),
      illustrationLeft: (
        <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9" cy="18" r="4" />
          <circle cx="17" cy="16" r="3" />
          <path d="M9 14V4c0-1 1-2 3-2M17 13V4" />
        </svg>
      )
    };
  }

  // Mains / Rice / Continental / Indian
  if (name.includes('main') || name.includes('rice') || name.includes('roti') || name.includes('curry') || name.includes('indian') || name.includes('dal') || name.includes('biryani') || name.includes('continental') || name.includes('lunch') || name.includes('dinner')) {
    return {
      illustrationRight: (
        <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="7" />
          <path d="M7 8v5M7 16V8M17 7v10M16 9h2" />
        </svg>
      ),
      illustrationLeft: (
        <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 18h12v3H6z" />
          <path d="M12 3c-4 0-6 2.5-6 6 0 2.5 1.5 4.5 3 5.5v3.5h6v-3.5c1.5-1 3-3 3-5.5 0-3.5-2-6-6-6z" />
        </svg>
      )
    };
  }

  // Salad / Healthy
  if (name.includes('salad') || name.includes('veg') || name.includes('healthy') || name.includes('fruit')) {
    return {
      illustrationRight: (
        <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11H2c0 5 4.5 9 10 9s10-4 10-9z" />
          <path d="M5 11c0-2.5 1.5-4 4-4 .5 0 1 .1 1.5.3M19 11c0-2.5-1.5-4-4-4-.5 0-1 .1-1.5.3" />
          <path d="M12 11v-4" />
        </svg>
      ),
      illustrationLeft: (
        <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 22c0-5.5 4.5-10 10-10H2v10z" />
          <path d="M22 2c0 5.5-4.5 10-10 10h10V2z" />
          <path d="M2 22L22 2" />
        </svg>
      )
    };
  }

  // Generic / Default
  return {
    illustrationRight: (
      <svg className="w-36 h-36 md:w-48 md:h-48 text-[#DA291C]/8 opacity-[0.08] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 2v10M17 4h2M12 13c-2.3 0-4.1-1.8-4.1-4.1V2h8.2v6.9c0 2.3-1.8 4.1-4.1 4.1zM5 18c0-3.3 2.7-6 6-6h2c3.3 0 6 2.7 6 6v3H5v-3z" />
        <path d="M8 8h8" />
      </svg>
    ),
    illustrationLeft: (
      <svg className="w-32 h-32 md:w-40 md:h-40 text-[#DA291C]/6 opacity-[0.06] pointer-events-none select-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 3l3 3-10 10H8v-3L18 3zM6 18l-3 3M8 16l-2 2" />
      </svg>
    )
  };
};

const Menu = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { 
    cartItems, 
    addToCart, 
    updateQuantity, 
    tableNumber, 
    setTableNumber,
    specialInstructions,
    setSpecialInstructions,
    customer,
    registerLoyalty,
    getCartTotal,
    getCartCount,
    clearCart
  } = useCart();
  const { showToast } = useToast();

  // Page States
  const [restaurant, setRestaurant] = useState(null);
  const [settings, setSettings] = useState(null);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [offers, setOffers] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [menuError, setMenuError] = useState(null); // Added for debugging
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoyaltyOpen, setIsLoyaltyOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [activeVariantItem, setActiveVariantItem] = useState(null);

  // Loyalty enrollment states
  const [loyaltyName, setLoyaltyName] = useState('');
  const [loyaltyPhone, setLoyaltyPhone] = useState('');
  const [enrollingLoyalty, setEnrollingLoyalty] = useState(false);
  const [loyaltyPointsInfo, setLoyaltyPointsInfo] = useState(null);

  // Splash Screen Animations States
  const [showSplash, setShowSplash] = useState(true);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);

  // Rotate loading phrases
  useEffect(() => {
    if (!loading) {
      // If loading is done, keep splash visible for 1.2s, then fade out
      const timer = setTimeout(() => setShowSplash(false), 1200);
      return () => clearTimeout(timer);
    }

    const interval = setInterval(() => {
      setLoadingTextIndex(prev => (prev + 1) % loadingPhrases.length);
    }, 850);
    return () => clearInterval(interval);
  }, [loading]);

  const tabContainerRef = useRef(null);

  // Secure Table Validation — validates UUID from QR code against database
  const [tableValidated, setTableValidated] = useState(false);
  const [tableValidationError, setTableValidationError] = useState('');

  useEffect(() => {
    const validateTable = async () => {
      const tableParam = searchParams.get('table') || searchParams.get('t');
      if (!tableParam) return;

      // Check if it looks like a UUID (from secure QR code)
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tableParam);

      if (isUUID) {
        const cacheKey = `table_val_${tableParam}`;
        const cachedTableNum = localStorage.getItem(cacheKey);

        if (cachedTableNum) {
          setTableNumber(cachedTableNum);
          setTableValidated(true);
        }

        // Validate/verify against the database in background
        try {
          const { data: tableRow, error } = await supabase
            .from('tables')
            .select('id, table_number')
            .eq('id', tableParam)
            .limit(1)
            .maybeSingle();

          if (error || !tableRow) {
            if (!cachedTableNum) {
              setTableValidationError('Invalid table QR code. Please scan the QR code on your table.');
              setTableValidated(false);
            }
            return;
          }

          // Valid table — set/update table number and cache it
          setTableNumber(tableRow.table_number);
          setTableValidated(true);
          localStorage.setItem(cacheKey, tableRow.table_number);
        } catch (_err) {
          if (!cachedTableNum) {
            setTableValidationError('Could not verify table. Please scan the QR code again.');
            setTableValidated(false);
          }
        }
      } else {
        // Plain table number typed manually in URL — block it
        setTableValidationError('⚠️ Please scan the QR code on your table to place orders. Typing table numbers manually is not allowed.');
        setTableValidated(false);
      }
    };

    validateTable();
  }, [searchParams, setTableNumber]);

  // Fetch restaurant details, categories, items, and settings (Stale-While-Revalidate)
  useEffect(() => {
    const fetchMenuData = async () => {
      const cacheKey = `menu_cache_${slug}`;
      const cached = localStorage.getItem(cacheKey);
      let cacheLoaded = false;

      // 1. Immediately load from cache to render instant content
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.restaurant) {
            setRestaurant(parsed.restaurant);
            setSettings(parsed.settings);
            setCategories(parsed.categories || []);
            setMenuItems(parsed.menuItems || []);
            setOffers(parsed.offers || []);
            
            if (parsed.categories && parsed.categories.length > 0) {
              setActiveCategory(parsed.categories[0].id);
            }
            setLoading(false);
            cacheLoaded = true;
          }
        } catch (e) {
          console.error('Failed to parse cached menu:', e);
        }
      }

      // If we don't have a cache, show full-screen loader
      if (!cacheLoaded) {
        setLoading(true);
      }

      // 2. Fetch fresh data from Supabase in background
      try {
        // Fetch restaurant
        const { data: restData, error: restError } = await supabase
          .from('restaurants')
          .select('*')
          .eq('slug', slug)
          .limit(1)
          .maybeSingle();

        if (restError || !restData) {
          console.error('Restaurant not found:', restError);
          setMenuError(restError?.message || `Restaurant not found in database. (Looking for URL: ${slug})`);
          if (!cacheLoaded) setLoading(false);
          return;
        }
        setRestaurant(restData);

        // Fetch settings
        const { data: settsData } = await supabase
          .from('restaurant_settings')
          .select('*')
          .eq('restaurant_id', restData.id)
          .limit(1)
          .maybeSingle();
        setSettings(settsData);

        // Fetch categories
        const { data: catsData } = await supabase
          .from('menu_categories')
          .select('*')
          .eq('restaurant_id', restData.id)
          .order('sort_order', { ascending: true });
        setCategories(catsData || []);
        if (catsData?.length > 0) {
          setActiveCategory(prev => prev || catsData[0].id);
        }

        // Fetch menu items
        const { data: itemsData } = await supabase
          .from('menu_items')
          .select('*')
          .eq('restaurant_id', restData.id)
          .eq('is_available', true);
        setMenuItems(itemsData || []);

        // Fetch offers
        const { data: offersData } = await supabase
          .from('offers')
          .select('*')
          .eq('restaurant_id', restData.id)
          .eq('is_active', true);
        setOffers(offersData || []);

        // Update local cache with fresh data
        const cacheData = {
          restaurant: restData,
          settings: settsData,
          categories: catsData || [],
          menuItems: itemsData || [],
          offers: offersData || [],
          timestamp: Date.now()
        };
        localStorage.setItem(cacheKey, JSON.stringify(cacheData));

      } catch (err) {
        console.error('Failed to load fresh menu data in background:', err);
      } finally {
        setLoading(false);
      }
    };

    if (slug) {
      fetchMenuData();
    }
  }, [slug]);

  // Load customer's loyalty points balance if they are registered
  useEffect(() => {
    const fetchPoints = async () => {
      if (customer && restaurant) {
        const { data } = await supabase
          .from('loyalty_points')
          .select('*')
          .eq('restaurant_id', restaurant.id)
          .eq('customer_id', customer.id)
          .limit(1)
          .single();
        if (data) {
          setLoyaltyPointsInfo(data);
        }
      }
    };
    fetchPoints();
  }, [customer, restaurant]);

  const selectCategory = (catId) => {
    setActiveCategory(catId);
    // Center active tab in navbar container
    const tabEl = document.getElementById(`tab-${catId}`);
    if (tabEl && tabContainerRef.current) {
      const container = tabContainerRef.current;
      const scrollLeft = tabEl.offsetLeft - container.offsetWidth / 2 + tabEl.offsetWidth / 2;
      container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
    }
  };

  const handleEnrollLoyalty = async (e) => {
    e.preventDefault();
    if (!loyaltyName || !loyaltyPhone) return;
    setEnrollingLoyalty(true);

    try {
      // 1. Check if customer already exists or create new one
      let customerRecord = null;
      
      const { data: existing } = await supabase
        .from('customers')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .eq('phone', loyaltyPhone)
        .single();

      if (existing) {
        customerRecord = existing;
      } else {
        const { data: created, error } = await supabase
          .from('customers')
          .insert({
            restaurant_id: restaurant.id,
            name: loyaltyName,
            phone: loyaltyPhone
          })
          .select()
          .single();

        if (error) throw error;
        customerRecord = created;
      }

      // 2. Initialize loyalty points profile
      let pointsProfile = null;
      const { data: existingPoints } = await supabase
        .from('loyalty_points')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .eq('customer_id', customerRecord.id)
        .single();

      if (existingPoints) {
        pointsProfile = existingPoints;
      } else {
        const { data: createdPoints, error: pointsError } = await supabase
          .from('loyalty_points')
          .insert({
            restaurant_id: restaurant.id,
            customer_id: customerRecord.id,
            points: settings?.points_per_visit || 10, // give signup points
            visits_count: 1
          })
          .select()
          .single();

        if (pointsError) throw pointsError;
        pointsProfile = createdPoints;
      }

      const fullCustomerData = {
        id: customerRecord.id,
        name: customerRecord.name,
        phone: customerRecord.phone,
        points: pointsProfile.points,
        visits: pointsProfile.visits_count
      };

      registerLoyalty(fullCustomerData);
      setLoyaltyPointsInfo(pointsProfile);
      showToast(`Welcome! You gained ${pointsProfile.points} signup points.`, 'success');
      
      // confetti bursts
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.8 } });
      setIsLoyaltyOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Enrollment failed. Try again.', 'error');
    } finally {
      setEnrollingLoyalty(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!tableNumber) {
      showToast('Please scan the QR code on your table to place an order.', 'warning');
      return;
    }
    if (!tableValidated) {
      showToast('Table not verified. Please scan the official QR code on your table.', 'error');
      return;
    }
    setSubmittingOrder(true);

    try {
      const orderTotal = getCartTotal();
      const taxRate = settings?.tax_rate || 0;
      const taxAmount = (orderTotal * taxRate) / 100;
      const grandTotal = orderTotal + taxAmount;

      // Check if there is an active order ID cached in localStorage for this table
      const activeOrderId = localStorage.getItem(`active_order_${restaurant.id}_${tableNumber}`);
      let existingOrder = null;

      if (activeOrderId) {
        // Query the database to verify if this cached order is still active
        const { data: orderData, error: fetchErr } = await supabase
          .from('orders')
          .select('*')
          .eq('id', activeOrderId)
          .single();

        // If it is active (not completed/rejected), we can append to it!
        if (!fetchErr && orderData && ['pending', 'preparing', 'accepted'].includes(orderData.status)) {
          existingOrder = orderData;
        }
      }

      let finalOrderId = '';

      if (existingOrder) {
        // APPEND MODE: Add items to the existing order
        
        // 1. Submit items linked to the existing order
        const orderItemsToInsert = cartItems.map((item) => ({
          order_id: existingOrder.id,
          menu_item_id: item.id,
          name: item.name,
          variant_name: item.variant_name || null,
          price: item.price,
          quantity: item.quantity,
          status: settings?.auto_accept_orders ? 'accepted' : 'pending'
        }));

        const { error: itemsError } = await supabase
          .from('order_items')
          .insert(orderItemsToInsert);

        if (itemsError) throw itemsError;

        // 2. Update the parent order's total amount, status (back to pending/accepted for approval), and special instructions
        const updatedTotal = parseFloat(existingOrder.total_amount) + grandTotal;
        const newSpecialInstructions = existingOrder.special_instructions 
          ? `${existingOrder.special_instructions} | Extra: ${specialInstructions}`
          : specialInstructions;

        // Backward compatible secure update: Try RPC first, fallback to direct table update
        const { error: rpcError } = await supabase.rpc('secure_append_order', {
          p_order_id: existingOrder.id,
          p_additional_amount: grandTotal,
          p_special_instructions: newSpecialInstructions
        });

        if (rpcError) {
          // Fallback if RPC doesn't exist yet on user's DB
          const { error: updateOrderError } = await supabase
            .from('orders')
            .update({
              total_amount: updatedTotal,
              status: settings?.auto_accept_orders ? 'accepted' : 'pending',
              special_instructions: newSpecialInstructions
            })
            .eq('id', existingOrder.id);
          if (updateOrderError) throw updateOrderError;
        }

        finalOrderId = existingOrder.id;
        showToast('Extra items added to your table order successfully!', 'success');
      } else {
        // FRESH ORDER MODE: Create new order
        
        // 1. Submit to orders table
        const { data: orderData, error: orderError } = await supabase
          .from('orders')
          .insert({
            restaurant_id: restaurant.id,
            table_number: tableNumber,
            customer_id: customer?.id || null,
            customer_name: customer?.name || null,
            customer_phone: customer?.phone || null,
            status: settings?.auto_accept_orders ? 'accepted' : 'pending',
            total_amount: grandTotal,
            special_instructions: specialInstructions
          })
          .select()
          .single();

        if (orderError) throw orderError;

        // 2. Submit items
        const orderItemsToInsert = cartItems.map((item) => ({
          order_id: orderData.id,
          menu_item_id: item.id,
          name: item.name,
          variant_name: item.variant_name || null,
          price: item.price,
          quantity: item.quantity,
          status: settings?.auto_accept_orders ? 'accepted' : 'pending'
        }));

        const { error: itemsError } = await supabase
          .from('order_items')
          .insert(orderItemsToInsert);

        if (itemsError) throw itemsError;

        // Cache order ID for future additions
        localStorage.setItem(`active_order_${restaurant.id}_${tableNumber}`, orderData.id);
        finalOrderId = orderData.id;
      }

      // 3. Accumulate loyalty points if member
      if (customer) {
        const newVisits = (loyaltyPointsInfo?.visits_count || 0) + 1;
        const ptsPerVisit = settings?.points_per_visit || 10;
        const newPoints = (loyaltyPointsInfo?.points || 0) + ptsPerVisit;

        // Backward compatible secure update: Try RPC first, fallback to direct table update
        const { data: rpcData, error: rpcErr } = await supabase.rpc('secure_add_loyalty_points', {
          p_restaurant_id: restaurant.id,
          p_customer_id: customer.id,
          p_points_to_add: ptsPerVisit
        });

        let updatedPoints = null;

        if (rpcErr) {
          // Fallback if RPC doesn't exist yet on user's DB
          const { data: fbData } = await supabase
            .from('loyalty_points')
            .update({
              points: newPoints,
              visits_count: newVisits,
              updated_at: new Date().toISOString()
            })
            .eq('restaurant_id', restaurant.id)
            .eq('customer_id', customer.id)
            .select()
            .single();
          updatedPoints = fbData;
        } else {
          updatedPoints = rpcData;
        }

        if (updatedPoints) {
          setLoyaltyPointsInfo(updatedPoints);
          registerLoyalty({
            ...customer,
            points: updatedPoints.points,
            visits: updatedPoints.visits_count
          });
        }
      }

      // Success sequence
      setPlacedOrderId(finalOrderId);
      setOrderSuccess(true);
      setIsCartOpen(false);
      clearCart();
      
      // Big confetti shower
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.5 } });
    } catch (err) {
      console.error(err);
      showToast('Failed to place order. Please try again.', 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Filter items based on search query
  const filteredItems = menuItems.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading && !restaurant) {
    return (
      <div className="fixed inset-0 z-50 bg-[#FFFDF9] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="relative space-y-8 max-w-sm w-full">
          {/* Restaurant Logo Circle */}
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#DA291C] to-[#FFC72C] flex items-center justify-center mx-auto shadow-lg shadow-[#DA291C]/20 relative">
            <Utensils className="w-10 h-10 text-white stroke-[2.2]" />
            <div className="absolute inset-0 rounded-full border-2 border-[#FFC72C]/40 animate-ping opacity-30" style={{ animationDuration: '2s' }} />
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-2xl font-black font-display text-[#DA291C] tracking-tight uppercase">ScanKaro Eats</h1>
            <p className="text-[10px] text-[#DA291C]/70 font-bold uppercase tracking-widest">Exclusive QR Dining Experience</p>
          </div>

          {/* Loading phrases */}
          <div className="h-6 flex items-center justify-center overflow-hidden">
            <p className="text-xs text-stone-500 font-medium">
              {loadingPhrases[loadingTextIndex]}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="w-40 bg-stone-100 border border-stone-200 h-1.5 rounded-full overflow-hidden mx-auto relative">
            <div className="h-full bg-gradient-to-r from-[#DA291C] to-[#FFC72C] rounded-full w-[60%] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center p-6 text-center text-stone-800">
        <X className="w-16 h-16 text-rose-500 mb-4 stroke-2" />
        <h2 className="text-2xl font-bold font-display text-[#DA291C]">Menu Not Available</h2>
        <p className="text-sm text-stone-500 mt-2 max-w-sm">The restaurant link appears to be invalid. Please verify the URL or scan the table QR code again.</p>
        
        {/* Debug information shown if there is an error fetching */}
        {menuError && (
          <div className="mt-8 p-4 bg-red-50 border border-red-200 rounded-lg max-w-sm w-full">
            <p className="text-xs font-bold text-red-600 uppercase tracking-wider mb-1">Debug Error Info</p>
            <p className="text-xs text-red-500 font-mono break-words">{menuError}</p>
            <p className="text-[10px] text-red-400 mt-2">
              If this says "JSON object requested, multiple (or no) rows returned", it usually means the <b>Row Level Security (RLS)</b> for the 'restaurants' table in Supabase is blocking Public Read access for guests.
            </p>
          </div>
        )}
      </div>
    );
  }

  // Precalculated invoice details
  const subtotal = getCartTotal();
  const taxRate = settings?.tax_rate || 0;
  const taxAmount = (subtotal * taxRate) / 100;
  const grandTotal = subtotal + taxAmount;

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900 pb-32 relative overflow-x-hidden">
      {/* Table Validation Error Banner */}
      {tableValidationError && (
        <div className="sticky top-0 z-50 bg-gradient-to-r from-red-600 to-amber-600 text-white text-xs font-bold px-4 py-3 shadow-md flex items-center justify-center gap-2 text-center animate-pulse">
          <span>{tableValidationError}</span>
        </div>
      )}

      {/* Culinary Textured Background Layer */}
      <div className="absolute inset-0 bg-[radial-gradient(#EAE5DA_1.2px,transparent_1.2px)] [background-size:24px_24px] opacity-45 pointer-events-none -z-10" />
      
      {/* Warm Ambient Food Appetizing Glow Blobs */}
      <div className="absolute top-[12%] left-[-20%] w-[380px] h-[380px] rounded-full bg-rose-500/5 blur-[120px] pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '8s' }} />
      <div className="absolute top-[48%] right-[-20%] w-[420px] h-[420px] rounded-full bg-orange-400/4 blur-[130px] pointer-events-none -z-10 animate-pulse" style={{ animationDuration: '10s' }} />
      <div className="absolute bottom-[15%] left-[5%] w-[480px] h-[480px] rounded-full bg-rose-500/3 blur-[140px] pointer-events-none -z-10" />
      {/* High-End Animated Welcome Intro Splash Screen Overlay */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ 
              opacity: 0, 
              y: -window.innerHeight, 
              transition: { duration: 0.95, ease: [0.16, 1, 0.3, 1] } 
            }}
            className="fixed inset-0 z-50 bg-[#DA291C] flex flex-col items-center justify-center p-6 text-center select-none"
          >
            {/* Glowing background blob */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[#FFC72C]/25 rounded-full blur-[110px] animate-pulse" />

            <div className="relative space-y-8 max-w-sm w-full z-10">
              {/* Pulsing Glowing Circle Logo */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ 
                  type: "spring",
                  stiffness: 100,
                  damping: 15,
                  delay: 0.1 
                }}
                className="w-24 h-24 rounded-full bg-[#FFC72C] border-2 border-white overflow-hidden flex items-center justify-center mx-auto shadow-2xl relative"
              >
                {restaurant.logo_url ? (
                  <img 
                    src={restaurant.logo_url} 
                    alt="Logo" 
                    className="w-full h-full object-cover" 
                  />
                ) : (
                  <Utensils className="w-10 h-10 text-[#DA291C] stroke-[2.5]" />
                )}
                <div className="absolute inset-0 rounded-full border border-white/30 animate-ping opacity-30 pointer-events-none" style={{ animationDuration: '2s' }} />
              </motion.div>

              {/* Restaurant Title */}
              <div className="space-y-2">
                <motion.h1
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="text-2xl font-black font-display text-white tracking-tight uppercase"
                >
                  {restaurant?.name || "ScanKaro Eats"}
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1.0 }}
                  transition={{ delay: 0.4 }}
                  className="text-[10px] text-[#FFC72C] font-black uppercase tracking-widest"
                >
                  Exclusive QR Dining Experience
                </motion.p>
              </div>

              {/* Loading phrases with swap animation */}
              <div className="h-6 flex items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={loadingTextIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="text-xs text-white/90 font-bold"
                  >
                    {loadingPhrases[loadingTextIndex]}
                  </motion.p>
                </AnimatePresence>
              </div>

              {/* Premium Linear Progress Bar */}
              <div className="w-40 bg-red-800/40 border border-red-700/20 h-1.5 rounded-full overflow-hidden mx-auto relative">
                <motion.div 
                  initial={{ width: "60%" }}
                  animate={{ width: "100%" }}
                  transition={{ 
                    duration: 1.0,
                    ease: "easeInOut"
                  }}
                  className="h-full bg-[#FFC72C] rounded-full"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* 1. Cover Image Header */}
      <div className="h-44 sm:h-56 w-full relative overflow-hidden">
        {restaurant.cover_url ? (
          <img 
            src={restaurant.cover_url} 
            alt={restaurant.name} 
            className="w-full h-full object-cover"
            loading="eager"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-[#DA291C] to-[#E83C2F]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        
        {/* Quick Back or Table Number Indicator */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
          <div className="bg-black/85 backdrop-blur-md border border-[#FFC72C]/40 px-3 py-1.5 rounded-full text-xs font-bold text-[#FFC72C] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Table {tableNumber || 'Pending'}</span>
          </div>
          
          <button 
            onClick={() => setIsLoyaltyOpen(true)}
            className="bg-[#FFC72C] hover:bg-[#E2AF24] text-stone-900 font-extrabold text-xs px-4 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 transition-colors border border-[#FFC72C]/10"
          >
            <Gift className="w-4 h-4" />
            <span>{customer ? 'Loyalty Profile' : 'Join Loyalty'}</span>
          </button>
        </div>
      </div>

      {/* 2. Restaurant Profile Detail Card */}
      <div className="max-w-3xl mx-auto px-4 -mt-12 relative z-10">
        <div className="bg-white rounded-3xl p-5 shadow-xl border border-stone-200/40 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-5">
          {/* Logo overlay */}
          <div className="w-24 h-24 rounded-2xl bg-stone-50 border-4 border-white overflow-hidden shadow-md shrink-0 flex items-center justify-center">
            {restaurant.logo_url ? (
              <img 
                src={restaurant.logo_url} 
                alt="Logo" 
                className="w-full h-full object-cover" 
                loading="eager"
                decoding="async"
              />
            ) : (
              <Utensils className="w-10 h-10 text-amber-500" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-2xl font-black font-display text-stone-900">{restaurant.name}</h2>
              {restaurant.whatsapp && (
                <a 
                  href={`https://wa.me/${restaurant.whatsapp.replace(/[^0-9]/g, '')}?text=Hi! I am seated at Table ${tableNumber}. Need assistance.`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-full shadow-md transition-colors self-center sm:self-auto"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Waiter</span>
                </a>
              )}
            </div>
            
            <p className="text-xs text-stone-550 flex items-center justify-center sm:justify-start gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span>{restaurant.address || 'Address not listed'}</span>
            </p>
            
            {restaurant.phone && (
              <p className="text-xs text-stone-550 flex items-center justify-center sm:justify-start gap-1">
                <Phone className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                <a href={`tel:${restaurant.phone}`} className="hover:underline">{restaurant.phone}</a>
              </p>
            )}
          </div>
        </div>


        {/* 3. Search Menu Panel */}
        <div className="relative mt-6">
          <Search className="absolute left-4 top-3.5 text-stone-450 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search appetizers, shakes, meals..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-stone-200 rounded-2xl text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 shadow-sm transition-all"
          />
        </div>
      </div>

      {/* 4. Sticky Categories Navigation */}
      {categories.length > 0 && !searchQuery && (
        <div className="sticky top-0 bg-[#FFFDF9]/95 backdrop-blur-md z-30 border-b border-stone-200/40 py-3 mt-6">
          <div 
            ref={tabContainerRef}
            className="max-w-3xl mx-auto px-4 flex gap-2 overflow-x-auto no-scrollbar scroll-smooth"
          >
            {categories.map((cat) => (
              <button
                key={cat.id}
                id={`tab-${cat.id}`}
                onClick={() => selectCategory(cat.id)}
                className={`px-6 py-2.5 rounded-full text-sm font-black shrink-0 transition-all duration-200 active:scale-95 whitespace-nowrap shadow-sm
                  ${activeCategory === cat.id 
                    ? 'bg-gradient-to-r from-[#DA291C] to-[#E83C2F] text-white border border-[#FFC72C]/30 shadow-md shadow-red-600/15' 
                    : 'bg-white text-stone-700 border border-stone-200/80 hover:text-[#DA291C] hover:border-[#DA291C]/30 shadow-sm'
                  }
                `}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. Food Menu Items List */}
      <div className="max-w-3xl mx-auto px-4 mt-6 space-y-8">
        {searchQuery ? (
          /* Search Results View */
          (() => {
            const theme = getCategoryTheme('generic');
            return (
              <div className="space-y-4 relative min-h-[350px]">
                {/* Sketched Watermarks */}
                {theme.illustrationRight && (
                  <div className="absolute top-10 right-0 pointer-events-none select-none z-0">
                    {theme.illustrationRight}
                  </div>
                )}
                {theme.illustrationLeft && (
                  <div className="absolute bottom-10 left-0 pointer-events-none select-none z-0">
                    {theme.illustrationLeft}
                  </div>
                )}

                <h3 className="text-sm font-semibold text-stone-500 relative z-10">Search results for "{searchQuery}"</h3>
                {filteredItems.length === 0 ? (
                  <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 border border-stone-200/60 text-center text-stone-500 relative z-10">
                    No dishes found. Try another query!
                  </div>
                ) : (
                  <div className="grid gap-4 relative z-10">
                    {filteredItems.map(item => (
                        <MenuCardItem 
                          key={item.id} 
                          item={item} 
                          onAdd={addToCart} 
                          onOpenVariants={setActiveVariantItem}
                          cartItems={cartItems} 
                          updateQty={updateQuantity} 
                          currencySymbol={settings?.currency === 'USD' ? '$' : '₹'}
                        />
                    ))}
                  </div>
                )}
              </div>
            );
          })()
        ) : (
          /* Exclusive Tab Filter View */
          (() => {
            const activeCatObj = categories.find(c => c.id === activeCategory);
            if (!activeCatObj) return (
              <div className="bg-white rounded-3xl p-8 border border-stone-200/40 text-center text-stone-500 shadow-sm">
                Select a category to view dishes.
              </div>
            );

            const items = menuItems.filter(item => item.category_id === activeCatObj.id);
            const theme = getCategoryTheme(activeCatObj.name);

            return (
              <div className="space-y-4 relative min-h-[350px]">
                {/* Hand-Sketched Category Background Watermarks */}
                {theme.illustrationRight && (
                  <div className="absolute top-10 right-0 pointer-events-none select-none z-0">
                    {theme.illustrationRight}
                  </div>
                )}
                {theme.illustrationLeft && (
                  <div className="absolute bottom-10 left-0 pointer-events-none select-none z-0">
                    {theme.illustrationLeft}
                  </div>
                )}

                <div className="flex items-center gap-2 border-l-4 border-[#DA291C] pl-3 relative z-10">
                  <h3 className="text-lg font-bold text-stone-900 tracking-tight font-display">{activeCatObj.name}</h3>
                  <span className="text-xs text-stone-400 font-medium">({items.length})</span>
                </div>
                
                {items.length === 0 ? (
                  <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 border border-stone-200/40 text-center text-stone-500 shadow-sm relative z-10">
                    No items added in this category yet.
                  </div>
                ) : (
                  <div className="grid gap-4 relative z-10">
                    {items.map(item => (
                        <MenuCardItem 
                          key={item.id} 
                          item={item} 
                          onAdd={addToCart}
                          onOpenVariants={setActiveVariantItem}
                          cartItems={cartItems} 
                          updateQty={updateQuantity} 
                          currencySymbol={settings?.currency === 'USD' ? '$' : '₹'}
                        />
                    ))}
                  </div>
                )}
              </div>
            );
          })()
        )}
      </div>

      {/* 5.5 Beautiful Restaurant Footer / Contact Us Section */}
      <footer className="w-full mt-16 bg-[#FFF9EE] text-stone-700 py-10 px-6 border border-orange-100/60 relative z-20 rounded-3xl max-w-3xl mx-auto shadow-md mb-12">
        <div className="space-y-6 text-center">
          {/* Decorative Logo */}
          <div className="flex justify-center items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#DA291C] border border-[#FFC72C]/10 overflow-hidden flex items-center justify-center shadow-sm">
              {restaurant.logo_url ? (
                <img 
                  src={restaurant.logo_url} 
                  alt="Logo" 
                  className="w-full h-full object-cover" 
                />
              ) : (
                <Utensils className="w-4.5 h-4.5 text-[#FFC72C] stroke-[2.5]" />
              )}
            </div>
            <span className="font-display font-black text-stone-900 text-sm tracking-wider uppercase">
              {restaurant.name}
            </span>
          </div>

          <p className="text-xs text-stone-500 max-w-xs mx-auto leading-relaxed">
            Thank you for dining with us! We take pride in serving fresh, high-quality meals prepared with love.
          </p>

          <div className="border-t border-orange-100/50 pt-6 space-y-4">
            <h4 className="text-xs font-bold text-[#DA291C] uppercase tracking-widest">Contact Us</h4>
            
            <div className="grid gap-3 max-w-xs sm:max-w-sm mx-auto">
              <div className="flex items-center gap-3 text-xs text-stone-650 bg-white/70 py-2.5 px-4 rounded-xl border border-orange-100/50 shadow-sm text-left">
                <MapPin className="w-4 h-4 text-[#DA291C] shrink-0" />
                <span className="leading-relaxed truncate">{restaurant.address || 'Address: Ask Counter / Dining Hall'}</span>
              </div>

              <div className="flex items-center gap-3 text-xs text-stone-655 bg-white/70 py-2.5 px-4 rounded-xl border border-orange-100/50 shadow-sm text-left">
                <Phone className="w-4 h-4 text-[#DA291C] shrink-0" />
                {restaurant.phone ? (
                  <a href={`tel:${restaurant.phone}`} className="hover:underline font-extrabold text-stone-900">
                    {restaurant.phone}
                  </a>
                ) : (
                  <span className="font-bold text-stone-400">Phone: Ask staff at counter</span>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-stone-655 bg-white/70 py-2.5 px-4 rounded-xl border border-orange-100/50 shadow-sm text-left">
                <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                {restaurant.whatsapp ? (
                  <a 
                    href={`https://wa.me/${restaurant.whatsapp.replace(/[^0-9]/g, '')}?text=Hi! I need assistance seated at Table ${tableNumber || 'Pending'}.`} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="hover:underline font-extrabold text-stone-900"
                  >
                    Chat with Host on WhatsApp
                  </a>
                ) : (
                  <span className="font-bold text-[#DA291C]/75">WhatsApp waiter not active</span>
                )}
              </div>
            </div>
          </div>

          {/* Footer Copyright */}
          <div className="border-t border-orange-100/30 pt-6 text-[10px] text-stone-500">
            <p>© {new Date().getFullYear()} {restaurant.name}. All rights reserved.</p>
            <p className="mt-1">Powered by ScanKaro Eats</p>
          </div>
        </div>
      </footer>

      {/* 6. Sticky Bottom Cart Bar */}
      {getCartCount() > 0 && !orderSuccess && (
        <div className="fixed bottom-0 inset-x-0 p-4 z-40 bg-gradient-to-t from-[#FFFDF9] via-[#FFFDF9]/95 to-[#FFFDF9]/80 border-t border-stone-200/50 shadow-lg">
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsCartOpen(true)}
            className="max-w-3xl mx-auto w-full bg-gradient-to-r from-[#DA291C] to-[#E83C2F] text-white p-4 rounded-2xl flex items-center justify-between shadow-xl hover:from-[#C21E14] hover:to-[#DA291C] transition-all font-display font-extrabold border border-[#FFC72C]/20"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#FFC72C] text-stone-900 flex items-center justify-center font-black text-sm shadow-md animate-pulse">
                {getCartCount()}
              </div>
              <div className="text-left">
                <p className="text-[10px] text-white/80 font-bold uppercase tracking-wider">Viewing Order Cart</p>
                <p className="text-sm font-black text-white">Table {tableNumber || '?'}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 font-display font-extrabold text-sm text-white">
              <span>View Cart: {settings?.currency === 'USD' ? '$' : '₹'}{getCartTotal().toFixed(2)}</span>
              <ArrowRight className="w-5 h-5 text-white" />
            </div>
          </motion.button>
        </div>
      )}

      {/* 7. Animated Full-Screen Order Success Screen Overlay */}
      <AnimatePresence>
        {orderSuccess && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 bg-[#FFFDF9] flex flex-col justify-center items-center p-6 text-center"
          >
            {/* Ambient Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-rose-500/5 rounded-full blur-[110px]" />

            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 15 }}
              className="w-24 h-24 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6 shadow-md border border-emerald-200 z-10"
            >
              <CheckCircle2 className="w-12 h-12 stroke-[2.5]" />
            </motion.div>
            
            <h1 className="text-3xl font-extrabold font-display text-stone-900 tracking-tight z-10">Order Placed!</h1>
            <p className="text-sm text-stone-500 mt-2 max-w-sm z-10">Seated at Table {tableNumber}. Your items are sent directly to the kitchen chef. Just sit back and relax.</p>
            
            <div className="bg-white rounded-2xl border border-stone-200/40 p-5 w-full max-w-xs mt-6 space-y-2.5 text-left z-10 shadow-md">
              <div className="flex justify-between items-center">
                <span className="text-xs text-stone-500">Order ID:</span>
                <span className="text-xs font-mono font-semibold text-stone-700">{placedOrderId.substring(0, 8)}...</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-stone-500">Status:</span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                  <Clock className="w-3.5 h-3.5 animate-pulse" />
                  <span>Preparing</span>
                </span>
              </div>
              {customer && (
                <div className="flex justify-between items-center border-t border-stone-150 pt-2.5">
                  <span className="text-xs text-stone-500">Loyalty Balance:</span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{loyaltyPointsInfo?.points || 0} Points</span>
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setOrderSuccess(false);
                setPlacedOrderId('');
              }}
              className="mt-8 px-7 py-3.5 bg-gradient-to-tr from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white transition-all font-display font-extrabold text-sm rounded-full shadow-lg shadow-rose-500/15 z-10 active:scale-95"
            >
              Order More Items
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 8. Slide-out Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            {/* Drawer */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-x-0 bottom-0 bg-white rounded-t-[32px] max-h-[85vh] z-50 overflow-y-auto no-scrollbar shadow-2xl flex flex-col border-t border-stone-200"
            >
              {/* Header */}
              <div className="p-6 border-b border-stone-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-xl font-bold font-display text-stone-900">Your Cart</h3>
                  {tableNumber && tableValidated ? (
                    <div className="flex items-center gap-1.5 mt-1 text-xs font-semibold">
                      <span className="text-stone-500">Table:</span>
                      <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold">
                        ✓ Table {tableNumber}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 mt-1 text-xs font-semibold">
                      <span className="px-2.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-200 rounded-full">
                        ⚠ Scan QR code on your table
                      </span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-1.5 rounded-full bg-stone-100 text-stone-400 hover:text-stone-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items List */}
              <div className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[40vh]">
                {cartItems.map((item) => (
                  <div key={item.cartItemId || item.id} className="flex gap-4 items-center justify-between pb-4 border-b border-stone-100 last:border-0 last:pb-0">
                    <div className="flex gap-3 items-center min-w-0">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stone-900 truncate">
                          {item.name}
                          {item.variant_name && <span className="inline-block ml-2 px-1.5 py-0.5 rounded bg-stone-100 text-[10px] font-bold text-stone-500">{item.variant_name}</span>}
                        </p>
                        <p className="text-xs text-stone-400 font-medium">
                          {settings?.currency === 'USD' ? '$' : '₹'}{item.price.toFixed(2)} each
                        </p>
                      </div>
                    </div>
                    
                    {/* Quantity adjustments */}
                    <div className="flex items-center gap-3 bg-stone-100 px-3 py-1.5 rounded-full border border-stone-200/50">
                      <button onClick={() => updateQuantity(item.cartItemId || item.id, item.quantity - 1)} className="text-stone-550 hover:text-stone-900 p-0.5">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-sm font-bold text-stone-800 w-4 text-center">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.cartItemId || item.id, item.quantity + 1)} className="text-stone-550 hover:text-stone-900 p-0.5">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Special Instructions & Loyalty Details */}
              <div className="bg-stone-50 p-6 border-y border-stone-200/40 space-y-4">
                {/* Instructions */}
                <div>
                  <label className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1.5">Special Instructions (Optional)</label>
                  <textarea 
                    placeholder="e.g. Make it extra spicy, no cheese, allergens details..."
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    rows={2}
                    className="w-full text-sm p-3 bg-white border border-stone-200 rounded-xl placeholder:text-stone-450 text-stone-900 focus:outline-none focus:ring-1 focus:ring-rose-500 focus:border-rose-500"
                  />
                </div>

                {/* Loyalty Info in Cart */}
                {settings?.loyalty_enabled && (
                  <div className="bg-white rounded-2xl p-4 border border-stone-200/50 flex justify-between items-center shadow-sm">
                    {customer ? (
                      <>
                        <div className="flex gap-2.5 items-center">
                          <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                            <Gift className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs text-stone-400 font-medium">Registered Member</p>
                            <p className="text-sm font-bold text-stone-800">{customer.name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-stone-400 font-medium">Accumulated</p>
                          <p className="text-sm font-extrabold text-rose-600">{loyaltyPointsInfo?.points || 0} pts</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex gap-2.5 items-center">
                          <div className="w-9 h-9 rounded-xl bg-stone-100 text-stone-500 flex items-center justify-center">
                            <Gift className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-stone-800">Earn Loyalty points on order</p>
                            <p className="text-[11px] text-stone-500 font-medium">Join in seconds before submitting</p>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setIsCartOpen(false);
                            setIsLoyaltyOpen(true);
                          }}
                          className="px-3.5 py-1.5 bg-gradient-to-tr from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white text-xs font-bold rounded-full shadow-md shadow-rose-500/5 transition-all"
                        >
                          Join
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Order total & checkout button */}
              <div className="p-6 space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between items-center text-stone-500">
                    <span>Subtotal</span>
                    <span>{settings?.currency === 'USD' ? '$' : '₹'}{subtotal.toFixed(2)}</span>
                  </div>
                  {taxRate > 0 && (
                    <div className="flex justify-between items-center text-stone-500">
                      <span>Taxes & GST ({taxRate}%)</span>
                      <span>{settings?.currency === 'USD' ? '$' : '₹'}{taxAmount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-stone-900 font-bold text-lg pt-2 border-t border-stone-200">
                    <span>Grand Total</span>
                    <span className="text-[#DA291C] font-black text-lg">{settings?.currency === 'USD' ? '$' : '₹'}{grandTotal.toFixed(2)}</span>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  disabled={submittingOrder}
                  onClick={handlePlaceOrder}
                  className="w-full py-4 bg-gradient-to-r from-[#DA291C] to-[#E83C2F] text-white hover:from-[#C21E14] hover:to-[#DA291C] disabled:bg-stone-200 disabled:text-stone-400 transition-all font-display font-black text-base rounded-2xl flex items-center justify-center gap-2 shadow-xl shadow-red-600/10 border border-[#FFC72C]/10"
                >
                  {submittingOrder ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      <span>Placing Order...</span>
                    </>
                  ) : (
                    <span>Submit Table Order</span>
                  )}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* 9. Loyalty / Points Profile Modal */}
      <Modal 
        isOpen={isLoyaltyOpen} 
        onClose={() => setIsLoyaltyOpen(false)}
        title={customer ? "Your Loyalty Profile" : "Join Restaurant Loyalty"}
        size="md"
      >
        {customer ? (
          /* Registered User View */
          <div className="space-y-6">
            <div className="flex items-center gap-4 bg-dark-950 rounded-2xl p-5 border border-dark-800">
              <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-brand-600 to-amber-400 flex items-center justify-center font-display font-bold text-dark-950 text-xl shadow-lg shrink-0">
                {customer.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-base font-bold text-slate-100 truncate">{customer.name}</h4>
                <p className="text-xs text-slate-400">{customer.phone}</p>
                <div className="flex gap-2 items-center mt-2.5">
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-brand-500/10 text-brand-400 border border-brand-500/20 rounded">
                    {loyaltyPointsInfo?.visits_count || 1} Visits
                  </span>
                  <span className="text-[10px] text-slate-500">Points double on weekends</span>
                </div>
              </div>
            </div>

            {/* Point Summary Card */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-dark-900/60 p-4 border border-dark-800 rounded-2xl text-center">
                <p className="text-xs text-slate-400 font-medium">Accumulated Points</p>
                <p className="text-2xl font-bold font-display text-amber-400 mt-1">{loyaltyPointsInfo?.points || 0}</p>
              </div>
              <div className="bg-dark-900/60 p-4 border border-dark-800 rounded-2xl text-center">
                <p className="text-xs text-slate-400 font-medium">Next Milestone</p>
                <p className="text-2xl font-bold font-display text-slate-200 mt-1">
                  {Math.max(0, (settings?.visit_points_threshold || 100) - (loyaltyPointsInfo?.points || 0))} pts
                </p>
              </div>
            </div>

            {/* List Active Offers */}
            <div className="space-y-3">
              <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Available Rewards & Offers</h5>
              {offers.length === 0 ? (
                <p className="text-sm text-slate-500 bg-dark-950 p-4 rounded-xl border border-dark-800 text-center">No rewards listed currently.</p>
              ) : (
                <div className="space-y-2">
                  {offers.map(offer => {
                    const isPointsSatisfied = (loyaltyPointsInfo?.points || 0) >= offer.points_required;
                    const isVisitsSatisfied = (loyaltyPointsInfo?.visits_count || 0) >= offer.visits_required;
                    const canRedeem = isPointsSatisfied && isVisitsSatisfied;

                    return (
                      <div key={offer.id} className="bg-dark-900/40 p-4 border border-dark-800 rounded-xl flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-200 truncate">{offer.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{offer.description}</p>
                          <p className="text-[10px] text-brand-400 font-semibold mt-1">
                            Requires: {offer.points_required > 0 ? `${offer.points_required} pts` : ''} 
                            {offer.visits_required > 0 ? ` ${offer.visits_required} visits` : ''}
                          </p>
                        </div>
                        <button
                          disabled={!canRedeem}
                          onClick={() => {
                            showToast(`Success! Present code LOYAL-${offer.id.substring(0,4).toUpperCase()} to server.`, 'success');
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all shrink-0
                            ${canRedeem 
                              ? 'bg-amber-500 hover:bg-amber-600 text-dark-950 shadow-md shadow-amber-500/10' 
                              : 'bg-dark-800 text-slate-500 border border-dark-700 cursor-not-allowed'
                            }
                          `}
                        >
                          Redeem
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              onClick={() => {
                localStorage.removeItem('smart_qr_customer');
                window.location.reload();
              }}
              className="text-xs text-slate-500 hover:text-slate-300 font-medium underline block text-center mx-auto"
            >
              Sign out of Loyalty Profile
            </button>
          </div>
        ) : (
          /* Registration Form View */
          <form onSubmit={handleEnrollLoyalty} className="space-y-4">
            <p className="text-sm text-slate-400">Join our rewards program. Earn points on every visit and redeem them for free food, specials, and desserts!</p>
            
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
              <input 
                type="text" 
                placeholder="e.g. John Doe"
                required
                value={loyaltyName}
                onChange={(e) => setLoyaltyName(e.target.value)}
                className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Mobile Number</label>
              <input 
                type="tel" 
                placeholder="e.g. +1 555-0199"
                required
                value={loyaltyPhone}
                onChange={(e) => setLoyaltyPhone(e.target.value)}
                className="w-full text-sm p-3 bg-dark-950 border border-dark-800 rounded-xl text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500 focus:border-brand-500"
              />
            </div>

            <button
              type="submit"
              disabled={enrollingLoyalty}
              className="w-full py-3 bg-gradient-to-tr from-brand-600 to-amber-500 hover:from-brand-500 hover:to-amber-400 text-dark-950 font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-brand-500/10"
            >
              {enrollingLoyalty ? (
                <>
                  <div className="w-4 h-4 border-2 border-dark-950/20 border-t-dark-950 rounded-full animate-spin" />
                  <span>Enrolling...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Join Program & Get Chime Points</span>
                </>
              )}
            </button>
          </form>
        )}
      </Modal>

      {/* Variant Selection Modal */}
      <Modal
        isOpen={!!activeVariantItem}
        onClose={() => setActiveVariantItem(null)}
        title={activeVariantItem?.name || "Select Size"}
        size="sm"
      >
        {activeVariantItem && (
          <div className="space-y-4">
            <p className="text-sm text-stone-500 text-center">Choose your variation:</p>
            <div className="space-y-2.5">
              {activeVariantItem.variants?.map((v, i) => (
                <button
                  key={i}
                  onClick={() => {
                    addToCart({
                      ...activeVariantItem,
                      variant_name: v.name,
                      price: parseFloat(v.price)
                    });
                    setActiveVariantItem(null);
                  }}
                  className="w-full flex justify-between items-center p-4 rounded-xl border border-stone-200/50 bg-stone-50 hover:bg-rose-50 hover:border-rose-200 transition-colors shadow-sm"
                >
                  <span className="font-bold text-stone-900">{v.name}</span>
                  <span className="font-black text-[#DA291C]">{settings?.currency === 'USD' ? '$' : '₹'}{parseFloat(v.price).toFixed(2)}</span>
                </button>
              ))}
            </div>
            <button 
              onClick={() => setActiveVariantItem(null)}
              className="w-full mt-4 py-3 text-stone-500 font-bold text-sm hover:text-stone-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </Modal>

      {/* Floating WhatsApp / Contact Us Assistant */}
      {restaurant?.whatsapp && (
        <motion.a
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: 1.5 }}
          href={`https://wa.me/${restaurant.whatsapp.replace(/[^0-9]/g, '')}?text=Hi%20${encodeURIComponent(restaurant.name)}!%20I%20am%20seated%20at%20Table%20${tableNumber || 'Pending'}.%20I%2520need%2520assistance/have%2520a%2520question.`}
          target="_blank"
          rel="noreferrer"
          className={`fixed right-6 z-40 bg-emerald-500 hover:bg-emerald-650 text-white p-3.5 rounded-full shadow-2xl flex items-center justify-center gap-2 group transition-all duration-300 border border-emerald-400/20 active:scale-90 ${
            getCartCount() > 0 && !orderSuccess ? 'bottom-24' : 'bottom-6'
          }`}
          title="Contact Staff on WhatsApp"
        >
          {/* Pulsing ring behind the button */}
          <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-30 -z-10" />
          <MessageSquare className="w-5.5 h-5.5" />
          <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 ease-in-out text-xs font-bold whitespace-nowrap">
            Contact Staff
          </span>
        </motion.a>
      )}
    </div>
  );
};

// Sub-component for individual food item card
const MenuCardItem = ({ item, onAdd, onOpenVariants, cartItems, updateQty, currencySymbol }) => {
  const existingItems = cartItems.filter(i => i.id === item.id);
  const totalQty = existingItems.reduce((acc, curr) => acc + curr.quantity, 0);
  const hasVariants = item.variants && item.variants.length > 0;

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-5 border border-stone-200/40 flex items-center justify-between gap-6 hover:border-[#DA291C]/25 hover:shadow-md transition-all duration-300 relative overflow-hidden group">
      {/* Detail info */}
      <div className="flex-1 space-y-1.5 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <h4 className="font-bold text-stone-900 text-base leading-tight truncate font-display group-hover:text-[#DA291C] transition-colors">{item.name}</h4>
          <span className="w-1.5 h-1.5 rounded-full bg-stone-300 hidden sm:inline-block shrink-0" />
          <p className="text-base font-extrabold text-[#DA291C] font-display shrink-0">
            {hasVariants && <span className="text-xs text-stone-500 font-medium mr-1">From</span>}
            {currencySymbol}{item.price.toFixed(2)}
          </p>
        </div>
        <p className="text-xs text-stone-500 leading-snug line-clamp-2 pr-4">{item.description || 'Prepared fresh with high-quality ingredients.'}</p>
      </div>

      {/* Add adjustments on the right side */}
      <div className="flex flex-col items-center justify-center shrink-0 w-24 relative z-10">
        {hasVariants ? (
          <div className="w-full flex flex-col items-center gap-1">
            <button
              onClick={() => onOpenVariants(item)}
              className="w-full py-2 bg-[#FFC72C] hover:bg-[#E2AF24] text-stone-900 rounded-full font-extrabold text-xs shadow-sm border border-[#FFC72C]/20 text-center transition-all duration-200"
            >
              {totalQty > 0 ? `ADD (+${totalQty})` : 'ADD'}
            </button>
            <span className="text-[9px] text-stone-400 font-bold tracking-widest uppercase">Customizable</span>
          </div>
        ) : totalQty > 0 ? (
          <div className="flex items-center justify-between bg-[#DA291C] text-white rounded-full px-2.5 py-1.5 text-xs border border-red-500 shadow-md w-full">
            <button 
              onClick={() => updateQty(item.id, totalQty - 1)}
              className="hover:text-[#FFC72C] text-red-100 font-extrabold p-0.5"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="font-bold w-4 text-center text-xs text-white">{totalQty}</span>
            <button 
              onClick={() => updateQty(item.id, totalQty + 1)}
              className="hover:text-[#FFC72C] text-red-100 font-extrabold p-0.5"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => onAdd(item)}
            className="w-full py-2 bg-[#FFC72C] hover:bg-[#E2AF24] text-stone-900 rounded-full font-extrabold text-xs shadow-sm border border-[#FFC72C]/20 text-center transition-all duration-200"
          >
            ADD
          </button>
        )}
      </div>
    </div>
  );
};

export default Menu;
