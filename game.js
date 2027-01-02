'use strict'

const $=id=>document.getElementById(id)
const lessonKey='orange-reading-v1:'
let player='',state=null,activeScene=0,sceneOpen=false,machine=null,book=null,soundOn=false,audioCtx=null,museumOpen=null,introTimer=null,introElapsed=0,introPlaying=false,introGateSeen=false,lastIntroSlide=''
const introGateKey='orange-reading-v1:intro-gate'
// 各幕只保留該幕可直接判讀的題目；跨幕證據統整題集中在第四幕最後。
const sceneQuestions=[['Q01','Q02'],['Q04','Q05','Q06'],['Q07','Q08'],['Q09','Q10','Q11','Q12','Q03']]
const pool=[{gameId:lesson.id,figureId:'orange-window-reading-hero-01',name:'車窗外的女孩',gameTitle:'第十二課〈橘子〉',subject:'chinese',kind:'hidden',rarity:'rare',description:'在雪地鐵道與橘色光束中，記住用行動理解一個人的女孩。'}]
const figureArt='04_美術素材/第一批/G05_通關扭蛋_主角公仔.png'
const clueArt='04_美術素材/第一批/G06_關鍵線索_橘子.png'
const certificateArt='04_美術素材/第二批/I11_通關證書_冬日橘子.png'
const introDuration=40
const soundFiles={trainWait:'sound/列車_等待.mp3',trainMove:'sound/列車_行進.mp3',trainStart:'sound/列車_發車.mp3',trainHorn:'sound/列車_鳴笛.mp3',trainBrake:'sound/列車_煞車.mp3',clog:'sound/木屐_走路.mp3',snowStep:'sound/雪地_腳步.mp3',windowOpen:'sound/車窗_開啟.mp3'}
const soundCache=new Map()
const musicFiles={intro:'sound/Iron_Rails_Frozen_Breath.mp3',map:'sound/Lanterns_on_the_Frost.mp3',scene1:'sound/The_Quiet_Ledger.mp3',scene2:'sound/The_Latch_Turns.mp3',scene3:'sound/A_Gift_for_Frozen_Fingers.mp3',scene4:'sound/Lessons_in_the_Thaw.mp3',reading:'sound/Iron_Rails_and_Morning_Thaw.mp3',mini:'sound/Crisp_Morning_Steps.mp3',certificate:'sound/Sunlight_on_Waking_Woods.mp3',gacha:'sound/Lessons_in_the_Thaw.mp3'}
let musicAudio=null,currentMusicId=''
const mindmapImage='04_美術素材/第一批/M01_橘子_四幕完整心智圖.png'
const mindmapImageSize={width:1672,height:941}
const mindmapRevealZones=[
 // 每個解鎖區保留足夠邊界，避免遮罩切過分支標題或證據文字。
 [[850,0,822,150],[850,120,822,150],[850,220,822,150],[850,315,822,145],[850,390,822,180]],
 [[880,420,792,145],[880,500,792,125],[880,585,792,125],[880,675,792,115],[880,760,792,181]],
 [[0,420,820,160],[0,525,820,160],[0,625,820,160],[0,735,820,206]],
 [[0,0,820,170],[0,135,820,170],[0,255,820,180],[0,395,820,260]]
]
const introSlides=[
 {start:0,end:5,image:'04_美術素材/第一批/G01_主視覺_冬日列車.png',kicker:'冬日列車的懸念',title:'車窗外的橘色回光',copy:'冬天的傍晚，一列火車穿過雪地。\n幾顆橘子從車窗飛出，留下沒有答案的畫面。'},
 {start:5,end:11,image:'04_美術素材/片頭/I02_片頭_芥川龍之介作者卡.png',kicker:'認識作者',title:'芥川龍之介',copy:'1892–1927　日本近代重要作家\n代表作品：〈羅生門〉、〈鼻子〉、〈竹林中〉'},
 {start:11,end:16,image:'04_美術素材/第二批/G07_第一幕_灰暗車廂.png',kicker:'故事內容預告・第一幕',title:'一節空車廂，一位匆忙上車的女孩',copy:'故事從灰暗的二等車廂開始。\n主角先看見女孩的外表，還不知道她要去哪裡。'},
 {start:16,end:21,image:'04_美術素材/第二批/G08_第二幕_隧道開窗.png',kicker:'故事內容預告・第二幕',title:'一扇被打開的車窗',copy:'女孩一個勁兒想開窗，濃黑的煙湧進車內。\n她仍望向火車前進的方向。'},
 {start:21,end:26,image:'04_美術素材/第二批/G09_第三幕_岔路橘色.png',kicker:'故事內容預告・第三幕',title:'三位在岔路旁等待的弟弟',copy:'女孩看向送行的弟弟們，橘子在陽光下飛過。\n真正的用意，等你沿著證據找出來。'},
 {start:26,end:35,image:'04_美術素材/片頭/I09_片頭_車窗證據卡.png',kicker:'遊戲任務・車窗證據記錄員',title:'你的任務：沿著車窗找證據',copy:'闖關要具備的閱讀素養\n提取明示訊息・推論人物特質・整合事件因果\n判讀心境轉折・評估主旨與證據\n玩法提示：看見什麼？→角色做了什麼？→主角心態轉變？\n找到橘子 → 讀取證據 → 完成推理'},
 {start:35,end:40,image:'04_美術素材/第一批/G03_主地圖_車窗證據動線.png',kicker:'前往主地圖',title:'從第一幕開始',copy:'準備好了嗎？\n沿著車窗外的橘色證據，讀懂這段冬日旅程。'}
]
const mindmapPlan={center:'橘子',branches:[
 {sceneIndex:0,id:'scene-1',label:'灰暗車廂',position:'top-right',nodes:[
  {id:'s1-background',label:'背景',clue:0,parent:null},{id:'s1-winter',label:'冬日傍晚',clue:0,parent:'s1-background'},{id:'s1-car',label:'二等車廂',clue:0,parent:'s1-background'},{id:'s1-empty',label:'無其他乘客',clue:0,parent:'s1-car'},
  {id:'s1-mood',label:'主角心境',clue:1,parent:null},{id:'s1-tired',label:'疲倦',clue:1,parent:'s1-mood'},{id:'s1-snow',label:'沉鬱如落雪',clue:1,parent:'s1-mood'},
  {id:'s1-entry',label:'女孩入場',clue:2,parent:null},{id:'s1-clog',label:'木屐聲',clue:2,parent:'s1-entry'},{id:'s1-call',label:'催促上車聲',clue:2,parent:'s1-entry'},{id:'s1-enter',label:'慌張進車廂',clue:3,parent:'s1-entry'},
  {id:'s1-appearance',label:'女孩外表',clue:4,parent:null},{id:'s1-hair',label:'乾燥髮髻',clue:4,parent:'s1-appearance'},{id:'s1-scarf',label:'綠髒圍巾',clue:4,parent:'s1-appearance'},{id:'s1-frost',label:'雙手凍瘡',clue:4,parent:'s1-appearance'},{id:'s1-ticket',label:'緊抓車票',clue:4,parent:'s1-appearance'}
 ]},
 {sceneIndex:1,id:'scene-2',label:'隧道裡',position:'bottom-right',nodes:[
  {id:'s2-impression',label:'主角初印象',clue:0,parent:null},{id:'s2-girl-tired',label:'女孩狼狽',clue:0,parent:'s2-impression'},{id:'s2-world',label:'疲憊而冷漠',clue:0,parent:'s2-impression'},{id:'s2-gray',label:'冷眼旁觀',clue:1,parent:'s2-impression'},
  {id:'s2-action',label:'女孩行動',clue:2,parent:null},{id:'s2-move',label:'移到主角身邊',clue:2,parent:'s2-action'},{id:'s2-window',label:'嘗試開窗',clue:3,parent:'s2-action'},
  {id:'s2-result',label:'行動造成',clue:4,parent:null},{id:'s2-tunnel',label:'火車進隧道',clue:4,parent:'s2-result'},{id:'s2-smoke',label:'濃黑煙入車',clue:4,parent:'s2-result'},{id:'s2-cough',label:'主角咳嗽喘氣',clue:4,parent:'s2-result'}
 ]},
 {sceneIndex:2,id:'scene-3',label:'出隧道',position:'bottom-left',nodes:[
  {id:'s3-see',label:'看見',clue:0,parent:null},{id:'s3-boys',label:'三個男孩',clue:0,parent:'s3-see'},{id:'s3-look',label:'抬頭望車',clue:1,parent:'s3-see'},{id:'s3-call',label:'揮手喊叫',clue:1,parent:'s3-see'},
  {id:'s3-response',label:'女孩回應',clue:1,parent:null},{id:'s3-frost',label:'伸出凍瘡手',clue:1,parent:'s3-response'},{id:'s3-wave',label:'左右擺手',clue:1,parent:'s3-response'},{id:'s3-throw',label:'丟出橘子',clue:2,parent:'s3-response'},
  {id:'s3-scene',label:'情景',clue:3,parent:null},{id:'s3-work',label:'女孩去外地',clue:3,parent:'s3-scene'},{id:'s3-brothers',label:'弟弟送行',clue:3,parent:'s3-scene'},{id:'s3-world',label:'作者眼中世界',clue:3,parent:'s3-scene'},{id:'s3-dusk',label:'蒼茫暮色',clue:3,parent:'s3-world'},{id:'s3-boys-joy',label:'歡樂男孩',clue:3,parent:'s3-world'},{id:'s3-orange',label:'橘子',clue:3,parent:'s3-world'}
 ]},
 {sceneIndex:3,id:'scene-4',label:'主角轉念',position:'top-left',nodes:[
  {id:'s4-scene',label:'情景',clue:0,parent:null},{id:'s4-bored',label:'無聊',clue:0,parent:'s4-scene'},{id:'s4-moved',label:'感動',clue:0,parent:'s4-bored'},
  {id:'s4-mood',label:'心境轉變',clue:1,parent:null},{id:'s4-joy',label:'升起喜悅',clue:1,parent:'s4-mood'},{id:'s4-view',label:'另眼看女孩',clue:2,parent:'s4-mood'},
  {id:'s4-theme',label:'全文主旨',clue:3,parent:null},{id:'s4-kindness',label:'親情與付出',clue:3,parent:'s4-theme'},{id:'s4-light',label:'重感生命光',clue:3,parent:'s4-theme'}
 ]}
]}

function freshState(){return {roundId:'r-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),started:false,introSeen:false,sceneIndex:0,sceneDone:[false,false,false,false],clueProgress:[0,0,0,0],sceneQIndex:0,returnToMap:false,first:{},wrong:[],lastFeedback:null,errorFeedback:null,errorIndex:0,hiddenAnswers:{},hiddenResults:null,hiddenDone:false,reviewIndex:0,reviewSlots:[],reviewFeedback:'',reviewDone:false,reviewTransitionUntil:0,mini:{x:0,y:7,collected:0,collectedSpots:[],activeSpot:null,questionOrder:null,questionOpen:false,feedback:'',selected:null,done:false},certificateShown:false,award:null}}
function loadState(name){player=name;const raw=localStorage.getItem(lessonKey+name);try{state=raw?JSON.parse(raw):freshState()}catch{state=freshState()}if(!Array.isArray(state.reviewSlots))state.reviewSlots=state.reviewDone?lesson.reviewOrder.slice():state.reviewIndex?lesson.reviewOrder.slice(0,state.reviewIndex):[];if(!state.hiddenAnswers||typeof state.hiddenAnswers!=='object')state.hiddenAnswers={};if(!state.mini||typeof state.mini!=='object')state.mini=freshState().mini;if(!Array.isArray(state.mini.collectedSpots))state.mini.collectedSpots=Array.from({length:Math.min(Number(state.mini.collected)||0,miniSpots.length)},(_,i)=>i);if(!Array.isArray(state.mini.questionOrder))state.mini.questionOrder=null;if(!Number.isInteger(state.mini.activeSpot))state.mini.activeSpot=null;activeScene=Math.min(state.sceneIndex,3);sceneOpen=false;save()}
function save(){if(!player||!state)return;try{localStorage.setItem(lessonKey+player,JSON.stringify(state))}catch{}}
function text(parent,tag,value,cls=''){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;parent.append(e);return e}
function clear(e){e.replaceChildren()}
function safeName(v){return String(v||'').trim().replace(/[<>]/g,'').slice(0,16)}
function getQuestion(id){return lesson.questions.find(q=>q.id===id)}
function allMainDone(){return state.sceneIndex>=lesson.scenes.length&&state.sceneDone.every(Boolean)}
function currentWrong(){return state.wrong.filter(id=>lesson.questions.some(q=>q.id===id))}
function phase(){if(!state.started)return 'intro';if(!allMainDone())return 'main';if(currentWrong().length)return 'error';if(!state.hiddenDone)return 'hidden';if(!state.reviewDone||state.reviewTransitionUntil>Date.now())return 'review';if(!state.mini.done)return 'mini';if(!state.certificateShown)return 'certificate';return 'gacha'}
function percent(){const p=phase();if(p==='intro')return 0;if(p==='main')return Math.round((state.sceneIndex/4)*68+(state.clueProgress[state.sceneIndex]/lesson.scenes[state.sceneIndex].clues.length)*8);if(p==='error')return 78;if(p==='hidden')return 84;if(p==='review')return 88;if(p==='mini')return 93;return 100}
function beep(freq=440){if(!soundOn)return;try{audioCtx??=new AudioContext();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=freq;o.connect(g);g.connect(audioCtx.destination);g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+.22);o.start();o.stop(audioCtx.currentTime+.24)}catch{}}
function playSfx(id,volume=.35){if(!soundOn||!soundFiles[id])return;try{let audio=soundCache.get(id);if(!audio){audio=new Audio(soundFiles[id]);audio.preload='auto';soundCache.set(id,audio)}audio.pause();audio.currentTime=0;audio.volume=volume;audio.play().catch(()=>{})}catch{}}
function stopSfx(){soundCache.forEach(audio=>{try{audio.pause();audio.currentTime=0}catch{}})}
function stopMusic(){if(!musicAudio)return;try{musicAudio.pause();musicAudio.currentTime=0}catch{}currentMusicId=''}
function playMusic(id){if(!soundOn||!musicFiles[id])return;if(currentMusicId===id&&musicAudio)return;stopMusic();try{musicAudio=new Audio(musicFiles[id]);musicAudio.preload='auto';musicAudio.loop=true;musicAudio.volume=.2;currentMusicId=id;musicAudio.play().catch(()=>{})}catch{}}
function musicForCurrentView(){if(!state)return '';const p=phase();if(p==='main')return state.returnToMap||!sceneOpen?'map':`scene${activeScene+1}`;if(p==='error'||p==='hidden'||p==='review')return 'reading';if(p==='mini')return 'mini';if(p==='certificate')return 'certificate';if(p==='gacha')return 'gacha';return ''}
function syncMusic(){const id=musicForCurrentView();if(soundOn&&id)playMusic(id);else if(!soundOn)stopMusic()}
function setCommon(){
 $('playerBadge').textContent=player?`玩家：${player}`:''
 $('progressBar').style.width=percent()+'%'
 $('soundBtn').textContent=soundOn?'關閉音效':'開啟音效'
 $('errorMarker').hidden=!(allMainDone()&&currentWrong().length)
 document.querySelectorAll('.map-marker[data-scene]').forEach((b,i)=>{b.disabled=i>state.sceneIndex;b.classList.toggle('locked',i>state.sceneIndex);b.classList.toggle('done',!!state.sceneDone[i]);b.classList.toggle('current',i===state.sceneIndex&&phase()==='main')})
 $('hiddenMarker').classList.toggle('locked',!allMainDone()||!state.hiddenDone&&phase()!=='hidden')
 $('hiddenMarker').classList.toggle('current',phase()==='hidden')
 $('errorMarker').classList.toggle('current',phase()==='error')
 syncMusic()
}
function setupLayout(){
 const layout=document.querySelector('#gameView .layout');if(!layout)return
 layout.id='gameLayout';layout.querySelector('.map-panel')?.setAttribute('id','mapPanel');layout.querySelector('.side')?.setAttribute('id','sceneColumn')
 let back=$('backToMapBtn');if(!back){back=document.createElement('button');back.id='backToMapBtn';back.type='button';back.className='ghost stage-map-back';back.textContent='← 返回主地圖';$('stageIntro')?.before(back)}
 back.onclick=()=>{sceneOpen=false;draw()}
 const missionPoints=document.querySelectorAll('.mission-points div');if(missionPoints[2])missionPoints[2].textContent='③ 點擊後橘子會開啟圖內關鍵訊息，下一顆才出現；第三幕橘子會保留，答錯會立即看到解析，之後回到錯題關訂正。'
 $('storyText')?.closest('.panel')?.setAttribute('hidden','')
}
function showMapOnly(){
 const layout=$('gameLayout');if(layout){layout.classList.add('map-only');layout.classList.remove('scene-only')}
 if($('mapPanel'))$('mapPanel').hidden=false;if($('sceneColumn'))$('sceneColumn').hidden=true
}
function showSceneOnly(){
 const layout=$('gameLayout');if(layout){layout.classList.add('scene-only');layout.classList.remove('map-only')}
 if($('mapPanel'))$('mapPanel').hidden=true;if($('sceneColumn'))$('sceneColumn').hidden=false
}
function renderStory(){const host=$('storyText');clear(host);host?.closest('.panel')?.setAttribute('hidden','')}
function introSlideAt(seconds){return introSlides.find(s=>seconds>=s.start&&seconds<s.end)||introSlides[introSlides.length-1]}
function renderIntroFrame(){
 const slide=introSlideAt(introElapsed),img=$('introArt');if(!img)return
 const imageOnly=slide.image.endsWith('/I09_片頭_車窗證據卡.png')
 const stage=img.closest('.intro-stage'),kicker=$('introKicker'),title=$('introTitle'),copy=$('introCopy')
 if(img.dataset.src!==slide.image){img.classList.remove('intro-image-change');void img.offsetWidth;img.src=slide.image;img.dataset.src=slide.image;img.alt=imageOnly?'遊戲任務：車窗證據卡':slide.title;img.classList.add('intro-image-change');const slideKey=slide.image;if(lastIntroSlide!==slideKey){lastIntroSlide=slideKey;const slideIndex=introSlides.indexOf(slide);if(slideIndex===0)playSfx('trainWait',.28);else if(slideIndex===1)playSfx('trainStart',.3);else if(slideIndex===2)playSfx('clog',.24);else if(slideIndex===3)playSfx('windowOpen',.3);else if(slideIndex===4)playSfx('trainHorn',.26)}}
 img.style.opacity='1'
 stage?.classList.toggle('image-only',imageOnly);if(kicker)kicker.hidden=imageOnly;if(kicker)kicker.textContent=imageOnly?'':slide.kicker;if(title)title.textContent=imageOnly?'':slide.title;if(copy)copy.textContent=imageOnly?'':slide.copy
 $('introProgress').style.width=Math.min(100,(introElapsed/introDuration)*100)+'%';$('introTime').textContent=`${Math.floor(introElapsed).toString().padStart(2,'0')} / ${introDuration} 秒`;$('introPlayBtn').textContent=introPlaying?'暫停':'播放';$('introPlayBtn').setAttribute('aria-label',introPlaying?'暫停片頭影片':'播放片頭影片')
}
function stopIntroTimer(){if(introTimer){clearInterval(introTimer);introTimer=null}}
function markIntroGate(){introGateSeen=true;try{sessionStorage.setItem(introGateKey,'1')}catch{}}
function readIntroGate(){try{return sessionStorage.getItem(introGateKey)==='1'}catch{return false}}
function showLogin(){stopIntroTimer();stopMusic();$('home').hidden=false;$('app').hidden=true;$('introView').hidden=true;$('gameView').hidden=true;$('miniView').hidden=true;$('certificate').hidden=true;$('gachaView').hidden=true;$('missionDialog').open&&$('missionDialog').close()}
function finishIntro(){stopIntroTimer();introPlaying=false;introElapsed=introDuration;playSfx('trainBrake',.2);renderIntroFrame();markIntroGate();if(state){state.introSeen=true;save()}showLogin()}
function tickIntro(){introElapsed=Math.min(introDuration,introElapsed+.1);if(Math.abs(introElapsed-2)<.051)playSfx('trainMove',.22);renderIntroFrame();if(introElapsed>=introDuration)finishIntro()}
function toggleIntro(){if(introElapsed>=introDuration){introElapsed=0}introPlaying=!introPlaying;stopIntroTimer();if(introPlaying)introTimer=setInterval(tickIntro,100);renderIntroFrame()}
function replayIntro(){stopIntroTimer();introElapsed=0;introPlaying=true;renderIntroFrame();introTimer=setInterval(tickIntro,100)}
function showIntro(){
 lastIntroSlide=''
 $('home').hidden=true;$('app').hidden=false;$('gameView').hidden=true;$('miniView').hidden=true;$('certificate').hidden=true;$('gachaView').hidden=true;$('introView').hidden=false;$('phaseBadge').textContent='片頭影片';$('progressBar').style.width='0%';introElapsed=0;introPlaying=false;if(soundOn)playMusic('intro');renderIntroFrame()
}
function openMission(){const dialog=$('missionDialog');if(!dialog||dialog.open)return;dialog.hidden=false;if(typeof dialog.showModal==='function')dialog.showModal()}
function closeMission(){if(!state)return;state.started=true;save();const dialog=$('missionDialog');if(dialog?.open)dialog.close();else if(dialog)dialog.hidden=true;$('gameView').hidden=false;draw()}
function showGame(){ $('home').hidden=true;$('app').hidden=false;$('miniView').hidden=true;$('certificate').hidden=true;$('gachaView').hidden=true;renderStory();if(state.started){const dialog=$('missionDialog');if(dialog?.open)dialog.close();$('introView').hidden=true;$('gameView').hidden=false;setCommon();draw()}else{$('introView').hidden=true;$('gameView').hidden=true;$('phaseBadge').textContent='準備出發';$('progressBar').style.width='0%';openMission()} }
function startGame(e){e?.preventDefault();const name=safeName($('playerName').value);if(!name){$('playerName').focus();return}const had=!!localStorage.getItem(lessonKey+name);loadState(name);if(!had)state.started=false;save();showGame();beep(520)}
function resetGame(){if(!confirm('重新挑戰會開啟新的本輪進度，但不會刪除已收藏的公仔。確定嗎？'))return;state=freshState();state.started=false;activeScene=0;sceneOpen=false;save();showGame()}
function sceneHeader(scene,readOnly=false){
 const intro=$('stageIntro');clear(intro);text(intro,'div',`${scene.name}　${scene.range}`,'kicker');text(intro,'h2',readOnly?'已完成的閱讀紀錄':`第 ${state.sceneIndex+1} 幕・${scene.name}`);text(intro,'p',readOnly?'可從主地圖回看本幕已開啟的橘子線索。':'請依課文先後點選場景中的橘子；每顆橘子開啟一張關鍵線索。')
 $('stageArt').src=scene.image;$('stageArt').alt=scene.name
}
function focusClue(sceneIdx,clueIdx){const card=document.querySelector(`[data-clue-card="${sceneIdx}-${clueIdx}"]`);if(card){card.scrollIntoView({behavior:'smooth',block:'nearest'});card.focus({preventScroll:true})}}
function renderSceneHotspots(scene,sceneIdx,readOnly){
 const host=$('stageHotspots');clear(host);const progress=Math.min(state.clueProgress[sceneIdx]||0,scene.clues.length);const spots=scene.hotspots||[];const visible=readOnly?scene.clues.length:Math.min(progress+1,scene.clues.length);const keepOrange=scene.id==='scene-3'
 spots.slice(0,visible).forEach((spot,i)=>{const c=scene.clues[i];const unlocked=i<progress||readOnly;if(keepOrange||!unlocked){const b=document.createElement('button');b.type='button';b.className=`orange-hotspot ${unlocked?'read':'next'}`;b.style.left=`${spot.x}%`;b.style.top=`${spot.y}%`;b.setAttribute('aria-label',unlocked?`重看第${i+1}張橘子關鍵線索：${c.title}`:`開啟第${i+1}張橘子關鍵線索：${c.title}`);const img=document.createElement('img');img.src=clueArt;img.alt='橘子線索';b.append(img);b.onclick=()=>{if(unlocked){focusClue(sceneIdx,i);return}state.clueProgress[sceneIdx]=Math.min(progress+1,scene.clues.length);state.lastFeedback=null;if(sceneIdx===1&&i===1)playSfx('windowOpen',.3);else if(sceneIdx===0&&i===0)playSfx('clog',.22);save();beep(660);draw()};host.append(b)}if(unlocked){const card=document.createElement('article');card.className=`orange-clue-message ${spot.messagePosition||'below'}`;card.style.left=`${spot.x}%`;card.style.top=`${spot.y}%`;card.dataset.clueCard=`${sceneIdx}-${i}`;text(card,'div',`關鍵線索 ${i+1}　${c.evidence}`,'evidence');text(card,'h3',c.title);text(card,'p',c.text);host.append(card)}})
}
function renderSceneClues(scene,sceneIdx,readOnly){
 const clues=$('clueList');clear(clues);clues.hidden=true;const progress=Math.min(state.clueProgress[sceneIdx]||0,scene.clues.length);const hint=$('stageHint');clear(hint);hint.hidden=false;if(readOnly)text(hint,'span',scene.id==='scene-3'?'本幕線索已開啟；四顆橘子保留在圖上，關鍵訊息依序顯示在指定位置。':'本幕線索已開啟，橘子已轉成場景內的關鍵訊息。');else if(progress<scene.clues.length)text(hint,'span',progress?`已開啟 ${progress} / ${scene.clues.length} 顆橘子；${scene.id==='scene-3'?'已點橘子仍留在雪地圖上，下一顆橘子已出現。':'前一顆已轉成關鍵訊息，下一顆橘子已出現。'}`:'請點選圖中的第一顆橘子，開啟第 1 張關鍵線索。');else text(hint,'span',scene.id==='scene-3'?'四顆橘子線索已全部開啟；橘子仍在原位，旁邊與上下方已放入關鍵訊息。':'本幕橘子線索已全部開啟；心智圖已整理目前讀到的閱讀證據。');renderSceneMindmap()
}
function openMindmapClue(sceneIdx,clueIdx){activeScene=sceneIdx;sceneOpen=true;draw();requestAnimationFrame(()=>focusClue(sceneIdx,clueIdx))}
function renderMindmapNodes(parent,branch,parentId,progress,sceneIdx,interactive=true){
 const nodes=branch.nodes.filter(n=>(n.parent||null)===parentId&&n.clue<progress);if(!nodes.length)return
 const list=document.createElement('ul');list.className='mindmap-global-list';parent.append(list)
 nodes.forEach(node=>{const li=document.createElement('li');const b=document.createElement(interactive?'button':'div');if(interactive)b.type='button';b.className='mindmap-global-node '+(node.parent?'leaf':'group');b.dataset.mindmapNode=node.id;b.dataset.mindmapParent=node.parent||'';b.textContent=node.label;b.title=`回看第 ${node.clue+1} 條線索`;b.setAttribute('aria-label',`回看${lesson.scenes[sceneIdx].name}第${node.clue+1}條線索：${node.label}`);if(interactive)b.onclick=()=>openMindmapClue(sceneIdx,node.clue);li.append(b);renderMindmapNodes(li,branch,node.id,progress,sceneIdx,interactive);list.append(li)})
}
const mindmapBranchColors={
 'top-right':'#2f7b36',
 'bottom-right':'#3c6e9e',
 'bottom-left':'#d8752e',
 'top-left':'#b23b86'
}
function drawMindmapPath(svg,from,to,rootRect,color,width,opacity=1){
 const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
 const p1={x:a.left+a.width/2-rootRect.left,y:a.top+a.height/2-rootRect.top},p2={x:b.left+b.width/2-rootRect.left,y:b.top+b.height/2-rootRect.top};
 const dx=p2.x-p1.x,dy=p2.y-p1.y,bend=Math.max(24,Math.min(150,Math.hypot(dx,dy)*.3));let c1,c2;
 if(Math.abs(dx)>=Math.abs(dy)){const s=dx>=0?1:-1;c1={x:p1.x+s*bend,y:p1.y+dy*.12};c2={x:p2.x-s*bend,y:p2.y-dy*.12}}
 else{const s=dy>=0?1:-1;c1={x:p1.x+dx*.12,y:p1.y+s*bend};c2={x:p2.x-dx*.12,y:p2.y-s*bend}}
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',`M ${p1.x} ${p1.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p2.x} ${p2.y}`);path.setAttribute('stroke',color);path.setAttribute('stroke-width',String(width));path.setAttribute('opacity',String(opacity));path.setAttribute('fill','none');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');path.style.stroke=color;path.style.strokeWidth=`${width}px`;path.style.opacity=String(opacity);svg.append(path)
}
function drawMindmapCurves(radial,svg){
 if(!radial||!svg)return;const rootRect=radial.getBoundingClientRect();if(rootRect.width<1||rootRect.height<1)return;clear(svg);svg.setAttribute('viewBox',`0 0 ${rootRect.width} ${rootRect.height}`);svg.setAttribute('preserveAspectRatio','none');
 const center=radial.querySelector('.mindmap-global-center');if(!center)return;
 radial.querySelectorAll('.mindmap-global-branch').forEach(branch=>{const title=[...branch.children].find(e=>e.classList.contains('mindmap-global-branch-title'));if(!title)return;const color=mindmapBranchColors[branch.classList[1]]||'#d9a45a';drawMindmapPath(svg,center,title,rootRect,color,7,.9);const nodes=[...branch.querySelectorAll('[data-mindmap-node]')],byId=new Map(nodes.map(n=>[n.dataset.mindmapNode,n]));nodes.forEach(node=>drawMindmapPath(svg,byId.get(node.dataset.mindmapParent)||title,node,rootRect,color,node.classList.contains('group')?4:2.5,.82))})
}
function scheduleMindmapCurves(){requestAnimationFrame(()=>document.querySelectorAll('.mindmap-radial').forEach(radial=>drawMindmapCurves(radial,radial.querySelector('.mindmap-lines'))))}
function mindmapImageRect(svg,x,y,w,h,fill='white'){
 const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');rect.setAttribute('x',x);rect.setAttribute('y',y);rect.setAttribute('width',w);rect.setAttribute('height',h);rect.setAttribute('fill',fill);svg.append(rect);return rect
}
function mindmapImageEllipse(svg,cx,cy,rx,ry,fill='white'){
 const ellipse=document.createElementNS('http://www.w3.org/2000/svg','ellipse');ellipse.setAttribute('cx',cx);ellipse.setAttribute('cy',cy);ellipse.setAttribute('rx',rx);ellipse.setAttribute('ry',ry);ellipse.setAttribute('fill',fill);svg.append(ellipse);return ellipse
}
function mindmapImagePath(svg,d,fill='white'){
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);path.setAttribute('fill',fill);svg.append(path);return path
}
function renderMindmapImage(host,progresses,interactive=true,full=false){
 const shell=text(host,'div','','mindmap-image-shell'),art=text(shell,'div','','mindmap-artboard');art.style.setProperty('--mindmap-ratio',`${mindmapImageSize.width}/${mindmapImageSize.height}`)
 if(full){const image=document.createElement('img');image.className='mindmap-art-full';image.src=mindmapImage;image.alt='〈橘子〉四幕完整心智圖';art.append(image);return shell}
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','mindmap-art-svg');svg.setAttribute('viewBox',`0 0 ${mindmapImageSize.width} ${mindmapImageSize.height}`);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('role','img');svg.setAttribute('aria-label','〈橘子〉四幕心智圖')
 const defs=document.createElementNS('http://www.w3.org/2000/svg','defs'),clip=document.createElementNS('http://www.w3.org/2000/svg','clipPath'),clipId=`mindmap-clip-${Date.now()}-${Math.random().toString(36).slice(2)}`;clip.setAttribute('id',clipId);clip.setAttribute('clipPathUnits','userSpaceOnUse');
 if(full){mindmapImageRect(clip,0,0,mindmapImageSize.width,mindmapImageSize.height)}else{mindmapImageEllipse(clip,835,470,132,122);mindmapPlan.branches.forEach((branch,sceneIdx)=>{const progress=Math.min(progresses[sceneIdx]||0,mindmapRevealZones[sceneIdx].length);for(let clueIdx=0;clueIdx<progress;clueIdx++){const [x,y,w,h]=mindmapRevealZones[sceneIdx][clueIdx];mindmapImageRect(clip,x,y,w,h)}})}
 defs.append(clip);svg.append(defs);const image=document.createElementNS('http://www.w3.org/2000/svg','image');image.setAttribute('href',mindmapImage);image.setAttribute('x','0');image.setAttribute('y','0');image.setAttribute('width',mindmapImageSize.width);image.setAttribute('height',mindmapImageSize.height);image.setAttribute('preserveAspectRatio','none');image.setAttribute('clip-path',`url(#${clipId})`);svg.append(image);art.append(svg)
 if(!full){mindmapPlan.branches.forEach((branch,sceneIdx)=>{const progress=Math.min(progresses[sceneIdx]||0,mindmapRevealZones[sceneIdx].length);if(progress===0){const [x,y,w,h]=mindmapRevealZones[sceneIdx][0];const lock=text(art,`div`,`第${sceneIdx+1}幕尚未進入`,'mindmap-image-lock');lock.style.left=`${x/mindmapImageSize.width*100}%`;lock.style.top=`${y/mindmapImageSize.height*100}%`;lock.style.width=`${w/mindmapImageSize.width*100}%`;lock.style.height=`${Math.min(100-y/mindmapImageSize.height*100-2,h/mindmapImageSize.height*100)}%`;lock.style.setProperty('--branch-color',mindmapBranchColors[branch.position])}if(interactive){for(let clueIdx=0;clueIdx<progress;clueIdx++){const [x,y,w,h]=mindmapRevealZones[sceneIdx][clueIdx],hotspot=document.createElement('button');hotspot.type='button';hotspot.className='mindmap-image-hotspot';hotspot.style.left=`${x/mindmapImageSize.width*100}%`;hotspot.style.top=`${y/mindmapImageSize.height*100}%`;hotspot.style.width=`${w/mindmapImageSize.width*100}%`;hotspot.style.height=`${h/mindmapImageSize.height*100}%`;hotspot.setAttribute('aria-label',`回看${branch.label}第${clueIdx+1}條線索`);hotspot.onclick=()=>openMindmapClue(sceneIdx,clueIdx);art.append(hotspot)}}})}
 return shell
}
function renderSceneMindmap(){
 let host=$('mindmap');if(!host){host=document.createElement('section');host.id='mindmap';host.className='mindmap';$('clueList')?.after(host)}
 clear(host);host.hidden=false;const allScenesFinished=state.sceneDone.every(Boolean);text(host,'div',allScenesFinished?'四幕已完成・完整閱讀整理':'依線索逐步長出的閱讀整理','kicker');text(host,'h3','〈橘子〉心智圖');text(host,'p',allScenesFinished?'四幕線索皆已解鎖，完整心智圖已展開。':'心智圖底圖採用已確認的完整圖稿；每幕會隨線索逐區揭開。','small');renderMindmapImage(host,state.clueProgress,true,allScenesFinished)
}
function renderFullMindmapPreview(){
 let host=$('mindmap');if(!host){host=document.createElement('section');host.id='mindmap';host.className='mindmap'}
 // 預覽模式會隱藏 stageScene；心智圖需掛在同一側欄、但位於隱藏場景之外，才能正常顯示。
 const previewAnchor=$('stageScene');if(previewAnchor&&host.parentElement!==previewAnchor.parentElement)previewAnchor.after(host);else if(!host.parentElement)$('sceneColumn')?.append(host)
 clear(host);host.hidden=false;text(host,'div','四幕全展開・版面調整預覽','kicker');text(host,'h3','〈橘子〉心智圖');text(host,'p','這是已確認的完整圖稿；正式遊戲會沿用同一張圖，依線索逐區揭開。','small');renderMindmapImage(host,[5,5,4,4],false,true)
}
function showMindmapPreview(){
 $('home').hidden=true;$('app').hidden=false;$('introView').hidden=true;$('gameView').hidden=false;$('miniView').hidden=true;$('certificate').hidden=true;$('gachaView').hidden=true;$('phaseBadge').textContent='心智圖全展開預覽';$('progressBar').style.width='100%';showSceneOnly();$('backToMapBtn').hidden=true;clear($('stageIntro'));text($('stageIntro'),'div','四幕全展開預覽・待教師調整','kicker');text($('stageIntro'),'h2','先確認分支、關鍵詞與版面');text($('stageIntro'),'p','目前是純心智圖預覽；各幕主圖中的橘子線索圖，會在正式遊戲進入幕後顯示並可點選。','small');const back=text($('stageIntro'),'button','回到正式遊戲');back.className='primary';back.onclick=()=>{location.href=location.pathname};$('stageScene').hidden=true;$('task').hidden=true;$('storyText')?.closest('.panel')?.setAttribute('hidden','');renderFullMindmapPreview()
}
function drawMain(){
 $('phaseBadge').textContent=`第 ${Math.min(state.sceneIndex+1,4)} 幕`;$('gameView').hidden=false;$('miniView').hidden=true;$('certificate').hidden=true;$('gachaView').hidden=true
 if(!sceneOpen){showMapOnly();$('backToMapBtn').hidden=true;$('mapNote').textContent='請點選主地圖上的幕標記，進入各幕關卡。';setCommon();return}
 showSceneOnly();$('backToMapBtn').hidden=false
 const idx=Math.min(activeScene,3),scene=lesson.scenes[idx],readOnly=idx!==state.sceneIndex
 sceneHeader(scene,readOnly);renderSceneHotspots(scene,idx,readOnly);renderSceneClues(scene,idx,readOnly)
 const task=$('task');clear(task)
 if(readOnly){text(task,'div','本幕已完成','qmeta');text(task,'p','返回目前關卡，繼續沿著雪地鐵道前進。');const b=text(task,'button','回到目前關卡');b.className='primary';b.onclick=()=>{activeScene=state.sceneIndex;draw()};$('mapNote').textContent='這是已完成的幕，可回看證據，但不能跳過目前關卡。';setCommon();return}
 $('mapNote').textContent=`目前：${scene.name}。線索必須依第${scene.range.replace('第','').replace('段','')}的文本順序開啟。`
  if(state.clueProgress[idx]<scene.clues.length){text(task,'div','先完成車窗取景','qmeta');text(task,'h3',`還有 ${scene.clues.length-state.clueProgress[idx]} 顆橘子待點開`);text(task,'p','點開目前橘子後，它會在原位置變成關鍵訊息；下一顆才會出現。');setCommon();return}
 const qid=sceneQuestions[idx][state.sceneQIndex],q=getQuestion(qid)
 if(!q){text(task,'div','本幕完成','qmeta');text(task,'h3','證據已經接上了。');const b=text(task,'button','回到主地圖');b.className='primary';b.onclick=()=>{state.sceneDone[idx]=true;state.sceneIndex=idx+1;state.sceneQIndex=0;activeScene=Math.min(state.sceneIndex,3);state.lastFeedback=null;state.returnToMap=true;sceneOpen=false;if(idx===3)state.errorIndex=0;save();draw()};setCommon();return}
 renderQuestion(task,q,false)
 setCommon()
}
function renderQuestion(host,q,retry){
 text(host,'div',`${retry?'錯題訂正':'閱讀題'}　／　${q.stage}　／　${q.level}`,'qmeta');text(host,'h3',q.ask);text(host,'p',`目標：${q.goal}`,'small');const box=text(host,'div','','choices')
 q.choices.forEach((choice,i)=>{const b=text(box,'button',`${String.fromCharCode(65+i)}. ${choice}`);b.type='button';if(!retry&&state.lastFeedback?.qid===q.id){b.disabled=true;b.classList.toggle('correct',i===q.correct);b.classList.toggle('wrong',i===state.lastFeedback.selected)}if(retry&&state.errorFeedback?.qid===q.id){b.disabled=true;b.classList.toggle('correct',i===q.correct);b.classList.toggle('wrong',i===state.errorFeedback.selected)}b.onclick=()=>answerQuestion(q,i,retry)})
 const feedback=retry?state.errorFeedback?.qid===q.id?state.errorFeedback: null:state.lastFeedback?.qid===q.id?state.lastFeedback:null
 if(feedback){const f=text(host,'div','','feedback');text(f,'strong',feedback.ok?'答對了！':'需要再看一次證據。');text(f,'p',feedback.ok?'你已把原文證據接回這一題。':`你選的是「${q.choices[feedback.selected]}」。${q.reasons[feedback.selected]}`);if(!feedback.ok)text(f,'p',retry?'本題仍保留在錯題集；必須答對，才能前往下一題。':'本題已加入錯題集；答對前不能前進。','wrong-lock');text(f,'p',`正解：${q.choices[q.correct]}。${q.reasons[q.correct]}`);const ev=text(f,'div',`原文依據：第 ${q.evidence.join('、')} 段`,'evidence-box');text(ev,'span',q.evidence.map(n=>lesson.text[n-1]).join(' '));const row=text(host,'div','','next-row');const nextLabel=retry?(feedback.ok?'訂正下一題':'再試一次'):(feedback.ok?(state.sceneQIndex+1<sceneQuestions[state.sceneIndex].length?'下一題':'完成本幕'):'回到本題重答');const b=text(row,'button',nextLabel);b.className=feedback.ok?'primary':'warn';b.onclick=()=>{if(retry){state.errorFeedback=null;if(state.errorIndex>=state.wrong.length)state.errorIndex=0}else{state.lastFeedback=null;if(feedback.ok&&state.sceneQIndex<sceneQuestions[state.sceneIndex].length)state.sceneQIndex++}save();draw()}}
}
function answerQuestion(q,selected,retry){const ok=selected===q.correct;if(retry){if(ok)state.wrong=state.wrong.filter(id=>id!==q.id);state.errorFeedback={qid:q.id,selected,ok};}else{if(!(q.id in state.first))state.first[q.id]=ok;if(!ok&&!state.wrong.includes(q.id))state.wrong.push(q.id);state.lastFeedback={qid:q.id,selected,ok}}save();beep(ok?760:220);draw()}
function renderSpecialShell(title,sub,image=lesson.scenes[3].image){showSceneOnly();$('backToMapBtn').hidden=true;$('gameView').hidden=false;$('miniView').hidden=true;$('certificate').hidden=true;$('gachaView').hidden=true;$('phaseBadge').textContent=title;$('stageArt').src=image;$('stageArt').alt=title;clear($('stageHotspots'));clear($('stageHint'));$('stageHint').hidden=true;const mindmap=$('mindmap');if(mindmap){if(allMainDone()){renderSceneMindmap()}else{clear(mindmap);mindmap.hidden=true}}const intro=$('stageIntro');clear(intro);text(intro,'div',sub,'kicker');text(intro,'h2',title);$('clueList').hidden=true;setCommon()}
function renderError(){renderSpecialShell('錯題關：回到車窗找證據','本輪答錯題目的補救站',lesson.scenes[0].image);$('errorMarker').hidden=false;$('mapNote').textContent='錯題站只在本輪有答錯時出現；每題訂正後才會從清單移除。';const task=$('task');clear(task);const ids=currentWrong();if(!ids.length){draw();return}const q=getQuestion(ids[Math.min(state.errorIndex,ids.length-1)]);text(task,'div',`待訂正 ${ids.length} 題　／　目前第 ${Math.min(state.errorIndex+1,ids.length)} 題`,'qmeta');renderQuestion(task,q,true)}
function renderHidden(){
 renderSpecialShell('隱藏關：如果只看外表','把直接明示、文字推論與證據不足分開',lesson.scenes[2].image)
 $('mapNote').textContent='隱藏關不看速度，只檢查你是否能讓判斷停在原文證據上。'
 const task=$('task');clear(task);text(task,'div','隱藏關題目確認','qmeta');text(task,'h3','六題判讀題已重新顯示');text(task,'p','請逐題確認題幹，再為每張卡選一個分類；檢查後會在題目旁標示判讀結果。','small')
 const grid=text(task,'div','','hidden-grid')
 lesson.hiddenCards.forEach((c,i)=>{
   const checked=state.hiddenResults&&Object.prototype.hasOwnProperty.call(state.hiddenResults,c.id)
   const correct=checked&&state.hiddenResults[c.id]===true
   const row=text(grid,'div','',`hidden-card${checked?(correct?' correct':' wrong'):''}`)
   const main=text(row,'div','','hidden-card-main');text(main,'p',c.statement)
   const select=document.createElement('select');select.setAttribute('aria-label',c.statement);[['','選分類'],['課文明示','直接明示'],['合理推論','文字推論'],['證據不足','證據不足']].forEach(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;select.append(o)});if(state.hiddenAnswers[c.id])select.value=state.hiddenAnswers[c.id];select.disabled=state.hiddenDone;select.onchange=()=>{state.hiddenAnswers[c.id]=select.value;state.hiddenResults=null;save();draw()};row.append(select)
   if(checked)text(row,'div',correct?'✓ 判讀正確':`✗ 判讀錯誤：${c.why}`,`hidden-result ${correct?'correct':'wrong'}`)
 })
 const status=state.hiddenResults?text(task,'div','','feedback'):null
 if(status){const total=lesson.hiddenCards.length,good=lesson.hiddenCards.filter(c=>state.hiddenResults[c.id]===true).length;text(status,'strong',good===total?'判讀完成！':`目前 ${good} / ${total} 題正確；紅色題目請重新判讀。`)}
 const b=text(task,'button',state.hiddenDone?'已完成隱藏關':'檢查判讀');b.className='primary';b.disabled=state.hiddenDone;b.onclick=()=>{const result={};lesson.hiddenCards.forEach(c=>result[c.id]=state.hiddenAnswers[c.id]===c.answer);state.hiddenResults=result;if(Object.values(result).every(Boolean))state.hiddenDone=true;save();beep(state.hiddenDone?820:240);draw()}
}
function placeReviewCard(value,targetIndex=null){if(state.reviewDone)return;const slots=Array.isArray(state.reviewSlots)?state.reviewSlots:[];if(slots.length>=lesson.reviewOrder.length||slots.includes(value))return;if(targetIndex!==null&&targetIndex>slots.length)return;state.reviewSlots=targetIndex===null?[...slots,value]:[...slots.slice(0,targetIndex),value,...slots.slice(targetIndex)];state.reviewIndex=state.reviewSlots.length;state.reviewFeedback='';if(state.reviewSlots.length===lesson.reviewOrder.length){const ok=state.reviewSlots.every((v,i)=>v===lesson.reviewOrder[i]);state.reviewFeedback=ok?'排序正確，五個心境已依全文順序接回證據。':'順序還需要調整；點選空格中的字卡可移回，再重新排列。';if(ok){state.reviewDone=true;state.reviewTransitionUntil=Date.now()+3000}}save();beep(state.reviewDone?820:700);draw();if(state.reviewDone)setTimeout(()=>{state.reviewTransitionUntil=0;save();draw()},3000)}
function removeReviewCard(index){if(state.reviewDone)return;const slots=Array.isArray(state.reviewSlots)?state.reviewSlots:[];state.reviewSlots=slots.filter((_,i)=>i!==index);state.reviewIndex=state.reviewSlots.length;state.reviewFeedback='';save();beep(260);draw()}
function renderReview(){
 renderSpecialShell('複習：車窗證據快照','把心境節點依照全文順序接回證據',lesson.scenes[3].image)
 $('mapNote').textContent='依全文先後把心境字卡放入箭頭空格；點選已放入的字卡可以移回重排。'
 const task=$('task');clear(task);const slots=Array.isArray(state.reviewSlots)?state.reviewSlots:[];text(task,'div',`心境排序　${slots.length}/${lesson.reviewOrder.length}`,'qmeta');text(task,'h3','把心境節點依照全文順序接回證據');text(task,'p','點選下方字卡，依序放入箭頭空格；若要調整，點選空格中的字卡即可移回。','small')
 const chain=text(task,'div','','review-slots')
 lesson.reviewOrder.forEach((_,i)=>{const slot=text(chain,'div','','review-slot');slot.dataset.reviewSlot=i;if(!slots[i]){slot.ondragover=e=>e.preventDefault();slot.ondrop=e=>{e.preventDefault();const value=e.dataTransfer?.getData('text/plain');if(value)placeReviewCard(value,i)}}if(slots[i]){const b=text(slot,'button',slots[i]);b.type='button';b.title='點選移回字卡';b.disabled=state.reviewDone;b.onclick=()=>removeReviewCard(i)}else text(slot,'span',`空格 ${i+1}`,'review-empty');if(i<lesson.reviewOrder.length-1)text(chain,'span','→','review-arrow')})
 if(!state.reviewDone){text(task,'div','可移動字卡（可點選，也可拖曳到下一個空格）','qmeta');const bank=text(task,'div','','review-bank');const reviewBankOrder=[...lesson.reviewOrder].reverse();reviewBankOrder.forEach(v=>{if(!slots.includes(v)){const b=text(bank,'button',v);b.type='button';b.draggable=true;b.ondragstart=e=>e.dataTransfer?.setData('text/plain',v);b.onclick=()=>placeReviewCard(v)}})}
 if(state.reviewFeedback)text(task,'div',state.reviewFeedback,'feedback')
 if(!state.reviewDone&&slots.length===lesson.reviewOrder.length){const reset=text(task,'button','重新放置');reset.className='primary';reset.type='button';reset.onclick=()=>{state.reviewSlots=[];state.reviewIndex=0;state.reviewFeedback='請重新放置五個心境字卡，排成正確順序後才能過關。';save();beep(420);draw()}}
 if(state.reviewDone){const proof=text(task,'div','','review-proof');text(proof,'strong',state.reviewTransitionUntil>Date.now()?'排序完成，3 秒後進入雪地採果籃':'心境 → 原文證據');lesson.reviewOrder.forEach((v,i)=>text(proof,'div',`${v} → ${lesson.reviewEvidence[i]}`))}
}
const miniBackgroundArt='04_美術素材/第二批/I10_最後小遊戲_雪地採果籃.png'
const miniGirlArt='04_美術素材/第二批/G11_最後小遊戲_主角女孩_去背.png'
const miniBasketArt='04_美術素材/第二批/G12_最後小遊戲_果籃.png'
const miniPath=[{x:0,y:7},{x:1,y:7},{x:2,y:7},{x:2,y:6},{x:3,y:6},{x:4,y:6},{x:4,y:5},{x:5,y:5},{x:6,y:5},{x:6,y:4},{x:7,y:4},{x:8,y:4},{x:8,y:3},{x:9,y:3},{x:10,y:3},{x:10,y:2},{x:11,y:2}]
const miniPathKeys=new Set(miniPath.map(p=>`${p.x},${p.y}`))
const miniSpots=[{x:1,y:7},{x:4,y:5},{x:6,y:4},{x:9,y:3},{x:10,y:2}]
function isMiniPath(x,y){return x>=0&&x<12&&y>=0&&y<8}
function ensureMiniQuestionOrder(){if(!Array.isArray(state.mini.questionOrder)||state.mini.questionOrder.length!==lesson.basketQuestions.length){const order=lesson.basketQuestions.map((_,i)=>i);for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}state.mini.questionOrder=order;save()}}
function normalizeMiniPosition(){if(!isMiniPath(state.mini.x,state.mini.y)){state.mini.x=0;state.mini.y=7;save()}}
function moveMini(dx,dy){if(phase()!=='mini'||state.mini.questionOpen||state.mini.done)return;normalizeMiniPosition();const nx=state.mini.x+dx,ny=state.mini.y+dy;if(!isMiniPath(nx,ny)){beep(180);return}state.mini.x=nx;state.mini.y=ny;playSfx('snowStep',.2);const idx=miniSpots.findIndex((p,i)=>!state.mini.collectedSpots.includes(i)&&p.x===state.mini.x&&p.y===state.mini.y);if(idx>=0){ensureMiniQuestionOrder();state.mini.activeSpot=idx;state.mini.questionOpen=true;playSfx('trainHorn',.18)}save();beep(350);draw()}
function renderMini(){normalizeMiniPosition();$('gameView').hidden=true;$('miniView').hidden=false;$('certificate').hidden=true;$('gachaView').hidden=true;$('phaseBadge').textContent='最後小遊戲';setCommon();const host=$('miniView');clear(host);text(host,'div','最後小遊戲・五顆橘子的閱讀收束','kicker');text(host,'h2','雪地採果籃');text(host,'p','沿著雪地上崎嶇折返的小路，用方向鍵、WASD 或下方按鈕移動主角。撿到橘子後答對題目，橘子才會放進籃子；答錯只能重新作答，不能前進。');const layout=text(host,'div','','mini-layout');const left=text(layout,'div');const board=text(left,'div','','snow-board');for(let y=0;y<8;y++)for(let x=0;x<12;x++){const c=text(board,'div','',`cell${isMiniPath(x,y)?' path-cell':''}`);if(state.mini.x===x&&state.mini.y===y)text(c,'span','👧','player');const spot=miniSpots.findIndex(p=>p.x===x&&p.y===y);if(spot>=state.mini.collected)text(c,'span','🍊','orange-spot')}const pad=text(left,'div','','dir-pad');[['↑',0,-1],['←',-1,0],['↓',0,1],['→',1,0]].forEach(([label,dx,dy])=>{const b=text(pad,'button',label);b.type='button';b.onclick=()=>moveMini(dx,dy)});const side=text(layout,'aside','','mini-side');text(side,'div',`果籃：${state.mini.collected} / 5 顆橘子`,'basket-count');text(side,'p','沿崎嶇小路逐顆收集：敘事安排、場景視角、色彩意象、語句關係與反覆細節。');text(side,'div',state.mini.collected?'已放入的橘子：'+'🍊'.repeat(state.mini.collected):'先沿路移動主角去找橘子。','mini-log');const basket=text(side,'div','','basket-display');basket.setAttribute('aria-label',`右下方果籃，已放入 ${state.mini.collected} 顆橘子`);const basketImage=document.createElement('img');basketImage.src=miniBasketArt;basketImage.alt='採果籃';basketImage.draggable=false;basketImage.className='basket-art';basket.append(basketImage);text(basket,'div',state.mini.collected?'🍊'.repeat(state.mini.collected):'','basket-oranges');if(state.mini.questionOpen){const q=lesson.basketQuestions[state.mini.collected];const qbox=text(side,'div','','mini-question');text(qbox,'h3',q.ask);const ch=text(qbox,'div','','choices');q.choices.forEach((v,i)=>{const b=text(ch,'button',v);b.onclick=()=>{if(i===q.correct){state.mini.collected++;state.mini.questionOpen=false;state.mini.feedback=`證據接上了：${q.evidence}`;if(state.mini.collected>=5)state.mini.done=true;save();beep(780);draw()}else{state.mini.feedback=`答錯，橘子尚未放入籃子，請重新作答。${q.evidence}`;save();beep(220);draw()}}})}if(state.mini.feedback)text(side,'div',state.mini.feedback,'feedback');if(state.mini.done){const b=text(side,'button','查看通關證書');b.className='primary';b.onclick=()=>{state.certificateShown=true;save();draw()}}}
function renderMiniWithArt(){
  normalizeMiniPosition();
  ensureMiniQuestionOrder();
  $('gameView').hidden=true;$('miniView').hidden=false;$('certificate').hidden=true;$('gachaView').hidden=true;
  $('phaseBadge').textContent='最後小遊戲';setCommon();
  const host=$('miniView');clear(host);
  text(host,'div','最後小遊戲・五顆橘子的閱讀收束','kicker');
  text(host,'h2','雪地採果籃');
  text(host,'p','沿著雪地主圖上的崎嶇小路，用方向鍵、WASD 或下方按鈕移動女孩。碰到五顆橘子後逐題回答深度閱讀理解題，答對才會獲得橘子；答錯必須重新作答。');
  const layout=text(host,'div','','mini-layout');
  const left=text(layout,'div');
  const board=text(left,'div','','snow-board');
  board.style.backgroundImage=`url("${miniBackgroundArt}")`;
  board.style.setProperty('--mini-light',String(Math.min(1,state.mini.collectedSpots.length/5)));
  board.setAttribute('aria-label','雪地崎嶇小路與橘子主圖');
  for(let y=0;y<8;y++)for(let x=0;x<12;x++){
    const c=text(board,'div','',`cell${isMiniPath(x,y)?' path-cell':''}`);
    if(state.mini.x===x&&state.mini.y===y){
      const playerMark=text(c,'span','', 'player');playerMark.setAttribute('aria-label','主角女孩');
      const img=document.createElement('img');img.src=miniGirlArt;img.alt='主角女孩';img.draggable=false;playerMark.append(img);
    }
    const spotIndex=miniSpots.findIndex(p=>p.x===x&&p.y===y);
    if(spotIndex>=0&&!state.mini.collectedSpots.includes(spotIndex)){const orangeMark=text(c,'span','', 'orange-spot');orangeMark.setAttribute('aria-label',`可收集第 ${spotIndex+1} 顆橘子`);const orangeImage=document.createElement('img');orangeImage.src=clueArt;orangeImage.alt='橘子';orangeMark.append(orangeImage);}
  }
  const pad=text(left,'div','','dir-pad');
  [['↑',0,-1],['←',-1,0],['↓',0,1],['→',1,0]].forEach(([label,dx,dy])=>{const b=text(pad,'button',label);b.type='button';b.onclick=()=>moveMini(dx,dy)});
  const side=text(layout,'aside','','mini-side');
  text(side,'div',`果籃：${state.mini.collected} / 5 顆橘子`,'basket-count');
  text(side,'p','女孩可自由走過雪地；碰到任一橘子就開啟尚未出現的深度題。','small');
  text(side,'div',state.mini.collected?'已獲得的橘子：'+'🍊'.repeat(state.mini.collected):'先沿路移動女孩去找橘子。','mini-log');
  const basket=text(side,'div','','basket-display');basket.setAttribute('aria-label',`右下方果籃，已放入 ${state.mini.collected} 顆橘子`);const basketImage=document.createElement('img');basketImage.src=miniBasketArt;basketImage.alt='採果籃';basketImage.draggable=false;basketImage.className='basket-art';basket.append(basketImage);const basketOranges=text(basket,'div','','basket-oranges');for(let i=0;i<state.mini.collected;i++){const orangeImage=document.createElement('img');orangeImage.src=clueArt;orangeImage.alt='已獲得的橘子';basketOranges.append(orangeImage)}
  if(state.mini.questionOpen){
    const q=lesson.basketQuestions[state.mini.questionOrder[state.mini.collectedSpots.length]];const qbox=text(side,'div','','mini-question');text(qbox,'h3',q.ask);
    const ch=text(qbox,'div','','choices');
    q.choices.forEach((v,i)=>{const b=text(ch,'button',v);b.onclick=()=>{if(i===q.correct){if(!state.mini.collectedSpots.includes(state.mini.activeSpot))state.mini.collectedSpots.push(state.mini.activeSpot);state.mini.collected=state.mini.collectedSpots.length;state.mini.activeSpot=null;state.mini.questionOpen=false;state.mini.feedback=`答對，獲得橘子。證據接上了：${q.evidence}`;if(state.mini.collectedSpots.length>=5)state.mini.done=true;save();beep(780);draw()}else{state.mini.feedback=`答錯，尚未獲得橘子，請重新作答。${q.evidence}`;save();beep(220);draw()}}});
  }
  if(state.mini.feedback)text(side,'div',state.mini.feedback,'feedback');
  if(state.mini.done)text(side,'div','五顆橘子都已放入果籃，通關證書已顯示在下方。','feedback');
}
function certificateTitle(score){if(score===lesson.questions.length)return '閱讀推理大師';if(score>=8)return '冬日證據探索家';if(score>=5)return '橘色線索觀察員';return '堅持完成閱讀者'}
function certificateComment(score){if(score===lesson.questions.length)return '你能準確提取線索、連結行動與結果，並讀見主角心境的轉折。';if(score>=8)return '你善於從細節找證據，也能逐步推論人物的情感變化。';if(score>=5)return '你已掌握主要線索，能把看見的畫面與故事意義連接起來。';return '你完成了整段閱讀旅程，並願意回到證據重新思考。'}
function renderCertificate(){if(!state.certificateShown){renderMiniWithArt();$('gameView').hidden=true;$('miniView').hidden=false;$('certificate').hidden=false;$('gachaView').hidden=true;const c=$('certificate');clear(c);c.className='panel certificate-panel';const art=text(c,'div','','certificate-art');art.style.backgroundImage=`url("${certificateArt}")`;const copy=text(art,'div','','certificate-copy');const score=Object.values(state.first).filter(Boolean).length;text(copy,'div','〈橘子〉閱讀理解通關證書','cert-kicker');text(copy,'div',`玩家：${player}`,'cert-player');text(copy,'h2',certificateTitle(score));text(copy,'p',certificateComment(score));text(copy,'div',`首答答對 ${score} / ${lesson.questions.length} 題　・　已完成錯題訂正、隱藏關與複習關`,'cert-score');const b=text(c,'button','前往扭蛋機');b.className='primary';b.onclick=()=>{state.certificateShown=true;save();draw()};setCommon();return}}
function openAward(p){state.award=p.figureId;save();const host=$('gachaView');clear(host);text(host,'div','恭喜完成本課挑戰','kicker');text(host,'h2','你扭出了主角公仔！');const wrap=text(host,'div','','figure-reveal');const img=document.createElement('img');img.src=figureArt;img.alt='車窗外的女孩主角公仔';wrap.append(img);const copy=text(wrap,'div');text(copy,'div','稀有・隱藏版','rare');text(copy,'h3','車窗外的女孩');text(copy,'p','她把橘子與溫暖留在雪地旅程裡，也提醒我們不要只用外表替別人下結論。');text(copy,'div','已完成本輪公仔扭蛋。','award-note');const b=text(copy,'button','打開公仔收藏館');b.type='button';b.onclick=()=>openMuseum()}
function renderGacha(){if(machine){machine.dispose();machine=null}$('gameView').hidden=true;$('miniView').hidden=true;$('certificate').hidden=true;$('gachaView').hidden=false;$('phaseBadge').textContent='最終扭蛋';const host=$('gachaView');clear(host);const copy=text(host,'div','','gacha-copy');text(copy,'div','完成證書後才開放','kicker');text(copy,'h2','最後扭蛋：主角公仔');text(copy,'p','轉動星星旋鈕，等扭蛋落下後再親手打開。');try{const activeBook=readingCollection(localStorage,player,pool);machine=cityGacha({gameId:lesson.id,playerId:'local:'+player,roundId:state.roundId,pool,eligible:()=>state.certificateShown&&state.mini.done&&state.reviewDone&&state.hiddenDone&&!currentWrong().length,storage:localStorage,base:'05_遊戲程式/gacha/',volume:()=>soundOn?.45:0});machine.mount(host,p=>{openAward(p)},p=>{try{activeBook.record(p.gameId,p.figureId,state.roundId)}catch{}})}catch(e){text(host,'div','扭蛋機尚未準備好，請保留本輪進度後重試。','status')};setCommon()}
function showMiniPreview(){
  $('home').hidden=true;$('app').hidden=false;$('introView').hidden=true;$('gameView').hidden=true;$('miniView').hidden=false;$('certificate').hidden=true;$('gachaView').hidden=true;
  $('phaseBadge').textContent='雪地採果籃・路線預覽';$('progressBar').style.width='0%';
  const host=$('miniView');clear(host);text(host,'div','教師調整用圖稿','kicker');text(host,'h2','雪地採果籃：橘子位置');text(host,'p','橘色編號是目前五顆橘子的遊戲座標；正式遊戲不限制行走路線。請直接拖曳調整位置。','small');
  const layout=text(host,'div','','mini-layout');const left=text(layout,'div');const board=text(left,'div','','snow-board');board.style.position='relative';board.style.backgroundImage=`url("${miniBackgroundArt}")`;board.setAttribute('aria-label','雪地採果籃路線與橘子位置預覽');
  for(let y=0;y<8;y++)for(let x=0;x<12;x++){const c=text(board,'div','',`cell${isMiniPath(x,y)?' path-cell':''}`);c.style.pointerEvents='none'}
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;overflow:visible';const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('points',miniPath.map(p=>`${((p.x+.5)/12)*100},${((p.y+.5)/8)*100}`).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','transparent');line.setAttribute('stroke-width','1.5');line.setAttribute('stroke-dasharray','3 1.5');line.setAttribute('vector-effect','non-scaling-stroke');svg.append(line);board.append(svg);
  const previewSpots=miniSpots.map(p=>({...p}));let dragIndex=-1;const updateMarker=(m,p)=>{m.style.left=`${((p.x+.5)/12)*100}%`;m.style.top=`${((p.y+.5)/8)*100}%`};const marker=(x,y,label,kind,index=-1)=>{const m=text(board,'span',label,`route-preview-marker ${kind}`);m.style.cssText=`position:absolute;left:${((x+.5)/12)*100}%;top:${((y+.5)/8)*100}%;transform:translate(-50%,-50%);z-index:8;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;font-weight:900;color:#fff;background:${kind==='start'?'#397069':'#d8752e'};border:3px solid #fffaf0;box-shadow:0 2px 8px #173e4a66;cursor:${kind==='start'?'default':'grab'};touch-action:none`;if(index>=0){m.title=`拖曳第 ${index+1} 顆橘子`;m.onpointerdown=e=>{dragIndex=index;m.setPointerCapture?.(e.pointerId);m.style.cursor='grabbing';e.preventDefault()};m.onpointermove=e=>{if(dragIndex!==index)return;const r=board.getBoundingClientRect();const nx=Math.max(0,Math.min(11,Math.round((e.clientX-r.left)/r.width*12-.5)));const ny=Math.max(0,Math.min(7,Math.round((e.clientY-r.top)/r.height*8-.5)));previewSpots[index]={x:nx,y:ny};updateMarker(m,previewSpots[index]);if(coordList[index])coordList[index].textContent=`${index+1} 號橘子：第 ${nx+1} 欄／第 ${ny+1} 列`};m.onpointerup=e=>{dragIndex=-1;m.releasePointerCapture?.(e.pointerId);m.style.cursor='grab'}}return m};marker(miniPath[0].x,miniPath[0].y,'起','start');const coordList=[];previewSpots.forEach((p,i)=>marker(p.x,p.y,String(i+1),'fruit',i));
  const side=text(layout,'aside','','mini-side');text(side,'div','可拖曳調整位置','basket-count');text(side,'p','用滑鼠或手指拖曳 1–5 號橘子，右側座標會即時更新。女孩可自由走動，不受固定路線限制。','small');previewSpots.forEach((p,i)=>{const row=text(side,'div',`${i+1} 號橘子：第 ${p.x+1} 欄／第 ${p.y+1} 列`,'mini-log');coordList.push(row)});const reset=text(side,'button','重設原始位置');reset.type='button';reset.onclick=()=>{previewSpots.forEach((p,i)=>{p.x=miniSpots[i].x;p.y=miniSpots[i].y;updateMarker(board.querySelectorAll('.route-preview-marker.fruit')[i],p);coordList[i].textContent=`${i+1} 號橘子：第 ${p.x+1} 欄／第 ${p.y+1} 列`})};text(side,'p','調整完成後，請告訴我橘子編號與新位置；確認前不會改動正式遊戲。','small');const back=text(side,'button','回到正式遊戲');back.className='primary';back.onclick=()=>{location.href=location.pathname};
}
function render(){if(!state)return;if(state.returnToMap){drawMain();return}const p=phase();if(p==='intro'){showIntro();return}if(p==='main')drawMain();else if(p==='error')renderError();else if(p==='hidden')renderHidden();else if(p==='review')renderReview();else if(p==='mini')renderMiniWithArt();else if(p==='certificate')renderCertificate();else renderGacha();setCommon()}
function draw(){render()}

setupLayout();$('startForm').addEventListener('submit',startGame);$('closeMissionBtn').onclick=closeMission;$('missionDialog').addEventListener('cancel',e=>{e.preventDefault();closeMission()});$('restartBtn').onclick=resetGame;$('soundBtn').onclick=()=>{soundOn=!soundOn;if(soundOn)beep(620);else{stopSfx();stopMusic()}setCommon()};$('introPlayBtn').onclick=toggleIntro;$('introReplayBtn').onclick=replayIntro;$('introSkipBtn').onclick=finishIntro;$('introMuteBtn').onclick=()=>{soundOn=!soundOn;$('introMuteBtn').textContent=soundOn?'靜音':'取消靜音';if(soundOn){beep(620);playMusic('intro')}else{stopSfx();stopMusic()}};document.querySelectorAll('.map-marker[data-scene]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.scene);if(i<=state.sceneIndex){state.returnToMap=false;activeScene=i;sceneOpen=true;if(i===0)playSfx('trainWait',.25);else if(i===1)playSfx('windowOpen',.25);else if(i===2)playSfx('clog',.2);else if(i===3)playSfx('trainHorn',.2);draw()}});$('hiddenMarker').onclick=()=>{if(allMainDone()){state.returnToMap=false;sceneOpen=true;draw()}};$('errorMarker').onclick=()=>{if(currentWrong().length){state.returnToMap=false;sceneOpen=true;draw()}}
document.getElementById('museum')?.addEventListener('click',()=>openMuseum())
function openMuseum(){if(!museumOpen){museumOpen=installToyMuseum({playerName:()=>player,useName:v=>{loadState(safeName(v))},getBook:name=>readingCollection(localStorage,name,pool),durable:()=>true,renderToy:(art,c)=>{const img=document.createElement('img');img.src=figureArt;img.alt=c.name;art.append(img);return true}})}museumOpen()}
window.addEventListener('keydown',e=>{if(phase()!=='mini'||state.mini.questionOpen)return;const k=e.key.toLowerCase(),m={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]}[k];if(m){e.preventDefault();moveMini(...m)}})
function boot(){const query=new URLSearchParams(location.search);if(query.get('mindmap')==='preview'){showMindmapPreview();return}if(query.get('mini')==='preview'){showMiniPreview();return}showIntro()}
boot()
