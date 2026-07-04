import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem('smart_qr_cart');
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (e) {
      console.error('Failed to parse cart items:', e);
      return [];
    }
  });
  const [tableNumber, setTableNumber] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [customer, setCustomer] = useState(null); // { name, phone, id, points }

  // Persist cart to localStorage when updated
  useEffect(() => {
    localStorage.setItem('smart_qr_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Load customer loyalty from localStorage if registered previously
  useEffect(() => {
    const savedCustomer = localStorage.getItem('smart_qr_customer');
    if (savedCustomer) {
      setCustomer(JSON.parse(savedCustomer));
    }
  }, []);

  const addToCart = (item) => {
    // Generate a unique id for the cart item based on item.id and variant
    const cartItemId = item.variant_name ? `${item.id}-${item.variant_name}` : item.id;
    setCartItems((prevItems) => {
      const existing = prevItems.find((i) => (i.cartItemId || i.id) === cartItemId);
      if (existing) {
        return prevItems.map((i) =>
          (i.cartItemId || i.id) === cartItemId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prevItems, { ...item, cartItemId, quantity: 1 }];
    });
  };

  const removeFromCart = (cartItemId) => {
    setCartItems((prevItems) => prevItems.filter((item) => (item.cartItemId || item.id) !== cartItemId));
  };

  const updateQuantity = (cartItemId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        (item.cartItemId || item.id) === cartItemId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
    setSpecialInstructions('');
  };

  const registerLoyalty = (customerData) => {
    setCustomer(customerData);
    localStorage.setItem('smart_qr_customer', JSON.stringify(customerData));
  };

  const logoutLoyalty = () => {
    setCustomer(null);
    localStorage.removeItem('smart_qr_customer');
  };

  const getCartTotal = () => {
    return cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  };

  const getCartCount = () => {
    return cartItems.reduce((acc, item) => acc + item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        tableNumber,
        setTableNumber,
        specialInstructions,
        setSpecialInstructions,
        customer,
        registerLoyalty,
        logoutLoyalty,
        getCartTotal,
        getCartCount
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
