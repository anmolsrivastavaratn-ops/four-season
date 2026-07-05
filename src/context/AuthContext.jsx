import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isMock } from '../lib/supabaseClient';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [settings, setSettings] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  // Load user details, restaurant details, and settings based on user id
  const loadRestaurantData = async (userId, userEmail = '') => {
    try {
      // 1. Get restaurant user mapping
      let { data: rUserData, error: rUserError } = await supabase
        .from('restaurant_users')
        .select('*')
        .eq('id', userId)
        .single();

      if (rUserError || !rUserData) {
        console.error('Error fetching restaurant mapping:', rUserError);
        
        // SELF-HEALING: If user logged in but has no restaurant record, create it dynamically
        const isNotFoundError = rUserError?.code === 'PGRST116' || !rUserData;
        const tablesExist = rUserError?.code !== '42P01';

        if (isNotFoundError && tablesExist) {
          console.log('Self-healing: Generating restaurant profile for user...');
          const emailPrefix = userEmail ? userEmail.split('@')[0] : 'restaurant';
          const cleanSlug = `${emailPrefix}-${Math.floor(100 + Math.random() * 900)}`;
          
          // A. Insert restaurant
          const { data: newRest, error: restInsErr } = await supabase
            .from('restaurants')
            .insert({
              name: `${emailPrefix.toUpperCase()} KITCHEN`,
              slug: cleanSlug
            })
            .select()
            .single();
            
          if (!restInsErr && newRest) {
            // B. Insert mapping
            const { data: newMapping } = await supabase
              .from('restaurant_users')
              .insert({
                id: userId,
                restaurant_id: newRest.id,
                role: 'owner'
              })
              .select()
              .single();
              
            if (newMapping) {
              rUserData = newMapping;
            }
          }
        }

        if (!rUserData) {
          if (rUserError?.code === '42P01') {
            showToast('Database tables not found! Please run the SQL schema in your Supabase SQL Editor.', 'error');
          }
          return;
        }
      }

      const { restaurant_id } = rUserData;

      // 2. Fetch restaurant profile
      const { data: restData, error: restError } = await supabase
        .from('restaurants')
        .select('*')
        .eq('id', restaurant_id)
        .single();

      if (restError || !restData) {
        console.error('Error fetching restaurant profile:', restError);
        return;
      }

      // 3. Fetch restaurant settings
      const { data: settsData, error: settsError } = await supabase
        .from('restaurant_settings')
        .select('*')
        .eq('restaurant_id', restaurant_id)
        .single();

      // If settings don't exist yet, we can create or mock them
      let activeSettings = settsData;
      if (settsError || !settsData) {
        console.warn('Settings not found, fallback to defaults or mock');
        // Let's create default settings if it fails in real mode
        if (!isMock) {
          const { data: newSettings, error: createError } = await supabase
            .from('restaurant_settings')
            .insert({
              restaurant_id: restaurant_id,
              currency: 'INR',
              tax_rate: 5.00,
              loyalty_enabled: true
            })
            .select()
            .single();
          if (!createError) activeSettings = newSettings;
        } else {
          // Mock mode defaults
          activeSettings = {
            restaurant_id,
            currency: 'USD',
            tax_rate: 8.25,
            loyalty_enabled: true,
            points_per_visit: 15,
            visit_points_threshold: 100,
            free_item_description: 'Free Margherita Pizza'
          };
        }
      }

      // 4. Fetch user profile details
      const { data: profileData } = await supabase
        .from('restaurant_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      setUser(session?.user || { id: userId });
      setRestaurant(restData);
      setSettings(activeSettings);
      setProfile(profileData || { full_name: 'Owner', avatar_url: '' });
    } catch (err) {
      console.error('Failed to load restaurant data:', err);
    }
  };

  useEffect(() => {
    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        loadRestaurantData(session.user.id, session.user.email).then(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        setLoading(true);
        loadRestaurantData(session.user.id, session.user.email).then(() => setLoading(false));
      } else {
        setUser(null);
        setRestaurant(null);
        setSettings(null);
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoading(false);
      showToast(error.message, 'error');
      return { success: false, error };
    }
    showToast('Signed in successfully!', 'success');
    return { success: true };
  };

  const register = async (email, password, restaurantName) => {
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          restaurant_name: restaurantName,
        },
      },
    });

    if (error) {
      setLoading(false);
      showToast(error.message, 'error');
      return { success: false, error };
    }

    showToast('Restaurant registered successfully! Check email for confirmation or login.', 'success');
    return { success: true };
  };

  const logout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    showToast('Signed out successfully.', 'info');
    setLoading(false);
  };

  const updateProfile = async (updates) => {
    if (!user) return;
    const { data, error } = await supabase
      .from('restaurant_profiles')
      .update(updates)
      .eq('id', user.id);
    if (!error) {
      setProfile(prev => ({ ...prev, ...updates }));
      showToast('Profile updated!', 'success');
    } else {
      showToast(error.message, 'error');
    }
  };

  const updateRestaurant = async (updates) => {
    if (!restaurant) {
      showToast('No active restaurant profile found. Please register a new account on this database.', 'error');
      return;
    }
    
    // SECURITY: Prevent slug from ever being modified to protect printed QR codes
    const safeUpdates = { ...updates };
    delete safeUpdates.slug;

    const { data, error } = await supabase
      .from('restaurants')
      .update(safeUpdates)
      .eq('id', restaurant.id)
      .select();

    if (error) {
      console.error('Update Error:', error);
      showToast(error.message, 'error');
    } else if (!data || data.length === 0) {
      console.error('Silent Update Failure: RLS policy blocked the update or record not found.');
      showToast('Update failed. You might not have permission to edit this profile.', 'error');
    } else {
      setRestaurant(prev => ({ ...prev, ...safeUpdates }));
      showToast('Restaurant profile updated!', 'success');
    }
  };

  const updateSettings = async (updates) => {
    if (!restaurant) {
      showToast('No active restaurant settings found to update.', 'error');
      return;
    }
    const { data, error } = await supabase
      .from('restaurant_settings')
      .update(updates)
      .eq('restaurant_id', restaurant.id);
      
    if (!error) {
      setSettings(prev => ({ ...prev, ...updates }));
      showToast('Settings saved successfully!', 'success');
    } else {
      // Handle missing database column error (PostgreSQL code 42703 for undefined_column)
      const isMissingColumn = error.code === '42703' || (error.message && error.message.includes('auto_accept_orders'));
      if (isMissingColumn && 'auto_accept_orders' in updates) {
        console.warn('Supabase settings update blocked due to missing auto_accept_orders column. Executing fallback update...');
        
        const fallbackUpdates = { ...updates };
        delete fallbackUpdates.auto_accept_orders;
        
        const { error: retryError } = await supabase
          .from('restaurant_settings')
          .update(fallbackUpdates)
          .eq('restaurant_id', restaurant.id);
          
        if (!retryError) {
          setSettings(prev => ({ ...prev, ...fallbackUpdates }));
          showToast('Other settings saved! Run the SQL migration script in Supabase Editor to enable Auto-Accept.', 'warning');
        } else {
          showToast(retryError.message, 'error');
        }
      } else {
        showToast(error.message, 'error');
      }
    }
  };

  const value = {
    user,
    session,
    restaurant,
    settings,
    profile,
    loading,
    login,
    register,
    logout,
    updateProfile,
    updateRestaurant,
    updateSettings,
    isDemoMode: isMock
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
