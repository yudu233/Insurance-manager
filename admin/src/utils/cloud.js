/**
 * API 请求封装
 *
 * 当前后端：微信云开发云函数 HTTP 触发器
 * 迁移到自建服务器时，只需修改 VITE_API_BASE_URL 环境变量指向新地址，
 * 云函数保持相同的请求/响应结构即可无缝切换。
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '';

/**
 * 调用后端云函数，自动注入 JWT token。
 * @param {string} functionName 云函数名，对应 HTTP 触发路径 /{functionName}
 * @param {object} data 业务参数
 */
export async function cloudRequest(functionName, data = {}) {
  const token = localStorage.getItem('admin_token') || '';
  const payload = { ...data, ...(token ? { token } : {}) };

  let res;
  try {
    res = await fetch(`${BASE_URL}/${functionName}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('网络连接失败，请检查网络后重试');
  }

  if (!res.ok) {
    throw new Error(`请求失败：HTTP ${res.status}`);
  }

  const result = await res.json();

  if (!result || result.code !== 0) {
    const err = new Error(result?.message || '请求失败');
    err.code = result?.code;

    if (result?.code === 401) {
      localStorage.removeItem('admin_token');
      window.location.hash = '/login';
    }

    throw err;
  }

  return result;
}
