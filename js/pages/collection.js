import { state } from '../state-manager.js';

const COLLECTION_META = {
  all: {
    tag: 'The complete edit',
    title: 'All jewellery',
    description: 'Discover Inanna signatures, everyday icons, and considered pieces designed to stay with you.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3442.PNG',
    spotlightTitle: 'Divina Signature'
  },
  necklaces: {
    tag: 'Necklaces & pendants',
    title: 'Chains made to layer',
    description: 'From liquid herringbone to sculptural pendants, find the piece that sits just right.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3439.PNG',
    spotlightTitle: 'Amore Duo Edit'
  },
  earrings: {
    tag: 'Earrings & huggies',
    title: 'The finishing touch',
    description: 'Polished hoops, delicate studs, and easy everyday pairs with a little more presence.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3428.PNG',
    spotlightTitle: 'Ruby Radiance'
  },
  cuffs: {
    tag: 'Cuffs & bangles',
    title: 'Sculptural on the wrist',
    description: 'Clean lines and statement forms finished for everyday movement.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3433.PNG',
    spotlightTitle: 'Aurelia Statement'
  },
  rings: {
    tag: 'Rings',
    title: 'Stack, sign, sparkle',
    description: 'Minimal bands and bolder silhouettes made to mix, match, and make your own.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3435.PNG',
    spotlightTitle: 'Royale Pearl Ring'
  },
  bracelets: {
    tag: 'Bracelets & anklets',
    title: 'A little light around you',
    description: 'Layerable chains and polished links for wrists, ankles, and every in-between moment.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3434.PNG',
    spotlightTitle: 'Celeste Dangle'
  },
  nosepins: {
    tag: 'Nosepins',
    title: 'A delicate edit is coming',
    description: 'We are curating a considered collection of skin-safe nosepins. Join us soon for the first drop.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3444.PNG',
    spotlightTitle: 'Lumière Solitaire'
  },
  hipchains: {
    tag: 'Hip chains',
    title: 'A new kind of statement',
    description: 'Our first hip-chain edit is being crafted now. Join us soon for sculptural, skin-safe layers.',
    image: 'https://uiwrfualldwkczbiwpco.supabase.co/storage/v1/object/public/inanna-products/IMG_3443.PNG',
    spotlightTitle: 'Celestial Saturn'
  }
};

export function applyCollectionPageMeta() {
  if (!document.getElementById('collectionPageTitle')) return;
  
  const meta = COLLECTION_META[state.currentCategory] || COLLECTION_META.all;
  
  document.title = `Inanna | ${meta.title}`;
  
  const setContent = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  
  setContent('collectionPageTag', meta.tag);
  setContent('collectionPageTitle', meta.title);
  setContent('collectionPageDescription', meta.description);
  setContent('collectionCountLabel', meta.tag);
  
  const spotlightImg = document.getElementById('collectionSpotlightImg');
  if (spotlightImg && meta.image) {
    spotlightImg.src = meta.image;
    spotlightImg.alt = meta.spotlightTitle || meta.title;
  }
  
  const spotlightTitle = document.querySelector('.spotlight-title');
  if (spotlightTitle && meta.spotlightTitle) {
    spotlightTitle.textContent = meta.spotlightTitle;
  }
}
