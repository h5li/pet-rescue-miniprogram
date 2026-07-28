// 测试汇总入口：加载 cloudfunctions/__tests__/ 下所有 *.test.js 并汇报总数。
// 运行： npm test   （等价 node test/run.js）
const fs = require('fs');
const path = require('path');
const { summary } = require('./harness');

const dir = path.join(__dirname, '..', 'cloudfunctions', '__tests__');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort();

console.log('运行测试文件（' + files.length + '）：' + files.join(', '));
for (const f of files) {
  require(path.join(dir, f));
}

summary().catch((e) => {
  console.error(e);
  process.exit(1);
});
