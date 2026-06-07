// utils/format.js - 格式化工具
import dayjs from 'dayjs';

export const formatTime = (time) => {
  if (!time) return '-';
  return dayjs(time).format('YYYY-MM-DD HH:mm');
};

export const formatDate = (time) => {
  if (!time) return '-';
  return dayjs(time).format('YYYY-MM-DD');
};

export const maskOpenId = (openid) => {
  if (!openid || openid.length < 8) return openid || '-';
  return `${openid.slice(0, 4)}****${openid.slice(-4)}`;
};

export const maskPhone = (phone) => {
  if (!phone) return '-';
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
};

export const articleTypeMap = {
  agreement: { label: '用户协议', type: 'primary' },
  privacy: { label: '隐私政策', type: 'warning' },
  other: { label: '其他协议', type: 'info' },
};

export const articleStatusMap = {
  published: { label: '已发布', type: 'success' },
  draft: { label: '草稿', type: 'info' },
};

export const userStatusMap = {
  active: { label: '正常', type: 'success' },
  disabled: { label: '已禁用', type: 'danger' },
};

export const adminRoleMap = {
  super: { label: '超级管理员', type: 'danger' },
  admin: { label: '普通管理员', type: 'primary' },
};
