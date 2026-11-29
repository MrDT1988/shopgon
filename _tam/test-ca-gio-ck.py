# Test 29/11: (1) NV ca theo giờ — đơn giá × giờ thực tế · (3) dòng Chuyển tiền hiện SỐ TIỀN, không chỉ phí
# Chạy: python3 -m http.server 8765 & ; python3 _tam/test-ca-gio-ck.py
import asyncio, json
from playwright.async_api import async_playwright
KQ=[]
def ok(t,d,c=''):KQ.append(bool(d));print(('✅' if d else '❌'),t,('— '+str(c)[:300]) if not d else '')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for W in (360,390):
            ctx=await b.new_context(viewport={'width':W,'height':800})
            async def route(r):
                if r.request.method=='POST' and 'script.google.com' in r.request.url:await r.fulfill(status=200,content_type='application/json',body='{"ok":true}')
                else:await r.continue_()
            await ctx.route('**/*',route);errs=[]
            pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto('http://localhost:8765/app/');await pg.wait_for_timeout(1500)
            # ---- 1. ca theo giờ ----
            r=await pg.evaluate("""(()=>{NV=null;XEM=false;db.sample=false;db.shop.nv=[{sdt:'0901000111',ten:'Lan'},{sdt:'0901000222',ten:'Kim'}];CC.mau=false;CC._l=1;CC.gt=[];
              const th=ccNow(),d0=new Date(th+'-01T08:00:00').getTime();CC.cong=[{id:'a',sdt:'0901000222',luc:d0,loai:'vao'},{id:'b',sdt:'0901000222',luc:d0+5.5*3600e3,loai:'ra'}];
              ccL().chung={ngay:28,gioNgay:8,chuan:224,pMay:0,pKhac:0,cb:0};ccL().nv['0901000111']={cb:6000000};ccTh=th;more='cc';ccTab='luong';go('more');return !!document.querySelector('[data-gionv="0901000222"]')})()""")
            ok(f'[{W}] Bảng Cài lương có cột Ca theo giờ',r)
            await pg.evaluate("document.querySelector('[data-gionv=\"0901000222\"]').value='25';document.getElementById('fCcLuong').requestSubmit()");await pg.wait_for_timeout(300)
            r=await pg.evaluate("""(()=>{const L=ccL(),x=ccTinh('0901000222',ccTh),y=ccTinh('0901000111',ccTh);return {g:L.nv['0901000222'].gio,loai:x.loai,h:x.h,lg:x.lg,yl:y.loai,ycb:L.nv['0901000111'].cb,txt:document.getElementById('v-more').textContent}})()""")
            ok(f'[{W}] Gõ 25 = 25.000đ/giờ',r['g']==25000,r['g'])
            ok(f'[{W}] Kim theo giờ: 5,5 giờ × 25.000 = 138.000đ (làm tròn nghìn)',r['loai']=='gio' and abs(r['h']-5.5)<0.01 and r['lg']==138000,(r['loai'],r['h'],r['lg']))
            ok(f'[{W}] Lan giữ lương tháng 6tr',r['yl']=='shop' and r['ycb']==6000000,(r['yl'],r['ycb']))
            ok(f'[{W}] Bảng hiện "Theo giờ 25.000đ/giờ"',('Theo giờ 25.000' in r['txt']) and ('1 NV theo giờ' in r['txt']),r['txt'][:200])
            r=await pg.evaluate("""(()=>{const L=ccLuongNv('0901000222');const x=ccCalc({loai:L.loai,cb:L.cb,gio:L.gio,chuan:L.chuan,pMay:L.pMay,pKhac:L.pKhac,bonus:L.bonus},5.5,{may:0,khac:0,nMay:0});return {loai:L.loai,gio:L.gio,lg:x.lg}})()""")
            ok(f'[{W}] Gửi NV: loai gio + đơn giá, máy NV tính đúng',r=={'loai':'gio','gio':25000,'lg':138000},r)
            await pg.evaluate("document.querySelector('[data-gionv=\"0901000222\"]').value='';document.getElementById('fCcLuong').requestSubmit()");await pg.wait_for_timeout(300)
            ok(f'[{W}] Xoá ô giờ → về tính theo tháng',await pg.evaluate("ccTinh('0901000222',ccTh).loai!=='gio'"))
            tran=await pg.evaluate("document.documentElement.scrollWidth>innerWidth+1")
            ok(f'[{W}] Không tràn ngang',not tran)
            # ---- 3. chuyển tiền hiện số tiền ----
            r=await pg.evaluate("""(()=>{const h=hlLine({loai:'ck',ten:'Chuyển khoản hộ',soTien:3000000,giaBan:5000,giaVon:0,tt:'Chuyển khoản',gio:'16:09',ngay:todayIso()},false,'');const h2=hlLine({loai:'pk',ten:'Ốp',giaBan:30000,giaVon:10000,gio:'1'},false,'');return {h,h2}})()""")
            ok(f'[{W}] Dòng Chuyển khoản hộ hiện "Số tiền 3.000.000đ"',('Số tiền <b>3.000.000' in r['h']) and ('phí' in r['h']),r['h'])
            ok(f'[{W}] Dòng phụ kiện không đổi',('Số tiền' not in r['h2']) and ('phí' not in r['h2']))
            ok(f'[{W}] Không lỗi JS',not errs,errs)
            await ctx.close()
        await b.close()
    print(f'KẾT QUẢ {sum(KQ)}/{len(KQ)}')
asyncio.run(main())
