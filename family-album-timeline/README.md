# Family Album Timeline

A secure, private family album application with timeline view, built on Cloudflare's free tier.

## Features

- 🔐 **Secure Authentication**: JWT-based auth with role-based access (Admin/User)
- 🖼️ **Private Images**: Images stored securely in Cloudflare with signed, expiring URLs
- 📅 **Timeline View**: Beautiful vertical timeline sorted by date
- ⚡ **Admin Panel**: Full CRUD operations for timeline entries
- 🌐 **100% Free Hosting**: Uses Cloudflare Pages, Workers, D1, and Cloudinary free tiers

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Cloudflare Workers (TypeScript)
- **Database**: Cloudflare D1 (SQLite)
- **Image Hosting**: Cloudinary (authenticated/private assets)
- **Deployment**: Cloudflare Pages + Workers

## Project Structure

```
family-album-timeline/
├── backend/           # Cloudflare Worker API
│   ├── src/
│   │   ├── index.ts         # Main worker entry
│   │   ├── types.ts         # TypeScript types
│   │   ├── auth.ts          # Password hashing
│   │   ├── jwt.ts           # JWT utilities
│   │   ├── cloudinary.ts    # Cloudinary integration
│   │   ├── middleware.ts    # Auth middleware
│   │   └── routes/          # API route handlers
│   ├── migrations/          # D1 database migrations
│   ├── wrangler.toml        # Worker configuration
│   └── package.json
│
└── frontend/          # React application
    ├── src/
    │   ├── components/      # React components
    │   ├── pages/           # Page components
    │   ├── context/         # Auth context
    │   ├── services/        # API service
    │   └── types.ts
    ├── index.html
    └── package.json
```

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Cloudflare account (free)
- Cloudinary account (free)
- Wrangler CLI: `npm install -g wrangler`

### 1. Clone and Install

```bash
cd family-album-timeline

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Set Up Backend

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

Quick local setup:

```bash
cd backend

# Login to Cloudflare
wrangler login

# Create D1 database
wrangler d1 create family-album-db

# Update wrangler.toml with the database_id from above output

# Run migrations
wrangler d1 migrations apply family-album-db --local

# Set up secrets (for local dev, create .dev.vars file)
# For production, use: wrangler secret put <SECRET_NAME>
```

Create `backend/.dev.vars`:
```
JWT_SECRET=your-super-secret-jwt-key-change-this
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

### 3. Set Up Frontend

```bash
cd frontend

# Copy environment template
cp .env.example .env

# Edit .env with your API URL
# For local: VITE_API_URL=http://localhost:8787
```

### 4. Generate Admin Password Hash

Before running migrations, you need to generate a password hash for the admin user:

```bash
cd backend
node -e "
const crypto = require('crypto');

async function hashPassword(password) {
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
  
  return btoa(String.fromCharCode(...combined));
}

hashPassword('admin123').then(hash => {
  console.log('Password hash:', hash);
  console.log('Update migrations/0001_initial_schema.sql with this hash');
}).catch(console.error);
"
```

Copy the output hash and update `backend/migrations/0001_initial_schema.sql`.

### 5. Run Locally

Terminal 1 - Backend:
```bash
cd backend
npm run dev
# Runs on http://localhost:8787
```

Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

Visit `http://localhost:5173` and login with:
- Email: `admin@example.com`
- Password: `admin123`

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete deployment instructions.

## Environment Variables

### Backend (Cloudflare Worker Secrets)

- `JWT_SECRET` - Secret key for JWT signing (generate a random string)
- `CLOUDINARY_CLOUD_NAME` - Your Cloudinary cloud name
- `CLOUDINARY_API_KEY` - Your Cloudinary API key
- `CLOUDINARY_API_SECRET` - Your Cloudinary API secret

### Frontend (Build-time Environment Variables)

- `VITE_API_URL` - URL of your deployed Cloudflare Worker

## Security Features

1. **Private Images**: All images uploaded to Cloudinary are marked as `authenticated` type
2. **Signed URLs**: Image URLs are generated server-side with short expiration (1 hour)
3. **JWT Authentication**: All API endpoints (except login/register) require valid JWT
4. **Role-Based Access**: Admin routes protected by role checking
5. **Password Hashing**: PBKDF2 with 100,000 iterations using Web Crypto API

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register (creates user role)

### Timeline (Authenticated)
- `GET /api/timeline` - List all entries
- `GET /api/timeline/:id` - Get single entry
- `GET /api/timeline/:id/image` - Get signed image URL

### Admin Only
- `POST /api/timeline` - Create entry (multipart/form-data)
- `PUT /api/timeline/:id` - Update entry
- `DELETE /api/timeline/:id` - Delete entry

## License

MIT

## Support

For issues or questions, please open an issue on GitHub.
