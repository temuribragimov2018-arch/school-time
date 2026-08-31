import jwtLib from 'jsonwebtoken';

const jwt: typeof jwtLib = (jwtLib as any).default ?? jwtLib;
const JWT_SECRET: string = process.env.JWT_SECRET || 'dev-secret-change-me-school-time';

export interface JwtPayload {
  userId: string;
  role: string;
  schoolId?: string | null;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}
