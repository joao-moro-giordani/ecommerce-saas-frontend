import { apiRequest } from './api.js';

// Endpoint existente no Laravel. Sem autenticação, o backend pode retornar null.
export function getCurrentUser() {
  return apiRequest('/user');
}
