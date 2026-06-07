import { defineStore } from 'pinia';
import { cloudRequest } from '@/utils/cloud';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('admin_token') || '',
    adminInfo: null,
  }),

  getters: {
    isSuper: (state) => state.adminInfo?.role === 'super',
    isLoggedIn: (state) => !!state.token,
  },

  actions: {
    async login(username, password) {
      const res = await cloudRequest('admin-login', {
        action: 'login',
        username,
        password,
      });

      const { token, adminInfo } = res.data;

      this.token = token;
      this.adminInfo = adminInfo;
      localStorage.setItem('admin_token', token);

      return res;
    },

    async verifyToken() {
      if (!this.token) throw new Error('no token');

      const res = await cloudRequest('admin-login', {
        action: 'verify',
        token: this.token,
      });

      this.adminInfo = res.data.adminInfo;
      return res;
    },

    logout() {
      this.token = '';
      this.adminInfo = null;
      localStorage.removeItem('admin_token');
    },
  },
});
