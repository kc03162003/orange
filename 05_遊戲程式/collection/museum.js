// 一個收藏館。遊戲把圖案的呈現交給 renderToy，匯入檔的字串一律用 textContent。
function installToyMuseum({playerName,useName,getBook,durable,renderToy}){
 const $=id=>document.getElementById(id), dlg=$('cabinet')
 const levels={common:'一般',rare:'稀有',epic:'史詩',legendary:'傳說'}
 const chips=[['cabAll','all'],['cabMath','math'],['cabCN','chinese']]
 const append=(parent,tag,text,cls='')=>{
   const e=document.createElement(tag)
   e.textContent=text;e.className=cls;parent.append(e);return e
 }
 const notice=txt=>{$('cabStatus').textContent=txt;$('cabStatus').hidden=!txt}
 const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/></svg>'
 let name='',book=null,subject='all',token=0
 function paint(info=''){
   const grid=$('cabGrid'),summary=$('cabSummary')
   grid.replaceChildren();summary.replaceChildren()
   let cards
   $('cabSave').disabled=true
   try{cards=book.read().cards}catch(e){notice(e.message);return}
   const rarity=$('cabRare').value||'all'
   const filtered=cards.filter(c=>(subject==='all'||c.subject===subject)&&(rarity==='all'||c.rarity===rarity))
   for(const [id,key] of chips)$(id).setAttribute('aria-pressed',String(key===subject))
   $('cabSave').disabled=cards.length===0
   append(summary,'span','已收藏 ');append(summary,'b',String(cards.length));append(summary,'span',' 種公仔・目前顯示 '+filtered.length+' 種')
   notice([info,!durable(name)?'此瀏覽器暫時無法保存收藏，請在離開前先按「完整備份」。':'',!cards.length?'完成閱讀挑戰並打開扭蛋，第一位夥伴就會在這裡等你。':!filtered.length?'目前沒有符合篩選條件的公仔。':''].filter(Boolean).join(' '))
   for(const c of filtered){
     const box=append(grid,'div','','cab-card '+c.rarity)
     const art=append(box,'div','','cab-image')
     if(!renderToy(art,c)){
       if(c.thumbnail){
         const thumb=append(art,'img','');thumb.alt=c.name;thumb.src=c.thumbnail
       }else append(art,'strong',c.name.slice(0,1))
     }
     append(art,'span',levels[c.rarity])
     if(c.kind==='hidden')append(art,'em','隱藏版')
     append(box,'small',c.gameTitle);append(box,'h3',c.name);append(box,'p',c.description)
     const foot=append(box,'div','','cab-meta')
     const stamp=c.wins[0].date
     append(foot,'span',stamp?new Date(stamp).toLocaleDateString('zh-TW'):'先前取得')
     append(foot,'b',c.wins.length>1?'重複獲得 × '+(c.wins.length-1):'首次收藏')
   }
   // 斜紋卡僅為展示空格，與真實可抽款數分開。
   for(let i=0;i<(filtered.length?4:8);i++){
     const empty=append(grid,'div','','cab-lock')
     empty.setAttribute('aria-hidden','true')
     append(empty,'span','').innerHTML=icon
     append(empty,'h3','尚未相遇');append(empty,'p','完成任務後轉動扭蛋')
   }
 }
 function start(v){
   name=v.trim();subject='all';$('cabRare').value='all';token++
   $('cabTitle').textContent=(name?name+'的':'')+'公仔收藏館'
   $('cabLogin').hidden=!!name;$('cabPanel').hidden=!name
   $('cabGrid').replaceChildren();$('cabSummary').replaceChildren();notice('')
   book=null
   if(name){
     try{book=getBook(name);paint()}catch(e){notice(e.message)}
   }else $('cabName').value=''
   if(!dlg.open)dlg.showModal()
   dlg.scrollTop=0
   if(!name)$('cabName').focus()
   else $('cabClose').focus({preventScroll:true})
 }
 const open=()=>start(playerName())
 function login(){
   const v=$('cabName').value.trim()
   if(!v){$('cabName').focus();return}
   useName(v);start(v)
 }
 $('cabView').onclick=login
 $('cabName').onkeydown=ev=>{if(ev.key==='Enter'&&!ev.isComposing&&ev.keyCode!==229){ev.preventDefault();login()}}
 $('cabClose').onclick=()=>dlg.close()
 dlg.onclose=()=>{token++;name='';book=null;$('cabName').value='';$('cabFile').value='';$('cabGrid').replaceChildren();$('cabTitle').textContent='公仔收藏館'}
 for(const [id,key] of chips)$(id).onclick=()=>{subject=key;paint()}
 $('cabRare').onchange=()=>paint()
 $('cabSave').onclick=()=>{
   if(!book)return
   try{
     const file=new Blob([book.backup()],{type:'application/json'})
     const a=document.createElement('a');a.href=URL.createObjectURL(file)
     a.download='公仔收藏館-'+name.replace(/[<>:"/\\|?*]/g,'_')+'-'+new Date().toISOString().slice(0,10)+'.json'
     document.body.append(a);a.click();a.remove()
     setTimeout(()=>URL.revokeObjectURL(a.href),15000)
     notice('已準備「'+name+'」的完整公仔備份，請確認下載的 JSON 檔。')
   }catch{notice('無法下載備份，請檢查瀏覽器的下載設定。')}
 }
 $('cabLoad').onclick=()=>{if(book)$('cabFile').click()}
 $('cabFile').onchange=async ev=>{
   const file=ev.target.files?.[0],session=token
   ev.target.value=''
   if(!file||!book)return
   try{
     if(file.size>5000000)throw Error('備份檔超過 5 MB。')
     const raw=await file.text()
     if(session!==token||!dlg.open||!book)return
     const n=book.restore(raw)
     if(!n){paint('這份備份的公仔都已收藏，沒有重複計算。');return}
     if(!confirm('將 '+n+' 筆新紀錄合併到「'+name+'」的公仔收藏館，保留原有收藏。確定匯入嗎？'))return
     const added=book.restore(raw,true)
     $('cabRare').value=subject='all'
     paint('已合併 '+added+' 筆公仔紀錄。')
   }catch(e){if(session===token)notice('匯入未完成。'+e.message)}
 }
 return open
}
