/* LK Mobile — logic thuần (không đụng Firebase) để test được bằng Node. 19/12/2026 */
(function (g) {
  const L = {};
  L.so = (v) => { const n = Math.round(Number(String(v ?? '').replace(/[^\d-]/g, ''))); return Number.isFinite(n) ? n : 0; };
  L.tien = (n) => (Math.round(n) || 0).toLocaleString('vi-VN').replace(/,/g, '.') + 'đ';
  L.ngay = (d) => { d = d || new Date(); const z = (x) => String(x).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  L.gio = (d) => { d = d || new Date(); const z = (x) => String(x).padStart(2, '0'); return z(d.getHours()) + ':' + z(d.getMinutes()); };
  L.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  L.chuan = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
  L.imeiHopLe = (s) => /^[0-9A-Z]{8,20}$/i.test(String(s || '').trim());
  L.tachImei = (txt) => [...new Set(String(txt || '').split(/[\s,;]+/).map(x => x.trim()).filter(Boolean))];

  /* Giỏ hàng: máy theo IMEI (sl luôn 1), phụ kiện theo id có số lượng, không vượt tồn */
  L.themMay = (cart, m) => {
    if (!m || m.tt !== 'ton') return { cart, loi: 'Máy không còn trong kho' };
    if (cart.some(l => l.loai === 'may' && l.imei === m.imei)) return { cart, loi: 'Máy này đã có trong đơn' };
    return { cart: cart.concat([{ loai: 'may', imei: m.imei, ten: m.ten, gia: L.so(m.giaBan), giaLe: L.so(m.giaBan), giaSi: L.so(m.giaSi), giaSan: L.so(m.giaSan), sl: 1 }]) };
  };
  L.themPk = (cart, h, n) => {
    n = n || 1; const ton = L.so(h.sl);
    const i = cart.findIndex(l => l.loai === 'pk' && l.id === h.id);
    const co = i >= 0 ? cart[i].sl : 0;
    if (co + n > ton) return { cart, loi: 'Chỉ còn ' + ton + ' ' + h.ten };
    if (i >= 0) { const c = cart.slice(); c[i] = { ...c[i], sl: co + n }; if (c[i].sl <= 0) c.splice(i, 1); return { cart: c }; }
    if (n <= 0) return { cart };
    return { cart: cart.concat([{ loai: 'pk', id: h.id, ten: h.ten, gia: L.so(h.giaBan), giaLe: L.so(h.giaBan), giaSi: L.so(h.giaSi), giaSan: L.so(h.giaSan), sl: n }]) };
  };
  L.tong = (cart) => cart.reduce((t, l) => t + L.so(l.gia) * l.sl, 0);

  /* Quét / gõ: khớp đúng IMEI tồn → máy; không thì lọc theo tên (máy gom theo model) */
  L.timNhanh = (q, may, hang) => {
    const s = String(q || '').trim();
    if (!s) return { imei: null, may: [], pk: [] };
    const m = may.find(x => x.tt === 'ton' && x.imei === s);
    if (m) return { imei: m, may: [], pk: [] };
    const k = L.chuan(s);
    const mm = may.filter(x => x.tt === 'ton' && (L.chuan(x.ten).includes(k) || (s.length >= 4 && x.imei.endsWith(s))));
    const pk = hang.filter(x => L.chuan(x.ten).includes(k) || (x.ma && x.ma === s));
    return { imei: null, may: mm, pk };
  };
  /* Gom máy tồn theo model để hiển thị */
  L.gomModel = (may) => {
    const g = {};
    may.filter(m => m.tt === 'ton').forEach(m => { (g[m.ten] = g[m.ten] || { ten: m.ten, gia: L.so(m.giaBan), anh: m.anh || '', ds: [] }).ds.push(m); });
    return Object.values(g).sort((a, b) => a.ten.localeCompare(b.ten));
  };

  /* Đơn: trả về danh sách thao tác ghi (để app chuyển sang writeBatch, test kiểm được) */
  L.taoDon = ({ cart, tt, khach, nv, nvTen, nguoiLen, now, id, kenh, san, maSan, giam, ghiChu, khachDua }) => {
    if (!cart.length) throw new Error('Đơn trống');
    now = now || new Date(); id = id || ('d' + L.uid());
    const ngay = L.ngay(now);
    const lines = cart.map(l => ({ loai: l.loai, imei: l.imei || '', id: l.id || '', ten: l.ten, gia: L.so(l.gia), sl: l.sl }));
    const k = khach && L.so(khach.sdt) ? { sdt: String(khach.sdt).replace(/\D/g, ''), ten: (khach.ten || '').trim() } : null;
    const don = { nguoiLen: String(nguoiLen || nvTen || ''), id, ngay, gio: L.gio(now), thang: ngay.slice(0, 7), lines, tamTinh: L.tong(cart), giam: Math.min(L.so(giam), L.tong(cart)), tong: L.tong(cart) - Math.min(L.so(giam), L.tong(cart)), ghiChu: String(ghiChu || '').trim(), khachDua: L.so(khachDua), tt: tt || 'Tiền mặt', nv, nvTen: nvTen || '', khach: k, huy: null, kenh: ['si', 'san'].includes(kenh) ? kenh : 'le' };
    if (don.kenh === 'san') { don.san = san || ''; don.maSan = String(maSan || '').trim(); }
    const ops = [{ op: 'set', path: 'don/' + id, data: don }];
    lines.forEach(l => {
      if (l.loai === 'may') ops.push({ op: 'update', path: 'may/' + l.imei, data: { tt: 'ban', don: id, ngayBan: ngay } });
      else ops.push({ op: 'inc', path: 'hang/' + l.id, field: 'sl', by: -l.sl });
    });
    if (k) ops.push({ op: 'merge', path: 'khach/' + k.sdt, data: { sdt: k.sdt, ten: k.ten, lanCuoi: ngay }, inc: { lan: 1, tien: don.tong } });
    return { id, don, ops };
  };

  /* Nhập máy: mỗi IMEI 1 bản ghi may + 1 bản ghi von (giá vốn tách riêng) */
  L.nhapMay = ({ ten, hang, imeis, giaNhap, giaBan, giaSi, anh, ncc, coSan, now }) => {
    now = now || new Date();
    const ds = L.tachImei(imeis);
    const loi = [];
    if (!ten) loi.push('Chưa chọn máy');
    if (!ds.length) loi.push('Chưa có IMEI');
    ds.forEach(x => { if (!L.imeiHopLe(x)) loi.push('IMEI sai: ' + x); if (coSan && coSan.has(x)) loi.push('IMEI đã có trong kho: ' + x); });
    if (!(L.so(giaBan) > 0)) loi.push('Chưa có giá bán');
    if (loi.length) return { loi, ops: [] };
    const ngay = L.ngay(now), pnId = 'p' + L.uid();
    const ops = [];
    ds.forEach(imei => {
      ops.push({ op: 'set', path: 'may/' + imei, data: { imei, ten, hang: hang || '', giaBan: L.so(giaBan), giaSi: L.so(giaSi), anh: anh || '', tt: 'ton', ngayNhap: ngay, pn: pnId } });
      ops.push({ op: 'set', path: 'von/' + imei, data: { imei, giaNhap: L.so(giaNhap), ngayNhap: ngay, ncc: ncc || '' } });
    });
    ops.push({ op: 'set', path: 'pn/' + pnId, data: { id: pnId, ngay, loai: 'may', ten, sl: ds.length, giaNhap: L.so(giaNhap), imeis: ds } });
    return { loi: [], ops, sl: ds.length };
  };
  /* Nhập phụ kiện: trùng tên (chuẩn hoá) thì cộng số lượng vào món cũ */
  L.nhapPk = ({ ten, sl, giaNhap, giaBan, giaSi, hangCo, now }) => {
    now = now || new Date();
    const n = L.so(sl); if (!ten || !(n > 0)) return { loi: ['Thiếu tên hoặc số lượng'], ops: [] };
    const cu = (hangCo || []).find(h => L.chuan(h.ten) === L.chuan(ten));
    const id = cu ? cu.id : 'h' + L.uid(), ngay = L.ngay(now), ops = [];
    if (cu) { ops.push({ op: 'inc', path: 'hang/' + id, field: 'sl', by: n }); if (L.so(giaBan) > 0) ops.push({ op: 'update', path: 'hang/' + id, data: { giaBan: L.so(giaBan) } }); if (L.so(giaSi) > 0) ops.push({ op: 'update', path: 'hang/' + id, data: { giaSi: L.so(giaSi) } }); }
    else ops.push({ op: 'set', path: 'hang/' + id, data: { id, ten: ten.trim(), sl: n, giaBan: L.so(giaBan), giaSi: L.so(giaSi), ma: '' } });
    ops.push({ op: 'set', path: 'vonpk/' + id, data: { id, giaNhap: L.so(giaNhap), ngay }, merge: true });
    ops.push({ op: 'set', path: 'pn/p' + L.uid(), data: { ngay, loai: 'pk', ten: ten.trim(), sl: n, giaNhap: L.so(giaNhap) } });
    return { loi: [], ops, id, gop: !!cu };
  };

  /* Báo cáo ngày: doanh thu, số máy, lãi (chỉ khi có giá vốn) + cảnh báo IMEI bán 2 lần */
  L.giamTien = (txt, tamTinh) => { const t = String(txt || '').trim(); if (!t) return 0; const n = parseFloat(t.replace(/[^0-9.,]/g, '').replace(/\./g, '').replace(',', '.')) || 0; return Math.min(Math.round(t.includes('%') ? tamTinh * Math.min(n, 100) / 100 : n), tamTinh); };
  L.baoCao = (dons, von, vonpk) => {
    const ok = dons.filter(d => !d.huy);
    let dt = 0, may = 0, pk = 0, lai = 0, coVon = !!(von && vonpk);
    const imeiDon = {};
    ok.forEach(d => {
      dt += d.tong; if (coVon) lai -= L.so(d.giam);
      d.lines.forEach(l => {
        if (l.loai === 'may') { may++; (imeiDon[l.imei] = imeiDon[l.imei] || []).push(d.id); if (coVon) lai += l.gia - (l.von != null ? L.so(l.von) : L.so((von[l.imei] || {}).giaNhap)); }
        else { pk += l.sl; if (coVon) lai += (l.gia - (l.von != null ? L.so(l.von) : L.so((vonpk[l.id] || {}).giaNhap))) * l.sl; }
      });
    });
    const trung = Object.entries(imeiDon).filter(([, ds]) => ds.length > 1).map(([imei, ds]) => ({ imei, don: ds }));
    return { dt, may, pk, don: ok.length, lai: coVon ? lai : null, trung };
  };

  if (typeof module !== 'undefined') module.exports = L; else g.LKL = L;
})(this);
