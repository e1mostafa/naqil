// src/services/paymentService.js
import api from './api';

const paymentService = {
  initiate: (shipmentId, method) =>
    api.post('/payments/initiate', { shipmentId, method }),
  simulateSuccess: (shipmentId) =>
    api.post('/payments/simulate-success', { shipmentId }),
};

export default paymentService;
