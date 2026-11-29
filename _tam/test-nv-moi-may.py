# Test 29/11: mọi máy chủ shop kéo đơn NV — máy phụ nhường máy chính 5 phút; đơn NV nhận về được gửi qua trạm (TRAM.ghi) sang máy khác
import asyncio, json, time
from playwright.async_api import async_playwright
KQ=[]
def ok(t,d,c=''):KQ.append(bool(d));print(('✅' if d else '❌'),t,('— '+str(c)[:300]) if not d else '')
SENT=[]
def don(i,gio):return {'id':i,'ngay':time.strftime('%Y-%m-%d'),'gio':gio,'tt':'Tiền mặt','nv':'0378434367','nvTen':'Nhi','lines':[{'loai':'pk','ten':'Cáp 3.1A','hangId':'h1','giaBan':80000,'sl':1}]}
async def main():
    now=time.localtime();cu=f"{max(0,now.tm_hour-1)}:{now.tm_min:02d}" if now.tm_hour>0 else "0:00";moi=f"{now.tm_hour}:{now.tm_min:02d}"
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':390,'height':800})
        async def route(r):
            if r.request.method=='POST' and 'script.google.com' in r.request.url:
                d=json.loads(r.request.post_data or '{}');SENT.append(d)
                body={'ok':True,'don':[don('cu1',cu),don('moi1',moi)],'nv':[{'sdt':'0378434367','ten':'Nhi','coMk':True}]} if d.get('act')=='nvSync' else {'ok':True}
                await r.fulfill(status=200,content_type='application/json',body=json.dumps(body))
            else:await r.continue_()
        await ctx.route('**/*',route);errs=[]
        pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/app/');await pg.wait_for_timeout(1500)
        setup="""(phu)=>{NV=null;XEM=false;db.sample=false;GG.token='t'.repeat(30);GG.sheetId='';db.don=[];db.hang=[{id:'h1',ten:'Cáp 3.1A',nhom:'pk',sl:5,giaNhap:30000,giaBan:80000}];db.shop.nv=[{sdt:'0378434367',ten:'Nhi'}];
          db.shop.tram=1;db.shop.tramW=phu?'MAYKHAC':TRAM.me();TRAM.S=TRAM.S||{};window._ghi=0;TRAM.ghi=()=>{window._ghi++};nvAck=[];nvBusy=false}"""
        await pg.evaluate(setup,True)
        r=await pg.evaluate("""(async()=>{await nvSync();return {phu:TRAM.bat()&&!TRAM.chinh(),ids:db.don.map(d=>d.bill),sl:db.hang[0].sl,ghi:window._ghi,ack:[...nvAck],msg:nvLastMsg}})()""")
        ok('Máy phụ: vẫn kéo đơn NV (trước bị chặn hẳn)',r['phu'] and 'cu1' in r['ids'],r)
        ok('Máy phụ: đơn mới <5 phút để máy chính nhận, không ack',('moi1' not in r['ids']) and ('moi1' not in r['ack']) and ('cu1' in r['ack']),r)
        ok('Máy phụ: trừ tồn đúng 1',r['sl']==4,r)
        ok('Đơn NV nhận về được gửi qua trạm (TRAM.ghi)',r['ghi']>=1,r)
        ok('Thông báo "1 đơn mới chờ máy chính"',('chờ máy chính' in r['msg']),r['msg'])
        r=await pg.evaluate("""(async()=>{await nvSync();return {n:db.don.filter(d=>d.bill==='cu1').length,sl:db.hang[0].sl}})()""")
        ok('Kéo lại lần 2 không trùng đơn, không trừ tồn lần 2',r=={'n':1,'sl':4},r)
        await pg.evaluate(setup,False)
        r=await pg.evaluate("""(async()=>{await nvSync();return {ids:db.don.map(d=>d.bill),sl:db.hang[0].sl,ghi:window._ghi}})()""")
        ok('Máy chính: nhận cả đơn mới ngay',('cu1' in r['ids']) and ('moi1' in r['ids']) and r['sl']==3,r)
        ok('Máy chính: gửi qua trạm',r['ghi']>=1,r)
        ok('Không lỗi JS',not errs,errs)
        await b.close()
    print(f'KẾT QUẢ {sum(KQ)}/{len(KQ)}')
asyncio.run(main())
