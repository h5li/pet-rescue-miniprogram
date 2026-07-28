// agreements —— 协议文件（用户/隐私/领养/寄养）数据模块（TDD）
// 纯数据 + 取值函数，可离线单测；页面按 type 渲染。
const { check, section } = require('../../test/harness');
const { getAgreement, listAgreements, AGREEMENT_TYPES } = require('../../miniprogram/constants/agreements');

section('[agreements] 清单');
check('恰好 4 份协议', () => listAgreements().length === 4);
check('类型齐全：user/privacy/adoption/foster', () => {
  const t = listAgreements().map((a) => a.type).sort().join(',');
  return t === 'adoption,foster,privacy,user';
});
check('每份都有 title 与 type', () => listAgreements().every((a) => a.title && a.type));
check('AGREEMENT_TYPES 常量导出', () => AGREEMENT_TYPES.USER === 'user' && AGREEMENT_TYPES.FOSTER === 'foster');

section('[agreements] getAgreement');
check('user → 有标题与非空章节', () => {
  const a = getAgreement('user');
  return a && /用户协议/.test(a.title) && Array.isArray(a.sections) && a.sections.length > 0;
});
check('privacy → 存在', () => !!getAgreement('privacy'));
check('adoption → 存在且含所有权保留/退养相关章节', () => {
  const a = getAgreement('adoption');
  const text = JSON.stringify(a);
  return !!a && /所有权保留/.test(text) && /退养/.test(text);
});
check('foster → 存在', () => !!getAgreement('foster'));
check('未知类型 → null', () => getAgreement('nope') === null);
check('空参 → null', () => getAgreement() === null);
