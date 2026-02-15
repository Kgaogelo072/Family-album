# Environment Variables Reference

Complete reference for all environment variables used in the Family Album Timeline app.

## Backend (Cloudflare Worker)

Backend secrets are stored securely in Cloudflare and accessed via the `env` parameter in the Worker.

### Local Development

Create `backend/.dev.vars` (this file is gitignored):

```bash
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

### Production Deployment

Set secrets using Wrangler CLI:

```bash
wrangler secret put JWT_SECRET
wrangler secret put CLOUDINARY_CLOUD_NAME
wrangler secret put CLOUDINARY_API_KEY
wrangler secret put CLOUDINARY_API_SECRET
```

### Backend Variables Explained

#### JWT_SECRET
- **Type**: String (secret)
- **Required**: Yes
- **Description**: Secret key used to sign and verify JWT tokens
- **Security**: Must be strong, random, and at least 32 characters
- **Generate**: 
  ```bash
  # macOS/Linux
  openssl rand -hex 32
  
  # Windows PowerShell
  [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
  
  # Node.js
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **Example**: `a7f3d9e1b2c4f6a8e0d2b4c6a8e0f2d4b6c8e0f2a4c6b8d0e2f4a6c8b0d2e4f6`

#### CLOUDINARY_CLOUD_NAME
- **Type**: String (secret)
- **Required**: Yes
- **Description**: Your Cloudinary account cloud name
- **Where to find**: Cloudinary Dashboard → Account Details
- **Example**: `dkj3f9dk2`
- **Note**: This is technically not secret but storing as secret keeps config consistent

#### CLOUDINARY_API_KEY
- **Type**: String (secret)
- **Required**: Yes
- **Description**: Cloudinary API key for authentication
- **Where to find**: Cloudinary Dashboard → Settings → Access Keys
- **Example**: `123456789012345`

#### CLOUDINARY_API_SECRET
- **Type**: String (secret)
- **Required**: Yes
- **Description**: Cloudinary API secret for signing requests
- **Where to find**: Cloudinary Dashboard → Settings → Access Keys
- **Security**: NEVER commit this to git or expose publicly
- **Example**: `abcdefghijklmnopqrstuvwxyz123456`

---

## Frontend (React/Vite)

Frontend environment variables are build-time only and prefixed with `VITE_`.

### Local Development

Create `frontend/.env`:

```bash
VITE_API_URL=http://localhost:8787
```

### Production Deployment

#### Option A: Build-time Environment Variable

Create `frontend/.env.production`:

```bash
VITE_API_URL=https://your-worker-name.your-subdomain.workers.dev
```

Then build:
```bash
npm run build
```

#### Option B: Cloudflare Pages Environment Variable

Set in Cloudflare Pages dashboard:
1. Go to your Pages project
2. Settings → Environment Variables
3. Add variable:
   - **Name**: `VITE_API_URL`
   - **Value**: `https://your-worker-name.your-subdomain.workers.dev`

### Frontend Variables Explained

#### VITE_API_URL
- **Type**: String (public)
- **Required**: Yes
- **Description**: Base URL of your deployed Cloudflare Worker API
- **Format**: Full URL without trailing slash
- **Local Example**: `http://localhost:8787`
- **Production Example**: `https://family-album-api.your-name.workers.dev`
- **Note**: This is public and visible in client-side code

---

## Database Configuration

Database binding is configured in `backend/wrangler.toml`, not as environment variables.

### wrangler.toml

```toml
[[ d1_databases ]]
binding = "DB"
database_name = "family-album-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

#### database_id
- **Type**: UUID string
- **Required**: Yes
- **Description**: Unique identifier for your D1 database
- **How to get**: 
  ```bash
  wrangler d1 create family-album-db
  # Copy the database_id from output
  ```
- **Example**: `a1b2c3d4-e5f6-7g8h-9i0j-k1l2m3n4o5p6`

---

## Security Best Practices

### Secrets Management

✅ **DO:**
- Use strong, randomly generated secrets
- Store secrets in `.dev.vars` for local development
- Use `wrangler secret put` for production
- Add secret files to `.gitignore`
- Rotate secrets periodically

❌ **DON'T:**
- Commit secrets to git
- Share secrets in chat/email
- Use simple or guessable secrets
- Reuse secrets across projects
- Store secrets in frontend code

### Frontend Environment Variables

⚠️ **WARNING**: All frontend environment variables are PUBLIC and visible to users!

- Only store non-sensitive configuration (API URLs, feature flags)
- Never store secrets, API keys, or passwords
- Assume any `VITE_` variable can be read by users

---

## Verification Checklist

Before deploying, verify:

### Backend
- [ ] JWT_SECRET is set and strong (32+ chars)
- [ ] All Cloudinary credentials are correct
- [ ] Secrets are set via `wrangler secret put` (not in code)
- [ ] Database ID matches in `wrangler.toml`

### Frontend
- [ ] VITE_API_URL matches deployed Worker URL
- [ ] No trailing slash in API URL
- [ ] `.env` files are in `.gitignore`

### Database
- [ ] Migrations have been applied
- [ ] Admin user exists with secure password
- [ ] Database ID in `wrangler.toml` is correct

---

## Troubleshooting

### "Unauthorized" errors
- Check JWT_SECRET is set correctly
- Verify token is being sent in Authorization header
- Token may have expired (7 day TTL)

### "Cloudinary upload failed"
- Verify CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET
- Check cloud name is correct
- Ensure Cloudinary account is active

### "Database not found"
- Verify database_id in `wrangler.toml`
- Run migrations: `wrangler d1 migrations apply family-album-db`

### CORS errors
- Ensure VITE_API_URL exactly matches Worker URL
- No http vs https mismatch
- No trailing slashes

### API not accessible from frontend
- Check VITE_API_URL is set correctly
- Verify Worker is deployed
- Test API directly: `curl https://your-worker.workers.dev/api/auth/login`

---

## Environment Variables Summary

| Variable | Location | Type | Required | Secret? |
|----------|----------|------|----------|---------|
| JWT_SECRET | Backend | String | ✅ | ✅ |
| CLOUDINARY_CLOUD_NAME | Backend | String | ✅ | ⚠️ |
| CLOUDINARY_API_KEY | Backend | String | ✅ | ✅ |
| CLOUDINARY_API_SECRET | Backend | String | ✅ | ✅ |
| VITE_API_URL | Frontend | URL | ✅ | ❌ |
| database_id | wrangler.toml | UUID | ✅ | ❌ |

---

## Quick Setup Commands

```bash
# Backend local secrets
cd backend
cp .dev.vars.example .dev.vars
# Edit .dev.vars with your values

# Backend production secrets
wrangler secret put JWT_SECRET
wrangler secret put CLOUDINARY_CLOUD_NAME
wrangler secret put CLOUDINARY_API_KEY
wrangler secret put CLOUDINARY_API_SECRET

# Frontend local config
cd frontend
cp .env.example .env
# Edit .env with VITE_API_URL

# Frontend production config
# Edit .env.production or set in Cloudflare Pages dashboard
```

Need help? See [SETUP-GUIDE.md](./SETUP-GUIDE.md) for step-by-step instructions.
