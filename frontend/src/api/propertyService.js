// src/api/propertyService.js
import axiosClient from './axiosClient';

export const getProperties = () => axiosClient.get('/properties').then(r => r.data);
export const createProperty = (data) => axiosClient.post('/properties', data).then(r => r.data);
export const getArchivedProperties = () => axiosClient.get('/properties/archived').then(r => r.data);