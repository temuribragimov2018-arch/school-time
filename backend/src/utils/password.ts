import bcryptjs from 'bcryptjs';

// CJS/ESM interop
const bcrypt: typeof bcryptjs = (bcryptjs as any).default ?? bcryptjs;

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
