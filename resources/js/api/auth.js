import client from './client';

export const login = (data) => client.post('/auth/login', data);
export const logout = () => client.post('/auth/logout');
export const me = () => client.get('/auth/me');
export const registerPremium = (data) => client.post('/auth/register-premium', data);
export const registerShortTerm = (data) => client.post('/auth/register-shortterm', data);
export const resendVerification = () => client.post('/auth/email/resend');
