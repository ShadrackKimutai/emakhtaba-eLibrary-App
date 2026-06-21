import client from './client';

export const adminUsers = () => client.get('/admin/users');
export const blockUser = (id, data) => client.post(`/admin/users/${id}/block`, data);
export const unblockUser = (id) => client.post(`/admin/users/${id}/unblock`);
export const adminResources = () => client.get('/admin/resources');
export const uploadResource = (formData) =>
    client.post('/admin/resources/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
export const deleteResource = (id) => client.delete(`/admin/resources/${id}`);
export const updatePricing = (data) => client.post('/admin/pricing/update', data);
export const analytics = () => client.get('/admin/analytics');
