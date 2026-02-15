import { JWTPayload } from './types';

// JWT utilities using Web Crypto API
function base64UrlEncode(data: ArrayBuffer): string {
  const base64 = btoa(String.fromCharCode(...new Uint8Array(data)));
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64UrlDecode(str: string): Uint8Array {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = str.length % 4;
  if (pad) {
    if (pad === 1) {
      throw new Error('Invalid base64 string');
    }
    str += new Array(5 - pad).join('=');
  }
  return Uint8Array.from(atob(str), c => c.charCodeAt(0));
}

export async function generateJWT(payload: Omit<JWTPayload, 'exp'>, secret: string, expiresIn: number = 86400): Promise<string> {
  const header = {
    alg: 'HS256',
    typ: 'JWT'
  };
  
  const now = Math.floor(Date.now() / 1000);
  const jwtPayload: JWTPayload = {
    ...payload,
    exp: now + expiresIn
  };
  
  const encoder = new TextEncoder();
  const encodedHeader = base64UrlEncode(encoder.encode(JSON.stringify(header)));
  const encodedPayload = base64UrlEncode(encoder.encode(JSON.stringify(jwtPayload)));
  
  const message = `${encodedHeader}.${encodedPayload}`;
  const messageBuffer = encoder.encode(message);
  
  const keyBuffer = encoder.encode(secret);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signature = await crypto.subtle.sign(
    'HMAC',
    cryptoKey,
    messageBuffer
  );
  
  const encodedSignature = base64UrlEncode(signature);
  
  return `${message}.${encodedSignature}`;
}

export async function verifyJWT(token: string, secret: string): Promise<JWTPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    
    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    
    // Verify signature
    const encoder = new TextEncoder();
    const message = `${encodedHeader}.${encodedPayload}`;
    const messageBuffer = encoder.encode(message);
    
    const keyBuffer = encoder.encode(secret);
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    
    const signatureBuffer = base64UrlDecode(encodedSignature);
    
    const isValid = await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      signatureBuffer,
      messageBuffer
    );
    
    if (!isValid) {
      return null;
    }
    
    // Decode payload
    const payloadBuffer = base64UrlDecode(encodedPayload);
    const payloadString = new TextDecoder().decode(payloadBuffer);
    const payload: JWTPayload = JSON.parse(payloadString);
    
    // Check expiration
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now) {
      return null;
    }
    
    return payload;
  } catch (error) {
    console.error('Error verifying JWT:', error);
    return null;
  }
}
