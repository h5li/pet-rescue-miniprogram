// 极简测试骨架（无依赖）。所有用例共享同一份计数器（模块单例）。
// 设计要点：
//  - check() 在注册时【立即】求值 cond()（对同步条件即快照当时状态，避免后续变量突变影响结果；
//    对异步条件则立即启动，返回 promise 于 summary 阶段按注册顺序 await）。
//  - section()/check() 均入队，summary() 按注册顺序输出，保证分组可读。
const state = { passed: 0, failed: 0, failures: [] };
const queue = [];

function section(title) {
  queue.push({ type: 'section', title });
}

function check(name, cond) {
  let result;
  try {
    result = typeof cond === 'function' ? cond() : cond;
  } catch (e) {
    result = { __err: e };
  }
  queue.push({ type: 'check', name, result });
}

async function summary() {
  for (const item of queue) {
    if (item.type === 'section') {
      console.log('\n' + item.title);
      continue;
    }
    let ok = false;
    let nm = item.name;
    try {
      let r = item.result;
      if (r && r.__err) throw r.__err;
      if (r && typeof r.then === 'function') r = await r;
      ok = !!r;
    } catch (e) {
      ok = false;
      nm += '  [抛异常: ' + (e && e.message) + ']';
    }
    if (ok) {
      state.passed++;
      console.log('  ✓ ' + nm);
    } else {
      state.failed++;
      state.failures.push(nm);
      console.log('  ✗ ' + nm);
    }
  }
  console.log('\n==============================');
  console.log('通过 ' + state.passed + ' / 失败 ' + state.failed + '（共 ' + (state.passed + state.failed) + ' 条断言）');
  if (state.failed > 0) {
    console.log('失败用例：');
    state.failures.forEach((f) => console.log('  - ' + f));
    console.log('==============================\n');
    process.exit(1);
  }
  console.log('==============================\n');
}

module.exports = { check, section, summary, state };
