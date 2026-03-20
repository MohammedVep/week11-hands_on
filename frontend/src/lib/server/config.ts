import { env } from '$env/dynamic/private';

export const BACKEND_URL = env.BACKEND_URL ?? 'http://localhost:3000';

console.log('[config] BACKEND_URL:', BACKEND_URL);
