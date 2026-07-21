/* 浪漫晚餐邀请：18页互动逻辑，所有资料只存于 localStorage */
const STORAGE_KEY = 'romanticDinnerInvitation_v1';
const card = document.querySelector('#card');
const backBtn = document.querySelector('#backBtn');
const restartBtn = document.querySelector('#restartBtn');
const musicBtn = document.querySelector('#musicBtn');
const bgMusic = document.querySelector('#bgMusic');
const progress = document.querySelector('#progress');
const modal = document.querySelector('#modal');
const modalText = document.querySelector('#modalText');
const modalActions = document.querySelector('#modalActions');
const state = Object.assign({step:1,name:'',answers:{},history:[]}, JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}'));
let musicStarted = false;
let reactionTimer = null;
let reactionInterval = null;
bgMusic.volume = 0.32;

const esc = value => String(value??'').replace(/[&<>'"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const who = () => esc(state.name || '那个人');
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
const optionButtons = (items, key, callback='choose') => `<div class="options">${items.map(x=>`<button class="btn" data-action="${callback}" data-key="${key}" data-value="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
const pageImages = [null,'01_love_envelope.png','02_name_card.png','03_heart_bubbles.png','04_heart_gauge.png','05_heart_question.png','06_calendar.png','07_moon_clock.png','08_table_setting.png','09_candlelight_dinner.png','10_heart_path.png','11_serving_dish.png','12_shared_dessert.png','13_drinks.png','14_cake.png','15_music.png','16_note.png','17_checklist.png','18_open_envelope.png'];
const imageTag = (file, className='hero-image') => `<img class="${className}" src="icons/${file}" alt="" aria-hidden="true">`;
const page = (title, body='', content='') => `${imageTag(pageImages[state.step])}<p class="kicker">今晚，想和谁一起吃饭？</p><h1>${title}</h1>${body?`<p>${body}</p>`:''}${content}`;
const notice = text => `<div class="notice">${text}</div>`;

function setProgress(){progress.innerHTML=Array.from({length:18},(_,i)=>`<i class="${i<state.step?'on':''}"></i>`).join('');backBtn.disabled=state.step===1;}
// 启动或暂停循环背景音乐，并记住使用者的偏好
async function setMusic(shouldPlay){
  try{
    if(shouldPlay){await bgMusic.play();musicStarted=true;musicBtn.textContent='♪';musicBtn.classList.add('playing');musicBtn.setAttribute('aria-label','暂停背景音乐');musicBtn.setAttribute('aria-pressed','true');localStorage.setItem('romanticDinnerMusic','on');}
    else{bgMusic.pause();musicBtn.textContent='♫';musicBtn.classList.remove('playing');musicBtn.setAttribute('aria-label','播放背景音乐');musicBtn.setAttribute('aria-pressed','false');localStorage.setItem('romanticDinnerMusic','off');}
  }catch(error){musicBtn.classList.add('blocked');setTimeout(()=>musicBtn.classList.remove('blocked'),400);}
}
function go(next){state.history.push(state.step);save();card.classList.add('exit');setTimeout(()=>{state.step=next;save();render();},220)}
function back(){if(!state.history.length)return;state.step=state.history.pop();save();render()}
// 根据不同选项给予妲己专属回覆
function reactionFor(key,value){
  const reactions={
    mood:[
      '妲己的期待值已经藏不住了，小本本先记上一笔：嘴硬无效。',
      '“有一点”通常翻译成“其实很多”。系统懂，妲己也懂。',
      '衣服都开始选了？妲己的小本本已经自动写下：认真准备中。',
      '只是看看？这句话已被妲己列入“可疑发言”重点观察。'
    ],
    time:[
      '黄昏很会选，妲己批准天空负责打光。',
      '刚刚好的时间，配上一份亲吻礼物申请，流程就更完整了。',
      '夜晚气氛组已上线，妲己只需要负责准时出现。',
      '时间都可以？小本本记录：这题的重点果然不是时间。'
    ],
    early:[
      '整理头发这件事先别拆穿，妲己的小本本会替他保密。',
      '手机只是道具，门口才是重点。妲己已看穿全部剧情。',
      '偷偷确认安排很合理，毕竟临场翻车会被记进小本本。',
      '表面淡定、内心彩排三遍——系统判定：很有诚意。'
    ],
    place:[
      '温暖小餐馆已入选，妲己只要负责带着好心情出席。',
      '夜景负责漂亮，聊天负责精彩，这个分工很可以。',
      '灯串加音乐，妲己认证：氛围组没有偷懒。',
      '秘密基地很安全，小本本建议列为长期观察地点。',
      '这个答案太犯规。地点退居第二，对的人直接拿满分。'
    ],
    distance:[
      '家附近很务实，妲己表示：浪漫不用先通过耐力测试。',
      '半小时刚刚好，小本本记录为“有诚意但不折腾”。',
      '为了美食愿意远征，妲己已为这份行动力加分。',
      '放心，本次邀请不含游泳项目，鞋子可以正常穿。'
    ],
    food:[
      '义大利料理收到，优雅用餐模式准备启动。',
      '日式料理已记录，妲己的小本本连摆盘都开始期待。',
      '火锅很聪明，没话题时还可以认真观察锅里。',
      '精致蔬食通过，妲己认证：清爽但气氛不能太清淡。',
      '甜点先被提名，亲吻礼物是不是也想偷偷排进菜单？',
      '把惊喜交给对方？小本本已注明：表现机会只有一次。'
    ],
    sharing:[
      '最后一口愿意留人，妲己的小本本写下：温柔分享型。',
      '一人一半最公平，妲己认证：感情与美食都要讲道理。',
      '假装不想吃？系统提醒：演技可能骗不过对面的人。',
      '先吃再赔罪，很有行动力；小本本则保留追诉权。'
    ],
    drink:[
      '咖啡已选，聊天时间可能自动延长。',
      '茶很稳，适合妲己慢慢观察对方今天有没有加分。',
      '果汁清爽，妲己批准把气氛调成轻松模式。',
      '气泡饮登场，期待值也跟着冒泡了。',
      '让对方推荐？小本本注明：这是默契加试题。',
      '有好喝的就行——很好养，但亲吻礼物不能随便省略。'
    ],
    dessert:[
      '另一个胃已成功报到，蛋糕可以放心上桌。',
      '一起分一份很刚好，小本本记录：分享会让甜度加倍。',
      '先看对方想不想吃，妲己的贴心分数悄悄上升。',
      '警报：妲己这句太甜，系统正在进行降糖处理。'
    ],
    music:[
      '钢琴曲通过，今晚的节奏请慢一点。',
      '爵士乐很会选，妲己批准气氛多一点轻松摇摆。',
      '熟悉的歌最危险，可能一听就把这个晚上记很久。',
      '聊天声当配乐？小本本记录：内容必须够精彩。',
      '交给命运随机播放，妲己只负责判断歌单有没有诚意。'
    ]
  };
  const buttons=[...card.querySelectorAll(`[data-key="${key}"]`)];
  const index=Math.max(0,buttons.findIndex(button=>button.dataset.value===value));
  return reactions[key]?.[index] || '妲己已收到答案，小本本正在认真记录。';
}
// 回覆固定停留十秒，再执行下一步
function showReaction(text,after){
  clearTimeout(reactionTimer);clearInterval(reactionInterval);
  backBtn.disabled=true;restartBtn.disabled=true;
  document.body.insertAdjacentHTML('beforeend',`<div id="reactionLayer" class="reaction-layer" role="status" aria-live="assertive"><div class="reaction-card"><p class="reaction-title">妲己专属回覆</p><p class="reaction-text">${text}</p><p class="reaction-wait"><span id="reactionSeconds">10</span> 秒后继续</p><div class="reaction-track"><div class="reaction-bar"></div></div></div></div>`);
  let seconds=10;
  reactionInterval=setInterval(()=>{seconds--;const el=document.querySelector('#reactionSeconds');if(el&&seconds>0)el.textContent=seconds;},1000);
  reactionTimer=setTimeout(()=>{clearInterval(reactionInterval);document.querySelector('#reactionLayer')?.remove();restartBtn.disabled=false;setProgress();after();},10000);
}
function choose(key,value){state.answers[key]=value;save();
  let text=reactionFor(key,value);
  if(state.step===4)text+=`<br><br><b>系统统一判定：非常期待。</b>`;
  if(state.step===8)text+=`<br><br><b>正确答案可能是：以上皆是。</b>`;
  if(state.step===9&&value.includes('对的人'))text+=`<br><br><b>浪漫值＋20，这个答案有点犯规。</b>`;
  if(state.step===12){const replies={'留给':'温柔分享型','一人一半':'美食面前，人人平等型','假装':'欲擒故纵观察型','先下手':'行动派补偿型'};const k=Object.keys(replies).find(k=>value.includes(k));text+=`<br><br><b>晚餐人格：${replies[k]}。</b>`}
  if(state.step===14&&value.includes('够甜'))text+=`<br><br><b>系统短暂停止：甜度超过安全范围。🍰</b>`;
  showReaction(text,()=>go(state.step+1));
}
function showInline(text,next){card.querySelector('.options')?.remove();card.insertAdjacentHTML('beforeend',`${notice(text)}<div class="actions"><button class="btn primary" data-action="next" data-next="${next}">继续</button></div>`)}
function showModal(text,buttons=[['知道了','close']],image=''){modalText.innerHTML=`${image?imageTag(image,'modal-image'):''}${text}`;modalActions.innerHTML=buttons.map(([label,action])=>`<button class="btn ${action==='close'?'primary':''}" data-modal="${action}">${label}</button>`).join('');modal.hidden=false}
function countdown(){card.innerHTML=`${imageTag('extra_are_you_sure.png')}<p class="kicker">再确认一下</p><h1>让我再想三秒</h1><div id="count" class="countdown">3…</div>`;let n=3;const id=setInterval(()=>{n--;document.querySelector('#count').textContent=n?`${n}…`:'想好了吗？';if(!n){clearInterval(id);setTimeout(()=>{card.innerHTML=`${imageTag('extra_are_you_sure.png')}<p class="kicker">最后确认</p><h1>想好了吗？</h1><p>其实答案好像一直都没变。</p><button class="btn primary" data-action="next" data-next="6">好，我确定</button>`},500)}},1000)}
function summary(){const a=state.answers;return `<div class="summary"><div><b>共进晚餐的人</b><span>${who()}</span></div><div><b>日期</b><span>${esc(a.date||'待决定')}</span></div><div><b>时间</b><span>${esc(a.time||'待决定')}</span></div><div><b>地点气氛</b><span>${esc(a.place||'待决定')}</span></div><div><b>料理</b><span>${esc(a.food||'待决定')}</span></div><div><b>甜点</b><span>${esc(a.dessert||'待决定')}</span></div></div>`}
function formatDate(v){if(!v)return '待决定';const [y,m,d]=v.split('-');return `${y}年${Number(m)}月${Number(d)}日`}

function render(){card.className='card';setProgress();const a=state.answers;const pages={
1:()=>page('今晚，有人想约你吃饭。','不是推销、不是诈骗，也不是要你帮忙按赞。<br>只是有一份神秘的晚餐邀请，正在等待它的主角。',`<p class="subtitle">一份看似普通，最后可能有点不普通的晚餐问卷。</p><div class="actions"><button class="btn primary" data-action="next" data-next="2">看看是谁这么大胆</button><button class="btn ghost" data-action="ignore">我先假装没看到</button></div>`,'✉'),
2:()=>page('如果可以选一个人……','你现在最想和谁一起共进一顿浪漫的晚餐？',`<input id="nameInput" class="input" maxlength="30" autocomplete="off" placeholder="请输入那个人的名字" value="${esc(state.name)}"><div class="actions"><button class="btn primary" data-action="save-name">就决定是这个人</button></div>`,'♡'),
3:()=>page(`等等，你填的是「${who()}」？`,'系统侦测到你输入名字时，<br>嘴角好像偷偷上扬了 0.3 公分。',`<div class="actions"><button class="btn primary" data-action="confirm-name">对，就是他</button><button class="btn" data-action="camera">没有！是系统看错了</button></div>`,'?'),
4:()=>page(`想到要和「${who()}」吃饭，你现在的心情是？`,'',optionButtons(['非常期待','有一点期待','表面冷静，内心已经在选衣服','我只是来看看后面会发生什么'],'mood'),'♡'),
5:()=>page(`你确定真的想和「${who()}」共进浪漫的一餐吗？`,'请慎重选择。<br>因为按下去之后，浪漫值可能会持续上升。',`<div class="actions"><button class="btn primary" data-action="confirm-romance">我确定</button><button class="btn" data-action="countdown">让我再想三秒</button></div>`,'?'),
6:()=>page('那么，哪一天最适合把时间留给彼此？','可以直接选择日期，<br>也可以先选一个比较有感觉的答案。',`${optionButtons(['最近就可以','周末比较浪漫','某个特别的日子','让邀请我的人决定'],'dateMood','date-mood')}<div id="dateArea"></div>`,'▣'),
7:()=>page('你喜欢什么时候赴约？','',optionButtons(['黄昏，看着天空慢慢变色','晚餐时间，刚刚好','夜晚，让灯光负责制造气氛',`只要是和「${state.name||'那个人'}」，时间都可以`],'time'),'☾'),
8:()=>page(`假设「${who()}」比约定时间早到……`,'你觉得他会在做什么？',optionButtons(['紧张地整理头发','假装滑手机，其实一直看门口','偷偷确认今天的安排','一脸淡定，但内心已经排演三遍'],'early'),'⌁'),
9:()=>page('这顿饭，你想在哪一种地方进行？','',optionButtons(['温暖安静的小餐馆','可以看夜景的地方','有灯串和音乐的户外座位','熟悉又自在的秘密基地','地点不重要，对的人比较重要'],'place'),'⌂'),
10:()=>page('你愿意为这顿晚餐走多远？','',optionButtons(['家附近，轻松最重要','半小时内都可以','为了美食，可以小小远征','只要别叫我游泳过去都行'],'distance'),'➜'),
11:()=>page('主角到齐了，接下来决定吃什么。','',optionButtons(['义大利料理','日式料理','火锅','精致蔬食','咖啡厅与甜点','惊喜料理，交给对方安排'],'food'),'♨'),
12:()=>page('如果桌上只剩下最后一口最好吃的料理……','',optionButtons([`留给「${state.name||'那个人'}」`,'一人一半最公平','假装不想吃，其实等他开口','先下手为强，再点一份赔罪'],'sharing'),'♢'),
13:()=>page('这顿晚餐，适合搭配什么饮料？','',optionButtons(['咖啡','茶','果汁','气泡饮',`由「${state.name||'那个人'}」推荐`,'其实有好喝的就行'],'drink'),'☕'),
14:()=>page('吃完正餐后，需要甜点吗？','',optionButtons(['当然，甜点是另一个胃','可以一起分一份','看对方想不想吃','今天的气氛已经够甜了'],'dessert'),'🍰'),
15:()=>page('如果这顿晚餐有背景音乐，你希望是……','',optionButtons(['温柔的钢琴曲','轻松的爵士乐','两个人都熟悉的歌','不需要音乐，聊天声就很好','随机播放，看看命运怎么安排'],'music'),'♫'),
16:()=>page(`如果见到「${who()}」时，只能先说一句话……`,'你会想说什么？',`<input id="lineInput" class="input" maxlength="80" placeholder="例如：你今天……好像有点不一样。" value="${esc(a.firstLine||'')}"><div class="actions"><button class="btn primary" data-action="save-line">把这句话偷偷收好</button></div>`,'“'),
17:()=>page('最后一次确认。','你选择了：',`${summary()}<p><b>如果这份邀请真的送到你面前，你愿意赴约吗？</b></p><div class="actions"><button class="btn primary" data-action="next" data-next="18">我愿意赴约</button><button class="btn" data-action="who-invited">我需要再确认一下邀请人是谁</button></div>`,'✓'),
18:()=>page('恭喜你，完成了所有选择。','但其实从一开始，真正重要的从来不是吃什么、去哪里，<br>而是坐在对面的人是谁。<br><br>所以，这不是一份问卷。<br>这是一张认真准备的晚餐邀请函。',`<p><b>「${who()}」，愿不愿意找一天，和邀请你的人一起吃顿饭、聊聊天，留下一个值得记住的晚上？</b></p><div class="actions"><button class="btn gold" data-action="accept">接受邀请 💌</button><button class="btn" data-action="consider">让我带着期待考虑一下</button></div><button class="egg" data-action="egg" aria-label="开启隐藏讯息">✦</button><div id="eggMessage"></div>`,'✉')};
card.innerHTML=pages[state.step]();window.scrollTo({top:0,behavior:'smooth'});}

card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const act=b.dataset.action;const a=state.answers;
 if(act==='next')go(Number(b.dataset.next));
 if(act==='choose')choose(b.dataset.key,b.dataset.value);
 if(act==='confirm-name')showReaction('妲己确认完毕。小本本第一页已经写下这个名字，想赖也来不及了。',()=>go(4));
 if(act==='confirm-romance')showReaction('妲己已按下确认键：浪漫值开始上升，亲吻礼物申请也进入审核。',()=>go(6));
 if(act==='ignore')showModal('假装没看到也是看到啰。👀',[['好啦，我看看','go2']],'extra_shy.png');
 if(act==='camera')showModal('本系统没有镜头，刚才纯属合理怀疑。😏',[['好啦，继续','go4']],'extra_question.png');
 if(act==='save-name'){const v=document.querySelector('#nameInput').value.trim();if(!v)return showModal('名字还没出现喔，神秘可以，但不能完全隐形。');state.name=v;save();go(3)}
 if(act==='countdown')countdown();
 if(act==='date-mood'){a.dateMood=b.dataset.value;save();const replies={'最近就可以':'妲己表示：不用等黄道吉日，想见面本身就是好日子。','周末比较浪漫':'周末已被妲己圈起来，小本本注明：请勿临时装忙。','某个特别的日子':'特别的日子已进入候选，仪式感这题答得不错。','让邀请我的人决定':'把决定权交出去？小本本提醒邀请人：这是一道表现题。'};showReaction(replies[b.dataset.value],()=>{document.querySelectorAll('[data-action="date-mood"]').forEach(x=>x.disabled=true);document.querySelector('#dateArea').innerHTML=`${imageTag('extra_calendar.png','inline-image')}<div class="date-wrap"><label for="dateInput">选择日期</label><input id="dateInput" class="input" type="date" min="${new Date().toISOString().slice(0,10)}" value="${esc(a.dateRaw||'')}"></div><button class="btn primary" data-action="save-date">选好这一天</button>`;card.scrollTo({top:card.scrollHeight,behavior:'smooth'})})}
 if(act==='save-date'){const v=document.querySelector('#dateInput').value;if(!v)return showModal('请先挑一个值得期待的日子。');a.dateRaw=v;a.date=formatDate(v);save();go(7)}
 if(act==='save-line'){const v=document.querySelector('#lineInput').value.trim();if(!v)return showModal('先留下一句话吧，不然现场只剩眼神在加班。');a.firstLine=v;save();showInline('已替你保密。<br>至于到时候敢不敢说，就交给现场的你了。',17)}
 if(act==='who-invited')showModal('提示：就是那个花了不少时间，<br>把这一页一页做出来的人。',[['我好像知道了','go18']]);
 if(act==='accept'){a.accepted='接受邀请';save();celebrate();showModal('<b>预约成功！</b><br>请将这个画面拿给邀请人看。<br>接下来，就换他负责把浪漫变成真的。',[['太好了','close']]);}
 if(act==='consider'){a.accepted='带着期待考虑';save();showModal('期待已替你收好。<br>这个答案没有期限，也没有催件铃。',[['知道了','close']]);}
 if(act==='egg')document.querySelector('#eggMessage').innerHTML=`<div class="egg-message"><b>隐藏讯息已解锁：</b><br>谢谢你愿意一路点到这里。<br>光是想到这顿饭有可能成真，准备这份邀请的人，大概就已经偷偷开心很久了。</div>`;
});
modal.addEventListener('click',e=>{const a=e.target.dataset.modal;if(!a)return;if(a==='close')modal.hidden=true;if(a==='go2'){modal.hidden=true;go(2)}if(a==='go4'){modal.hidden=true;go(4)}if(a==='go18'){modal.hidden=true;go(18)}});
function celebrate(){const box=document.querySelector('#celebration');const symbols=['♥','♡','✦','●','◆'];for(let i=0;i<70;i++){const s=document.createElement('span');s.className='particle';s.textContent=symbols[Math.floor(Math.random()*symbols.length)];s.style.left=Math.random()*100+'vw';s.style.color=['#7b263c','#b95870','#c89b4b','#f3b6c2'][i%4];s.style.fontSize=12+Math.random()*20+'px';s.style.setProperty('--drift',(Math.random()*160-80)+'px');s.style.animationDuration=2.8+Math.random()*2+'s';s.style.animationDelay=Math.random()*.8+'s';box.appendChild(s);setTimeout(()=>s.remove(),6000)}}
backBtn.addEventListener('click',back);restartBtn.addEventListener('click',()=>showModal('确定要重新开始吗？目前的选择会留在回忆里，但不会留在浏览器里。',[['取消','close'],['确定重新开始','restart']]));
musicBtn.addEventListener('click',()=>setMusic(bgMusic.paused));
// 第一次触控后启动音乐，符合 iPhone 与 Android 的自动播放规则
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#musicBtn')&&!musicStarted&&localStorage.getItem('romanticDinnerMusic')!=='off')setMusic(true)},{once:true});
modal.addEventListener('click',e=>{if(e.target.dataset.modal==='restart'){localStorage.removeItem(STORAGE_KEY);location.reload()}});
render();
