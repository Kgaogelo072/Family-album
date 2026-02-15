import { Env } from './types';

// Cloudinary utilities

/**
 * Upload an image to Cloudinary as a private/authenticated resource
 */
export async function uploadToCloudinary(
  imageFile: File,
  env: Env
): Promise<{ publicId: string; resourceType: string }> {
  const formData = new FormData();
  formData.append('file', imageFile);
  formData.append('upload_preset', 'ml_default'); // Use unsigned preset or sign the request
  formData.append('type', 'authenticated'); // This makes the asset private
  
  // Create signature for authenticated upload
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = `timestamp=${timestamp}&type=authenticated`;
  const signature = await generateCloudinarySignature(paramsToSign, env.CLOUDINARY_API_SECRET);
  
  formData.append('timestamp', timestamp);
  formData.append('api_key', env.CLOUDINARY_API_KEY);
  formData.append('signature', signature);
  
  const uploadUrl = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`;
  
  const response = await fetch(uploadUrl, {
    method: 'POST',
    body: formData
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cloudinary upload failed: ${errorText}`);
  }
  
  const result = await response.json() as any;
  
  return {
    publicId: result.public_id,
    resourceType: result.resource_type
  };
}

/**
 * Generate a signed URL for accessing a private Cloudinary asset
 * URL expires after the specified TTL (in seconds)
 */
export async function generateSignedUrl(
  publicId: string,
  env: Env,
  ttl: number = 3600 // 1 hour default
): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000) + ttl;
  
  // Parameters for signing (must be in alphabetical order)
  const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}&type=authenticated`;
  const signature = await generateCloudinarySignature(paramsToSign, env.CLOUDINARY_API_SECRET);
  
  // Construct the signed URL
  const baseUrl = `https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/image/authenticated`;
  const signedUrl = `${baseUrl}/s--${signature}--/v1/${publicId}?timestamp=${timestamp}`;
  
  return signedUrl;
}

/**
 * Delete an image from Cloudinary
 */
export async function deleteFromCloudinary(
  publicId: string,
  env: Env
): Promise<void> {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}&type=authenticated`;
  const signature = await generateCloudinarySignature(paramsToSign, env.CLOUDINARY_API_SECRET);
  
  const deleteUrl = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/destroy`;
  
  const formData = new FormData();
  formData.append('public_id', publicId);
  formData.append('type', 'authenticated');
  formData.append('timestamp', timestamp);
  formData.append('api_key', env.CLOUDINARY_API_KEY);
  formData.append('signature', signature);
  
  const response = await fetch(deleteUrl, {
    method: 'POST',
    body: formData
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cloudinary delete failed: ${errorText}`);
  }
}

/**
 * Generate SHA256 signature for Cloudinary API requests
 */
async function generateCloudinarySignature(paramsToSign: string, apiSecret: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(paramsToSign + apiSecret);
  
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
  return hashHex;
}
