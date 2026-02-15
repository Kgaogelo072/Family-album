# Deployment Guide

Complete guide to deploying the Family Album Timeline app to Cloudflare's free tier.

## Prerequisites

1. **Cloudflare Account** (free tier)
   - Sign up at https://dash.cloudflare.com/sign-up

2. **Cloudinary Account** (free tier)
   - Sign up at https://cloudinary.com/users/register_free
   - Note your cloud name, API key, and API secret

3. **Wrangler CLI**
   ```bash
   npm install -g wrangler
   wrangler login
   ```

4. **Node.js 18+** and npm

## Step 1: Prepare Admin Password

First, generate a secure password hash for your admin account.

### Option A: Using Node.js (Recommended)

Create a temporary file `hash-password.js`:

```javascript
// Save this as hash-password.js
const password = process.argv[2] || 'admin123';

async function hashPassword(password) {
  const crypto = require('crypto').webcrypto;
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordBuffer = encoder.encode(password);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    'PBKDF2',
    false,
    ['deriveBits']
  );
  
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );
  
  const hashArray = new Uint8Array(derivedBits);
  const combined = new Uint8Array(salt.length + hashArray.length);
  combined.set(salt);
  combined.set(hashArray, salt.length);
  
  return Buffer.from(combined).toString('base64');
}

hashPassword(password).then(hash => {
  console.log('Password:', password);
  console.log('Hash:', hash);
  console.log('\nUpdate migrations/0001_initial_schema.sql with this hash');
}).catch(console.error);
```

Run it:
```bash
cd backend
node hash-password.js YourSecurePassword123
```

Copy the hash output and update `backend/migrations/0001_initial_schema.sql`:

```sql
INSERT INTO users (email, password_hash, role) VALUES (
    'admin@example.com',
    'PASTE_YOUR_HASH_HERE',
    'admin'
);
```

## Step 2: Deploy Backend (Cloudflare Worker + D1)

### 2.1 Create D1 Database

```bash
cd backend
wrangler d1 create family-album-db
```

You'll see output like:
```
✅ Successfully created DB 'family-album-db'

[[d1_databases]]
binding = "DB"
database_name = "family-album-db"
database_id = "xxxx-xxxx-xxxx-xxxx"
```

Copy the `database_id` and update `backend/wrangler.toml`:

```toml
[[ d1_databases ]]
binding = "DB"
database_name = "family-album-db"
database_id = "YOUR_DATABASE_ID_HERE"  # Paste here
```

### 2.2 Run Database Migrations

```bash
# For production
wrangler d1 migrations apply family-album-db

# Confirm when prompted
```

Verify the migration worked:
```bash
wrangler d1 execute family-album-db --command "SELECT * FROM users"
```

You should see your admin user.

### 2.3 Set Worker Secrets

```bash
# Set JWT secret (generate a random string)
wrangler secret put JWT_SECRET
# When prompted, enter a random string (e.g., use: openssl rand -hex 32)

# Set Cloudinary credentials
wrangler secret put CLOUDINARY_CLOUD_NAME
# Enter your Cloudinary cloud name

wrangler secret put CLOUDINARY_API_KEY
# Enter your Cloudinary API key

wrangler secret put CLOUDINARY_API_SECRET
# Enter your Cloudinary API secret
```

### 2.4 Deploy Worker

```bash
npm run deploy
```

Note the deployed URL (e.g., `https://family-album-api.your-subdomain.workers.dev`)

### 2.5 Test the API

```bash
# Test login
curl -X POST https://your-worker-url.workers.dev/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"YourSecurePassword123"}'
```

You should receive a JWT token.

## Step 3: Deploy Frontend (Cloudflare Pages)

### 3.1 Update Frontend Environment

Create `frontend/.env.production`:
```
VITE_API_URL=https://your-worker-url.workers.dev
```

Replace with your actual Worker URL from Step 2.4.

### 3.2 Build Frontend

```bash
cd frontend
npm run build
```

This creates a `dist/` folder.

### 3.3 Deploy to Cloudflare Pages

#### Option A: Via Wrangler (Recommended)

```bash
npx wrangler pages deploy dist --project-name=family-album
```

#### Option B: Via Cloudflare Dashboard

1. Go to https://dash.cloudflare.com
2. Navigate to **Workers & Pages** → **Create Application** → **Pages**
3. Connect your Git repository OR upload the `dist` folder directly
4. Build settings:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variables: 
     - `VITE_API_URL` = your Worker URL

### 3.4 Configure Custom Domain (Optional)

1. In Cloudflare Pages dashboard, go to your project
2. **Custom domains** → **Set up a domain**
3. Add your domain (must be on Cloudflare)

## Step 4: Configure Cloudinary

### 4.1 Enable Authenticated Uploads

1. Go to your Cloudinary dashboard
2. **Settings** → **Security**
3. Ensure **Unsigned uploading** is disabled (default)
4. No other changes needed - the backend code handles signed uploads

### 4.2 Test Image Upload

1. Visit your deployed frontend
2. Login as admin
3. Go to Admin panel
4. Create a test entry with an image
5. Verify the image loads on the timeline

## Step 5: Verify Deployment

### 5.1 Test Authentication
- Visit your frontend URL
- Login with admin credentials
- Verify you can access /timeline and /admin

### 5.2 Test Timeline
- Create a timeline entry in Admin panel
- Verify it appears on Timeline page
- Click image to open modal
- Verify signed URL loads

### 5.3 Test User Role
- Register a new user account
- Login as that user
- Verify you can access /timeline but NOT /admin

## Troubleshooting

### Issue: "Database not found"
**Solution**: Make sure `database_id` in `wrangler.toml` matches your created database.

### Issue: "Unauthorized" on API calls
**Solution**: Check that JWT_SECRET is set and matches between requests.

### Issue: Images not loading
**Solution**: 
1. Verify Cloudinary credentials are correct
2. Check browser console for errors
3. Ensure images are uploaded as `authenticated` type

### Issue: CORS errors
**Solution**: Backend already includes CORS headers. If issues persist, check that VITE_API_URL exactly matches your Worker URL (no trailing slash).

### Issue: Migration fails
**Solution**: 
```bash
# List migrations
wrangler d1 migrations list family-album-db

# If needed, reset (WARNING: deletes data)
wrangler d1 execute family-album-db --command "DROP TABLE IF EXISTS users; DROP TABLE IF EXISTS timeline_entries;"

# Re-run migration
wrangler d1 migrations apply family-album-db
```

## Updating the Application

### Update Backend
```bash
cd backend
# Make your changes
npm run deploy
```

### Update Frontend
```bash
cd frontend
# Make your changes
npm run build
npx wrangler pages deploy dist --project-name=family-album
```

### Update Database Schema
```bash
cd backend
# Create new migration file: migrations/0002_your_changes.sql
wrangler d1 migrations apply family-album-db
npm run deploy  # Re-deploy worker
```

## Cost Estimate (Free Tier Limits)

- **Cloudflare Workers**: 100,000 requests/day (free)
- **Cloudflare D1**: 5 GB storage + 5M reads/day (free)
- **Cloudflare Pages**: Unlimited requests (free)
- **Cloudinary**: 25 GB storage + 25 GB bandwidth/month (free)

For a typical family album with ~100 photos, this should stay completely free indefinitely.

## Security Checklist

- ✅ Change default admin password
- ✅ Use strong JWT_SECRET (32+ random characters)
- ✅ Cloudinary images set to `authenticated` type
- ✅ Image URLs expire after 1 hour
- ✅ All API endpoints require authentication (except login/register)
- ✅ Admin routes check user role
- ✅ Passwords hashed with PBKDF2 (100k iterations)

## Backup Strategy

### Backup D1 Database
```bash
wrangler d1 execute family-album-db --command "SELECT * FROM users" --json > users-backup.json
wrangler d1 execute family-album-db --command "SELECT * FROM timeline_entries" --json > entries-backup.json
```

### Backup Cloudinary Images
Use Cloudinary's backup feature or download via Admin API.

## Next Steps

1. Change the default admin password immediately
2. Customize the frontend branding (title, colors)
3. Add more users via the Register page
4. Start uploading your family memories!

Enjoy your free, secure family album! 🎉
