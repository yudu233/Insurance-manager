// cloudfunctions/import-excel/index.js
const cloud = require('wx-server-sdk');
const XLSX = require('xlsx');
const jwt = require('jsonwebtoken');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function httpResp(body, statusCode = 200) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
    body: JSON.stringify(body),
  };
}

exports.main = async (event, context) => {
  if (event.httpMethod === 'OPTIONS') {
    return httpResp({}, 204);
  }

  let params;
  try {
    params = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
  } catch {
    return httpResp({ code: -1, message: '请求体解析失败' }, 400);
  }

  const { action } = params;

  try {
    let result;
    switch (action) {
      case 'importData':
        result = await handleImport(params);
        break;
      case 'list':
        result = await handleList(params);
        break;
      case 'create':
        result = await handleCreate(params);
        break;
      case 'update':
        result = await handleUpdate(params);
        break;
      case 'delete':
        result = await handleDelete(params);
        break;
      case 'batchDelete':
        result = await handleBatchDelete(params);
        break;
      default:
        result = { code: -1, message: '未知操作' };
    }
    return httpResp(result);
  } catch (err) {
    console.error('import-excel error:', err);
    return httpResp({ code: -1, message: err.message || '服务器内部错误' });
  }
};

// Excel文件导入（接收前端预解析的二维数组 rows）
async function handleImport(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { rows } = event;
  if (!Array.isArray(rows) || rows.length < 2) {
    return { code: -1, message: '数据为空（需要至少包含表头和一行数据）' };
  }

  // 解析表头映射
  const headers = rows[0].map(h => String(h || '').trim());
  const fieldMap = buildFieldMap(headers);

  // 处理数据行
  const dataRows = rows.slice(1).filter(row => row.some(cell => cell !== undefined && cell !== ''));

  if (dataRows.length === 0) {
    return { code: -1, message: '没有有效数据行' };
  }

  if (dataRows.length > 1000) {
    return { code: -1, message: '单次导入不超过1000条' };
  }

  const now = new Date();
  const successList = [];
  const errorList = [];

  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    const rowIndex = i + 2; // Excel行号（从2开始，因为第1行是表头）

    try {
      const userData = buildUserData(row, fieldMap, now, decoded.username);
      if (!userData.name) {
        errorList.push({ row: rowIndex, reason: '姓名不能为空' });
        continue;
      }

      await db.collection('imported_users').add({ data: userData });
      successList.push(rowIndex);
    } catch (e) {
      errorList.push({ row: rowIndex, reason: e.message });
    }
  }

  return {
    code: 0,
    message: `导入完成：成功 ${successList.length} 条，失败 ${errorList.length} 条`,
    data: {
      successCount: successList.length,
      errorCount: errorList.length,
      errorList: errorList.slice(0, 20), // 最多返回20条错误
    }
  };
}

// 根据表头构建字段映射
function buildFieldMap(headers) {
  const map = {};
  const fieldAliases = {
    name: ['姓名', 'name', '名字'],
    customId: ['编号', 'ID', 'id', '工号', '学号', '自定义编号'],
    department: ['部门', '班级', '组织', 'department'],
    remark: ['备注', 'remark', '说明'],
  };

  headers.forEach((header, index) => {
    for (const [field, aliases] of Object.entries(fieldAliases)) {
      if (aliases.some(alias => header.toLowerCase() === alias.toLowerCase())) {
        map[field] = index;
        break;
      }
    }
  });

  return map;
}

// 构建用户数据
function buildUserData(row, fieldMap, now, createdBy) {
  const getValue = (field) => {
    const idx = fieldMap[field];
    if (idx === undefined || idx >= row.length) return '';
    const val = row[idx];
    return val !== undefined && val !== null ? sanitize(String(val)) : '';
  };

  return {
    name: getValue('name'),
    customId: getValue('customId'),
    department: getValue('department'),
    remark: getValue('remark'),
    status: 'active',
    userType: 'imported',
    createTime: now,
    updateTime: now,
    createdBy,
  };
}

// 导入用户列表
async function handleList(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { page = 1, pageSize = 20, keyword, status, department } = event;
  const query = { userType: 'imported' };

  if (status) query.status = status;
  if (department) { const safeDept = escapeRegex(sanitize(department)); query.department = db.RegExp({ regexp: safeDept, options: 'i' }); }
  if (keyword) {
    const safe = escapeRegex(keyword.substring(0, 50));
    query.name = db.RegExp({ regexp: safe, options: 'i' });
  }

  const skip = (parseInt(page) - 1) * parseInt(pageSize);
  const [list, count] = await Promise.all([
    db.collection('imported_users')
      .where(query)
      .orderBy('createTime', 'desc')
      .skip(skip)
      .limit(parseInt(pageSize))
      .get(),
    db.collection('imported_users').where(query).count(),
  ]);

  return {
    code: 0,
    data: { list: list.data, total: count.total, page: parseInt(page), pageSize: parseInt(pageSize) }
  };
}

// 单条新增
async function handleCreate(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { name, customId, department, remark, status } = event;
  if (!name) return { code: -1, message: '姓名不能为空' };

  const now = new Date();
  const result = await db.collection('imported_users').add({
    data: {
      name: sanitize(name),
      customId: sanitize(customId || ''),
      department: sanitize(department || ''),
      remark: sanitize(remark || ''),
      status: status === 'disabled' ? 'disabled' : 'active',
      userType: 'imported',
      createTime: now,
      updateTime: now,
      createdBy: decoded.username,
    }
  });

  return { code: 0, message: '新增成功', data: { _id: result._id } };
}

// 更新
async function handleUpdate(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { id, name, customId, department, remark, status } = event;
  if (!id) return { code: -1, message: 'ID不能为空' };

  const updateData = { updateTime: new Date() };
  if (name !== undefined) updateData.name = sanitize(name);
  if (customId !== undefined) updateData.customId = sanitize(customId);
  if (department !== undefined) updateData.department = sanitize(department);
  if (remark !== undefined) updateData.remark = sanitize(remark);
  if (status !== undefined) updateData.status = ['active', 'disabled'].includes(status) ? status : 'active';

  await db.collection('imported_users').doc(id).update({ data: updateData });
  return { code: 0, message: '更新成功' };
}

// 单条删除
async function handleDelete(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { id } = event;
  if (!id) return { code: -1, message: '参数错误' };

  await db.collection('imported_users').doc(id).remove();
  return { code: 0, message: '删除成功' };
}

// 批量删除
async function handleBatchDelete(event) {
  const decoded = verifyToken(event.token);
  if (!decoded) return { code: -1, message: '未授权' };

  const { ids } = event;
  if (!Array.isArray(ids) || ids.length === 0) {
    return { code: -1, message: '参数错误' };
  }

  if (ids.length > 100) {
    return { code: -1, message: '批量删除不超过100条' };
  }

  // 逐条删除（云数据库不支持批量delete by ID list）
  await Promise.all(
    ids.map(id => db.collection('imported_users').doc(id).remove())
  );

  return { code: 0, message: `已删除 ${ids.length} 条记录` };
}

function verifyToken(token) {
  try { return jwt.verify(token, JWT_SECRET); }
  catch { return null; }
}

function sanitize(str) {
  if (!str) return '';
  return String(str).replace(/[<>&"'`]/g, '').substring(0, 200);
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
