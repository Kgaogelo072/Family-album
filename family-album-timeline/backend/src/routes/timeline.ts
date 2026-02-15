import { Env, TimelineEntry, JWTPayload } from '../types';
import { uploadToCloudinary, generateSignedUrl, deleteFromCloudinary } from '../cloudinary';
import { corsHeaders } from '../middleware';

/**
 * GET /api/timeline
 * Get all timeline entries (without image URLs)
 */
export async function handleGetTimeline(env: Env, user: JWTPayload): Promise<Response> {
  try {
    const entries = await env.DB.prepare(
      'SELECT id, date, note, cloudinary_public_id, created_by, created_at, updated_at FROM timeline_entries ORDER BY date DESC'
    ).all<TimelineEntry>();
    
    return new Response(
      JSON.stringify({ entries: entries.results || [] }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Error fetching timeline:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}

/**
 * GET /api/timeline/:id
 * Get a single timeline entry (without image URL)
 */
export async function handleGetTimelineEntry(entryId: string, env: Env, user: JWTPayload): Promise<Response> {
  try {
    const entry = await env.DB.prepare(
      'SELECT * FROM timeline_entries WHERE id = ?'
    ).bind(entryId).first<TimelineEntry>();
    
    if (!entry) {
      return new Response(
        JSON.stringify({ error: 'Entry not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    return new Response(
      JSON.stringify({ entry }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Error fetching timeline entry:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}

/**
 * GET /api/timeline/:id/image
 * Get a signed URL for the timeline entry image (expires in 1 hour)
 */
export async function handleGetTimelineImage(entryId: string, env: Env, user: JWTPayload): Promise<Response> {
  try {
    const entry = await env.DB.prepare(
      'SELECT cloudinary_public_id FROM timeline_entries WHERE id = ?'
    ).bind(entryId).first<{ cloudinary_public_id: string }>();
    
    if (!entry) {
      return new Response(
        JSON.stringify({ error: 'Entry not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Generate signed URL that expires in 1 hour
    const signedUrl = await generateSignedUrl(entry.cloudinary_public_id, env, 3600);
    
    return new Response(
      JSON.stringify({ url: signedUrl, expiresIn: 3600 }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Error generating signed URL:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}

/**
 * POST /api/timeline
 * Create a new timeline entry (admin only)
 * Expects multipart/form-data with: date, note, image
 */
export async function handleCreateTimelineEntry(request: Request, env: Env, user: JWTPayload): Promise<Response> {
  try {
    const formData = await request.formData();
    const date = formData.get('date') as string;
    const note = formData.get('note') as string;
    const imageFile = formData.get('image') as File;
    
    if (!date || !note || !imageFile) {
      return new Response(
        JSON.stringify({ error: 'Date, note, and image are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Validate image file
    if (!imageFile.type.startsWith('image/')) {
      return new Response(
        JSON.stringify({ error: 'File must be an image' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Upload to Cloudinary
    const { publicId } = await uploadToCloudinary(imageFile, env);
    
    // Insert into database
    const result = await env.DB.prepare(
      'INSERT INTO timeline_entries (date, note, cloudinary_public_id, created_by) VALUES (?, ?, ?, ?)'
    ).bind(date, note, publicId, user.userId).run();
    
    if (!result.success) {
      // Clean up uploaded image if DB insert fails
      await deleteFromCloudinary(publicId, env).catch(console.error);
      throw new Error('Failed to create timeline entry');
    }
    
    // Get the created entry
    const entry = await env.DB.prepare(
      'SELECT * FROM timeline_entries WHERE id = ?'
    ).bind(result.meta.last_row_id).first<TimelineEntry>();
    
    return new Response(
      JSON.stringify({ entry }),
      { status: 201, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Error creating timeline entry:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}

/**
 * PUT /api/timeline/:id
 * Update a timeline entry (admin only)
 * Can update date and/or note. Image cannot be updated (delete and recreate instead)
 */
export async function handleUpdateTimelineEntry(entryId: string, request: Request, env: Env, user: JWTPayload): Promise<Response> {
  try {
    const body = await request.json() as { date?: string; note?: string };
    
    if (!body.date && !body.note) {
      return new Response(
        JSON.stringify({ error: 'At least one field (date or note) must be provided' }),
        { status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Check if entry exists
    const existingEntry = await env.DB.prepare(
      'SELECT id FROM timeline_entries WHERE id = ?'
    ).bind(entryId).first();
    
    if (!existingEntry) {
      return new Response(
        JSON.stringify({ error: 'Entry not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];
    
    if (body.date) {
      updates.push('date = ?');
      values.push(body.date);
    }
    
    if (body.note) {
      updates.push('note = ?');
      values.push(body.note);
    }
    
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(entryId);
    
    const query = `UPDATE timeline_entries SET ${updates.join(', ')} WHERE id = ?`;
    const result = await env.DB.prepare(query).bind(...values).run();
    
    if (!result.success) {
      throw new Error('Failed to update timeline entry');
    }
    
    // Get the updated entry
    const entry = await env.DB.prepare(
      'SELECT * FROM timeline_entries WHERE id = ?'
    ).bind(entryId).first<TimelineEntry>();
    
    return new Response(
      JSON.stringify({ entry }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Error updating timeline entry:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}

/**
 * DELETE /api/timeline/:id
 * Delete a timeline entry and its associated image (admin only)
 */
export async function handleDeleteTimelineEntry(entryId: string, env: Env, user: JWTPayload): Promise<Response> {
  try {
    // Get entry to retrieve cloudinary_public_id
    const entry = await env.DB.prepare(
      'SELECT cloudinary_public_id FROM timeline_entries WHERE id = ?'
    ).bind(entryId).first<{ cloudinary_public_id: string }>();
    
    if (!entry) {
      return new Response(
        JSON.stringify({ error: 'Entry not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
      );
    }
    
    // Delete from Cloudinary
    try {
      await deleteFromCloudinary(entry.cloudinary_public_id, env);
    } catch (error) {
      console.error('Error deleting from Cloudinary:', error);
      // Continue with DB deletion even if Cloudinary deletion fails
    }
    
    // Delete from database
    const result = await env.DB.prepare(
      'DELETE FROM timeline_entries WHERE id = ?'
    ).bind(entryId).run();
    
    if (!result.success) {
      throw new Error('Failed to delete timeline entry');
    }
    
    return new Response(
      JSON.stringify({ message: 'Entry deleted successfully' }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  } catch (error) {
    console.error('Error deleting timeline entry:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders() } }
    );
  }
}
