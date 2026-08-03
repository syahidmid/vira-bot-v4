/**
 * Pemeriksaan gerbang akses panel — jalankan: node test/gate.test.js
 *
 * Yang dijaga: sebelum ini, doGet menolak merender panel selama ADMIN_TOKEN
 * kosong, padahal ADMIN_TOKEN hanya bisa diisi dari panel. Pengguna terkunci
 * di luar. Kalau cabang itu kembali, tes ini gagal.
 *
 * File Apps Script bukan modul Node, jadi sumbernya dievaluasi di atas stub
 * global seperlunya.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const props = new Map();

const sandbox = {
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => (props.has(k) ? props.get(k) : null),
      setProperty: (k, v) => props.set(k, v),
    }),
  },
  HtmlService: {
    createTemplateFromFile: (name) => ({
      name,
      evaluate() { return { kind: 'panel', setupMode: this.setupMode, setTitle() { return this; }, setXFrameOptionsMode() { return this; } }; },
    }),
    createHtmlOutput: (html) => ({ kind: 'html', html }),
    XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
  },
  console,
};
vm.createContext(sandbox);
for (const f of ['config.js', 'code.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
}
const { doGet, saveAdminToken, saveValue, getValue, SCRIPT_PROP_KEYS } = sandbox;

// 1. Belum ada token -> panel terbuka dalam mode setup, bukan halaman buntu.
props.clear();
let res = doGet({ parameter: {} });
assert.strictEqual(res.kind, 'panel', 'panel harus terbuka saat ADMIN_TOKEN kosong');
assert.strictEqual(res.setupMode, true, 'harus menandai mode setup');

// 2. Token bisa disimpan dari panel, dan nilainya dikembalikan untuk menyusun URL.
const saved = saveAdminToken('  rahasia-panel-123  ');
assert.strictEqual(saved, 'rahasia-panel-123', 'spasi di tepi harus dipangkas');
assert.strictEqual(props.get('ADMIN_TOKEN'), 'rahasia-panel-123');

// 3. Setelah terkunci: tanpa token / token salah ditolak, token benar diterima.
assert.strictEqual(doGet({ parameter: {} }).kind, 'html', 'tanpa token harus ditolak');
assert.match(doGet({ parameter: {} }).html, /401/);
assert.match(doGet({ parameter: { token: 'salah' } }).html, /401/);
const ok = doGet({ parameter: { token: 'rahasia-panel-123' } });
assert.strictEqual(ok.kind, 'panel', 'token benar harus membuka panel');
assert.strictEqual(ok.setupMode, false, 'sudah terkunci, bukan mode setup lagi');

// 4. Kata sandi terlalu pendek ditolak, dan tidak menimpa yang lama.
assert.throws(() => saveAdminToken('pendek'), /minimal 8/);
assert.throws(() => saveAdminToken('   '), /minimal 8/);
assert.strictEqual(props.get('ADMIN_TOKEN'), 'rahasia-panel-123', 'yang lama harus utuh');

// 5. Ketiga kunci sensitif masuk Script Properties, bukan sheet _config.
for (const key of SCRIPT_PROP_KEYS) {
  saveValue(key, 'nilai-' + key);
  assert.strictEqual(props.get(key), 'nilai-' + key, key + ' harus ke Script Properties');
  assert.strictEqual(getValue(key), 'nilai-' + key);
}
assert.ok(SCRIPT_PROP_KEYS.includes('ADMIN_TOKEN'), 'ADMIN_TOKEN wajib ada di whitelist');

console.log('gate.test.js — semua pemeriksaan lolos');
