import { TimelineEntry, AuthResponse } from '../types';

// Update this to your deployed Worker URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
}

// Auth API
export const authApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Login failed');
    }
    
    return response.json();
  },
  
  async register(email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Registration failed');
    }
    
    return response.json();
  }
};

// Timeline API
export const timelineApi = {
  async getTimeline(): Promise<TimelineEntry[]> {
    const response = await fetch(`${API_BASE_URL}/api/timeline`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch timeline');
    }
    
    const data = await response.json();
    return data.entries;
  },
  
  async getEntry(id: number): Promise<TimelineEntry> {
    const response = await fetch(`${API_BASE_URL}/api/timeline/${id}`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch entry');
    }
    
    const data = await response.json();
    return data.entry;
  },
  
  async getImageUrl(id: number): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/api/timeline/${id}/image`, {
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch image URL');
    }
    
    const data = await response.json();
    return data.url;
  },
  
  async createEntry(date: string, note: string, image: File): Promise<TimelineEntry> {
    const formData = new FormData();
    formData.append('date', date);
    formData.append('note', note);
    formData.append('image', image);
    
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/api/timeline`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create entry');
    }
    
    const data = await response.json();
    return data.entry;
  },
  
  async updateEntry(id: number, date?: string, note?: string): Promise<TimelineEntry> {
    const response = await fetch(`${API_BASE_URL}/api/timeline/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ date, note })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update entry');
    }
    
    const data = await response.json();
    return data.entry;
  },
  
  async deleteEntry(id: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/timeline/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete entry');
    }
  }
};
