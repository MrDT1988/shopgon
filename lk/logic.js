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
    const i = cart.findIndex(l => l.loai === 'pk' && l.id === h.id && !l.qua);
    const co = i >= 0 ? cart[i].sl : 0, khac = cart.filter(l => l.loai === 'pk' && l.id === h.id && l.qua).reduce((t, l) => t + l.sl, 0);
    if (co + khac + n > ton) return { cart, loi: 'Chỉ còn ' + ton + ' ' + h.ten };
    if (i >= 0) { const c = cart.slice(); c[i] = { ...c[i], sl: co + n }; if (c[i].sl <= 0) c.splice(i, 1); return { cart: c }; }
    if (n <= 0) return { cart };
    return { cart: cart.concat([{ loai: 'pk', id: h.id, ten: h.ten, gia: L.so(h.giaBan), giaLe: L.so(h.giaBan), giaSi: L.so(h.giaSi), giaSan: L.so(h.giaSan), sl: n }]) };
  };
  /* Quà tặng: phụ kiện trong kho, trừ kho nhưng 0đ; giữ giá lẻ để in gạch ngang cho khách thấy giá trị */
  L.themQua = (cart, h, n) => {
    n = n || 1; const ton = L.so(h.sl);
    const i = cart.findIndex(l => l.loai === 'pk' && l.id === h.id && l.qua);
    const co = i >= 0 ? cart[i].sl : 0, khac = cart.filter(l => l.loai === 'pk' && l.id === h.id && !l.qua).reduce((t, l) => t + l.sl, 0);
    if (co + khac + n > ton) return { cart, loi: 'Chỉ còn ' + ton + ' ' + h.ten };
    if (i >= 0) { const c = cart.slice(); c[i] = { ...c[i], sl: co + n }; if (c[i].sl <= 0) c.splice(i, 1); return { cart: c }; }
    if (n <= 0) return { cart };
    return { cart: cart.concat([{ loai: 'pk', id: h.id, ten: h.ten, gia: 0, giaLe: L.so(h.giaBan), qua: true, sl: n }]) };
  };
  /* Khuyến mãi (23/12): ds = [{id, ten, loai 'giam'|'tang', ap (chữ trong tên máy, trống = mọi máy), giam ('500000' | '5%'), qua (id phụ kiện), sl, tu, den, tat}] — chỉ đơn lẻ, chỉ máy */
  L.kmHieuLuc = (ds, ngay) => { ngay = ngay || L.ngay(); return (ds || []).filter(k => !k.tat && (!k.tu || k.tu <= ngay) && (!k.den || k.den >= ngay)); };
  L.kmKhop = (k, ten) => !k.ap || String(k.ap).split(',').map(x => L.chuan(x)).filter(Boolean).some(x => L.chuan(ten).includes(x));
  L.tienGiam = (g, gia) => { g = String(g || '').trim(); return /%$/.test(g) ? Math.round(L.so(gia) * parseFloat(g) / 100 / 1000) * 1000 : L.so(g); };
  L.apKm = (cart, ds, kenh, hang, ngay) => {
    const km = kenh === 'le' ? L.kmHieuLuc(ds, ngay) : [];
    let c = cart.filter(l => !l.kmQua).map(l => { if (l.loai !== 'may') return l; const x = { ...l }; delete x.km; delete x.giaGoc; const g = km.filter(k => k.loai === 'giam' && L.kmKhop(k, l.ten)); if (!g.length || l.giaTay) return x; const goc = L.so(l.giaLe), giam = Math.max(...g.map(k => L.tienGiam(k.giam, goc))); return { ...x, gia: Math.max(0, goc - giam), giaGoc: goc, km: g.map(k => k.ten).join(' + ') }; });
    const can = {};
    c.filter(l => l.loai === 'may').forEach(l => km.filter(k => k.loai === 'tang' && k.qua && L.kmKhop(k, l.ten)).forEach(k => { can[k.qua] = can[k.qua] || { n: 0, ten: k.ten }; can[k.qua].n += L.so(k.sl) || 1; }));
    Object.entries(can).forEach(([id, o]) => { const h = (hang || []).find(x => x.id === id); if (!h) return; const daDung = c.filter(l => l.loai === 'pk' && l.id === id).reduce((t, l) => t + l.sl, 0), n = Math.min(o.n, L.so(h.sl) - daDung); if (n > 0) c.push({ loai: 'pk', id, ten: h.ten, gia: 0, giaLe: L.so(h.giaBan), qua: true, kmQua: true, km: o.ten, sl: n }); });
    return c;
  };
  L.giaTriQua = (cart) => cart.filter(l => l.qua).reduce((t, l) => t + L.so(l.giaLe) * l.sl, 0);
  L.tong = (cart) => cart.reduce((t, l) => t + (l.loai === 'cu' ? -Math.abs(L.so(l.gia)) : L.so(l.gia)) * l.sl, 0);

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
  L.taoDon = ({ cart, tt, khach, nv, nvTen, nguoiLen, now, id, kenh, san, maSan, giam, ghiChu, khachDua, gop }) => {
    if (!cart.length) throw new Error('Đơn trống');
    now = now || new Date(); id = id || ('d' + L.uid());
    const ngay = L.ngay(now);
    const lines = cart.map(l => Object.assign({ loai: l.loai, imei: l.imei || '', id: l.id || '', ten: l.ten, gia: l.qua ? 0 : l.loai === 'cu' ? -Math.abs(L.so(l.gia)) : L.so(l.gia), sl: l.sl }, l.qua ? { qua: true, giaLe: L.so(l.giaLe) } : {}, l.km ? { km: l.km } : {}, l.giaGoc ? { giaGoc: L.so(l.giaGoc) } : {}, l.bh != null && l.loai !== 'pk' ? { bh: L.so(l.bh) } : {}, l.loai === 'cu' ? { tinhTrang: l.tinhTrang || '', giaBanLai: L.so(l.giaBanLai) } : {}));
    const k = khach && L.so(khach.sdt) ? { sdt: String(khach.sdt).replace(/\D/g, ''), ten: (khach.ten || '').trim() } : null, kTen = !k && khach && String(khach.ten || '').trim() ? { sdt: '', ten: String(khach.ten).trim() } : null;
    const don = { nguoiLen: String(nguoiLen || nvTen || ''), id, ngay, gio: L.gio(now), thang: ngay.slice(0, 7), lines, tamTinh: L.tong(cart), giam: Math.min(L.so(giam), L.tong(cart)), tong: L.tong(cart) - Math.min(L.so(giam), L.tong(cart)), ghiChu: String(ghiChu || '').trim(), khachDua: L.so(khachDua), tt: tt || 'Tiền mặt', nv, nvTen: nvTen || '', khach: k, huy: null, kenh: ['si', 'san'].includes(kenh) ? kenh : 'le' };
    if (!don.khach && kTen) don.khach = kTen;
    if (tt === 'Trả góp' && gop) don.gop = { cty: String(gop.cty || ''), hd: String(gop.hd || '').trim(), traTruoc: Math.min(L.so(gop.traTruoc), don.tong) };
    if (don.kenh === 'san') { don.san = san || ''; don.maSan = String(maSan || '').trim(); }
    if (lines.some(l => l.qua)) don.quaTang = L.giaTriQua(lines);
    const ops = [{ op: 'set', path: 'don/' + id, data: don }];
    lines.forEach(l => {
      if (l.loai === 'may') ops.push({ op: 'update', path: 'may/' + l.imei, data: { tt: 'ban', don: id, ngayBan: ngay } });
      else if (l.loai === 'cu') { ops.push({ op: 'set', path: 'may/' + l.imei, data: { imei: l.imei, ten: l.ten, hang: '', giaBan: l.giaBanLai || -l.gia, giaSi: 0, anh: '', tt: 'ton', ngayNhap: ngay, cu: true, tinhTrang: l.tinhTrang, pn: 'thu-' + id } }); ops.push({ op: 'set', path: 'von/' + l.imei, data: { imei: l.imei, giaNhap: -l.gia, ngayNhap: ngay, ncc: 'Thu máy cũ' } }); }
      else ops.push({ op: 'inc', path: 'hang/' + l.id, field: 'sl', by: -l.sl });
    });
    if (k) ops.push({ op: 'merge', path: 'khach/' + k.sdt, data: { sdt: k.sdt, ten: k.ten, lanCuoi: ngay }, inc: { lan: 1, tien: don.tong } });
    return { id, don, ops };
  };

  /* Nhập máy: mỗi IMEI 1 bản ghi may + 1 bản ghi von (giá vốn tách riêng) */
  L.nhapMay = ({ ten, hang, imeis, giaNhap, giaBan, giaSi, anh, ncc, coSan, now, nguoiNhap }) => {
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
    ops.push({ op: 'set', path: 'pn/' + pnId, data: { id: pnId, ngay, gio: L.gio(now), luc: now.toISOString(), nguoiNhap: nguoiNhap || '', loai: 'may', ten, sl: ds.length, giaNhap: L.so(giaNhap), giaBan: L.so(giaBan), imeis: ds } });
    return { loi: [], ops, sl: ds.length };
  };
  /* Nhập phụ kiện: trùng tên (chuẩn hoá) thì cộng số lượng vào món cũ */
  L.nhapPk = ({ ten, sl, giaNhap, giaBan, giaSi, hangCo, now, nguoiNhap }) => {
    now = now || new Date();
    const n = L.so(sl); if (!ten || !(n > 0)) return { loi: ['Thiếu tên hoặc số lượng'], ops: [] };
    const cu = (hangCo || []).find(h => L.chuan(h.ten) === L.chuan(ten));
    const id = cu ? cu.id : 'h' + L.uid(), ngay = L.ngay(now), ops = [];
    if (cu) { ops.push({ op: 'inc', path: 'hang/' + id, field: 'sl', by: n }); if (L.so(giaBan) > 0) ops.push({ op: 'update', path: 'hang/' + id, data: { giaBan: L.so(giaBan) } }); if (L.so(giaSi) > 0) ops.push({ op: 'update', path: 'hang/' + id, data: { giaSi: L.so(giaSi) } }); }
    else ops.push({ op: 'set', path: 'hang/' + id, data: { id, ten: ten.trim(), sl: n, giaBan: L.so(giaBan), giaSi: L.so(giaSi), ma: '' } });
    ops.push({ op: 'set', path: 'vonpk/' + id, data: { id, giaNhap: L.so(giaNhap), ngay }, merge: true });
    const pnId = 'p' + L.uid(); ops.push({ op: 'set', path: 'pn/' + pnId, data: { id: pnId, ngay, gio: L.gio(now), luc: now.toISOString(), nguoiNhap: nguoiNhap || '', loai: 'pk', hid: id, ten: ten.trim(), sl: n, giaNhap: L.so(giaNhap), giaBan: L.so(giaBan) || L.so(cu && cu.giaBan) } });
    return { loi: [], ops, id, gop: !!cu };
  };

  /* Phiếu nhập: phiếu gốc + các lần sửa (doc loai 'sua', goc = id phiếu) — chỉ ghi thêm, không ghi đè phiếu gốc */
  L.gopPn = (ds) => {
    const goc = ds.filter(p => p.loai !== 'sua'), sua = ds.filter(p => p.loai === 'sua').sort((a, b) => String(a.luc).localeCompare(String(b.luc)));
    return goc.map(p => { const ls = sua.filter(x => x.goc === p.id); const v = Object.assign({}, p, ...ls.map(x => x.thay || {})); v.goc0 = p; v.lanSua = ls; return v; });
  };
  L.suaPnMay = ({ pn, ten, giaNhap, giaBan, imeis, nguoiNhap, mayCo, now }) => {
    now = now || new Date(); const loi = [], ops = [], cu = pn.imeis || [], moi = L.tachImei(imeis), gn = L.so(giaNhap), gb = L.so(giaBan);
    if (!String(ten || '').trim()) loi.push('Thiếu tên máy');
    if (!moi.length) loi.push('Phiếu phải còn ít nhất 1 IMEI');
    if (!(gb > 0)) loi.push('Chưa có giá bán');
    const bo = cu.filter(x => !moi.includes(x)), them = moi.filter(x => !cu.includes(x)), may = (i) => (mayCo || {})[i];
    bo.forEach(i => { const m = may(i); if (m && m.tt === 'ban') loi.push('IMEI ' + i + ' đã bán, không bỏ khỏi phiếu được'); });
    them.forEach(i => { if (!L.imeiHopLe(i)) loi.push('IMEI sai: ' + i); else if (may(i) && may(i).tt !== 'xoa') loi.push('IMEI đã có trong kho: ' + i); });
    if (loi.length) return { loi, ops: [] };
    ten = ten.trim();
    bo.forEach(i => { if (may(i) && may(i).tt === 'ton') ops.push({ op: 'update', path: 'may/' + i, data: { tt: 'xoa', xoaLuc: now.toISOString() } }); });
    moi.filter(i => cu.includes(i)).forEach(i => {
      const m = may(i); if (m && m.tt === 'ton' && (m.ten !== ten || L.so(m.giaBan) !== gb)) ops.push({ op: 'update', path: 'may/' + i, data: { ten, giaBan: gb } });
      if (gn !== L.so(pn.giaNhap)) ops.push({ op: 'set', path: 'von/' + i, data: { imei: i, giaNhap: gn }, merge: true });
    });
    them.forEach(i => { const m = may(i) || {}; ops.push({ op: 'set', path: 'may/' + i, data: { imei: i, ten, hang: m.hang || pn.hang || '', giaBan: gb, giaSi: L.so(m.giaSi), anh: m.anh || '', tt: 'ton', ngayNhap: pn.ngay, pn: pn.id } }); ops.push({ op: 'set', path: 'von/' + i, data: { imei: i, giaNhap: gn, ngayNhap: pn.ngay } }); });
    const thay = { ten, giaNhap: gn, giaBan: gb, imeis: moi, sl: moi.length };
    ops.push({ op: 'set', path: 'pn/s' + L.uid(), data: { loai: 'sua', goc: pn.id, ngay: L.ngay(now), gio: L.gio(now), luc: now.toISOString(), nguoiSua: nguoiNhap || '', thay, bo, them } });
    return { loi: [], ops, bo, them };
  };
  L.suaPnPk = ({ pn, sl, giaNhap, giaBan, nguoiNhap, hang, now }) => {
    now = now || new Date(); const n = L.so(sl), d = n - L.so(pn.sl), gn = L.so(giaNhap), gb = L.so(giaBan), ops = [];
    if (!hang) return { loi: ['Không tìm thấy mã phụ kiện của phiếu này'], ops };
    if (!(n > 0)) return { loi: ['Số lượng phải lớn hơn 0'], ops };
    if (L.so(hang.sl) + d < 0) return { loi: ['Kho chỉ còn ' + L.so(hang.sl) + ' cái, không giảm ' + (-d) + ' được (đã bán bớt)'], ops };
    if (d) ops.push({ op: 'inc', path: 'hang/' + hang.id, field: 'sl', by: d });
    if (gb > 0 && gb !== L.so(hang.giaBan)) ops.push({ op: 'update', path: 'hang/' + hang.id, data: { giaBan: gb } });
    if (gn !== L.so(pn.giaNhap)) ops.push({ op: 'set', path: 'vonpk/' + hang.id, data: { id: hang.id, giaNhap: gn }, merge: true });
    ops.push({ op: 'set', path: 'pn/s' + L.uid(), data: { loai: 'sua', goc: pn.id, ngay: L.ngay(now), gio: L.gio(now), luc: now.toISOString(), nguoiSua: nguoiNhap || '', thay: { sl: n, giaNhap: gn, giaBan: gb, hid: hang.id }, lech: d } });
    return { loi: [], ops, lech: d };
  };

  /* Nguồn tiền (23/12): đầu kỳ + đơn bán tự cộng + phiếu thu/chi/chuyển (bộ chi/, chỉ ghi thêm) */
  L.LOAI_QUY = {
    thu: ['Sàn chuyển tiền', 'Trả góp giải ngân', 'Sale trả nợ phụ kiện', 'Góp thêm vốn', 'Thu khác'],
    chi: ['Nhập hàng', 'Chi phí shop', 'Lương', 'Quảng cáo', 'Rút vốn', 'Chi khác'],
    chuyen: ['Nộp tiền mặt vào ngân hàng', 'Rút ngân hàng ra tiền mặt'],
  };
  L.taoPhieuQuy = ({ kieu, nguon, loai, tien, ghi, nguoi, now }) => {
    now = now || new Date(); const n = L.so(tien), loi = [];
    if (!['thu', 'chi', 'chuyen', 'dauky'].includes(kieu)) loi.push('Chọn Thu, Chi hoặc Chuyển');
    if (kieu !== 'dauky' && !(n > 0)) loi.push('Nhập số tiền');
    if ((kieu === 'thu' || kieu === 'chi') && !['tm', 'nh'].includes(nguon)) loi.push('Chọn tiền mặt hay ngân hàng');
    if (kieu !== 'dauky' && !loai) loi.push('Chọn loại');
    if (!nguoi) loi.push('Chọn người ghi');
    if (loi.length) return { loi, ops: [] };
    const id = 'q' + L.uid();
    if (kieu === 'chuyen') nguon = loai === 'Rút ngân hàng ra tiền mặt' ? 'nh' : 'tm';
    return { loi: [], id, ops: [{ op: 'set', path: 'chi/' + id, data: { id, kieu, nguon: nguon || '', loai: loai || '', tien: n, ghi: String(ghi || '').trim(), nguoi, ngay: L.ngay(now), gio: L.gio(now), luc: now.toISOString() } }] };
  };
  /* Công nợ (23/12): ncc = mình nợ người ta · daily, sale = người ta nợ mình. Lưu chung bộ chi/ (kieu 'no'), chỉ ghi thêm */
  L.NHOM_NO = { ncc: 'Nhà cung cấp', daily: 'Đại lý', sale: 'Sale' };
  L.taoNo = ({ nhom, ten, loai, tien, nguon, ghi, nguoi, now, ngay, lk }) => {
    now = now || new Date(); if (ngay && /^\d{4}-\d{2}-\d{2}$/.test(ngay) && ngay !== L.ngay(now)) now = new Date(ngay + 'T' + L.gio(now) + ':00'); const n = L.so(tien), loi = []; ten = String(ten || '').trim();
    if (!L.NHOM_NO[nhom]) loi.push('Chọn nhóm công nợ');
    if (!ten) loi.push('Nhập tên');
    if (!['tang', 'tra', 'huy'].includes(loai)) loi.push('Chọn ghi nợ hay trả tiền');
    if (!(n > 0)) loi.push('Nhập số tiền');
    if (loai === 'tra' && !['tm', 'nh'].includes(nguon)) loi.push('Chọn tiền mặt hay ngân hàng');
    if (!nguoi) loi.push('Chọn người ghi');
    if (loi.length) return { loi, ops: [] };
    const id = 'n' + L.uid();
    return { loi: [], id, ops: [{ op: 'set', path: 'chi/' + id, data: Object.assign({ id, kieu: 'no', nhom, ten, loai, tien: n, nguon: loai === 'tra' ? nguon : '', ghi: String(ghi || '').trim(), nguoi, ngay: L.ngay(now), gio: L.gio(now), luc: now.toISOString() }, lk && lk.id ? { lk: lk.loai, lkId: lk.id, lkTen: String(lk.ten || '') } : {}) }] };
  };
  L.tongNo = (chis) => {
    const r = {}; Object.keys(L.NHOM_NO).forEach(k => r[k] = { con: 0, ds: {} });
    (chis || []).filter(c => c.kieu === 'no' && r[c.nhom]).forEach(c => {
      const g = r[c.nhom], key = L.chuan(c.ten), o = g.ds[key] = g.ds[key] || { ten: c.ten, tang: 0, tra: 0, con: 0, ls: [], cuoi: '' };
      const n = L.so(c.tien); if (c.loai === 'tra') o.tra += n; else if (c.loai === 'huy') o.tang -= n; else o.tang += n;
      o.con = o.tang - o.tra; o.ls.push(c); if (String(c.luc) > o.cuoi) o.cuoi = String(c.luc);
    });
    Object.values(r).forEach(g => { g.con = Object.values(g.ds).reduce((t, o) => t + Math.max(0, o.con), 0);
      Object.values(g.ds).forEach(o => { let tra = o.tra; o.ls.filter(c => c.loai === 'tang').sort((a, b) => String(a.luc).localeCompare(String(b.luc))).forEach(c => { const n = L.so(c.tien), tr = Math.min(n, tra); tra -= tr; c.daTra = tr; c.conLai = n - tr; }); });
    });
    return r;
  };
  L.soQuy = (dons, chis, tonVon) => {
    const dk = (chis || []).filter(c => c.kieu === 'dauky').sort((a, b) => String(b.luc).localeCompare(String(a.luc)))[0] || null;
    const tu = dk ? dk.ngay : '0000-00-00', moc = dk ? dk.ngay + ' ' + dk.gio : '', luc0 = dk ? String(dk.luc) : '';
    const r = { dk, tu, tm: dk ? L.so(dk.tm) : 0, nh: dk ? L.so(dk.nh) : 0, phaiSan: 0, phaiGop: 0, vonGop: dk ? L.so(dk.von) : 0, banTm: 0, banNh: 0, banSan: 0, banGop: 0, thu: 0, chi: 0, ds: [], mv: [], choSan: { ds: [], ve: 0 }, choGop: { ds: [], ve: 0 } };
    /* mv: từng lần tiền vào/ra của tiền mặt (tm) và ngân hàng (nh), để xem chi tiết theo ngày */
    const mv = (nguon, ngay, gio, k, tien, nd) => { if (tien) r.mv.push({ nguon, ngay, gio: gio || '', k, tien, nd }); };
    if (dk) { mv('tm', dk.ngay, dk.gio, dk.ngay + ' ' + dk.gio, L.so(dk.tm), 'Số dư đầu kỳ'); mv('nh', dk.ngay, dk.gio, dk.ngay + ' ' + dk.gio, L.so(dk.nh), 'Số dư đầu kỳ'); }
    (dons || []).filter(d => !d.huy && (d.ngay + ' ' + (d.gio || '00:00')) >= moc).forEach(d => {
      const t = L.so(d.tong), tt = String(d.tt || '');
      const nd = 'Đơn ' + ((d.khach || {}).ten ? d.khach.ten + ' · ' : '') + (d.lines || []).map(l => l.ten + (l.sl > 1 ? ' ×' + l.sl : '')).join(', ').slice(0, 60), k0 = d.ngay + ' ' + (d.gio || '00:00');
      if (tt === 'Tiền mặt') { r.tm += t; r.banTm += t; mv('tm', d.ngay, d.gio, k0, t, nd); } else if (tt === 'Chuyển khoản') { r.nh += t; r.banNh += t; mv('nh', d.ngay, d.gio, k0, t, nd); }
      else if (tt === 'Trả góp') { const tr = L.so((d.gop || {}).traTruoc), con = Math.max(0, t - tr - (d.tra || []).filter(x => x.nguon === 'gop').reduce((s2, x) => s2 + L.so(x.tien), 0)); if (tr) { r.tm += tr; r.banTm += tr; mv('tm', d.ngay, d.gio, k0, tr, 'Trả trước góp · ' + nd); } r.phaiGop += con; r.banGop += con; r.choGop.ds.push({ ngay: d.ngay, gio: d.gio, ten: (d.gop || {}).cty || 'Trả góp', ma: (d.gop || {}).hd || '', tien: con, nd, k: k0 }); } else if (tt === 'Công nợ') { r.banNo = (r.banNo || 0) + t; } else { r.phaiSan += t; r.banSan += t; r.choSan.ds.push({ ngay: d.ngay, gio: d.gio, ten: d.san || tt.replace(/^Sàn /, ''), ma: d.maSan || '', tien: t, nd, k: k0 }); }
    });
    (chis || []).filter(c => c.kieu !== 'dauky' && String(c.luc) >= luc0).forEach(c => {
      const n = L.so(c.tien), k = c.nguon === 'nh' ? 'nh' : 'tm', kk = c.ngay + ' ' + c.gio, gc = c.ghi ? ' · ' + c.ghi : '';
      if (c.kieu === 'no') { if (c.loai === 'tra') { const nd = (c.nhom === 'ncc' ? 'Trả nợ ' : 'Thu nợ ') + c.ten + gc; if (c.nhom === 'ncc') { r[k] -= n; r.chi += n; mv(k, c.ngay, c.gio, kk, -n, nd); } else { r[k] += n; r.thu += n; mv(k, c.ngay, c.gio, kk, n, nd); } r.ds.push(c); } return; }
      if (c.kieu === 'thu') { r[k] += n; r.thu += n; mv(k, c.ngay, c.gio, kk, n, c.loai + gc); if (c.loai === 'Sàn chuyển tiền') { r.phaiSan -= n; r.choSan.ve += n; } if (c.loai === 'Trả góp giải ngân') { r.phaiGop -= n; r.choGop.ve += n; } if (c.loai === 'Góp thêm vốn') r.vonGop += n; }
      else if (c.kieu === 'chi') { r[k] -= n; r.chi += n; mv(k, c.ngay, c.gio, kk, -n, c.loai + gc); if (c.loai === 'Rút vốn') r.vonGop -= n; }
      else if (c.kieu === 'chuyen') { if (c.nguon === 'nh') { r.nh -= n; r.tm += n; mv('nh', c.ngay, c.gio, kk, -n, 'Rút ra tiền mặt' + gc); mv('tm', c.ngay, c.gio, kk, n, 'Rút từ ngân hàng' + gc); } else { r.tm -= n; r.nh += n; mv('tm', c.ngay, c.gio, kk, -n, 'Nộp vào ngân hàng' + gc); mv('nh', c.ngay, c.gio, kk, n, 'Nộp tiền mặt' + gc); } }
      r.ds.push(c);
    });
    r.phaiSan = Math.max(0, r.phaiSan); r.phaiGop = Math.max(0, r.phaiGop);
    [r.choSan, r.choGop].forEach(g => { let ve = g.ve; g.ds.sort((a, b) => a.k.localeCompare(b.k)).forEach(x => { const v = Math.min(x.tien, ve); ve -= v; x.daVe = v; x.con = x.tien - v; }); g.con = g.ds.reduce((t, x) => t + x.con, 0); });
    r.mv.sort((a, b) => a.k.localeCompare(b.k));
    const no = L.tongNo(chis); r.phaiThuNo = no.daily.con + no.sale.con; r.phaiTraNcc = no.ncc.con;
    r.hang = L.so(tonVon); r.taiSan = r.tm + r.nh + r.phaiSan + r.phaiGop + r.hang + r.phaiThuNo - r.phaiTraNcc; r.laiLo = r.taiSan - r.vonGop;
    return r;
  };

  /* Trả hàng (23/12): chọn dòng (máy theo IMEI, phụ kiện theo số lượng), hoàn tiền tiền mặt/ngân hàng; máy lỗi → tt 'loi' (không bán lại) */
  L.daTra = (d) => { const m = {}; (d.tra || []).forEach(t => (t.lines || []).forEach(l => { const k = l.imei || l.id; m[k] = (m[k] || 0) + l.sl; })); return m; };
  L.traHang = ({ don, chon, nguon, lydo, nguoi, maylLoi, tien, now }) => {
    now = now || new Date(); const loi = [], da = L.daTra(don), lines = [];
    (chon || []).forEach(c => { const l = don.lines[c.i]; if (!l || l.loai === 'cu') return; const k = l.imei || l.id, con = l.sl - (da[k] || 0), n = Math.min(L.so(c.sl) || 0, con); if (n > 0) lines.push({ loai: l.loai, imei: l.imei || '', id: l.id || '', ten: l.ten, gia: L.so(l.gia), sl: n, qua: !!l.qua }); });
    if (!lines.length) loi.push('Chọn món khách trả');
    if (!['tm', 'nh', 'gop'].includes(nguon) || (nguon === 'gop' && don.tt !== 'Trả góp')) loi.push('Chọn hoàn tiền mặt hay chuyển khoản');
    if (!nguoi) loi.push('Chọn người làm');
    const goc = lines.reduce((t, l) => t + l.gia * l.sl, 0), daHoan = (don.tra || []).reduce((t, x) => t + L.so(x.tien), 0), conGop = L.so(don.tong) - L.so((don.gop || {}).traTruoc) - (don.tra || []).filter(x => x.nguon === 'gop').reduce((t, x) => t + L.so(x.tien), 0);
    let hoan = tien === undefined || tien === '' ? Math.max(0, Math.min(goc, L.so(don.tong) - daHoan)) : L.so(tien);
    if (nguon === 'gop') hoan = Math.min(hoan, Math.max(0, conGop));
    if (hoan < 0) loi.push('Số tiền hoàn sai');
    if (loi.length) return { loi, ops: [] };
    const e = { luc: now.toISOString(), ngay: L.ngay(now), gio: L.gio(now), lines, tien: hoan, nguon, lydo: String(lydo || '').trim(), nguoi, mayLoi: !!maylLoi };
    const ops = [{ op: 'update', path: 'don/' + don.id, data: { tra: (don.tra || []).concat(e) } }];
    lines.forEach(l => { if (l.loai === 'may') ops.push({ op: 'update', path: 'may/' + l.imei, data: maylLoi ? { tt: 'loi', loiLuc: e.luc } : { tt: 'ton', don: '', ngayBan: '' } }); else ops.push({ op: 'inc', path: 'hang/' + l.id, field: 'sl', by: l.sl }); });
    if (hoan > 0 && nguon !== 'gop') { const id = 'q' + L.uid(); ops.push({ op: 'set', path: 'chi/' + id, data: { id, kieu: 'chi', nguon, loai: 'Hoàn tiền khách', tien: hoan, ghi: 'Trả hàng đơn ' + don.ngay + ' ' + don.gio + (e.lydo ? ' · ' + e.lydo : ''), nguoi, ngay: e.ngay, gio: e.gio, luc: e.luc } }); }
    return { loi: [], ops, e };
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
        if (l.loai === 'cu') return;
        if (l.loai === 'may') { may++; (imeiDon[l.imei] = imeiDon[l.imei] || []).push(d.id); if (coVon) lai += l.gia - (l.von != null ? L.so(l.von) : L.so((von[l.imei] || {}).giaNhap)); }
        else { pk += l.sl; if (coVon) lai += (l.gia - (l.von != null ? L.so(l.von) : L.so((vonpk[l.id] || {}).giaNhap))) * l.sl; }
      });
    });
    ok.forEach(d => (d.tra || []).forEach(t => { dt -= L.so(t.tien); (t.lines || []).forEach(l => { if (coVon) lai -= (L.so(l.gia) - (l.loai === 'may' ? L.so((von[l.imei] || {}).giaNhap) : L.so((vonpk[l.id] || {}).giaNhap))) * l.sl; }); }));
    const trung = Object.entries(imeiDon).filter(([, ds]) => ds.length > 1).map(([imei, ds]) => ({ imei, don: ds }));
    return { dt, may, pk, don: ok.length, lai: coVon ? lai : null, trung };
  };

  if (typeof module !== 'undefined') module.exports = L; else g.LKL = L;
})(this);
