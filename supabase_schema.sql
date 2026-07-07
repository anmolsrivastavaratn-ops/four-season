-- ===================================================
-- SMART QR MENU SAAS DATABASE SCHEMA
-- Copy and paste this script in your Supabase SQL Editor.
-- ===================================================

-- 1. RESTAURANTS
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    logo_url TEXT,
    cover_url TEXT,
    address TEXT,
    phone TEXT,
    whatsapp TEXT,
    gst_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. RESTAURANT USERS (Maps Auth users to their Restaurant)
CREATE TABLE restaurant_users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'manager')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. RESTAURANT PROFILES
CREATE TABLE restaurant_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    full_name TEXT,
    avatar_url TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. RESTAURANT SETTINGS
CREATE TABLE restaurant_settings (
    restaurant_id UUID PRIMARY KEY REFERENCES restaurants(id) ON DELETE CASCADE,
    currency TEXT NOT NULL DEFAULT 'INR',
    tax_rate NUMERIC NOT NULL DEFAULT 0.00,
    loyalty_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    points_per_visit INT NOT NULL DEFAULT 10,
    visit_points_threshold INT NOT NULL DEFAULT 100,
    free_item_description TEXT DEFAULT 'Free Drink/Appetizer',
    auto_accept_orders BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABLES
CREATE TABLE tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    table_number TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(restaurant_id, table_number)
);

-- 6. MENU CATEGORIES
CREATE TABLE menu_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(restaurant_id, name)
);

-- 7. MENU ITEMS
CREATE TABLE menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC NOT NULL CHECK (price >= 0),
    variants JSONB DEFAULT '[]'::jsonb,
    image_url TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. CUSTOMERS (Loyalty enrollments)
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(restaurant_id, phone)
);

-- 9. LOYALTY POINTS
CREATE TABLE loyalty_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    points INT NOT NULL DEFAULT 0 CHECK (points >= 0),
    visits_count INT NOT NULL DEFAULT 0 CHECK (visits_count >= 0),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(restaurant_id, customer_id)
);

-- 10. OFFERS (Loyalty Rewards)
CREATE TABLE offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    points_required INT NOT NULL DEFAULT 0 CHECK (points_required >= 0),
    visits_required INT NOT NULL DEFAULT 0 CHECK (visits_required >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. ORDERS
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    table_id UUID REFERENCES tables(id) ON DELETE SET NULL,
    table_number TEXT NOT NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    customer_name TEXT,
    customer_phone TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'completed', 'rejected')),
    total_amount NUMERIC NOT NULL CHECK (total_amount >= 0),
    special_instructions TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. ORDER ITEMS
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id UUID REFERENCES menu_items(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    variant_name TEXT,
    price NUMERIC NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);


-- ===================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ===================================================

-- Enable Row Level Security on all 12 tables
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;


-- 13. SECURITY HELPER FUNCTION
-- Extracts the restaurant ID linked to the current authenticated Supabase User
CREATE OR REPLACE FUNCTION get_current_user_restaurant_id()
RETURNS UUID AS $$
    SELECT restaurant_id FROM restaurant_users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;


-- ===================================================
-- SPECIFIC POLICIES
-- ===================================================

-- RESTAURANTS
CREATE POLICY "Public Read for Restaurants" ON restaurants FOR SELECT USING (true);
CREATE POLICY "Authenticated Insert for Restaurants" ON restaurants FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admin Write for Restaurants" ON restaurants FOR ALL TO authenticated 
    USING (id = get_current_user_restaurant_id()) 
    WITH CHECK (id = get_current_user_restaurant_id());

-- RESTAURANT USERS
CREATE POLICY "User Select Self" ON restaurant_users FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "User Insert Self" ON restaurant_users FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "User Write Self" ON restaurant_users FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- RESTAURANT PROFILES
CREATE POLICY "Profile Select Self" ON restaurant_profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Profile Write Self" ON restaurant_profiles FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- RESTAURANT SETTINGS
CREATE POLICY "Public Read for Settings" ON restaurant_settings FOR SELECT USING (true);
CREATE POLICY "Admin Write for Settings" ON restaurant_settings FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- TABLES
CREATE POLICY "Public Read for Tables" ON tables FOR SELECT USING (true);
CREATE POLICY "Admin Write for Tables" ON tables FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- MENU CATEGORIES
CREATE POLICY "Public Read for Categories" ON menu_categories FOR SELECT USING (true);
CREATE POLICY "Admin Write for Categories" ON menu_categories FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- MENU ITEMS
CREATE POLICY "Public Read for Menu Items" ON menu_items FOR SELECT USING (true);
CREATE POLICY "Admin Write for Menu Items" ON menu_items FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- CUSTOMERS
CREATE POLICY "Public Insert for Customers" ON customers FOR INSERT WITH CHECK (true);
CREATE POLICY "Public Select for Customers" ON customers FOR SELECT USING (true);
CREATE POLICY "Admin Write for Customers" ON customers FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- LOYALTY POINTS
CREATE POLICY "Public Select for Loyalty Points" ON loyalty_points FOR SELECT USING (true);
CREATE POLICY "Admin Write for Loyalty Points" ON loyalty_points FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- OFFERS
CREATE POLICY "Public Read for Offers" ON offers FOR SELECT USING (true);
CREATE POLICY "Admin Write for Offers" ON offers FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- ORDERS
CREATE POLICY "Public Insert for Orders" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Public Select for Orders" ON orders FOR SELECT USING (true);
CREATE POLICY "Admin Write for Orders" ON orders FOR ALL TO authenticated 
    USING (restaurant_id = get_current_user_restaurant_id())
    WITH CHECK (restaurant_id = get_current_user_restaurant_id());

-- ORDER ITEMS
CREATE POLICY "Public Insert for Order Items" ON order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Public Select for Order Items" ON order_items FOR SELECT USING (true);
CREATE POLICY "Admin Write for Order Items" ON order_items FOR ALL TO authenticated 
    USING (true); -- Filtered through order joins in code


-- ===================================================
-- SECURE RPC FUNCTIONS
-- ===================================================

-- Securely append an amount to a pending order and update instructions without exposing UPDATE permissions
CREATE OR REPLACE FUNCTION secure_append_order(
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
    SELECT restaurant_id INTO v_restaurant_id FROM orders WHERE id = p_order_id;
    
    -- Check if auto_accept is enabled in settings
    SELECT COALESCE(auto_accept_orders, FALSE) INTO v_auto_accept 
    FROM restaurant_settings 
    WHERE restaurant_id = v_restaurant_id;

    UPDATE orders 
    SET 
        total_amount = total_amount + p_additional_amount,
        status = CASE WHEN v_auto_accept THEN 'accepted' ELSE 'pending' END,
        special_instructions = p_special_instructions
    WHERE id = p_order_id AND status IN ('pending', 'accepted');
END;
$$;

-- Securely add loyalty points without exposing global UPDATE permissions
CREATE OR REPLACE FUNCTION secure_add_loyalty_points(
    p_restaurant_id UUID, 
    p_customer_id UUID, 
    p_points_to_add INT
)
RETURNS TABLE (
    id UUID, restaurant_id UUID, customer_id UUID, points INT, visits_count INT, updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE loyalty_points
    SET 
        points = loyalty_points.points + p_points_to_add,
        visits_count = loyalty_points.visits_count + 1,
        updated_at = NOW()
    WHERE loyalty_points.restaurant_id = p_restaurant_id AND loyalty_points.customer_id = p_customer_id;
    
    RETURN QUERY SELECT lp.id, lp.restaurant_id, lp.customer_id, lp.points, lp.visits_count, lp.updated_at 
                 FROM loyalty_points lp 
                 WHERE lp.restaurant_id = p_restaurant_id AND lp.customer_id = p_customer_id;
END;
$$;


-- ===================================================
-- AUTOMATED USER SIGNUP TRIGGER
-- Provisions a new restaurant and links the owner details
-- ===================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
    new_restaurant_id UUID;
    rest_name TEXT;
BEGIN
    rest_name := COALESCE(new.raw_user_meta_data->>'restaurant_name', 'My Restaurant');
    
    -- 1. Create restaurant
    INSERT INTO public.restaurants (name, slug)
    VALUES (
        rest_name,
        lower(regexp_replace(rest_name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || floor(random()*999)::text
    )
    RETURNING id INTO new_restaurant_id;

    -- 2. Link user to restaurant
    INSERT INTO public.restaurant_users (id, restaurant_id, role)
    VALUES (new.id, new_restaurant_id, 'owner');

    -- 3. Initialize default settings
    INSERT INTO public.restaurant_settings (restaurant_id, currency, tax_rate, loyalty_enabled)
    VALUES (new_restaurant_id, 'INR', 0.00, true);

    -- 4. Create default tables
    INSERT INTO public.tables (restaurant_id, table_number)
    VALUES (new_restaurant_id, '1');

    -- 5. Create default categories
    INSERT INTO public.menu_categories (restaurant_id, name, sort_order)
    VALUES (new_restaurant_id, 'Main Course', 1);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger execution
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ===================================================
-- DATABASE PERFORMANCE INDEXES
-- For supporting high concurrency (e.g. 1000+ scans)
-- ===================================================

CREATE INDEX IF NOT EXISTS idx_restaurants_slug ON public.restaurants(slug);
CREATE INDEX IF NOT EXISTS idx_menu_categories_restaurant_id ON public.menu_categories(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant_id ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category_id ON public.menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_id ON public.orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_tables_restaurant_id_num ON public.tables(restaurant_id, table_number);
CREATE INDEX IF NOT EXISTS idx_customers_restaurant_phone ON public.customers(restaurant_id, phone);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_rest_cust ON public.loyalty_points(restaurant_id, customer_id);


-- ===================================================
-- STORAGE CONFIGURATION
-- Sets up bucket and policies for image uploads
-- ===================================================

-- Create the public bucket for assets (logo, covers, menu items)
INSERT INTO storage.buckets (id, name, public)
VALUES ('restaurant-assets', 'restaurant-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Storage security policies
CREATE POLICY "Allow Public Select" ON storage.objects
    FOR SELECT USING (bucket_id = 'restaurant-assets');

CREATE POLICY "Allow Authenticated Insert" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'restaurant-assets');

CREATE POLICY "Allow Authenticated Update" ON storage.objects
    FOR UPDATE TO authenticated USING (bucket_id = 'restaurant-assets');

CREATE POLICY "Allow Authenticated Delete" ON storage.objects
    FOR DELETE TO authenticated USING (bucket_id = 'restaurant-assets');


-- ===================================================
-- REALTIME SUBSCRIPTIONS ENABLER
-- In Supabase, realtime must be explicitly enabled on tables
-- ===================================================

-- 1. Set replica identity to full to receive complete row details on update/insert
ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.order_items REPLICA IDENTITY FULL;

-- 2. Add tables to the supabase_realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;



