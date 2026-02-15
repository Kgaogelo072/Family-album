// Password hashing utility for generating admin password
// Usage: node hash-password.js YourPasswordHere

const password = process.argv[2] || 'admin123';

async function hashPassword(password) {
  const crypto = require('crypto').webcrypto;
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
  
  return Buffer.from(combined).toString('base64');
}

console.log('Generating password hash...\n');

hashPassword(password).then(hash => {
  console.log('Password:', password);
  console.log('Hash:', hash);
  console.log('\n✓ Copy the hash above and update migrations/0001_initial_schema.sql');
  console.log('  Replace the placeholder password_hash with your generated hash.');
}).catch(error => {
  console.error('Error generating hash:', error);
  process.exit(1);
});
