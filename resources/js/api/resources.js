import client from './client';

export const listResources = (params) => client.get('/resources', { params });
export const getResource = (id) => client.get(`/resources/${id}`);
export const previewResource = (id) => client.get(`/resources/${id}/preview`);
export const getPage = (id, page) => client.get(`/resources/${id}/pages/${page}`);
export const borrowingInfo = (id) => client.get(`/resources/${id}/borrowing-info`);
