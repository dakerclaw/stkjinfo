'use strict';
/**
 * 初始化脚本：创建默认管理员账号 + 可选示例数据
 * 用法：
 *   node seed.js          首次初始化（已有数据则跳过示例数据）
 *   node seed.js --reset  清空项目/数据后重新灌入示例数据（保留用户）
 */
// 与 server.js 一致：全站时间统一按东八区处理
process.env.TZ = 'Asia/Shanghai';
const crypto = require('node:crypto');
const { db, FIELDS } = require('./db');

/* scrypt 散列（与 server.js 保持一致） */
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}
function makeSalt() {
  return crypto.randomBytes(16).toString('hex');
}

const RESET = process.argv.includes('--reset');

/* ---------- 默认账号 ---------- */
function seedUsers() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count > 0) {
    // 已有账号：仅确保 admin 是系统管理员
    db.exec(`UPDATE users SET role = 'sys_admin' WHERE username = 'admin' COLLATE NOCASE`);
    console.log(`  用户表已有 ${count} 个账号，跳过创建（已确保 admin 为系统管理员）`);
    return;
  }
  const stmt = db.prepare(
    'INSERT INTO users (username, password_hash, salt, real_name, role, status, remark, pwd_changed) VALUES (?,?,?,?,?,?,?,?)'
  );
  const add = (username, password, realName, role, status, remark, pwdChanged = 1) => {
    const salt = makeSalt();
    stmt.run(username, hashPassword(password, salt), salt, realName, role, status, remark, pwdChanged);
  };
  // 系统管理员（固定账号名 admin）
  add('admin', 'admin123', '系统管理员', 'sys_admin', 1, '默认系统管理员账号');
  // 管理员：默认密码 = 账号
  add('manager', 'manager', '王经理', 'admin', 1, '管理员，默认密码为账号', 0);
  // 普通用户：默认密码 = 账号
  add('zhangsan', 'zhangsan', '张三', 'user', 1, '普通用户，默认密码为账号', 0);
  add('lisi', 'lisi', '李四', 'user', 0, '普通用户，已停用', 0);
  console.log('  已创建账号：admin/admin123（系统管理员）、manager（管理员）、zhangsan、lisi（普通用户，密码=账号）');
}

/* ---------- 示例项目 ---------- */
const PROJECTS = [
  ['PJ-2026-001', 'GC-A1', '研发', '高容量石墨负极材料开发，目标容量 360mAh/g 以上，重点优化粒度分布与首次效率。', 1],
  ['PJ-2026-002', 'GC-B2', '中试', '快充型负极材料中试放大，验证 5C 倍率下的粉压与循环性能。', 1],
  ['PJ-2026-003', 'SC-C1', '量产', '储能用人造石墨量产项目，稳定收率与灰分控制。', 1],
  ['PJ-2026-004', 'GC-A3', '研发', '低比表面积高首次效率配方研究，降低磁性物质含量。', 1],
  ['PJ-2026-005', 'SC-D5', '量产', '动力电池负极二期产线认证，覆盖两个所属公司的数据比对。', 1],
  ['PJ-2025-018', 'GC-Z9', '研发', '上一代高功率石墨项目，已完成结题归档。', 0],
  ['PJ-2026-006', 'AC-E1', '中试', '硬碳负极材料预研，关注吸油值与振实密度。', 1],
  ['PJ-2026-007', 'GC-B7', '量产', '海外客户定制规格量产项目，按工单全程追溯。', 1],
];

/* ---------- 示例数据 ---------- */
const BASES = ['江西紫宸科技有限公司', '广东凯金新能源科技股份有限公司', '四川长虹新材料有限公司'];
const PROCS = ['PR-10', 'PR-20', 'PR-30', 'PR-40'];
const COKES = ['针状焦', '石油焦', '沥青焦', '混合焦'];
const rnd = (min, max, d = 2) => Number((min + Math.random() * (max - min)).toFixed(d));
let woSeq = 1;

/** 本地日期（YYYY-MM-DD），避免 toISOString 的 UTC 偏移 */
function localDate(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function makeRow(pno, pcode, i) {
  const base = BASES[i % BASES.length];
  const proc = PROCS[i % PROCS.length];
  const coke = COKES[i % COKES.length];
  const wo = `WO-2026${String(100 + woSeq++).padStart(4, '0')}`;
  const dx10 = rnd(4, 9);
  const dx50 = rnd(12, 20);
  const dx90 = rnd(28, 42);
  const date = localDate(new Date(Date.now() - Math.floor(Math.random() * 120) * 86400000));
  return {
    project_no: pno, product_code: pcode, base, process_code: proc, work_order: wo,
    coke_type: coke,
    dx0: rnd(1.2, 2.5), dx1: rnd(2.2, 3.6), dx10, dx50, dx90,
    dx99: rnd(55, 75), dx100: rnd(90, 120),
    k_value: rnd(0.8, 2.4),
    tap_density: rnd(0.85, 1.15, 2),
    ssa_domestic: rnd(0.8, 2.6, 2),
    ssa_mic: rnd(0.9, 2.8, 2),
    graphitization: rnd(88, 96),
    capacity: rnd(330, 365),
    lithium_inter: rnd(355, 385),
    lithium_deint: rnd(330, 362),
    first_eff: rnd(89, 94),
    magnetic: rnd(0.02, 0.15, 2),
    ph_value: rnd(6.5, 8.5),
    press_0_5t: rnd(1.55, 1.75, 2), press_1t: rnd(1.6, 1.8, 2),
    press_1_5t: rnd(1.62, 1.84, 2), press_2t: rnd(1.65, 1.88, 2),
    press_5t: rnd(1.70, 1.95, 2),
    true_density: rnd(2.18, 2.28, 2),
    oversize: rnd(0.01, 0.08, 2),
    moisture_fp: rnd(0.01, 0.06, 2),
    ash: rnd(0.01, 0.05, 2),
    volatile: rnd(0.3, 1.2, 2),
    moisture: rnd(0.05, 0.25, 2),
    sulfur: rnd(0.005, 0.03, 2),
    caking_index: rnd(60, 85, 2),
    oil_absorption: rnd(45, 75, 2),
    coking_value: rnd(6, 12),
    hgi: rnd(55, 80),
    efficiency: rnd(92, 98.5),
    yield_rate: rnd(86, 96),
    energy: rnd(3200, 5600, 2),
    quantity: rnd(12, 180, 2),
    sieve_rate: rnd(85, 99.9, 1),
    location: i % 3 === 0 ? '一号库 A 区' : i % 3 === 1 ? '二号库 B 区' : '三号库 C 区',
    entry_date: date,
    remark: i % 5 === 0 ? '抽检复测，数据正常' : null,
  };
}

function seedData() {
  const existing = db.prepare('SELECT COUNT(*) AS c FROM projects').get().c;
  if (existing > 0 && !RESET) {
    console.log(`  项目表已有 ${existing} 条记录，跳过示例数据（如需重灌请加 --reset）`);
    return;
  }
  if (RESET) {
    db.exec('DELETE FROM project_data; DELETE FROM projects;');
    console.log('  已清空项目与项目数据');
  }
  const insP = db.prepare(
    'INSERT INTO projects (project_no, product_code, project_type, description, status) VALUES (?,?,?,?,?)'
  );
  for (const p of PROJECTS) insP.run(...p);
  // 权威外键：project_data.project_id 指向 projects.id
  const pidByNo = new Map(
    db.prepare('SELECT id, project_no FROM projects').all().map((r) => [r.project_no, r.id])
  );

  const keys = FIELDS.map((f) => f.key).concat(['project_id', 'created_by', 'created_by_id', 'updated_by']);
  const insD = db.prepare(
    `INSERT INTO project_data (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`
  );
  // 示例数据归属到 admin 账号，便于管理员直接查看
  const owner = db.prepare(`SELECT id, username FROM users WHERE username = 'admin' COLLATE NOCASE`).get() || { id: null, username: 'admin' };
  let n = 0;
  for (const [pno, pcode] of PROJECTS) {
    const cnt = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < cnt; i++) {
      const row = makeRow(pno, pcode, i);
      row.project_id = pidByNo.get(pno) ?? null;
      row.created_by = owner.username;
      row.created_by_id = owner.id;
      row.updated_by = owner.username;
      insD.run(...keys.map((k) => (row[k] === undefined ? null : row[k])));
      n++;
    }
  }
  console.log(`  已写入 ${PROJECTS.length} 个项目、${n} 条项目数据（归属 ${owner.username}）`);
}

seedUsers();
seedData();

// 关键：显式 checkpoint 并关闭数据库，把 WAL 中的数据合并进主库文件
// 否则直接 process.exit 会丢失尚未落盘的数据
try {
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  db.close();
} catch (e) {
  console.warn('  警告：关闭数据库时出错 -', e.message);
}

console.log('\n  初始化完成。启动服务：npm start  然后访问 http://127.0.0.1:5173\n');
