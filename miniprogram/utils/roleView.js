// “我的”页登录态视图模型（纯逻辑，无小程序 API 依赖，可离线单测）
function isAdmin(role) {
  return role === 'admin';
}

// session: { openid, role, nickName, avatarUrl }（来自 login 云函数返回）
function mineViewModel(session) {
  const loggedIn = !!(session && session.openid);
  const role = (session && session.role) || 'user';
  return {
    loggedIn,
    role,
    nickName: (session && session.nickName) || '',
    avatarUrl: (session && session.avatarUrl) || '',
    showOrgEntry: loggedIn,          // 登录用户可申请机构入驻
    showAdminEntry: loggedIn && isAdmin(role), // 仅管理员可见后台
  };
}

module.exports = { isAdmin, mineViewModel };
