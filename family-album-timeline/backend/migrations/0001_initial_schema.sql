-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'user')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create timeline_entries table
CREATE TABLE IF NOT EXISTS timeline_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    note TEXT NOT NULL,
    cloudinary_public_id TEXT NOT NULL,
    created_by INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Create index on date for sorting
CREATE INDEX IF NOT EXISTS idx_timeline_date ON timeline_entries(date DESC);

-- Seed initial admin user
-- IMPORTANT: Generate password hash using: node hash-password.js YourPassword
-- Then replace 'REPLACE_WITH_YOUR_GENERATED_HASH_FROM_hash-password.js' below
-- Default password for testing: admin123
-- You MUST change this password after first login!

INSERT INTO users (email, password_hash, role) VALUES (
    'admin@example.com',
    'REPLACE_WITH_YOUR_GENERATED_HASH_FROM_hash-password.js',
    'admin'
);
