# Test giao diện LK bằng Firebase giả lập. Chạy: (cd gốc repo) python3 -m http.server 8765 & ; python3 _tam/test-lk-ui.py
import asyncio, json
from playwright.async_api import async_playwright
U = 'http://localhost:8765/lk/'
MOCK = open('_tam/lk-mock-fb.js', encoding='utf8').read()
ok = 0; sai = 0
def t(ten, dk):
    global ok, sai
    if dk: ok += 1
    else: sai += 1; print('❌', ten)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        await ctx.route('**/lk/fb-lk.js*', lambda r: r.fulfill(body=MOCK, content_type='application/javascript'))
        errs = []
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(U); await pg.wait_for_timeout(300)
        # đăng nhập sai
        await pg.fill('input[name=e]', 'chu@lk.test'); await pg.fill('input[name=p]', 'sai'); await pg.click('#fLogin button')
        await pg.wait_for_timeout(200); t('báo sai mật khẩu', 'Sai email' in await pg.inner_text('#lgErr'))
        await pg.fill('input[name=p]', '123456'); await pg.click('#fLogin button'); await pg.wait_for_timeout(300)
        t('hồ sơ chủ lần đầu', 'Tạo hồ sơ chủ' in await pg.content())
        await pg.click('[data-a=taochu]'); await pg.wait_for_timeout(600)
        t('vào màn bán', await pg.locator('#q').count() == 1)
        # nhập máy
        await pg.click('[data-a=view][data-k=kho]'); await pg.wait_for_timeout(500)
        await pg.click('[data-a=fMay]'); await pg.wait_for_timeout(500)
        await pg.fill('#fTim', 'a6c 4+64'); await pg.wait_for_timeout(200)
        t('gợi ý danh mục Shop Gọn', await pg.locator('[data-a=chonCat]').count() >= 1)
        await pg.click('[data-a=chonCat] >> nth=0'); await pg.wait_for_timeout(100)
        await pg.fill('input[name=gn]', '4552000'); await pg.fill('input[name=gb]', '5690000')
        await pg.fill('textarea[name=imeis]', '860000000000011\n860000000000029')
        await pg.click('#fMay button.p'); await pg.wait_for_timeout(200)
        t('chưa chọn người nhập thì chặn', 'người nhập' in await pg.inner_text('#fLoi'))
        await pg.click('#fMay label.rd >> nth=0'); await pg.click('#fMay button.p'); await pg.wait_for_timeout(400)
        t('kho có 2 máy', 'Điện thoại tồn: 2 máy' in await pg.content())
        # nhập trùng IMEI bị chặn
        await pg.click('[data-a=fMay]'); await pg.fill('#fTim', 'Máy lạ'); await pg.fill('input[name=gb]', '1000000'); await pg.fill('textarea[name=imeis]', '860000000000011'); await pg.click('#fMay button.p'); await pg.wait_for_timeout(200)
        t('chặn IMEI trùng', 'đã có trong kho' in await pg.inner_text('#fLoi'))
        await pg.click('[data-a=dongForm]')
        # nhập phụ kiện
        await pg.click('[data-a=fPk]'); await pg.fill('input[name=ten]', 'Cường lực A6'); await pg.fill('input[name=sl]', '3'); await pg.fill('#fPk input[name=gn]', '20000'); await pg.fill('#fPk input[name=gb]', '90000'); await pg.click('#fPk button.p'); await pg.wait_for_timeout(300)
        t('có phụ kiện', 'Cường lực A6' in await pg.content())
        # phiếu nhập: xem + sửa
        await pg.click('[data-a=khoTab][data-k=pn]'); await pg.wait_for_timeout(600)
        txt = await pg.inner_text('.wrap')
        t('tab phiếu nhập có 2 phiếu + người nhập', '2 phiếu' in txt and 'Hân admin' in txt)
        await pg.click('tr:has-text("Cường lực A6") [data-a=suaPn]'); await pg.wait_for_timeout(200)
        await pg.fill('#fSuaPn input[name=sl]', '4')
        await pg.click('#fSuaPn label.rd >> nth=1'); await pg.click('#fSuaPn button.p'); await pg.wait_for_timeout(500)
        t('sửa phiếu ghi lần sửa', 'Đã sửa 1 lần' in await pg.inner_text('.wrap'))
        t('kho PK trừ theo phần chênh', json.loads(await pg.evaluate("localStorage.getItem('mockdb')")).get('hang/' + [k for k in json.loads(await pg.evaluate("localStorage.getItem('mockdb')")) if k.startswith('hang/')][0][5:], {}).get('sl') == 4)
        await pg.click('tr:has-text("Cường lực A6") [data-a=suaPn]'); await pg.wait_for_timeout(200)
        await pg.fill('#fSuaPn input[name=sl]', '3'); await pg.click('#fSuaPn button.p'); await pg.wait_for_timeout(400)
        t('sửa lần 2 trả về 3', 'Đã sửa 2 lần' in await pg.inner_text('.wrap'))
        await pg.click('[data-a=khoTab][data-k=""]'); await pg.wait_for_timeout(300)
        # nguồn tiền: đầu kỳ + phiếu chi
        await pg.click('[data-a=view][data-k=quy] >> nth=0'); await pg.wait_for_timeout(600)
        await pg.click('[data-a=fDauKy]'); await pg.fill('#fDauKy input[name=tm]', '5000000'); await pg.fill('#fDauKy input[name=nh]', '20000000'); await pg.fill('#fDauKy input[name=von]', '100000000'); await pg.click('#fDauKy label.rd >> nth=0'); await pg.click('#fDauKy button.p'); await pg.wait_for_timeout(500)
        await pg.click('[data-a=fQuy][data-k=chi]'); await pg.fill('#fQuy input[name=tien]', '200000'); await pg.click('#fQuy label.rd >> nth=-1'); await pg.click('#fQuy button.p'); await pg.wait_for_timeout(500)
        tq = await pg.inner_text('.wrap')
        t('quỹ: tiền mặt trừ phiếu chi', '4.800.000đ' in tq and '20.000.000đ' in tq)
        await pg.click('[data-a=view][data-k=no] >> nth=0'); await pg.wait_for_timeout(400)
        await pg.click('[data-a=noNhom][data-k=ncc]'); await pg.click('[data-a=fNo][data-k="ncc|tang|"]'); await pg.wait_for_timeout(500); await pg.fill('#fNo input[name=ten]', 'Kho Viettel'); t('nợ NCC: có danh sách phiếu nhập để gắn', await pg.locator('#noLk option').count() >= 2); await pg.select_option('#noLk', index=1); t('chọn phiếu tự điền tiền', await pg.input_value('#noTien') != ''); await pg.fill('#fNo input[name=tien]', '5000000'); await pg.click('#fNo label.rd >> nth=0'); await pg.click('#fNo button.p'); await pg.wait_for_timeout(400)
        await pg.click('[data-a=fNo][data-k="ncc|tra|Kho Viettel"]'); await pg.fill('#fNo input[name=tien]', '2000000'); await pg.click('#fNo label.rd >> nth=-1'); await pg.click('#fNo button.p'); await pg.wait_for_timeout(400)
        tn = await pg.inner_text('.wrap')
        t('nợ NCC còn 3tr', '3.000.000đ' in tn and 'Kho Viettel' in tn)
        await pg.click('[data-a=view][data-k=quy] >> nth=0'); await pg.wait_for_timeout(400)
        t('trả NCC trừ tiền mặt', '2.800.000đ' in await pg.inner_text('.wrap'))
        await pg.click('[data-a=view][data-k=page] >> nth=0'); await pg.wait_for_timeout(300)
        await pg.click('[data-a=baiKieu][data-k=ton]'); await pg.wait_for_timeout(200)
        t('page: soạn bài từ kho', 'BẢNG GIÁ MÁY' in await pg.input_value('#baiTxt'))
        # bán: quét IMEI + Enter
        await pg.click('[data-a=view][data-k=ban]'); await pg.wait_for_timeout(200)
        await pg.fill('#q', '860000000000011'); await pg.press('#q', 'Enter'); await pg.wait_for_timeout(200)
        t('quét IMEI vào đơn', 'IMEI 860000000000011' in await pg.content())
        await pg.click('[data-a=loc][data-k=pk]'); await pg.click('[data-a=moPk1] >> nth=0'); await pg.wait_for_timeout(100); t('sheet phu kien mo', await pg.locator('.sheet').count() == 1); await pg.click('[data-a=spThem]'); await pg.wait_for_timeout(100); t('sheet dong sau them', await pg.locator('.sheet').count() == 0)
        await pg.fill('#kSdt', '0901234567'); await pg.fill('#kTen', 'Anh Bảy')
        await pg.click('[data-a=checkout]'); await pg.wait_for_timeout(200)
        t('chua chon nguoi len don thi chan', await pg.locator('.bill').count() == 0)
        await pg.click('[data-a=nguoiLen][data-k="Tâm admin"]'); await pg.click('[data-a=checkout]'); await pg.wait_for_timeout(400)
        t('hoa don ghi nguoi len don', 'Tâm admin' in await pg.locator('.bill').inner_text())
        t('hoá đơn hiện', await pg.locator('[aria-label="Hoá đơn"]').count() == 1)
        t('tổng đúng', '5.780.000đ' in await pg.inner_text('[aria-label="Hoá đơn"]'))
        await pg.click('[data-a=dongHD]'); await pg.wait_for_timeout(200)
        db = json.loads(await pg.evaluate("localStorage.getItem('mockdb')"))
        t('máy đã bán', db['may/860000000000011']['tt'] == 'ban')
        hid = [k for k in db if k.startswith('hang/')][0]
        t('PK trừ còn 2', db[hid]['sl'] == 2)
        t('khách lưu', db['khach/0901234567']['lan'] == 1)
        t('nhật ký nhập', any(k.startswith('nhatky/') for k in db))
        # tab 2 thấy đơn (giống máy thứ 2)
        pg2 = await ctx.new_page(); await pg2.goto(U); await pg2.wait_for_timeout(500)
        await pg2.click('[data-a=view][data-k=don]'); await pg2.wait_for_timeout(300)
        t('máy 2 thấy đơn', '5.780.000đ' in await pg2.content())
        t('chủ thấy lãi', 'Lãi gộp' in await pg2.inner_text('.wrap'))
        t('lãi đúng', (L := (5690000 - 4552000) + (90000 - 20000)) and f"{L:,}".replace(',', '.') + 'đ' in await pg2.inner_text('.wrap'))
        # huỷ đơn: bấm 2 lần → máy về tồn
        await pg2.click('[data-a=huy]'); await pg2.wait_for_timeout(100); await pg2.click('[data-a=huy]'); await pg2.wait_for_timeout(300)
        db = json.loads(await pg2.evaluate("localStorage.getItem('mockdb')"))
        t('huỷ: máy về tồn', db['may/860000000000011']['tt'] == 'ton' and db[hid]['sl'] == 3)
        # thêm nhân viên rồi đăng nhập bằng NV: không thấy lãi, không đọc được giá vốn
        await pg2.evaluate("""() => { const d = JSON.parse(localStorage.getItem('mockdb')); d['nv/uNv'] = {uid:'uNv', ten:'Vy', email:'nv@lk.test', q:'nv', khoa:false}; localStorage.setItem('mockdb', JSON.stringify(d)); }""")
        await pg2.click('[data-a=out]'); await pg2.wait_for_timeout(300)
        await pg2.fill('input[name=e]', 'nv@lk.test'); await pg2.fill('input[name=p]', '123456'); await pg2.click('#fLogin button'); await pg2.wait_for_timeout(600)
        c2 = await pg2.content()
        t('NV không có tab Nhân viên', 'data-k="nv"' not in c2)
        await pg2.click('[data-a=view][data-k=kho]'); await pg2.wait_for_timeout(300)
        t('NV không có nút nhập', await pg2.locator('[data-a=fMay]').count() == 0 and 'Vốn TB' not in await pg2.inner_text('.wrap'))
        await pg2.click('[data-a=view][data-k=don]'); await pg2.wait_for_timeout(300)
        t('NV không thấy lãi', 'Lãi gộp' not in await pg2.inner_text('.wrap'))
        # NV bán được
        await pg2.click('[data-a=view][data-k=ban]'); await pg2.fill('#q', '0029'); await pg2.press('#q', 'Enter'); await pg2.wait_for_timeout(200)
        await pg2.click('[data-a=nguoiLen] >> nth=0'); await pg2.click('[data-a=checkout]'); await pg2.wait_for_timeout(400)
        db = json.loads(await pg2.evaluate("localStorage.getItem('mockdb')"))
        t('NV bán được', db['may/860000000000029']['tt'] == 'ban')
        dnv = [v for k, v in db.items() if k.startswith('don/') and v['nv'] == 'uNv']
        t('đơn ghi tên NV', len(dnv) == 1 and dnv[0]['nvTen'] == 'Vy')
        # màn điện thoại 390px: không tràn ngang
        m = await ctx.new_page(); await m.set_viewport_size({'width': 390, 'height': 844}); await m.goto(U); await m.wait_for_timeout(500)
        t('390px không tràn', await m.evaluate('document.documentElement.scrollWidth <= 392'))
        await m.screenshot(path='/tmp/lk-390.png'); await pg.screenshot(path='/tmp/lk-1280.png', full_page=True)
        t('không lỗi JS', not errs or print(errs))
        await b.close()
    print(f'test-lk-ui: {ok}/{ok + sai}')

asyncio.run(main())
