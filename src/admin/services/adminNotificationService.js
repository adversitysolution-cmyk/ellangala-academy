import { adminFetch } from './apiClient';

// adminFetch already prefixes /api, parses JSON and throws on an error status.
export const adminNotificationService = {
  async getNotifications({ type = 'all', unreadOnly = false, page = 1, limit = 50 } = {}) {
    const params = new URLSearchParams();
    if (type && type !== 'all') params.append('type', type);
    if (unreadOnly) params.append('unreadOnly', 'true');
    params.append('page', String(page));
    params.append('limit', String(limit));
    try {
      return (await adminFetch(`/admin/notifications?${params.toString()}`)) || { notifications: [], total: 0, unreadCount: 0 };
    } catch {
      return { notifications: [], total: 0, unreadCount: 0 };
    }
  },

  async getUnreadCount() {
    try {
      const data = await adminFetch('/admin/notifications/unread-count');
      return data?.unreadCount || 0;
    } catch {
      return 0;
    }
  },

  async markAsRead(id) {
    return adminFetch(`/admin/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
  },

  async markAllAsRead() {
    return adminFetch('/admin/notifications/mark-all-read', { method: 'POST' });
  },

  async deleteNotification(id) {
    return adminFetch(`/admin/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async clearRead() {
    return adminFetch('/admin/notifications/clear-all', { method: 'DELETE' });
  }
};
