# Inanna Jewelry - Static Site with Supabase Backend

Modern, modular jewelry catalog with Supabase for database and CDN.

## Setup

### 1. Supabase Setup

1. Create account at https://supabase.com
2. Create new project
3. Go to SQL Editor and run `supabase/schema.sql`
4. Create Storage bucket named `inanna-products` (make it public)
5. Upload all images from `assets/images/` to the bucket
6. Run `supabase/seed.sql` (update image URLs first with your Supabase URLs)
7. Get your API credentials from Project Settings > API

### 2. Configure Application

Edit `js/config.js`:
```javascript
export const SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
export const SUPABASE_ANON_KEY = 'your_anon_key_here';
```

### 3. Deploy

#### Option A: Local Testing
```bash
python3 -m http.server 8000
# Visit http://localhost:8000
```

#### Option B: Netlify
```bash
# Drag and drop entire folder to netlify.com/drop
```

#### Option C: Vercel
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

#### Option D: GitHub Pages
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin YOUR_REPO_URL
git push -u origin main

# Enable GitHub Pages in repo settings
```

## Folder Structure

```
inanna-static/
├── index.html              # Homepage
├── collection.html         # Collection listing
├── product.html            # Product detail
├── css/                    # Stylesheets
│   └── base.css           # All styles (can split later)
├── js/                     # JavaScript modules
│   ├── config.js          # Supabase config
│   ├── main.js            # App initialization
│   ├── cart.js            # Shopping cart
│   ├── products.js        # Product display
│   └── ...
├── assets/images/          # Local images (logo, etc)
└── supabase/              # Database files
    ├── schema.sql         # Database structure
    └── seed.sql           # Initial data
```

## Features

- 100% static frontend (HTML/CSS/JS)
- Supabase backend (PostgreSQL + CDN)
- Shopping cart with localStorage
- WhatsApp checkout integration
- Product filtering and search
- Wishlist functionality
- Mobile responsive
- No build step required

## Managing Products

### Via Supabase Dashboard
1. Go to Table Editor > products
2. Add/edit/delete products directly
3. Changes appear instantly on site

### Via SQL
```sql
INSERT INTO products (id, name, category, price, original_price, image, badge, description, specs, in_stock)
VALUES ('new-id', 'Product Name', 'necklaces', 1299, 1999, 'image_url', 'New', 'Description', 'Specs', true);
```

## Updating Images

1. Upload to Supabase Storage bucket `inanna-products`
2. Get public URL
3. Update product record in database

## Support

- Supabase: https://supabase.com/docs
- JavaScript modules: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
