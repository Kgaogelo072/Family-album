import { Env, User } from '../types';
import { hashPassword, verifyPassword } from '../auth';
import { generateJWT } from '../jwt';
import { corsHeaders } from '../middleware';

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
export async function handleLogin(request: Request, env: Env): Promise<Response> {
  try {
    const body = await request.json() as { email: string; password: string };
    
    if (!body.email || !body.password) {
      return new Response(
        JSON.stringify({ error: 'Email and password are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Find user by email
    const user = await env.DB.prepare(
      'SELECT * FROM users WHERE email = ?'
    ).bind(body.email).first<User>();
    
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Invalid credentials' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Verify password
    const isValid = await verifyPassword(body.password, user.password_hash);
    
    if (!isValid) {
      return new Response(
        JSON.stringify({ error: 'Invalid credentials' }),
        { status: 401, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Generate JWT
    const token = await generateJWT(
      {
        userId: user.id,
        email: user.email,
        role: user.role
      },
      env.JWT_SECRET,
      86400 * 7 // 7 days
    );
    
    return new Response(
      JSON.stringify({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        }
      }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Login error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}

/**
 * POST /api/auth/register
 * Register a new user (default role: user)
 */
export async function handleRegister(request: Request, env: Env): Promise<Response> {
  try {
    const body = await request.json() as { email: string; password: string };
    
    if (!body.email || !body.password) {
      return new Response(
        JSON.stringify({ error: 'Email and password are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Check if user already exists
    const existingUser = await env.DB.prepare(
      'SELECT id FROM users WHERE email = ?'
    ).bind(body.email).first();
    
    if (existingUser) {
      return new Response(
        JSON.stringify({ error: 'User already exists' }),
        { status: 409, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Hash password
    const passwordHash = await hashPassword(body.password);
    
    // Insert user
    const result = await env.DB.prepare(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
    ).bind(body.email, passwordHash, 'user').run();
    
    if (!result.success) {
      throw new Error('Failed to create user');
    }
    
    // Get the created user
    const user = await env.DB.prepare(
      'SELECT * FROM users WHERE email = ?'
    ).bind(body.email).first<User>();
    
    if (!user) {
      throw new Error('Failed to retrieve created user');
    }
    
    // Generate JWT
    const token = await generateJWT(
      {
        userId: user.id,
        email: user.email,
        role: user.role
      },
      env.JWT_SECRET,
      86400 * 7 // 7 days
    );
    
    return new Response(
      JSON.stringify({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        }
      }),
      { status: 201, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}
