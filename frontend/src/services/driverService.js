// src/services/driverService.js
import api from './api';

const driverService = {
  upsertProfile: (data) => api.post('/drivers/profile', data),
  getProfile: () => api.get('/drivers/profile'),
  setStatus: (status) => api.patch('/drivers/status', { status }),
  getMyShipments: (params) => api.get('/drivers/shipments', { params }),
};

export default driverService;
