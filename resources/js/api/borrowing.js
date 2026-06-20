import client from './client';

export const checkAvailability = (data) => client.post('/borrowing/check-availability', data);
export const initiateBorrow = (data) => client.post('/borrowing/initiate', data);
export const confirmBorrow = (data) => client.post('/borrowing/confirm', data);
export const myResources = () => client.get('/borrowing/my-resources');
export const countdown = (recordId) => client.get(`/borrowing/${recordId}/countdown`);
export const relinquish = (recordId) => client.post(`/borrowing/${recordId}/relinquish`);
export const availableSlots = () => client.get('/borrowing/available-slots');
