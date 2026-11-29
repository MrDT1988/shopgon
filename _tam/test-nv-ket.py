# Test 29/11: đơn NV không về shop — (a) máy NV hiện "n đơn chưa về shop" + lý do + Gửi lại; (b) máy chính chưa có chìa PG / mở lỗi KHÔNG đánh dấu đã nhận
import asyncio, json
from playwright.async_api import async_playwright
KQ=[]
def ok(t,d,c=''):KQ.append(bool(d));print(('✅' if d else '❌'),t,('— '+str(c)[:300]) if not d else '')
MODE={'tu':True}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':390,'height':800})
        async def route(r):
            if r.request.method=='POST' and 'script.google.com' in r.request.url:
                d=json.loads(r.request.post_data or '{}');a=d.get('act')
                if a=='nvBan':body={'ok':False,'msg':'Phụ kiện Cáp 3.1A không còn đủ trong kho'} if MODE['tu'] else {'ok':True}
                elif a=='nvLogin':body={'ok':True,'ten':'Nhi','sdt':'0901000333','phien':'P1','shop':{'ten':'Shop A'},'may':[],'hang':[{'id':'h1','ten':'Cáp 3.1A','nhom':'pk','sl':5,'giaBan':80000}],'luc':1,'nhap':[],'homNay':[]}
                else:body={'ok':True}
                await r.fulfill(status=200,content_type='application/json',body=json.dumps(body))
            else:await r.continue_()
        await ctx.route('**/*',route);errs=[]
        pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/app/');await pg.evaluate("localStorage.setItem('shopgon_nv',JSON.stringify({sdt:'0901000333',ten:'Nhi',phien:'P1'}))")
        await pg.goto('http://localhost:8765/app/');await pg.wait_for_timeout(2500)
        await pg.evaluate("""(async()=>{nvQSet([{id:'o1',ngay:todayIso(),gio:'8:03',tt:'Tiền mặt',lines:[{loai:'pk',ten:'Cáp 3.1A',hangId:'h1',giaBan:80000,sl:1}]}]);await nvFlush();go('home')})()""");await pg.wait_for_timeout(500)
        t=await pg.evaluate("(document.querySelector('.nvcho')||{}).textContent||''")
        ok('Máy NV: hiện "1 đơn chưa về shop" + lý do máy chủ',('1 đơn chưa về shop' in t) and ('không còn đủ' in t),t)
        MODE['tu']=False
        await pg.evaluate("document.querySelector('[data-nvguilai]').click()");await pg.wait_for_timeout(800)
        ok('Bấm Gửi lại → máy chủ nhận → hết thẻ',await pg.evaluate("!document.querySelector('.nvcho')&&!nvQ().length"))
        # (b) máy chính
        pg2=await ctx.new_page();pg2.on('pageerror',lambda e:errs.append('CHU:'+str(e)))
        await pg2.goto('http://localhost:8765/app/');await pg2.evaluate("localStorage.removeItem('shopgon_nv')");await pg2.goto('http://localhost:8765/app/');await pg2.wait_for_timeout(1500)
        r=await pg2.evaluate("""(async()=>{NV=null;XEM=false;db.sample=false;db.shop.tram=1;db.shop.tramW=TRAM.me();TRAM.nvPriv=null;TRAM.da=new Set();TRAM.lastT=0;TRAM.ghi=()=>{};
          await TRAM.nhan([{id:'nv-o9',d:'nv-0901000333',c:'x',iv:'y',t:1000},{id:'L2',d:'may-khac',c:'z',iv:'w',t:2000}],0,0);
          const a={da:TRAM.da.has('nv-o9'),lt:TRAM.lastT,loi:TRAM.loi};
          TRAM.nvPriv={};await TRAM.nhan([{id:'nv-o8',d:'nv-0901000333',c:'AAAA',iv:'AAAA',t:3000}],0,0);a.da2=TRAM.da.has('nv-o8');return a})()""")
        ok('Máy chính chưa có chìa PG: KHÔNG đánh dấu đơn PG đã nhận',r['da'] is False,r)
        ok('Mốc lô lùi về trước đơn PG chưa mở (tải lại vẫn đọc lại)',r['lt']<1000,r)
        ok('Báo lỗi rõ: nhờ NV quét lại mã QR',('quét lại mã QR' in (r['loi'] or '')),r)
        ok('Mở đơn PG lỗi (sai chìa): cũng KHÔNG đánh dấu',r['da2'] is False,r)
        js=[e for e in errs if 'giaiMa' not in e and 'decrypt' not in e.lower()]
        ok('Không lỗi JS',not js,js)
        await b.close()
    print(f'KẾT QUẢ {sum(KQ)}/{len(KQ)}')
asyncio.run(main())
