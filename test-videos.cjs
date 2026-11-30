// Media lifecycle and independent progress: no playback completion is inferred from a click.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const catalog = JSON.parse(fs.readFileSync(__dirname + '/videos.json', 'utf8'));
const elements = new Map(), memory = new Map();
function element(id) {
  if (!elements.has(id)) elements.set(id, {
    innerHTML:'', textContent:'', readyState:0, currentTime:0, duration:452, ended:false,
    dataset:{videoId:catalog[0].id}, handlers:{}, paused:true,
    classList:{add(){},remove(){},toggle(){}}, setAttribute(){},removeAttribute(){},
    querySelector(){return {focus(){}}}, addEventListener(name,fn){this.handlers[name]=fn},
    showModal(){this.open=true},close(){this.open=false}, pause(){this.paused=true;this.handlers.pause?.()},load(){this.readyState=0}
  });
  return elements.get(id);
}
const context = {
  console, Intl, Date, Math, JSON, Number, String, Array, Set, Promise, Error,
  document:{body:{classList:{toggle(){}}},querySelector(){return null},querySelectorAll(){return []},getElementById:element,addEventListener(){}},
  localStorage:{getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)},
  window:{scrollTo(){},addEventListener(){}},setInterval:()=>1,clearInterval(){}
};
vm.createContext(context);
const source = fs.readFileSync(__dirname+'/questions.js','utf8') + fs.readFileSync(__dirname+'/app.js','utf8')
  .replace('/*FEATURES*/',fs.readFileSync(__dirname+'/features.js','utf8'))
  .replace('/*VIDEOS*/',fs.readFileSync(__dirname+'/videos.js','utf8').replace('/*VIDEO_DATA*/',JSON.stringify(catalog)))
  .replace('/*UIV2*/',fs.readFileSync(__dirname+'/ui-v2.js','utf8'));
vm.runInContext(source,context);
const run = text=>vm.runInContext(text,context);
assert.equal(new Set(catalog.map(v=>v.id)).size,catalog.length);
for (const video of catalog) {
  assert.ok([9,10].includes(video.grade));
  assert.ok(video.duration>0);
  for (const file of [video.src,video.poster]) assert.ok(fs.existsSync(__dirname+'/'+file));
  for (const topic of video.relatedTopics) assert.equal(run(`Boolean(topicBy(${JSON.stringify(topic)}))`),true);
}
const original = memory.get('din-rotasi-v1');
run('showVideos()');
assert.equal(run('page'),'videos');
assert.equal(run('game'),null);
assert.match(element('view').innerHTML,/controls playsinline preload="none"/);
assert.equal(run('videoProgress[VIDEOS[0].id]'),undefined);
// Leaving an unopened player retains the last position.
run('videoProgress[VIDEOS[0].id]={time:85,completed:false};releaseVideoPlayer()');
assert.equal(run('videoProgress[VIDEOS[0].id].time'),85);
run('showVideos()');
const player=element('lesson-video');player.readyState=4;player.handlers.loadedmetadata();
assert.equal(player.currentTime,85);
player.currentTime=120;run('releaseVideoPlayer()');
assert.equal(run('videoProgress[VIDEOS[0].id].time'),120);
// Delayed events from the detached player cannot overwrite the saved position.
player.currentTime=0;player.handlers.timeupdate();player.handlers.pause();
assert.equal(run('videoProgress[VIDEOS[0].id].time'),120);
run('showVideos()');player.readyState=4;player.currentTime=452;player.ended=true;player.handlers.ended();
assert.equal(run('videoProgress[VIDEOS[0].id].completed'),true);
assert.equal(run('videoProgress[VIDEOS[0].id].time'),0);
assert.match(element('video-status').textContent,/tamamlandı/);
assert.equal(memory.get('din-rotasi-v1'),original);
run("videoGrade='10';showVideos()");
assert.match(element('view').innerHTML,/henüz video eklenmedi/);
// Invalid and stale persisted records are ignored; unavailable storage is tolerated.
memory.set('din-rotasi-videos-v1',JSON.stringify({[catalog[0].id]:{time:-1,completed:true},unknown:{time:20}}));
assert.equal(Object.keys(run('readVideoProgress()')).length,0);
context.localStorage.setItem=()=>{throw new Error('blocked')};
assert.doesNotThrow(()=>run('saveVideoPosition({dataset:{videoId:VIDEOS[0].id},currentTime:34})'));
console.log('PASS: video catalog/assets, resume, unopened/detached player cleanup, genuine ended event, grade filtering, separate progress, blocked storage.');
