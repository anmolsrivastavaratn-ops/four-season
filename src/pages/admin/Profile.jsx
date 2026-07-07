import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Store, Camera, Link as LinkIcon, MapPin, Phone, MessageSquare, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

const Profile = () => {
  const { restaurant, updateRestaurant } = useAuth();
  const { showToast } = useToast();

  // Form states
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Sync state with loaded restaurant profile
  useEffect(() => {
    if (restaurant) {
      setName(restaurant.name || '');
      setSlug(restaurant.slug || '');
      setLogoUrl(restaurant.logo_url || '');
      setCoverUrl(restaurant.cover_url || '');
      setAddress(restaurant.address || '');
      setPhone(restaurant.phone || '');
      setWhatsapp(restaurant.whatsapp || '');
      setGstNumber(restaurant.gst_number || '');
    }
  }, [restaurant]);

  const [uploading, setUploading] = useState({
    logo: false,
    cover: false
  });

  // Client-side Image Compressing engine using browser canvas
  const compressImage = (file, maxWidth, quality = 0.7) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressed = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".webp", {
                  type: 'image/webp',
                  lastModified: Date.now()
                });
                resolve(compressed);
              } else {
                resolve(file); // Fallback to original
              }
            },
            'image/webp',
            quality
          );
        };
        img.onerror = () => resolve(file);
      };
      reader.onerror = () => resolve(file);
    });
  };

  const handleFileUpload = async (e, type) => {
    const originalFile = e.target.files?.[0];
    if (!originalFile) return;

    setUploading(prev => ({ ...prev, [type]: true }));
    try {
      // Define target widths based on image type
      let maxWidth = 800;
      if (type === 'logo') maxWidth = 300;
      if (type === 'cover') maxWidth = 1200;

      // Compress client-side
      const file = await compressImage(originalFile, maxWidth, 0.75);

      const fileName = `${restaurant.id || 'new-profile'}/${type}_${Date.now()}.webp`;
      
      // Upload file directly to Supabase Storage bucket
      const { error } = await supabase.storage
        .from('restaurant-assets')
        .upload(fileName, file, {
          cacheControl: '3600',
          contentType: 'image/webp',
          upsert: true
        });

      if (error) throw error;

      // Generate public URL
      const { data: { publicUrl } } = supabase.storage
        .from('restaurant-assets')
        .getPublicUrl(fileName);

      if (type === 'logo') setLogoUrl(publicUrl);
      if (type === 'cover') setCoverUrl(publicUrl);


      showToast(`Uploaded successfully! Compressed from ${(originalFile.size / 1024).toFixed(0)}KB to ${(file.size / 1024).toFixed(0)}KB.`, 'success');
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Image upload failed. Try again.', 'error');
    } finally {
      setUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name) return;
    setSubmitting(true);

    try {
      await updateRestaurant({
        name,
        // slug is intentionally omitted to prevent breaking printed QR codes
        logo_url: logoUrl.trim(),
        cover_url: coverUrl.trim(),
        address: address.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        gst_number: gstNumber.trim()
      });
    } catch (err) {
      console.error(err);
      showToast('Error saving profile changes.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div>
        <h2 className="text-3xl font-bold font-display text-slate-100 tracking-tight">Restaurant Profile</h2>
        <p className="text-sm text-slate-400 mt-1">Configure branding images, addresses, and customer WhatsApp links</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
        
        {/* Left Column: Form Settings (3 cols) */}
        <div className="xl:col-span-3">
          <div className="glass-panel border border-dark-800/40 rounded-3xl p-6 shadow-xl">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Store Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Restaurant Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full glass-input"
                    placeholder="e.g. Bella Italia Bistro"
                  />
                </div>

                {/* Subdomain / Slug */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">URL Slug</label>
                  <input
                    type="text"
                    required
                    value={slug}
                    readOnly
                    className="w-full glass-input opacity-60 cursor-not-allowed"
                    placeholder="e.g. bella-italia"
                    title="Slug cannot be changed once created to prevent breaking printed QR codes"
                  />
                  <p className="text-[10px] text-amber-500 font-medium mt-1">🔒 Link is permanent to keep printed QR codes active.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Logo Image */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Logo Image</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      className="flex-1 glass-input text-xs"
                      placeholder="Paste URL or upload image"
                    />
                    <label className="cursor-pointer px-4 bg-dark-950 border border-dark-800 hover:border-dark-700 rounded-xl flex items-center justify-center gap-1.5 transition-colors shrink-0 text-xs font-semibold text-brand-400">
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => handleFileUpload(e, 'logo')} 
                        disabled={uploading.logo}
                      />
                      {uploading.logo ? (
                        <div className="w-4 h-4 border-2 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload</span>
                        </>
                      )}
                    </label>
                  </div>
                </div>

                {/* Cover Image */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Cover Banner</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={coverUrl}
                      onChange={(e) => setCoverUrl(e.target.value)}
                      className="flex-1 glass-input text-xs"
                      placeholder="Paste URL or upload image"
                    />
                    <label className="cursor-pointer px-4 bg-dark-950 border border-dark-800 hover:border-dark-700 rounded-xl flex items-center justify-center gap-1.5 transition-colors shrink-0 text-xs font-semibold text-brand-400">
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => handleFileUpload(e, 'cover')} 
                        disabled={uploading.cover}
                      />
                      {uploading.cover ? (
                        <div className="w-4 h-4 border-2 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload</span>
                        </>
                      )}
                    </label>
                  </div>
                </div>
              </div>



              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Phone number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Phone Contact</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full glass-input"
                    placeholder="e.g. +1 (555) 123-4567"
                  />
                </div>

                {/* WhatsApp */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">WhatsApp Number (For Waiter Calls)</label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full glass-input"
                    placeholder="Include country code, e.g. +919876543210"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Prefills text message for waiter call assistance.</p>
                </div>
              </div>

              {/* Address */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Physical Address</label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={3}
                  className="w-full glass-input"
                  placeholder="e.g. 456 Gourmet Street, Foodville, NY 10001"
                />
              </div>

              {/* GST Number */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">GST Number</label>
                <input
                  type="text"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                  className="w-full glass-input"
                  placeholder="e.g. 22AAAAA0000A1Z5"
                  maxLength={15}
                />
                <p className="text-[10px] text-slate-500 mt-1">GST number will be printed on bill invoices.</p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="py-3.5 px-6 rounded-2xl bg-brand-500 hover:bg-brand-400 text-dark-950 font-bold text-sm shadow-lg shadow-brand-500/10 transition-all disabled:opacity-50"
              >
                {submitting ? 'Saving changes...' : 'Save Profile Details'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Live Mobile Preview Layout (2 cols) */}
        <div className="xl:col-span-2 space-y-4">
          <h3 className="text-lg font-bold text-slate-200">Customer View Preview</h3>
          
          {/* Mock Mobile Shell */}
          <div className="w-full max-w-[320px] mx-auto border-[6px] border-dark-800 bg-stone-50 rounded-[32px] overflow-hidden shadow-2xl min-h-[460px] flex flex-col relative text-stone-900 select-none">
            {/* Speaker & camera slot */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4 bg-dark-800 rounded-full z-20 flex justify-center items-center">
              <span className="w-10 h-1 bg-dark-950 rounded-full" />
            </div>

            {/* Mobile Content Screen */}
            <div className="flex-1 overflow-y-auto no-scrollbar pt-6">
              {/* Cover Banner */}
              <div className="h-28 bg-stone-200 relative overflow-hidden">
                {coverUrl ? (
                  <img src={coverUrl} alt="Cover Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-amber-600 to-amber-700" />
                )}
                <div className="absolute inset-0 bg-black/40" />
              </div>

              {/* Profile Card */}
              <div className="px-3 -mt-8 relative z-10 text-center flex flex-col items-center">
                {/* Logo */}
                <div className="w-16 h-16 rounded-xl bg-white border-2 border-stone-200 overflow-hidden shadow-md flex items-center justify-center">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo Preview" className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-6 h-6 text-amber-500" />
                  )}
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-md border border-stone-100 mt-2.5 w-full space-y-1.5">
                  <h4 className="text-sm font-bold text-stone-900 leading-none">{name || 'Bella Italia'}</h4>
                  <p className="text-[10px] text-stone-400 flex items-center justify-center gap-0.5">
                    <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                    <span className="truncate max-w-[160px]">{address || 'Gourmet St, Foodville'}</span>
                  </p>
                  
                  {whatsapp && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500 text-white text-[9px] font-bold rounded-full">
                      <MessageSquare className="w-2.5 h-2.5" />
                      <span>WhatsApp Waiter</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Sample Categories */}
              <div className="flex gap-1.5 px-3 mt-4 overflow-x-auto no-scrollbar">
                <span className="px-2.5 py-1 bg-amber-500 text-[10px] font-bold rounded-full text-dark-950">Mains</span>
                <span className="px-2.5 py-1 bg-white text-[10px] font-bold rounded-full text-stone-500 border border-stone-200">Shakes</span>
                <span className="px-2.5 py-1 bg-white text-[10px] font-bold rounded-full text-stone-500 border border-stone-200">Desserts</span>
              </div>

              {/* Sample Food Item */}
              <div className="p-3">
                <div className="bg-white rounded-xl p-2.5 border border-stone-200 flex gap-2 justify-between items-center">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-bold text-stone-900 truncate">Example Dish</p>
                    <p className="text-[9px] text-stone-500 truncate">Sausage, mozzarella, cheese...</p>
                    <p className="text-xs font-bold text-stone-900">$10.99</p>
                  </div>
                  <div className="w-12 h-12 rounded bg-stone-100 flex items-center justify-center text-stone-400 text-xs font-bold font-display shrink-0 border border-stone-200/50">
                    Image
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
