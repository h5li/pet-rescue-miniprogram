// 云函数调用封装（骨架占位）
// 约定：所有写操作与受限字段读取都走 callFn，绝不在前端直接写业务集合。

function callFn(name, data = {}) {
  return wx.cloud
    .callFunction({ name, data })
    .then((res) => res.result)
    .catch((err) => {
      console.error(`[callFunction:${name}]`, err);
      throw err;
    });
}

// 公开集合的只读查询（仅用于读公开投影字段）
function db() {
  return wx.cloud.database();
}

module.exports = { callFn, db };
