// utils/util.js - 工具函数

/**
 * 格式化时间
 */
const formatTime = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hour = d.getHours();
  const minute = d.getMinutes();

  return `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}`;
};

const pad = (n) => n < 10 ? `0${n}` : `${n}`;

/**
 * openid 脱敏显示：保留前4位和后4位
 */
const maskOpenId = (openid) => {
  if (!openid || openid.length < 8) return openid;
  const start = openid.substring(0, 4);
  const end = openid.substring(openid.length - 4);
  const middle = '*'.repeat(Math.min(openid.length - 8, 12));
  return `${start}${middle}${end}`;
};

/**
 * 手机号脱敏
 */
const maskPhone = (phone) => {
  if (!phone || phone.length < 7) return phone;
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
};

/**
 * 防抖函数
 */
const debounce = (fn, delay = 300) => {
  let timer = null;
  return function(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      fn.apply(this, args);
      timer = null;
    }, delay);
  };
};

module.exports = {
  formatTime,
  maskOpenId,
  maskPhone,
  debounce,
};
