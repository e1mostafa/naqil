// src/services/adminService.js
import api from './api';

const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getDrivers: (params) => api.get('/admin/drivers', { params }),
  updateDriverStatus: (id, status) =>
    api.patch(`/admin/drivers/${id}/status`, { status }),
  getShipments: (params) => api.get('/admin/shipments', { params }),
};

export default adminService;
