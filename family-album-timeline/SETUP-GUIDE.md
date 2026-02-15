# Quick Setup Guide

Get your Family Album Timeline running locally in 5 minutes!

## Prerequisites Check

```bash
# Check Node.js version (need 18+)
node --version

# Check npm
npm --version

# Install Wrangler globally
npm install -g wrangler

# Login to Cloudflare
wrangler login
```

## Step-by-Step Setup

### 1. Install Dependencies (2 minutes)

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
cd ..
```

### 2. Set Up Cloudinary (1 minute)

1. Go to https://cloudinary.com/users/register_free
2. Sign up for free account
3. From dashboard, note:
   - Cloud Name
   - API Key
   - API Secret

### 3. Configure Backend (2 minutes)

```bash
cd backend

# Create local environment file
cp .dev.vars.example .dev.vars
```

Edit `backend/.dev.vars` with your actual values:
```
JWT_SECRET=replace-with-random-string-min-32-chars
CLOUDINARY_CLOUD_NAME=your-actual-cloud-name
CLOUDINARY_API_KEY=your-actual-api-key
CLOUDINARY_API_SECRET=your-actual-api-secret
```

Generate JWT secret:
```bash
# On macOS/Linux
openssl rand -hex 32

# On Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

### 4. Set Up Database (1 minute)

```bash
# Still in backend directory

# Create D1 database
wrangler d1 create family-album-db

# Copy the database_id from output and paste into wrangler.toml
# Edit wrangler.toml and replace database_id = ""

# Generate admin password hash
node hash-password.js YourSecurePassword

# Copy the hash and update migrations/0001_initial_schema.sql
# Replace $2a$10$YourHashedPasswordWillGoHere with your actual hash

# Run migrations locally
wrangler d1 migrations apply family-album-db --local

# Verify it worked
wrangler d1 execute family-album-db --local --command "SELECT email FROM users"
```

### 5. Configure Frontend (30 seconds)

```bash
cd ../frontend

# Create environment file
cp .env.example .env
```

Edit `frontend/.env`:
```
VITE_API_URL=http://localhost:8787
```

### 6. Run the App! (30 seconds)

Open two terminals:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

### 7. Access the App

1. Open browser to http://localhost:5173
2. Login with:
   - Email: `admin@example.com`
   - Password: `YourSecurePassword` (from step 4)
3. Start uploading photos!

## Troubleshooting

### "Database not found"
- Make sure you updated `wrangler.toml` with correct `database_id`
- Run migrations again: `wrangler d1 migrations apply family-album-db --local`

### "Invalid credentials"
- Make sure password hash in migration matches your password
- Try regenerating: `node hash-password.js YourPassword`

### "Cloudinary upload failed"
- Verify credentials in `.dev.vars` are correct
- Check Cloudinary dashboard to confirm account is active

### Port already in use
- Frontend: Change port in `vite.config.ts`
- Backend: Wrangler uses 8787 by default

### CORS errors
- Make sure frontend VITE_API_URL matches backend URL exactly
- No trailing slashes!

## Next Steps

Once working locally:
1. Read [DEPLOYMENT.md](./DEPLOYMENT.md) to deploy to production
2. Customize the app colors and branding
3. Invite family members!

## Common Commands

```bash
# Backend
cd backend
npm run dev              # Start local dev server
npm run deploy           # Deploy to production
wrangler d1 execute family-album-db --local --command "SELECT * FROM users"  # Query DB

# Frontend  
cd frontend
npm run dev              # Start local dev server
npm run build            # Build for production
npm run preview          # Preview production build

# Generate password hash
cd backend
node hash-password.js MyNewPassword
```

## Project Structure Reference

```
family-album-timeline/
├── README.md              # Project overview
├── DEPLOYMENT.md          # Production deployment guide
├── SETUP-GUIDE.md         # This file
│
├── backend/               # Cloudflare Worker API
│   ├── src/
│   │   ├── index.ts              # Main entry point
│   │   ├── types.ts              # TypeScript interfaces
│   │   ├── auth.ts               # Password hashing (PBKDF2)
│   │   ├── jwt.ts                # JWT sign/verify
│   │   ├── cloudinary.ts         # Upload & signed URLs
│   │   ├── middleware.ts         # Auth middleware
│   │   └── routes/
│   │       ├── auth.ts           # Login/register routes
│   │       └── timeline.ts       # Timeline CRUD routes
│   ├── migrations/
│   │   └── 0001_initial_schema.sql  # Database schema
│   ├── wrangler.toml      # Worker configuration
│   ├── package.json
│   ├── .dev.vars          # Local secrets (create this)
│   └── hash-password.js   # Utility script
│
└── frontend/              # React SPA
    ├── src/
    │   ├── components/
    │   │   ├── ProtectedRoute.tsx  # Auth guard
    │   │   ├── AdminRoute.tsx      # Admin guard
    │   │   ├── ImageModal.tsx      # Image viewer
    │   │   └── Navbar.tsx          # Navigation
    │   ├── pages/
    │   │   ├── Login.tsx           # Login/register page
    │   │   ├── Timeline.tsx        # Timeline view
    │   │   └── Admin.tsx           # Admin CRUD panel
    │   ├── context/
    │   │   └── AuthContext.tsx     # Auth state management
    │   ├── services/
    │   │   └── api.ts              # API client
    │   ├── types.ts        # TypeScript interfaces
    │   ├── App.tsx         # Main app component
    │   ├── main.tsx        # Entry point
    │   └── index.css       # Tailwind imports
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── .env               # Local config (create this)
```

Need help? Check the troubleshooting section or open an issue!
