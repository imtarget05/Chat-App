#!/bin/bash
# =============================================
# Deploy Chat App to Cloudflare
# =============================================

set -e

echo "🚀 Starting deployment..."

# 1. Install dependencies
echo "📦 Installing dependencies..."
npm install --prefix BE
npm install --prefix FE

# 2. Build Frontend
echo "🔨 Building Frontend..."
npm run build --prefix FE

# 3. Deploy Backend to Cloudflare Workers
echo "☁️ Deploying Backend to Cloudflare Workers..."
cd BE && npx wrangler deploy --minify

# 4. Deploy Frontend to Cloudflare Pages
echo "📄 Deploying Frontend to Cloudflare Pages..."
cd ../FE/dist && npx wrangler pages deploy .

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📋 Next steps:"
echo "  1. Set secrets for Cloudflare Workers:"
echo "     cd BE && npx wrangler secret put SUPABASE_URL"
echo "     npx wrangler secret put SUPABASE_SERVICE_KEY"
echo "     npx wrangler secret put JWT_SECRET"
echo "     npx wrangler secret put GOOGLE_CLIENT_ID"
echo "     npx wrangler secret put CLOUDINARY_CLOUD_NAME"
echo "     npx wrangler secret put CLOUDINARY_API_KEY"
echo "     npx wrangler secret put CLOUDINARY_API_SECRET"
echo ""
echo "  2. Update FE/public/_redirects with your Workers URL"
echo ""
echo "  3. Run SQL schema on Supabase (if not done):"
echo "     Copy content of BE/supabase-schema.sql to Supabase SQL Editor"
echo ""
echo "  4. Update Google OAuth redirect URIs in Google Cloud Console"
echo "     Add your Cloudflare Pages domain to authorized origins"