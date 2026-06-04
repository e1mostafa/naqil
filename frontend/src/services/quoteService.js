// src/services/quoteService.js
import api from './api';

const quoteService = {
  submit: (shipmentId, amountEgp, notes) =>
    api.post('/quotes', { shipmentId, amountEgp, notes }),
  accept: (quoteId) =>
    api.post(`/quotes/${quoteId}/accept`),
};

export default quoteService;
