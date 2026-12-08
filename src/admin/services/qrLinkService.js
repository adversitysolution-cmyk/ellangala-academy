import { adminFetch } from './apiClient';

export const qrLinkService = {
  async getLinks() {
    return adminFetch('/admin/qr-links');
  },

  async createLink(data) {
    return adminFetch('/admin/qr-links', { method: 'POST', body: JSON.stringify(data) });
  },

  async updateLink(id, data) {
    return adminFetch(`/admin/qr-links/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  async deleteLink(id) {
    await adminFetch(`/admin/qr-links/${id}`, { method: 'DELETE' });
    return true;
  }
};
