import { Env } from './types';
import { authenticate, requireAdmin, handleOptions, corsHeaders } from './middleware';
import { handleLogin, handleRegister } from './routes/auth';
import {
  handleGetTimeline,
  handleGetTimelineEntry,
  handleGetTimelineImage,
  handleCreateTimelineEntry,
  handleUpdateTimelineEntry,
  handleDeleteTimelineEntry
} from './routes/timeline';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;
    
    // Handle CORS preflight
    if (method === 'OPTIONS') {
      return handleOptions(request);
    }
    
    try {
      // Auth routes (no authentication required)
      if (path === '/api/auth/login' && method === 'POST') {
        return await handleLogin(request, env);
      }
      
      if (path === '/api/auth/register' && method === 'POST') {
        return await handleRegister(request, env);
      }
      
      // Timeline routes (authentication required)
      const timelineMatch = path.match(/^\/api\/timeline(?:\/(\d+))?(?:\/(image))?$/);
      
      if (timelineMatch) {
        const authResult = await authenticate(request, env);
        if (authResult instanceof Response) {
          return authResult;
        }
        const { user } = authResult;
        
        const entryId = timelineMatch[1];
        const isImageEndpoint = timelineMatch[2] === 'image';
        
        // GET /api/timeline - list all entries
        if (!entryId && method === 'GET') {
          return await handleGetTimeline(env, user);
        }
        
        // GET /api/timeline/:id - get single entry
        if (entryId && method === 'GET' && !isImageEndpoint) {
          return await handleGetTimelineEntry(entryId, env, user);
        }
        
        // GET /api/timeline/:id/image - get signed image URL
        if (entryId && method === 'GET' && isImageEndpoint) {
          return await handleGetTimelineImage(entryId, env, user);
        }
        
        // Admin-only routes
        const adminCheck = requireAdmin(user);
        if (adminCheck) {
          return adminCheck;
        }
        
        // POST /api/timeline - create new entry
        if (!entryId && method === 'POST') {
          return await handleCreateTimelineEntry(request, env, user);
        }
        
        // PUT /api/timeline/:id - update entry
        if (entryId && method === 'PUT' && !isImageEndpoint) {
          return await handleUpdateTimelineEntry(entryId, request, env, user);
        }
        
        // DELETE /api/timeline/:id - delete entry
        if (entryId && method === 'DELETE' && !isImageEndpoint) {
          return await handleDeleteTimelineEntry(entryId, env, user);
        }
      }
      
      // 404 Not Found
      return new Response(
        JSON.stringify({ error: 'Not Found' }),
        { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    } catch (error) {
      console.error('Unhandled error:', error);
      return new Response(
        JSON.stringify({ error: 'Internal Server Error' }),
        { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
  }
};
