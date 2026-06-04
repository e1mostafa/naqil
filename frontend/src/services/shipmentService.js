// src/services/shipmentService.js
import api from './api';

const shipmentService = {
  create: (data) => api.post('/shipments', data),
  getMy: (params) => api.get('/shipments/my', { params }),
  getAvailable: (params) => api.get('/shipments/available', { params }),
  getById: (id) => api.get(`/shipments/${id}`),
  cancel: (id) => api.patch(`/shipments/${id}/cancel`),
  updateStatus: (id, status) => api.patch(`/shipments/${id}/status`, { status }),
  // Pricing estimate (client-side calc using same formula as backend)
  estimatePrice: (distanceKm, weightTon, cargoType, isFragile, requiresCooling) => {
    const CARGO_MULTIPLIERS = {
      BUILDING_MATERIALS: 0.9, AGRICULTURAL: 0.85, FURNITURE: 1.1,
      COMMERCIAL_GOODS: 1.0,   INDUSTRIAL: 1.2,   FOOD: 1.05, OTHER: 1.0,
    };
    const BASE = 3.5;
    const w = parseFloat(weightTon) || 1;
    const wf = w <= 1 ? 1 : w <= 3 ? 1.2 : w <= 5 ? 1.4 : w <= 10 ? 1.6 : 1.8;
    const cf = CARGO_MULTIPLIERS[cargoType] || 1;
    const ff = isFragile ? 1.15 : 1;
    const rf = requiresCooling ? 1.4 : 1;
    return Math.round(distanceKm * BASE * wf * cf * ff * rf + 150);
  },
};

export default shipmentService;
