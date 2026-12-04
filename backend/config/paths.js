import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const BACKEND_DIR = path.resolve(here, '..');
export const UPLOADS_DIR = path.join(BACKEND_DIR, 'uploads');
export const CLIENT_DIST = path.resolve(BACKEND_DIR, '..', 'frontend', 'dist');
