import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const OrderContext = createContext(null);

export const useOrders = () => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return context;
};

let globalAudioContext = null;

// Play a synthesized chime reusing a single global AudioContext
const playDingChime = () => {
  try {
    if (!globalAudioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        globalAudioContext = new AudioContext();
      }
    }

    if (!globalAudioContext) return;

    // Resume AudioContext if browser suspended it (standard security restriction)
    if (globalAudioContext.state === 'suspended') {
      globalAudioContext.resume();
    }

    const ctx = globalAudioContext;
    
    // First chime note (Louder tone)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    gain1.gain.setValueAtTime(0, ctx.currentTime);
    gain1.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 0.05); // High volume
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start();
    osc1.stop(ctx.currentTime + 0.5);

    // Second chime note (after 150ms - Louder tone)
    setTimeout(() => {
      if (ctx.state === 'closed') return;
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880.00, ctx.currentTime); // A5
      gain2.gain.setValueAtTime(0, ctx.currentTime);
      gain2.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 0.05); // High volume
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start();
      osc2.stop(ctx.currentTime + 0.7);
    }, 150);
  } catch (err) {
    console.error('Audio synthesizer error:', err);
  }
};

export const OrderProvider = ({ children }) => {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const { restaurant } = useAuth();
  const { showToast } = useToast();

  // Unlock AudioContext on first click interaction to bypass browser Autoplay policy
  useEffect(() => {
    const unlockAudio = () => {
      if (!globalAudioContext) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          globalAudioContext = new AudioContext();
        }
      }
      if (globalAudioContext && globalAudioContext.state === 'suspended') {
        globalAudioContext.resume().then(() => {
          console.log('AudioContext successfully unlocked/resumed via user interaction!');
        });
      }
      document.removeEventListener('click', unlockAudio);
    };
    document.addEventListener('click', unlockAudio);
    return () => document.removeEventListener('click', unlockAudio);
  }, []);

  const fetchOrders = useCallback(async (isBackground = false) => {
    if (!restaurant) {
      setLoadingOrders(false);
      return;
    }
    if (!isBackground) {
      setLoadingOrders(true);
    }
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        // Fetch order items for each order
        const ordersWithItems = await Promise.all(
          data.map(async (order) => {
            const { data: items } = await supabase
              .from('order_items')
              .select('*')
              .eq('order_id', order.id);
            return { ...order, items: items || [] };
          })
        );
        setOrders(ordersWithItems);
        localStorage.setItem(`admin_orders_${restaurant.id}`, JSON.stringify(ordersWithItems));
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  }, [restaurant]);

  // Sync orders list on sign in
  useEffect(() => {
    if (restaurant) {
      const cached = localStorage.getItem(`admin_orders_${restaurant.id}`);
      if (cached) {
        try {
          setOrders(JSON.parse(cached));
          setLoadingOrders(false);
          fetchOrders(true);
          return;
        } catch (e) {
          console.error(e);
        }
      }
      fetchOrders(false);
    } else {
      setOrders([]);
      setLoadingOrders(false);
    }
  }, [restaurant, fetchOrders]);

  // Setup Realtime subscriptions for orders
  useEffect(() => {
    if (!restaurant) return;

    const handleNewOrder = async (newOrder) => {
      // Check if it belongs to this restaurant
      if (newOrder.restaurant_id !== restaurant.id) return;
      
      // Fetch the items for this new order
      const { data: items } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', newOrder.id);
      
      const fullOrder = { ...newOrder, items: items || [] };
      
      setOrders(prev => [fullOrder, ...prev]);
      playDingChime();
      showToast(`New order from Table ${newOrder.table_number}!`, 'info');
    };

    const handleUpdateOrder = async (updatedOrder) => {
      if (updatedOrder.restaurant_id !== restaurant.id) return;
      
      // Re-fetch items in case new items were appended to this order session
      const { data: items } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', updatedOrder.id);

      setOrders(prev => {
        const prevOrder = prev.find(o => o.id === updatedOrder.id);
        const prevItemsCount = prevOrder?.items?.length || 0;
        const newItemsCount = items?.length || 0;
        
        if (newItemsCount > prevItemsCount) {
          playDingChime();
          showToast(`Add-on items added for Table ${updatedOrder.table_number}!`, 'info');
        } else if (updatedOrder.status === 'pending' && (!prevOrder || prevOrder.status !== 'pending')) {
          playDingChime();
        }
        
        return prev.map(order => 
          order.id === updatedOrder.id ? { ...order, ...updatedOrder, items: items || [] } : order
        );
      });
    };

    const handleNewOrderItem = (newItem) => {
      setOrders(prev => prev.map(order => {
        if (order.id === newItem.order_id) {
          const exists = order.items.some(i => i.id === newItem.id);
          if (!exists) {
            return {
              ...order,
              items: [...order.items, newItem]
            };
          }
        }
        return order;
      }));
    };

    // Realtime listener with debugging logs
    const orderChannel = supabase.channel(`live-orders-${restaurant.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          console.log("Realtime order INSERT payload received:", payload);
          handleNewOrder(payload.new);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload) => {
          console.log("Realtime order UPDATE payload received:", payload);
          handleUpdateOrder(payload.new);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'order_items' },
        (payload) => {
          console.log("Realtime order_item INSERT payload received:", payload);
          handleNewOrderItem(payload.new);
        }
      );

    orderChannel.subscribe((status, err) => {
      console.log(`Realtime subscription status for restaurant ${restaurant.id}: ${status}`);
      if (err) {
        console.error("Realtime subscription error detail:", err);
      }
      if (status === 'SUBSCRIBED') {
        // Automatically sync to catch any orders missed during a disconnect
        fetchOrders(true);
      }
    });

    return () => {
      orderChannel.unsubscribe();
    };
  }, [restaurant, showToast, fetchOrders]);

  const updateOrderStatus = useCallback(async (orderId, status) => {
    try {
      // 1. Update parent order status
      const { error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId);

      if (error) {
        showToast(`Failed to update order status: ${error.message}`, 'error');
        return false;
      }

      // 2. Update status of any pending order items to align with parent
      if (status === 'accepted' || status === 'completed' || status === 'rejected') {
        const itemStatus = status === 'accepted' ? 'accepted' : status;
        await supabase
          .from('order_items')
          .update({ status: itemStatus })
          .eq('order_id', orderId);
      }
      
      // Local update in case subscription takes time
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { 
              ...order, 
              status,
              items: order.items?.map(i => i.status === 'pending' ? { ...i, status: status === 'accepted' ? 'accepted' : status } : i) || []
            } 
          : order
      ));
      
      showToast(`Order status updated to "${status}"`, 'success');
      return true;
    } catch (err) {
      console.error(err);
      showToast('Error updating order status', 'error');
      return false;
    }
  }, [showToast]);

  const contextValue = useMemo(() => ({
    orders,
    loadingOrders,
    updateOrderStatus,
    refreshOrders: fetchOrders,
    pendingCount: orders.filter(o => o.status === 'pending').length
  }), [orders, loadingOrders, updateOrderStatus, fetchOrders]);

  return (
    <OrderContext.Provider value={contextValue}>
      {children}
    </OrderContext.Provider>
  );
};
