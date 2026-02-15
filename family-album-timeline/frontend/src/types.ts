export interface User {
  id: number;
  email: string;
  role: 'admin' | 'user';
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

export interface AuthResponse {
  token: string;
  user: User;
}
