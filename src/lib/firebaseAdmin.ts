import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const adminAuth = getAuth();

export const BOOTSTRAP_ADMIN_EMAIL = 'joshi.pashupati@gmail.com';

export async function verifyBearerToken(authHeader: string | undefined): Promise<DecodedIdToken | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}

export function isVerifiedAdminToken(decoded: DecodedIdToken | null): boolean {
  if (!decoded) return false;
  return decoded.email === BOOTSTRAP_ADMIN_EMAIL && decoded.email_verified === true;
}
