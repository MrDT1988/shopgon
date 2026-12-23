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
// 23/12 phiếu nhập: người nhập + giờ + sửa phiếu
{ const now = new Date('2026-12-23T09:05:00');
  const r1 = L.nhapMay({ ten: 'OPPO A6c', imeis: '860000000000045\n860000000000052', giaNhap: 4500000, giaBan: 5690000, nguoiNhap: 'Hân admin', now });
  const pn = r1.ops.find(o => o.path.startsWith('pn/')).data;
  t('phiếu máy có người + giờ', pn.nguoiNhap === 'Hân admin' && pn.gio === '09:05' && pn.giaBan === 5690000);
  const rp = L.nhapPk({ ten: 'Cường lực A6', sl: 5, giaNhap: 30000, hangCo: hang, nguoiNhap: 'Tâm admin', now });
  const pp = rp.ops.find(o => o.path.startsWith('pn/')).data;
  t('phiếu PK có mã hàng', pp.hid === 'h1' && pp.nguoiNhap === 'Tâm admin');
  const mayCo = { '860000000000045': { imei: '860000000000045', tt: 'ton', ten: 'OPPO A6c', giaBan: 5690000 }, '860000000000052': { imei: '860000000000052', tt: 'ban', ten: 'OPPO A6c', giaBan: 5690000 } };
  const s1 = L.suaPnMay({ pn, ten: 'OPPO A6c', giaNhap: 4400000, giaBan: 5690000, imeis: '860000000000052\n860000000000060', nguoiNhap: 'Tâm admin', mayCo, now });
  t('sửa: bỏ IMEI còn tồn → xoá khỏi kho', s1.loi.length === 0 && s1.ops.some(o => o.path === 'may/860000000000045' && o.data.tt === 'xoa'));
  t('sửa: thêm IMEI mới', s1.ops.some(o => o.path === 'may/860000000000060' && o.data.tt === 'ton'));
  t('sửa: đổi giá nhập máy giữ lại', s1.ops.some(o => o.path === 'von/860000000000052' && o.data.giaNhap === 4400000));
  const s2 = L.suaPnMay({ pn, ten: 'OPPO A6c', giaNhap: 4500000, giaBan: 5690000, imeis: '860000000000045', mayCo, now });
  t('sửa: không bỏ được máy đã bán', s2.loi.some(x => x.includes('đã bán')));
  const sp = L.suaPnPk({ pn: { ...pp, id: 'px' }, sl: 2, giaNhap: 30000, giaBan: 90000, hang: hang[0], now });
  t('sửa PK: giảm 3 cái', sp.lech === -3 && sp.ops.some(o => o.op === 'inc' && o.by === -3));
  t('sửa PK: không giảm quá tồn', L.suaPnPk({ pn: { ...pp, sl: 10 }, sl: 1, hang: hang[0], now }).loi.length === 1);
  const gop = L.gopPn([{ ...pn }, { loai: 'sua', goc: pn.id, luc: 'z', thay: { sl: 1, nguoiNhap: 'Tâm admin' } }]);
  t('gộp phiếu + lần sửa', gop.length === 1 && gop[0].sl === 1 && gop[0].nguoiNhap === 'Tâm admin' && gop[0].lanSua.length === 1);
}
// 23/12 quà tặng
{ const h = { id: 'h9', ten: 'Ốp A6', giaBan: 100000, sl: 3 };
  let c = L.themPk([], h, 2).cart; const q = L.themQua(c, h, 1);
  t('quà: 0đ, giữ giá lẻ', q.cart.length === 2 && q.cart[1].gia === 0 && q.cart[1].giaLe === 100000 && L.tong(q.cart) === 200000);
  t('quà: tính chung tồn với hàng bán', L.themQua(q.cart, h, 1).loi && L.themPk(q.cart, h, 1).loi);
  const r = L.taoDon({ cart: q.cart, tt: 'Tiền mặt', nv: 'u', nvTen: 'A', nguoiLen: 'Hân admin' });
  t('quà: đơn ghi giá trị quà + trừ kho', r.don.quaTang === 100000 && r.don.tong === 200000 && r.ops.filter(o => o.path === 'hang/h9').reduce((t, o) => t + o.by, 0) === -3);
}
// 23/12 nguồn tiền
{ const now = new Date('2026-12-23T10:00:00');
  const dk = L.taoPhieuQuy({ kieu: 'dauky', nguoi: 'Hân admin', now }).ops[0].data; Object.assign(dk, { tm: 5000000, nh: 20000000, von: 800000000 });
  const dons = [{ ngay: '2026-12-23', gio: '10:30', tt: 'Tiền mặt', tong: 1000000 }, { ngay: '2026-12-23', gio: '10:31', tt: 'Chuyển khoản', tong: 2000000 }, { ngay: '2026-12-23', gio: '11:00', tt: 'Sàn Shopee', tong: 300000 }, { ngay: '2026-12-23', gio: '09:59', tt: 'Tiền mặt', tong: 9e9 }, { ngay: '2026-12-23', gio: '12:00', tt: 'Tiền mặt', tong: 5e5, huy: true }];
  const p1 = L.taoPhieuQuy({ kieu: 'chi', nguon: 'tm', loai: 'Chi phí shop', tien: 200000, nguoi: 'A', now: new Date('2026-12-23T11:00:00') }).ops[0].data;
  const p2 = L.taoPhieuQuy({ kieu: 'chuyen', loai: 'Nộp tiền mặt vào ngân hàng', tien: 3000000, nguoi: 'A', now: new Date('2026-12-23T12:00:00') }).ops[0].data;
  const p3 = L.taoPhieuQuy({ kieu: 'thu', nguon: 'nh', loai: 'Sàn chuyển tiền', tien: 300000, nguoi: 'A', now: new Date('2026-12-23T13:00:00') }).ops[0].data;
  const q = L.soQuy(dons, [dk, p1, p2, p3], 100000000);
  t('quỹ: tiền mặt', q.tm === 5000000 + 1000000 - 200000 - 3000000);
  t('quỹ: ngân hàng', q.nh === 20000000 + 2000000 + 3000000 + 300000);
  t('quỹ: phải thu sàn về 0, bỏ đơn huỷ + trước đầu kỳ', q.phaiSan === 0);
  t('quỹ: tài sản & lãi lỗ', q.taiSan === q.tm + q.nh + 100000000 && q.laiLo === q.taiSan - 800000000);
  t('quỹ: thiếu tiền bị chặn', L.taoPhieuQuy({ kieu: 'chi', nguon: 'tm', loai: 'Lương', tien: 0, nguoi: 'A' }).loi.length === 1);
}
// 23/12 công nợ 3 nhóm
{ const now = new Date('2026-12-23T15:00:00'), mk = (o, h) => L.taoNo({ nguoi: 'A', now: new Date('2026-12-23T' + h + ':00'), ...o }).ops[0].data;
  const dk = Object.assign(L.taoPhieuQuy({ kieu: 'dauky', nguoi: 'A', now: new Date('2026-12-23T08:00:00') }).ops[0].data, { tm: 1000000, nh: 0, von: 0 });
  const ds = [dk, mk({ nhom: 'ncc', ten: 'Viettel', loai: 'tang', tien: 5000000 }, '09:00'), mk({ nhom: 'ncc', ten: 'viettel ', loai: 'tra', tien: 2000000, nguon: 'nh' }, '10:00'),
    mk({ nhom: 'sale', ten: 'Xe 2', loai: 'tang', tien: 3000000 }, '11:00'), mk({ nhom: 'sale', ten: 'Xe 2', loai: 'tra', tien: 1000000, nguon: 'tm' }, '12:00'), mk({ nhom: 'daily', ten: 'Shop Hùng', loai: 'tang', tien: 700000 }, '13:00')];
  const n = L.tongNo(ds);
  t('nợ NCC còn 3tr (gộp tên khác hoa thường)', n.ncc.con === 3000000 && Object.keys(n.ncc.ds).length === 1);
  t('Sale còn nợ 2tr, đại lý 700k', n.sale.con === 2000000 && n.daily.con === 700000);
  const q = L.soQuy([], ds, 0);
  t('trả NCC trừ ngân hàng, Sale trả cộng tiền mặt', q.nh === -2000000 && q.tm === 2000000);
  t('tài sản: + phải thu − phải trả', q.taiSan === q.tm + q.nh + 2700000 - 3000000);
  t('nợ thiếu nguồn khi trả bị chặn', L.taoNo({ nhom: 'sale', ten: 'X', loai: 'tra', tien: 5, nguoi: 'A' }).loi.length === 1);
}
{ const r = L.taoNo({ nhom: 'ncc', ten: 'Viettel', loai: 'tang', tien: 9000000, nguoi: 'A', ngay: '2026-12-20', lk: { loai: 'pn', id: 'p123', ten: 'Phiếu nhập 20/12 · A6c ×2' }, now: new Date('2026-12-23T15:30:00') }).ops[0].data;
  t('nợ: lùi ngày + gắn phiếu nhập', r.ngay === '2026-12-20' && r.gio === '15:30' && r.lkId === 'p123' && r.luc < '2026-12-21');
}
{ const mk = (o, h) => L.taoNo({ nguoi: 'A', now: new Date('2026-12-23T' + h + ':00'), ...o }).ops[0].data;
  const ds = [mk({ nhom: 'sale', ten: 'Xe 1', loai: 'tang', tien: 1000000 }, '08:00'), mk({ nhom: 'sale', ten: 'Xe 1', loai: 'tang', tien: 2000000 }, '09:00'), mk({ nhom: 'sale', ten: 'Xe 1', loai: 'tra', tien: 1300000, nguon: 'tm' }, '10:00')];
  const o = L.tongNo(ds).sale.ds['xe 1'];
  t('trả lắt nhắt: trừ đơn cũ trước', o.ls[0].conLai === 0 && o.ls[1].daTra === 300000 && o.ls[1].conLai === 1700000 && o.con === 1700000);
  const d = L.taoDon({ cart: [{ loai: 'pk', id: 'h1', ten: 'Ốp', gia: 50000, sl: 3 }], tt: 'Công nợ', khach: { sdt: '', ten: 'Xe 2' }, nv: 'u', nguoiLen: 'A', kenh: 'si' }).don;
  t('đơn công nợ giữ tên, không vào tiền mặt/sàn', d.khach.ten === 'Xe 2' && L.soQuy([d], [], 0).tm === 0 && L.soQuy([d], [], 0).phaiSan === 0);
}
{ const dk = Object.assign(L.taoPhieuQuy({ kieu: 'dauky', nguoi: 'A', now: new Date('2026-12-23T08:00:00') }).ops[0].data, { tm: 0, nh: 1000000, von: 0 });
  const dons = [{ ngay: '2026-12-23', gio: '09:00', tt: 'Sàn Shopee', san: 'Shopee', maSan: 'SP1', tong: 300000, lines: [] }, { ngay: '2026-12-23', gio: '10:00', tt: 'Sàn TikTok Shop', san: 'TikTok Shop', tong: 500000, lines: [] }, { ngay: '2026-12-23', gio: '11:00', tt: 'Chuyển khoản', tong: 2000000, lines: [] }];
  const thu = L.taoPhieuQuy({ kieu: 'thu', nguon: 'nh', loai: 'Sàn chuyển tiền', tien: 400000, nguoi: 'A', now: new Date('2026-12-23T12:00:00') }).ops[0].data;
  const q = L.soQuy(dons, [dk, thu], 0);
  t('chờ thu sàn: đơn cũ về trước, còn 400k', q.choSan.con === 400000 && q.choSan.ds[0].con === 0 && q.choSan.ds[1].con === 400000);
  t('ngân hàng: dòng vào ra đủ', q.mv.filter(m => m.nguon === 'nh').reduce((t, m) => t + m.tien, 0) === q.nh && q.nh === 3400000);
}
{ const mk = (o, h) => L.taoNo({ nguoi: 'A', now: new Date('2026-12-23T' + h + ':00'), ...o }).ops[0].data;
  const ds = [mk({ nhom: 'sale', ten: 'Thuần', loai: 'tang', tien: 500000 }, '08:00'), mk({ nhom: 'sale', ten: 'Thuần', loai: 'huy', tien: 500000 }, '09:00')];
  const n = L.tongNo(ds); t('huỷ đơn công nợ: hết nợ, không đụng tiền', n.sale.con === 0 && L.soQuy([], ds, 0).tm === 0);
}
// 23/12 trả hàng, thu máy cũ, trả góp
{ const r = L.taoDon({ cart: [{ loai: 'may', imei: '860000000000011', ten: 'A6c', gia: 5690000, sl: 1 }, { loai: 'pk', id: 'h1', ten: 'Ốp', gia: 100000, sl: 2 }, { loai: 'cu', imei: 'CU123456', ten: 'Máy cũ · iPhone 11', gia: 3000000, sl: 1, giaBanLai: 3800000 }], tt: 'Tiền mặt', nv: 'u', nguoiLen: 'A' });
  t('thu cũ: trừ tiền đơn + vào kho', r.don.tong === 5690000 + 200000 - 3000000 && r.ops.some(o => o.path === 'may/CU123456' && o.data.tt === 'ton' && o.data.giaBan === 3800000) && r.ops.some(o => o.path === 'von/CU123456' && o.data.giaNhap === 3000000));
  const bc = L.baoCao([r.don], { '860000000000011': { giaNhap: 4500000 } }, { h1: { giaNhap: 30000 } });
  t('thu cũ: không làm sai lãi', bc.lai === 1190000 + 140000);
  const tr = L.traHang({ don: r.don, chon: [{ i: 1, sl: 1 }], nguon: 'tm', nguoi: 'A' });
  t('trả 1 ốp: hoàn 100k, cộng kho 1', tr.e.tien === 100000 && tr.ops.some(o => o.op === 'inc' && o.by === 1) && tr.ops.some(o => o.path.startsWith('chi/') && o.data.loai === 'Hoàn tiền khách'));
  const d2 = { ...r.don, tra: [tr.e] };
  t('trả tiếp không vượt số đã mua', L.traHang({ don: d2, chon: [{ i: 1, sl: 5 }], nguon: 'tm', nguoi: 'A' }).e.lines[0].sl === 1);
  t('máy lỗi: không về tồn', L.traHang({ don: r.don, chon: [{ i: 0, sl: 1 }], nguon: 'nh', nguoi: 'A', maylLoi: true }).ops.some(o => o.path === 'may/860000000000011' && o.data.tt === 'loi'));
  const bc2 = L.baoCao([d2], { '860000000000011': { giaNhap: 4500000 } }, { h1: { giaNhap: 30000 } });
  t('trả hàng trừ lãi + doanh thu', bc2.lai === bc.lai - 70000 && bc2.dt === bc.dt - 100000);
  const g = L.taoDon({ cart: [{ loai: 'may', imei: '860000000000029', ten: 'A6c', gia: 5690000, sl: 1 }], tt: 'Trả góp', nv: 'u', nguoiLen: 'A', gop: { cty: 'Home Credit', hd: 'HD1', traTruoc: 1690000 } }).don;
  t('hoàn không vượt tiền khách trả (đơn có thu cũ)', L.traHang({ don: r.don, chon: [{ i: 0, sl: 1 }], nguon: 'tm', nguoi: 'A' }).e.tien === r.don.tong);
  const q = L.soQuy([g], [], 0); t('trả góp: trả trước vào két, còn lại chờ thu', q.tm === 1690000 && q.choGop.con === 4000000 && q.choGop.ds[0].ten === 'Home Credit');
}
// 23/12 khuyến mãi, bảo hành, trả góp khi trả hàng
{ const km = [{ id: 'k1', ten: 'Giảm A6c', loai: 'giam', ap: 'A6c', giam: '500000' }, { id: 'k2', ten: 'Tặng ốp', loai: 'tang', ap: '', qua: 'h1', sl: 1 }, { id: 'k3', ten: 'Hết hạn', loai: 'giam', ap: '', giam: '10%', den: '2020-01-01' }];
  const hang = [{ id: 'h1', ten: 'Ốp', sl: 1, giaBan: 100000 }];
  let c = [{ loai: 'may', imei: '1', ten: 'OPPO A6c', gia: 5690000, giaLe: 5690000, sl: 1 }, { loai: 'may', imei: '2', ten: 'Reno', gia: 9000000, giaLe: 9000000, sl: 1 }];
  c = L.apKm(c, km, 'le', hang, '2026-12-23');
  t('KM giảm đúng máy', c[0].gia === 5190000 && c[0].km === 'Giảm A6c' && c[1].gia === 9000000 && !c[1].km);
  t('KM tặng không vượt tồn', c.filter(l => l.kmQua).reduce((a, l) => a + l.sl, 0) === 1);
  t('KM chạy lại không nhân đôi quà', L.apKm(c, km, 'le', hang, '2026-12-23').filter(l => l.kmQua).length === 1);
  t('KM không áp cho đơn sỉ', L.apKm(c, km, 'si', hang).every(l => !l.km && !l.kmQua));
  t('KM theo %', L.tienGiam('5%', 5690000) === 285000);
  const r = L.taoDon({ cart: c.map(l => l.loai === 'may' ? { ...l, bh: 18 } : l), tt: 'Trả góp', nv: 'u', nguoiLen: 'A', gop: { cty: 'FE Credit', traTruoc: 1000000 } });
  t('đơn lưu bảo hành + KM', r.don.lines[0].bh === 18 && r.don.lines[0].km === 'Giảm A6c' && r.don.lines[0].giaGoc === 5690000);
  const tr = L.traHang({ don: r.don, chon: [{ i: 0, sl: 1 }], nguon: 'gop', nguoi: 'A' });
  t('trả góp: trừ khoản chờ, không chi tiền', tr.e.tien === 5190000 && !tr.ops.some(o => o.path.startsWith('chi/')));
  const q = L.soQuy([{ ...r.don, tra: [tr.e] }], [], 0); t('chờ thu góp giảm đúng', q.choGop.con === r.don.tong - 1000000 - 5190000);
  t('đơn không góp không được chọn trừ góp', L.traHang({ don: { ...r.don, tt: 'Tiền mặt' }, chon: [{ i: 0, sl: 1 }], nguon: 'gop', nguoi: 'A' }).loi.length === 1);
}
console.log(`test-lk-logic: ${ok}/${ok + sai}`); process.exit(sai ? 1 : 0);
