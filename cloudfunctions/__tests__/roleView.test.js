// roleView —— “我的”页登录态视图模型（TDD）
// 前端纯逻辑抽出到 miniprogram/utils/roleView.js，可离线单测。
const { check, section } = require('../../test/harness');
const { isAdmin, mineViewModel } = require('../../miniprogram/utils/roleView');

section('[roleView] isAdmin');
check('admin → true', () => isAdmin('admin') === true);
check('user → false', () => isAdmin('user') === false);
check('undefined → false', () => isAdmin(undefined) === false);

section('[roleView] mineViewModel');
check('未登录（无 session）→ loggedIn=false，入口全隐', () => {
  const vm = mineViewModel(null);
  return vm.loggedIn === false && vm.showAdminEntry === false && vm.showOrgEntry === false;
});
check('未登录（无 openid）→ loggedIn=false', () => {
  const vm = mineViewModel({ role: 'user' });
  return vm.loggedIn === false;
});
check('普通用户 → 登录态，显示机构入驻，不显示管理后台', () => {
  const vm = mineViewModel({ openid: 'o1', role: 'user' });
  return vm.loggedIn === true && vm.showOrgEntry === true && vm.showAdminEntry === false && vm.role === 'user';
});
check('管理员 → 显示管理后台', () => {
  const vm = mineViewModel({ openid: 'o2', role: 'admin' });
  return vm.loggedIn === true && vm.showAdminEntry === true;
});
check('缺 role 默认按 user 处理', () => {
  const vm = mineViewModel({ openid: 'o3' });
  return vm.role === 'user' && vm.showAdminEntry === false;
});
