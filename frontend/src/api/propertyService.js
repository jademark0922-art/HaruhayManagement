import axiosClient from './axiosClient';

export const getProperties = (params = {}) =>
  axiosClient.get('/properties', { params }).then(r => r.data);

export const createProperty = (data) =>
  axiosClient.post('/properties', data).then(r => r.data);

export const getArchivedProperties = () =>
  axiosClient.get('/properties/archived').then(r => r.data);

export const uploadPropertyPhotos = (propertyId, files, caption = '') => {
  const formData = new FormData();
  (files || []).forEach((file) => {
    formData.append('photos', file);
  });
  if (caption && caption.trim()) {
    formData.append('caption', caption.trim());
  }
  return axiosClient.post(`/properties/${propertyId}/photos`, formData).then(r => r.data);
};