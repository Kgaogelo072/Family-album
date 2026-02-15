import { Env, JWTPayload } from './types';
import { verifyJWT } from './jwt';

export interface AuthenticatedRequest extends Request {
  user: JWTPayload;
}

/**
 * Authentication middleware - verifies JWT token
 */
export async function authenticate(
  request: Request,
  env: Env
): Promise<{ user: JWTPayload } | Response> {
  const authHeader = request.headers.get('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  const token = authHeader.substring(7); // Remove 'Bearer ' prefix
  const payload = await verifyJWT(token, env.JWT_SECRET);
  
  if (!payload) {
    return new Response(JSON.stringify({ error: 'Invalid or expired token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  return { user: payload };
}

/**
 * Admin-only middleware - checks if user has admin role
 */
export function requireAdmin(user: JWTPayload): Response | null {
  if (user.role !== 'admin') {
    return new Response(JSON.stringify({ error: 'Forbidden: Admin access required' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  return null;
}

/**
 * CORS helper
 */
export function corsHeaders(origin?: string) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
  };
}

/**
 * Handle CORS preflight
 */
export function handleOptions(request: Request): Response {
  return new Response(null, {
    headers: corsHeaders(request.headers.get('Origin') || undefined)
  });
}
