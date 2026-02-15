export interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
}

export interface User {
  id: number;
  email: string;
  password_hash: string;
  role: 'admin' | 'user';
  created_at: string;
}

export interface TimelineEntry {
  id: number;
  date: string;
  note: string;
  cloudinary_public_id: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface JWTPayload {
  userId: number;
  email: string;
  role: 'admin' | 'user';
  exp: number;
}

export interface AuthRequest extends Request {
  user?: JWTPayload;
}
