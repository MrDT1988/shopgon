// node _tam/test-lk-logic.js — kiểm logic bán/nhập/báo cáo của LK (không cần Firebase)
const L = require('../lk/logic.js');
let ok = 0, sai = 0;
const t = (ten, dk) => { if (dk) ok++; else { sai++; console.log('❌', ten); } };
const may = [
  { imei: '860000000000011', ten: 'OPPO A6c 4+64GB', giaBan: 5690000, tt: 'ton' },
  { imei: '860000000000029', ten: 'OPPO A6c 4+64GB', giaBan: 5690000, tt: 'ton' },
  { imei: '860000000000037', ten: 'OPPO Reno16 F 5G 8+256GB', giaBan: 15990000, tt: 'ban' },
];
const hang = [{ id: 'h1', ten: 'Cường lực A6', giaBan: 90000, sl: 3 }];

// 1 quét IMEI đúng → ra máy
t('quét IMEI', L.timNhanh('860000000000011', may, hang).imei?.imei === '860000000000011');
// 2 IMEI đã bán không ra
t('IMEI đã bán', !L.timNhanh('860000000000037', may, hang).imei);
// 3 gõ 4 số cuối
t('4 số cuối', L.timNhanh('0029', may, hang).may.length === 1);
// 4 tìm không dấu
t('tìm không dấu', L.timNhanh('cuong luc', may, hang).pk.length === 1);
// 5 thêm máy 2 lần bị chặn
let c = L.themMay([], may[0]).cart; t('chặn trùng máy', !!L.themMay(c, may[0]).loi);
// 6 không bán máy đã bán
t('chặn máy đã bán', !!L.themMay([], may[2]).loi);
// 7 PK không vượt tồn
c = L.themPk(c, hang[0], 3).cart; t('PK đủ 3', c.find(l => l.id === 'h1').sl === 3);
t('PK vượt tồn', !!L.themPk(c, hang[0], 1).loi);
// 8 bớt PK về 0 thì bỏ dòng
let c2 = L.themPk([], hang[0], 1).cart; c2 = L.themPk(c2, hang[0], -1).cart; t('bớt về 0', c2.length === 0);
// 9 tổng
t('tổng', L.tong(c) === 5690000 + 270000);
// 10 tạo đơn: thao tác ghi đúng
const r = L.taoDon({ cart: c, tt: 'Chuyển khoản', khach: { sdt: '0901 234 567', ten: 'Anh Bảy' }, nv: 'u1', nvTen: 'Vy', now: new Date(2026, 11, 20, 9, 5), id: 'dX' });
t('đơn id', r.don.id === 'dX' && r.don.ngay === '2026-12-20' && r.don.gio === '09:05' && r.don.thang === '2026-12');
t('máy → bán', r.ops.some(o => o.path === 'may/860000000000011' && o.data.tt === 'ban' && o.data.don === 'dX'));
t('PK trừ tồn', r.ops.some(o => o.op === 'inc' && o.path === 'hang/h1' && o.by === -3));
t('khách', r.ops.some(o => o.path === 'khach/0901234567' && o.inc.lan === 1));
t('đơn không chứa giá vốn', !JSON.stringify(r.don).includes('giaNhap'));
// 11 đơn trống
let loi = ''; try { L.taoDon({ cart: [], nv: 'u1' }); } catch (e) { loi = e.message; } t('đơn trống', loi === 'Đơn trống');
// 12 nhập máy: tách IMEI, giá vốn tách bộ von
const n = L.nhapMay({ ten: 'OPPO A6 8+256GB', hang: 'OPPO', imeis: '861111111111111\n861111111111129, 861111111111111', giaNhap: 10192000, giaBan: 11990000 });
t('nhập 2 IMEI (bỏ trùng)', n.sl === 2 && n.ops.filter(o => o.path.startsWith('may/')).length === 2);
t('may không có giá vốn', n.ops.filter(o => o.path.startsWith('may/')).every(o => !('giaNhap' in o.data)));
t('von có giá vốn', n.ops.filter(o => o.path.startsWith('von/')).every(o => o.data.giaNhap === 10192000));
// 13 nhập IMEI đã có
t('IMEI đã có', L.nhapMay({ ten: 'x', imeis: '860000000000011', giaBan: 1, coSan: new Set(['860000000000011']) }).loi.length === 1);
t('IMEI sai', L.nhapMay({ ten: 'x', imeis: 'ab', giaBan: 1 }).loi.length === 1);
// 14 nhập PK trùng tên → cộng
const p = L.nhapPk({ ten: 'cuong luc  a6', sl: 5, giaNhap: 20000, giaBan: 0, hangCo: hang });
t('PK gộp', p.gop && p.ops.some(o => o.op === 'inc' && o.by === 5 && o.path === 'hang/h1'));
const p2 = L.nhapPk({ ten: 'Sạc 33W', sl: 2, giaNhap: 113000, giaBan: 185000, hangCo: hang });
t('PK mới', !p2.gop && p2.ops[0].data.sl === 2);
// 15 báo cáo + lãi + cảnh báo IMEI bán 2 lần (2 máy offline)
const d1 = r.don, d2 = { ...r.don, id: 'dY', lines: [{ loai: 'may', imei: '860000000000011', gia: 5590000, sl: 1 }], tong: 5590000 };
const bc = L.baoCao([d1, d2, { ...d1, id: 'dZ', huy: { luc: 1 } }], { '860000000000011': { giaNhap: 4552000 } }, { h1: { giaNhap: 20000 } });
t('báo cáo doanh thu', bc.dt === d1.tong + 5590000 && bc.don === 2);
t('lãi', bc.lai === (5690000 - 4552000) + 70000 * 3 + (5590000 - 4552000));
t('IMEI bán 2 lần', bc.trung.length === 1 && bc.trung[0].don.length === 2);
t('NV không có lãi', L.baoCao([d1], null, null).lai === null);
console.log(`test-lk-logic: ${ok}/${ok + sai}`); process.exit(sai ? 1 : 0);
