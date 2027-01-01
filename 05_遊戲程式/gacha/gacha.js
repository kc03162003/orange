/* 拾光學城 共用扭蛋機 1.2.1 • 無外部依賴 */
'use strict'
function cityGacha({gameId,playerId,roundId,pool,eligible,storage,base='gacha/',media={},volume=()=>.6}){
 const valid=x=>typeof x==='string'&&x.trim()
 if(![gameId,playerId,roundId].every(valid)||typeof eligible!=='function')throw Error('缺少課程、玩家、輪次或過關條件')
 if(!Array.isArray(pool)||!pool.length||pool.some(x=>!x||!valid(x.figureId)||!valid(x.name)||(x.gameId&&x.gameId!==gameId))||new Set(pool.map(x=>x.figureId)).size!==pool.length)throw Error('獎池為空、缺資料、跨課或有重複識別碼')
 const key='reading-gacha:v1:'+JSON.stringify([gameId,playerId,roundId])
 let fx,timer,alive=true,locked=false
 const file=n=>media[n]||base+n
 function read(){
  const raw=storage.getItem(key)
  if(raw===null)return null
  const r=JSON.parse(raw)
  if(!r||!pool.some(x=>x.figureId===r.figureId)||!['sealed','opened'].includes(r.phase))throw Error('請核對原獎池和紀錄')
  return r
 }
 function put(r){storage.setItem(key,JSON.stringify(r));return r}
 function draw(){
  if(eligible()!==true)return null
  return read()||put({phase:'sealed',figureId:pool[Math.floor(Math.random()*pool.length)].figureId})
 }
 function open(){
  if(eligible()!==true)return null
  const r=read()
  if(!r)return null
  if(r.phase!=='opened')put({...r,phase:'opened'})
  return pool.find(x=>x.figureId===r.figureId)
 }
 function stop(){if(fx){fx.pause();fx=null}}
 function play(n){
  stop()
  try{const v=volume();if(v>0){fx=new Audio(file(n));fx.volume=Math.min(1,v);fx.play().catch(()=>{})}}catch{}
 }
 function dispose(){alive=false;stop();clearTimeout(timer)}
 function mount(host,onReveal,onOpened=()=>{}){
  const add=(type,txt,cn,p=host)=>{const el=document.createElement(type);el.className=cn;el.textContent=txt;p.append(el);return el}
  const failed=()=>{host.replaceChildren();add('p','無法讀取或保存本輪獎勵。請確認原獎池與瀏覽器儲存權限，再回到證書重試。','city-gacha-status')}
  function paint(){
   host.replaceChildren()
   if(!alive)return
   if(eligible()!==true){add('p','完成關卡、訂正與複習後開放。','city-gacha-status');return}
   let r
   try{r=read()}catch{return failed()}
   if(r?.phase==='opened'){onReveal(open());return}
   const box=add('div','','city-gacha-machine'+(r?' opened':''))
   const im=add('img','','gc-body',box);im.alt='拾光學城的金色星星扭蛋機';im.src=file('learning-city-gacha-machine.png')
   const mask=add('div','','gc-mask',box)
   const dial=add('img','','gc-dial',mask);dial.alt='';dial.src=im.src
   if(r){
    const egg=add('div','','gc-egg',box)
    add('span','','gc-top',egg);add('span','','gc-base',egg)
   }
   const b=add('button',r?'打開扭蛋':'轉動星星旋鈕','go city-gacha-handle')
   b.type='button'
   const run=()=>{
    if(!alive||locked||eligible()!==true)return
    locked=true;b.disabled=true
    try{
     if(!r){
      if(!draw()){locked=false;b.disabled=false;return}
      box.className+=' spinning';b.textContent='旋轉中…';play('gacha-spin.mp3')
      timer=setTimeout(()=>{if(alive){stop();locked=false;paint()}},1800)
     }else{
      const p=open()
      if(!p)return failed()
      onOpened(p)
      box.className+=' cracking';b.textContent='揭曉中…';play('gacha-prize.mp3')
      timer=setTimeout(()=>{if(alive)onReveal(p)},720)
     }
    }catch{failed()}
   }
   b.onclick=run;box.onclick=run
  }
  paint()
  return dispose
 }
 return {mount,draw,open,read,dispose,stop,key}
}
if(typeof module!=='undefined')module.exports=cityGacha
