/* 每位玩家一本圖鑑。只讀寫遊戲收藏及可選的舊遊戲收藏，不操作學城資料。 */
function readingCollection(storage,owner,known=[]){
 const schema='reading-toys/1'
 if(typeof owner!=='string'||!owner.trim()||owner.length>96)throw Error('請先輸入遊戲暱稱。')
 const key='reading-toys:v1:'+JSON.stringify(owner)
 const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(x)
 const title=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n&&!/[\x00-\x1f]/.test(x)
 const identity=c=>JSON.stringify([c.gameId,c.figureId])
 const catalog=new Map(known.map(f=>[identity(f),f]))
 function clean(x){
   if(!x||!id(x.gameId)||!id(x.figureId))throw Error('公仔代碼不正確。')
   const item=catalog.get(identity(x))||x
   const {gameId,figureId,name,gameTitle,subject,kind,description,thumbnail}=item
   const rarity=kind==='hidden'?'rare':item.rarity
   if(!title(name,48)||!title(gameTitle,80)||!title(description,200)||!['math','chinese'].includes(subject)||
      !['resident','hidden'].includes(kind)||!['common','rare','epic','legendary'].includes(rarity))throw Error('公仔資料格式錯誤。')
   const meta={gameId,figureId,name,gameTitle,subject,kind,rarity,description}
   if(thumbnail!==undefined){
     if(typeof thumbnail!=='string'||thumbnail.length>135000||!/^data:image\/(?:png|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(thumbnail))throw Error('僅支援內嵌的公仔縮圖。')
     meta.thumbnail=thumbnail
   }
   return meta
 }
 function check(data){
   if(!data||data.format!==schema||!Array.isArray(data.cards))throw Error('請選擇遊戲公仔收藏備份。')
   if(data.owner!==owner)throw Error('這份備份屬於其他玩家，請先切換至原暱稱。')
   if(data.cards.length>2000)throw Error('備份超出容量。')
   const byId=new Map(), rounds=new Map()
   for(const x of data.cards){
     const meta=clean(x),k=identity(meta)
     if(!Array.isArray(x.wins)||x.wins.length===0)throw Error('收藏缺少取得紀錄。')
     if(!byId.has(k))byId.set(k,{...meta,wins:[]})
     for(const w of x.wins){
       if(!w||!id(w.round)||typeof w.date!=='string'||(w.date!==''&&(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(w.date)||!Number.isFinite(Date.parse(w.date)))))throw Error('取得紀錄格式錯誤。')
       const token=JSON.stringify([meta.gameId,w.round])
       if(rounds.has(token)){
         if(rounds.get(token)!==k)throw Error('同一輪出現不同公仔，已保留原始紀錄。')
         continue
       }
       rounds.set(token,k)
       byId.get(k).wins.push({round:w.round,date:w.date})
     }
   }
   const cards=[...byId.values()]
   for(const c of cards)c.wins.sort((a,b)=>a.date.localeCompare(b.date))
   cards.sort((a,b)=>b.wins.at(-1).date.localeCompare(a.wins.at(-1).date))
   return {format:schema,owner,cards}
 }
 const empty=()=>({format:schema,owner,cards:[]})
 function read(){
   const raw=storage.getItem(key)
   if(raw==null)return empty()
   try{return check(JSON.parse(raw))}catch{throw Error('這份收藏暫時無法讀取，原資料已保留。')}
 }
 function count(d){return d.cards.reduce((s,f)=>s+f.wins.length,0)}
 function combine(items,commit){
   const old=read()
   const next=check({...old,cards:[...old.cards,...items]})
   const added=count(next)-count(old)
   if(commit&&added>0){
     const value=JSON.stringify(next)
     storage.setItem(key,value)
     if(storage.getItem(key)!==value)throw Error('收藏寫入失敗，請保留本輪。')
   }
   return added
 }
 function record(gameId,figureId,round,date=new Date().toISOString()){
   if(!catalog.has(identity({gameId,figureId})))throw Error('本課未登錄這款公仔。')
   return combine([{gameId,figureId,wins:[{round,date}]}],true)
 }
 function restore(raw,commit=false){
   if(typeof raw!=='string'||raw.length>5000000)throw Error('檔案過大或格式錯誤。')
   let parsed
   try{parsed=JSON.parse(raw)}catch{throw Error('無法讀取此檔案，請選擇公仔收藏備份。')}
   return combine(check(parsed).cards,commit)
 }
 function migrate(gameId){
   const raw=storage.getItem('reading-local-shelf:1:'+JSON.stringify([gameId,owner]))
   if(!raw)return 0
   const old=JSON.parse(raw)
   if(!Array.isArray(old))throw Error('舊收藏格式無法辨識。')
   const items=old.filter(x=>x&&id(x.round)&&catalog.has(identity({gameId,figureId:x.figureId}))).map(x=>{
     const when=parseInt(x.round.split('-')[0],36)
     const date=when>1577836800000&&when<=Date.now()?new Date(when).toISOString():''
     return {gameId,figureId:x.figureId,wins:[{round:x.round,date}]}
   })
   return combine(items,true)
 }
 return {read,record,restore,migrate,backup:()=>JSON.stringify(read(),null,2)}
}
if(typeof module!=='undefined')module.exports=readingCollection
