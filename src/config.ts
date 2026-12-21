export const ENABLE_AUTH: boolean = import.meta.env.VITE_ENABLE_AUTH === 'true';
export const API_BASE: string = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');
