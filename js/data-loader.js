import { supabase } from './supabase-client.js';

const FALLBACK_PRODUCTS = [
  { id:"ina-nec-01", name:"Divina Fan Mother-of-Pearl & Diamond Necklace", category:"necklaces", price:1599, originalPrice:2499, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3442.PNG", badge:"Luxury Edit", description:"Archival fan-silhouette pendant sculpted with natural shimmering mother-of-pearl, topped with a brilliant solitaire crystal and a pavé curved trim.", specs:"Chain Length: 42cm + 5cm | Genuine Mother of Pearl + Pavé Zirconia | 18K Gold PVD | Lifetime Anti-Tarnish", inStock:true },
  { id:"ina-nec-02", name:"Amore Sparkling Heart Solitaire Snake Chain Necklace", category:"necklaces", price:1299, originalPrice:1999, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3439.PNG", badge:"Bestseller", description:"Sleek liquid gold snake chain suspending a faceted heart-cut AAA+ cubic zirconia solitaire in a secure 3-prong gold basket.", specs:"Chain Length: 42cm + 5cm extension | 316L Stainless Steel + 18K Gold PVD | Heart Solitaire: 8mm | Anti-Tarnish & Waterproof", inStock:true },
  { id:"ina-nec-03", name:"Opaline Teardrop Cabochon Snake Chain Necklace", category:"necklaces", price:1199, originalPrice:1799, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3440.PNG", badge:"Trending", description:"Lustrous iridescent teardrop opal cabochon encased in a delicate beaded gold border on a silky smooth liquid snake chain.", specs:"Chain Length: 40cm + 5cm extension | Natural Iridescent Opalite + 18K Gold PVD | Sweatproof & Hypoallergenic", inStock:true },
  { id:"ina-nec-04", name:"Celestial Saturn Orbital Crystal Pendant Necklace", category:"necklaces", price:1249, originalPrice:1899, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3443.PNG", badge:"New Arrival", description:"Enchanting planetary design featuring a multifaceted brilliant crystal globe encircled by an 18K gold orbital ring with star accent.", specs:"Chain: 42cm + 5cm Snake Chain | Micro-Pavé AAA Zirconia | 18K Gold Plated | Waterproof", inStock:true },
  { id:"ina-nec-05", name:"Eternal Love Pavé Wrapped Heart Necklace", category:"necklaces", price:1399, originalPrice:2199, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3445.PNG", badge:"Signature", description:"Fluid openwork golden heart wrapped in a ribbon of pavé-set crystals cradling a central dancing solitaire crystal.", specs:"Chain Length: 42cm + 5cm | 18K Heavy Gold PVD | AAA Zirconia Stones | Shower & Sweatproof", inStock:true },
  { id:"ina-nec-06", name:"Lumière Solitaire Diamond Floating Pendant Necklace", category:"necklaces", price:999, originalPrice:1599, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3444.PNG", badge:"Everyday Luxe", description:"Minimalist everyday brilliance. A single round brilliant-cut solitaire diamond-zircon floats on an ultra-fine twisted sparkle chain.", specs:"Stone: 6mm Brilliant Cut CZ | Chain: 40cm + 5cm | 18K Gold Plating | Hypoallergenic", inStock:true },
  { id:"ina-nec-07", name:"Crystal Dewdrop Solitaire Snake Chain Necklace", category:"necklaces", price:1099, originalPrice:1699, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3446.PNG", badge:"Minimalist", description:"A pure faceted pear-cut crystal teardrop capturing light from every angle, set in an elegant minimalist gold bezel on a liquid snake chain.", specs:"Chain Length: 40cm + 5cm | Teardrop Faceted Crystal | 18K Gold PVD | 100% Anti-Tarnish", inStock:true },
  { id:"ina-ear-01", name:"Ruby Radiance & Solitaire Zircon Drop Huggies", category:"earrings", price:1199, originalPrice:1799, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3428.PNG", badge:"Bestseller", description:"Pavé crystal huggie hoops featuring dual swinging charms: an emerald-cut ruby red crystal with diamond halo, and a round brilliant solitaire.", specs:"Hoop Diameter: 13mm | Stones: Lab Ruby & AAA CZ | 18K Gold Plated | Waterproof", inStock:true },
  { id:"ina-ear-02", name:"Emerald Queen Halo & Solitaire Drop Huggies", category:"earrings", price:1199, originalPrice:1799, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3438.PNG", badge:"Festive Pick", description:"Vibrant royal emerald green oval gemstone surrounded by a diamond-crystal halo, paired with a sparkling round solitaire charm on pavé crystal huggie hoops.", specs:"Hoop Diameter: 13mm | Stones: Lab Emerald & AAA CZ | 18K Gold Finish | Anti-Tarnish", inStock:true },
  { id:"ina-ear-03", name:"Midnight Onyx Halo & Solitaire Drop Huggies", category:"earrings", price:1199, originalPrice:1799, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3436.PNG", badge:"Trending", description:"Dazzling crystal pavé huggies with dual suspended charms: a faceted emerald-cut midnight black stone framed by a halo, plus a round solitaire.", specs:"Hoop Diameter: 13mm | Stones: Black Onyx CZ & Clear Crystals | 18K Gold Plated | Waterproof", inStock:true },
  { id:"ina-ear-04", name:"Aurelia Triple-Ribbon Sculpted Gold Hoops", category:"earrings", price:1099, originalPrice:1699, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3433.PNG", badge:"Viral Hit", description:"Sculptural tiered triple-band crescent hoops in mirror-finish 18K gold. Lightweight hollow core for all-day comfort.", specs:"Diameter: 25mm | Weight: 5.2g/pair | 316L Stainless Steel + 18K Heavy Gold PVD | Non-Fading", inStock:true },
  { id:"ina-ear-05", name:"Vintage Royale Braided Pearl Button Studs", category:"earrings", price:999, originalPrice:1499, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3435.PNG", badge:"Classic Luxe", description:"Luminous oversized button pearls framed by an intricate twisted 18K gold rope border with secure comfort backs.", specs:"Diameter: 18mm | High-Luster Pearls + 18K Gold Plating | Hypoallergenic Posts", inStock:true },
  { id:"ina-ear-06", name:"Celeste Pearl Teardrop & Gold Fringe Dangle Earrings", category:"earrings", price:1299, originalPrice:1999, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3434.PNG", badge:"Limited Edition", description:"Graceful French-hook drops with crystal-embellished caps, lustrous teardrop pearl drops, and delicate trailing golden fringe chains.", specs:"Drop Length: 5.5cm | Premium High-Luster Pearls + 18K Gold Plated | Hypoallergenic", inStock:true },
  { id:"ina-ear-07", name:"Blossom Opal Tassel & Heart Earring Set", category:"earrings", price:1499, originalPrice:2299, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3427.PNG", badge:"6-in-1 Set", description:"Complete ear curation featuring luminous carved opal flower drops with cascading golden snake chains, textured heart studs, and polished gold spheres.", specs:"Includes: 3 pairs (6 pieces) | Posts: 925 Sterling Silver | 18K Gold Finish | Sensitive Ear Safe", inStock:true },
  { id:"ina-ear-08", name:"Flora Tulip Bloom & Crystal Butterfly Earring Set", category:"earrings", price:1499, originalPrice:2299, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3437.PNG", badge:"Curated Set", description:"Whimsical botanical ear set: shimmering carved tulip drops with golden fringe chains, pavé crystal butterfly studs, and solitaire crystal studs.", specs:"Includes: 3 pairs (6 pieces) | 925 Silver Posts | 18K Gold Plated | Hypoallergenic", inStock:true },
  { id:"cuff-01", name:"Inanna Signature Goddess Hand Cuff", category:"cuffs", price:1399, originalPrice:2299, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3433.PNG", badge:"Brand Icon", description:"Statement cuff etched with celestial starlight motifs and smooth tapered edges. Adjustable to fit all wrist sizes.", specs:"Adjustable Flexible Fit (5.5cm - 7cm) | 18K Heavy Gold Plated Stainless Steel", inStock:true },
  { id:"cuff-02", name:"Minimalist Dome Torc Open Bangle", category:"cuffs", price:1199, originalPrice:1899, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3442.PNG", badge:"Anti-Tarnish", description:"Sleek sculptural polished dome ends. Designed to never peel or lose its golden luster through daily showers.", specs:"Thickness: 4mm | Inner Diameter: 6cm | Waterproof & Tarnish-Free", inStock:true },
  { id:"cuff-03", name:"Empress Crystal Pavé Tennis Cuff", category:"cuffs", price:1499, originalPrice:2499, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3428.PNG", badge:"Party Glam", description:"A continuous row of sparkling handset zircon crystals mounted on rigid anti-tarnish golden casing.", specs:"Zircon Grade: AAA+ | 18K Gold Electroplated | One-Touch Click Clasp", inStock:true },
  { id:"rng-01", name:"Solarium Sunburst Signet Ring", category:"rings", price:799, originalPrice:1299, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3435.PNG", badge:"Trending", description:"High-polish oval signet stamped with a shimmering starburst zircon in the center. Waterproof & soap-resistant.", specs:"Sizes: US 6, 7, 8 | 18K Gold PVD Coating | Non-Fading", inStock:true },
  { id:"rng-02", name:"Eternity Baguette Emerald Band", category:"rings", price:899, originalPrice:1499, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3438.PNG", badge:"Anti-Tarnish", description:"Precision cut emerald green baguette crystals handset in an ultra-fine 18K gold band.", specs:"Handset Baguette CZs | Waterproof | Hypoallergenic", inStock:true },
  { id:"brc-01", name:"Lumiere Classic Tennis Chain Bracelet", category:"bracelets", price:1199, originalPrice:1899, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3444.PNG", badge:"Timeless", description:"Dazzling 3mm handset crystals in 4-prong 18K gold plated basket settings with double safety latch.", specs:"Length: 16.5cm + 3cm extension | AAA CZ Stones | Anti-Tarnish", inStock:true },
  { id:"brc-02", name:"Aurora Double Strand Herringbone Anklet", category:"bracelets", price:899, originalPrice:1399, image:"https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3434.PNG", badge:"Beach Ready", description:"Waterproof, salt-resistant golden snake chain anklet. Never tarnishes in sea water or chlorine pools.", specs:"Length: 21cm + 5cm extension | 100% Waterproof", inStock:true }
];

export async function loadProducts() {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('hidden', false)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    if (data && data.length > 0) return data.map(normalizeProduct);
    return FALLBACK_PRODUCTS;
  } catch (err) {
    console.warn('Supabase unavailable, using fallback products:', err);
    return FALLBACK_PRODUCTS;
  }
}

function normalizeProduct(p) {
  return {
    ...p,
    originalPrice: p.original_price ?? p.originalPrice ?? 0,
    inStock: p.in_stock ?? p.inStock ?? true,
    images: p.images || [],
    display_mode: p.display_mode || 'single',
  };
}

export async function getProductById(id) {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return normalizeProduct(data);
  } catch (err) {
    console.warn('Could not load product:', err);
    return FALLBACK_PRODUCTS.find(p => p.id === id);
  }
}

export async function getSiteConfig() {
  try {
    const { data, error } = await supabase
      .from('site_config')
      .select('value')
      .eq('key', 'site_settings')
      .single();
    
    if (error) throw error;
    return data?.value || {};
  } catch (err) {
    console.warn('Could not load site config:', err);
    return {};
  }
}
