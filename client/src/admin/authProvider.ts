import type { AuthProvider } from 'react-admin';
import { api } from '../api';

export const authProvider: AuthProvider = {
  login: async ({ username, password }) => {
    const result = await api.auth.login(String(username || '').trim(), String(password || ''));
    if (!result.ok) {
      throw new Error(result.data?.error || 'Неверный email или пароль');
    }
    const user = result.data.user;
    if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
      await api.auth.logout();
      throw new Error('Недостаточно прав: требуется роль администратора или модератора');
    }
    return Promise.resolve();
  },

  logout: async () => {
    await api.auth.logout();
    return Promise.resolve();
  },

  checkAuth: async () => {
    // api.auth.me() automatically rotates refresh_token cookie on 401 before failing
    const result = await api.auth.me();
    if (!result.ok) {
      return Promise.reject({ message: false });
    }
    const user = result.data.user;
    if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
      return Promise.reject({ message: false });
    }
    return Promise.resolve();
  },

  checkError: (error) => {
    const status = error?.status;
    if (status === 401 || status === 403) {
      return Promise.reject();
    }
    return Promise.resolve();
  },

  getIdentity: async () => {
    const result = await api.auth.me();
    if (!result.ok) throw new Error('Не авторизован');
    const user = result.data.user;
    return Promise.resolve({
      id: user.id,
      fullName: user.name,
      email: user.email,
      role: user.role,
    });
  },

  getPermissions: async () => {
    const result = await api.auth.me();
    if (!result.ok) return Promise.resolve('user');
    return Promise.resolve(result.data.user.role);
  },
};
