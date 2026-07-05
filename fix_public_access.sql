-- ============================================
-- FIX: Public QR Menu Access
-- Run this in Supabase Dashboard → SQL Editor
-- Safe to run multiple times (idempotent)
-- ============================================

-- RESTAURANTS — guests must read restaurant profile by slug
DROP POLICY IF EXISTS "Public Read for Restaurants" ON public.restaurants;
CREATE POLICY "Public Read for Restaurants" ON public.restaurants
  FOR SELECT USING (true);

-- MENU CATEGORIES — guests must browse categories
DROP POLICY IF EXISTS "Public Read for Categories" ON public.menu_categories;
CREATE POLICY "Public Read for Categories" ON public.menu_categories
  FOR SELECT USING (true);

-- MENU ITEMS — guests must see menu items
DROP POLICY IF EXISTS "Public Read for Menu Items" ON public.menu_items;
CREATE POLICY "Public Read for Menu Items" ON public.menu_items
  FOR SELECT USING (true);

-- RESTAURANT SETTINGS — guests need tax rate, currency, loyalty config
DROP POLICY IF EXISTS "Public Read for Settings" ON public.restaurant_settings;
CREATE POLICY "Public Read for Settings" ON public.restaurant_settings
  FOR SELECT USING (true);

-- OFFERS — guests see public loyalty offers
DROP POLICY IF EXISTS "Public Read for Offers" ON public.offers;
CREATE POLICY "Public Read for Offers" ON public.offers
  FOR SELECT USING (true);

-- TABLES — guests validate table UUID from QR code
DROP POLICY IF EXISTS "Public Read for Tables" ON public.tables;
CREATE POLICY "Public Read for Tables" ON public.tables
  FOR SELECT USING (true);

-- ORDERS — guests read their active order to append items
DROP POLICY IF EXISTS "Public Select for Orders" ON public.orders;
CREATE POLICY "Public Select for Orders" ON public.orders
  FOR SELECT USING (true);

-- ORDERS — guests INSERT new orders
DROP POLICY IF EXISTS "Public Insert for Orders" ON public.orders;
CREATE POLICY "Public Insert for Orders" ON public.orders
  FOR INSERT WITH CHECK (true);

-- ORDER ITEMS — guests read order items
DROP POLICY IF EXISTS "Public Select for Order Items" ON public.order_items;
CREATE POLICY "Public Select for Order Items" ON public.order_items
  FOR SELECT USING (true);

-- ORDER ITEMS — guests INSERT order items
DROP POLICY IF EXISTS "Public Insert for Order Items" ON public.order_items;
CREATE POLICY "Public Insert for Order Items" ON public.order_items
  FOR INSERT WITH CHECK (true);

-- CUSTOMERS — guests INSERT for loyalty enrollment
DROP POLICY IF EXISTS "Public Insert for Customers" ON public.customers;
CREATE POLICY "Public Insert for Customers" ON public.customers
  FOR INSERT WITH CHECK (true);

-- CUSTOMERS — guests SELECT to check existing enrollment
DROP POLICY IF EXISTS "Public Select for Customers" ON public.customers;
CREATE POLICY "Public Select for Customers" ON public.customers
  FOR SELECT USING (true);

-- LOYALTY POINTS — guests SELECT to see their points balance
DROP POLICY IF EXISTS "Public Select for Loyalty Points" ON public.loyalty_points;
CREATE POLICY "Public Select for Loyalty Points" ON public.loyalty_points
  FOR SELECT USING (true);


-- ============================================
-- VERIFICATION: Run this after the fix to confirm
-- ============================================
-- SELECT tablename, policyname, permissive, roles, cmd
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- ORDER BY tablename, cmd;


-- ============================================
-- ADDON: Auto-Accept Orders Setting & RPC Update
-- ============================================

-- 1. Add auto_accept_orders column if it doesn't exist
ALTER TABLE public.restaurant_settings 
ADD COLUMN IF NOT EXISTS auto_accept_orders BOOLEAN DEFAULT FALSE;

-- 2. Upgrade secure_append_order to respect auto_accept_orders setting
CREATE OR REPLACE FUNCTION public.secure_append_order(
    p_order_id UUID, 
    p_additional_amount NUMERIC, 
    p_special_instructions TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_restaurant_id UUID;
    v_auto_accept BOOLEAN;
BEGIN
    -- Get restaurant_id from the order
    SELECT restaurant_id INTO v_restaurant_id FROM public.orders WHERE id = p_order_id;
    
    -- Check if auto_accept is enabled in settings
    SELECT COALESCE(auto_accept_orders, FALSE) INTO v_auto_accept 
    FROM public.restaurant_settings 
    WHERE restaurant_id = v_restaurant_id;

    UPDATE public.orders 
    SET 
        total_amount = total_amount + p_additional_amount,
        status = CASE WHEN v_auto_accept THEN 'accepted' ELSE 'pending' END,
        special_instructions = p_special_instructions
    WHERE id = p_order_id AND status IN ('pending', 'accepted');
END;
$$;

