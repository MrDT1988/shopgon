# 08/12 anh Thái: máy đã bán (VD Shopee) → khách bán lại → nhập lại kho KHÔNG được báo "IMEI đã tồn tại"
# Chạy: python3 -m http.server 8765 ở gốc repo, rồi python3 _tam/test-nhap-lai-imei.py
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844});errs=[];ok=0;N=0
    pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8765/app/?demo=1&test=1');await pg.wait_for_timeout(1800)
    def chk(ten,v):
      nonlocal ok,N;N+=1;ok+=bool(v);print(('✅' if v else '❌'),ten)
    r=await pg.evaluate("""()=>{const ban=db.may.filter(m=>m.tt==='ban'&&db.don.some(d=>d.loai==='may'&&d.imei===m.imei&&!d.huy));const ton=db.may.find(m=>m.tt==='ton');
      const m=ban[0],im=m.imei,dCu=db.don.find(d=>d.loai==='may'&&d.imei===im&&!d.huy),vonCu=dCu.giaVon,n0=db.may.length;
      const o={nBan:ban.length,chan_ban:imeiChan(im),chan_ton:imeiChan(ton.imei)};
      PN={dong:[{t:'may',ten:m.ten,hang:m.hang,gn:1234000,gb:0,imeis:[im]}],ncc:'Khách bán lại',ngay:''};pnCommit();
      const L=db.may.filter(x=>x.imei===im);o.motDong=L.length===1&&db.may.length===n0;o.ton=L[0].tt==='ton';o.gia=L[0].giaNhap===1234000&&L[0].ncc==='Khách bán lại';
      o.vonCu=dCu.giaVon===vonCu;o.donCu=donCuNhapLai(dCu);o.chanLai=imeiChan(im);
      const n1=db.may.length;PN={dong:[{t:'may',ten:m.ten,hang:m.hang,gn:999,imeis:[im]}],ncc:'x',ngay:''};pnCommit();o.khongNhan=db.may.filter(x=>x.imei===im)[0].giaNhap===1234000&&db.may.length===n1;
      const m2=ban[1];o.thu=mayVao({imei:m2.imei,ten:m2.ten,hang:m2.hang,giaNhap:-500000,giaBan:0,ngayNhap:todayIso(),ncc:'Thu của khách',tt:'ton'})===1&&m2.tt==='ton'&&m2.giaNhap===-500000;
      mayBo(x=>x.imei===m2.imei&&x.tt==='ton');o.traVe=m2.tt==='ban'&&db.may.some(x=>x.imei===m2.imei)&&!m2.truoc;
      const n2=db.may.length;o.moi=mayVao({imei:'356789012345675',ten:'Test',hang:'OPPO',giaNhap:1,tt:'ton'})===1&&db.may.length===n2+1;
      o.ton2=mayVao({imei:ton.imei,ten:'x',giaNhap:1,tt:'ton'})===0;
      o.im=im;o.dCu=dCu.id;return o}""")
    print('  số máy đã bán trong mẫu:',r['nBan'])
    chk('máy đã bán KHÔNG bị chặn',r['chan_ban'] is False)
    chk('máy còn tồn vẫn bị chặn',r['chan_ton'] is True)
    chk('nhập lại: vẫn 1 dòng IMEI',r['motDong']);chk('nhập lại: về tồn',r['ton']);chk('nhập lại: giá nhập + NCC mới',r['gia'])
    chk('đơn bán cũ giữ giá vốn cũ',r['vonCu']);chk('đơn bán cũ được đánh dấu',r['donCu']);chk('đã nhập lại → nhập lần nữa bị chặn',r['chanLai'] and r['khongNhan'])
    chk('thu máy cũ đã bán → về tồn',r['thu']);chk('hủy thu → trả về trạng thái đã bán',r['traVe']);chk('IMEI mới nhập bình thường',r['moi']);chk('IMEI tồn không nhập đè',r['ton2'])
    c=await pg.evaluate("""id=>{go('more');more='hist';cancelId=id;render();const i=document.getElementById('cReason');if(i)i.value='test';const bt=document.querySelector('[data-cancelok="'+id+'"]');
      if(!bt){/* gọi thẳng nhánh hủy */const x=document.createElement('button');x.dataset.cancelok=id;const r2=document.createElement('input');r2.id='cReason';r2.value='test';document.body.append(r2,x);x.click();r2.remove();x.remove()}else bt.click();
      return !db.don.find(d=>d.id===id).huy}""",r['dCu'])
    chk('hủy đơn bán cũ bị chặn',c)
    await pg.evaluate("go('add');addTab='moi';addMode='may';render()");await pg.wait_for_timeout(300)
    t=await pg.evaluate("""()=>{const f=document.getElementById('fAdd');if(!f)return 'no-form';const m=db.may.find(x=>x.tt==='ban');const a=document.getElementById('aTen');a.value=m.ten;a.dataset.ngoai='1';document.getElementById('aImei').value=m.imei;document.getElementById('aGN').value='1000000';
      f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));return [document.getElementById('aErr')?document.getElementById('aErr').textContent:'',PN.dong.some(d=>(d.imeis||[]).includes(m.imei))]}""")
    print('  nhập tay:',t);chk('form nhập tay nhận máy đã bán vào phiếu',isinstance(t,list) and t[1])
    print('KẾT QUẢ',f'{ok}/{N}','errs',errs);await b.close()
asyncio.run(main())
