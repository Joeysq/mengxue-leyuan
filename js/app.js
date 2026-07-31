/* ===== 萌学乐园 PWA - App Logic ===== */

// ===== Tab Navigation =====
let currentTab = 'home';

function switchTab(tabId) {
  document.querySelectorAll('.tab-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const page = document.getElementById('tab-' + tabId);
  const nav = document.querySelector('.nav-item[data-tab="' + tabId + '"]');
  if (page) page.classList.add('active');
  if (nav) nav.classList.add('active');

  currentTab = tabId;
  document.querySelector('.tab-content-area').scrollTop = 0;

  if (tabId === 'english') {
    resetEnglishSubTabs();
  }
}

function resetEnglishSubTabs() {
  var subs = ['animation','songs','oral','books','tpr','dict'];
  subs.forEach(function(s, i) {
    var el = document.getElementById('english-sub-' + s);
    if (el) el.style.display = i === 0 ? 'block' : 'none';
  });
  document.querySelectorAll('.english-sidebar-item').forEach(function(item, i) {
    item.classList.toggle('active', i === 0);
  });
}

document.querySelectorAll('.nav-item').forEach(function(item) {
  item.addEventListener('click', function() { switchTab(this.dataset.tab); });
});

// ===== Status Bar Clock =====
function updateClock() {
  var now = new Date();
  document.getElementById('statusTime').textContent =
    now.getHours().toString().padStart(2,'0') + ':' +
    now.getMinutes().toString().padStart(2,'0');
}
updateClock();
setInterval(updateClock, 30000);

// ===== Toast =====
var toastTimer;
function showToast(msg) {
  var toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function() { toast.classList.remove('show'); }, 2000);
}

// ===== Modal =====
var modalOverlay = document.getElementById('modalOverlay');
var modalTitle = document.getElementById('modalTitle');
var modalBody = document.getElementById('modalBody');
var modalClose = document.getElementById('modalClose');

function openModal(title, bodyHTML) {
  modalTitle.textContent = title;
  modalBody.innerHTML = bodyHTML;
  modalOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalOverlay.classList.remove('show');
  document.body.style.overflow = '';
}

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', function(e) {
  if (e.target === modalOverlay) closeModal();
});

// ===== Audio Context =====
var audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function mtof(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

var audioNodes = [];
function playMelody(melody, bpm) {
  stopAllAudio();
  bpm = bpm || 160;
  var ctx = getAudioCtx();
  var t = ctx.currentTime + 0.05;

  // Play a cute start chime (ding-ding!)
  var chimeFreq = 880; // A5
  for (var ch = 0; ch < 2; ch++) {
    var chOsc = ctx.createOscillator();
    var chGain = ctx.createGain();
    chOsc.type = 'sine';
    chOsc.frequency.value = chimeFreq + ch * 200;
    chGain.gain.setValueAtTime(0, t);
    chGain.gain.linearRampToValueAtTime(0.08, t + 0.03);
    chGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    chOsc.connect(chGain);
    chGain.connect(ctx.destination);
    chOsc.start(t);
    chOsc.stop(t + 0.3);
    audioNodes.push(chOsc);
    t += 0.15;
  }
  t += 0.1;

  for (var i = 0; i < melody.length; i += 2) {
    var midi = melody[i], beats = melody[i + 1];
    var freq = mtof(midi);
    var secs = beats * 60 / bpm;

    // Vibrato oscillator for cute wobbly sound
    var vib = ctx.createOscillator();
    var vibGain = ctx.createGain();
    vib.type = 'sine';
    vib.frequency.value = 8; // 8 Hz vibrato
    vibGain.gain.value = freq * 0.008; // subtle pitch wobble

    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'square'; // Toy-like square wave sound
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);
    osc.frequency.value = freq;

    // Envelope: soft attack, slightly higher volume for square wave
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.03);
    gain.gain.setValueAtTime(0.06, t + secs * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, t + secs * 0.9);

    // Low-pass filter to soften square wave harshness
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2000;
    filter.Q.value = 1;

    osc.connect(gain);
    gain.connect(filter);
    filter.connect(ctx.destination);
    osc.start(t);
    vib.start(t);
    osc.stop(t + secs);
    vib.stop(t + secs);
    audioNodes.push(osc, vib);
    t += secs;
  }
  return t;
}

function stopAllAudio() {
  audioNodes.forEach(function(n) { try { n.stop(); } catch(e){} });
  audioNodes = [];
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  }
}

// ===== Child Voice Engine =====
var childVoicesLoaded = false;
var childVoiceEN = null;
var childVoiceZH = null;

function loadChildVoices() {
  if (childVoicesLoaded) return;
  if (!('speechSynthesis' in window)) return;

  var voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) {
    // Voices not loaded yet, retry
    window.speechSynthesis.onvoiceschanged = function() {
      window.speechSynthesis.onvoiceschanged = null;
      loadChildVoices();
    };
    return;
  }
  childVoicesLoaded = true;

  // Score voices for child-friendliness
  var enCandidates = [];
  var zhCandidates = [];
  voices.forEach(function(v) {
    var name = (v.name || '').toLowerCase();
    var lang = (v.lang || '').toLowerCase();
    var score = 0;

    // Prefer child/kid/girl voices
    if (name.indexOf('child') >= 0 || name.indexOf('kid') >= 0) score += 100;
    if (name.indexOf('girl') >= 0 || name.indexOf('female') >= 0) score += 50;
    if (name.indexOf('junior') >= 0) score += 80;
    // Known good child voices
    if (name.indexOf('ting-ting') >= 0) score += 200; // macOS Chinese child voice
    if (name.indexOf('mei-jia') >= 0) score += 150;
    if (name.indexOf('samantha') >= 0) score += 80; // macOS US female
    if (name.indexOf('karen') >= 0) score += 60;
    if (name.indexOf('zarvox') >= 0) score -= 200; // Avoid robot voices

    if (lang.indexOf('en') >= 0) enCandidates.push({voice: v, score: score});
    if (lang.indexOf('zh') >= 0) zhCandidates.push({voice: v, score: score});
  });

  // Sort by score descending
  enCandidates.sort(function(a, b) { return b.score - a.score; });
  zhCandidates.sort(function(a, b) { return b.score - a.score; });

  if (enCandidates.length > 0) childVoiceEN = enCandidates[0].voice;
  if (zhCandidates.length > 0) childVoiceZH = zhCandidates[0].voice;
}

// Try to load immediately, also on voiceschanged
loadChildVoices();
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = function() {
    loadChildVoices();
  };
}

function speakChildVoice(text, lang, rate, pitch) {
  return new Promise(function(resolve) {
    if (!('speechSynthesis' in window)) { resolve(); return; }
    loadChildVoices();

    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();

    var u = new SpeechSynthesisUtterance(text);
    u.lang = lang || 'en-US';
    u.rate = rate || 0.65;
    u.pitch = pitch || 2.0;
    u.volume = 1;

    // Pick child voice if available
    if (lang === 'zh-CN' || lang === 'zh') {
      if (childVoiceZH) u.voice = childVoiceZH;
    } else {
      if (childVoiceEN) u.voice = childVoiceEN;
    }

    u.onend = resolve;
    u.onerror = function() {
      // Fallback: retry without specific voice
      var u2 = new SpeechSynthesisUtterance(text);
      u2.lang = lang;
      u2.rate = rate || 0.65;
      u2.pitch = pitch || 2.0;
      u2.volume = 1;
      u2.onend = resolve;
      u2.onerror = function() { resolve(); };
      window.speechSynthesis.speak(u2);
    };
    window.speechSynthesis.speak(u);
  });
}

// Legacy alias for backward compatibility
function speakAsync(text, lang, rate, pitch) {
  return speakChildVoice(text, lang, rate || 0.65, pitch || 2.0);
}

// ===== Mini Player =====
var miniPlayer = document.getElementById('miniPlayer');
var miniPlayerTitle = document.getElementById('miniPlayerTitle');
var miniPlayerSub = document.getElementById('miniPlayerSub');
var miniPlayerPlay = document.getElementById('miniPlayerPlay');
var miniPlayerClose = document.getElementById('miniPlayerClose');
var isPlaying = false;
var currentSong = '';

function showMiniPlayer(title, sub) {
  miniPlayerTitle.textContent = title;
  miniPlayerSub.textContent = sub || '';
  currentSong = title;
  isPlaying = true;
  miniPlayerPlay.textContent = '⏸';
  miniPlayerPlay.classList.add('playing');
  miniPlayer.classList.add('show');
}

function hideMiniPlayer() {
  miniPlayer.classList.remove('show');
  stopAllAudio();
  isPlaying = false;
  currentSong = '';
  miniPlayerPlay.textContent = '▶️';
  miniPlayerPlay.classList.remove('playing');
}

miniPlayerPlay.addEventListener('click', function() {
  if (isPlaying) {
    stopAllAudio();
    isPlaying = false;
    miniPlayerPlay.textContent = '▶️';
    miniPlayerPlay.classList.remove('playing');
    showToast('⏸ 已暂停');
  } else if (currentSong) {
    isPlaying = true;
    miniPlayerPlay.textContent = '⏸';
    miniPlayerPlay.classList.add('playing');
    // Re-play the current song
    playSongByName(currentSong);
  }
});

miniPlayerClose.addEventListener('click', hideMiniPlayer);

// ===== Scroll to section helper =====
function scrollToSection(sectionId) {
  var el = document.getElementById(sectionId);
  if (!el) return;
  // Ensure parent is scrolled to top first
  var container = document.querySelector('.tab-content-area');
  if (container) container.scrollTop = 0;
  setTimeout(function() {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 250);
}

// ===== Module Card to Section Mapping =====
var moduleSectionMap = {
  '汉字学习': { tab: 'learn', section: null, icon: '📝' },
  '算术天地': { tab: 'learn', section: 'section-math', icon: '🔢' },
  '思维训练': { tab: 'learn', section: 'section-thinking', icon: '🧩' },
  '英语启蒙': { tab: 'english', section: null, icon: '🔤' },
  '古诗100首': { tab: 'learn', section: 'section-poems', icon: '🏮' },
  '每日拓展': { tab: null, section: null, icon: '🌟' }
};

// ===== Daily Facts for 每日拓展 =====
var dailyFacts = [
  { title: '为什么天空是蓝色的？', body: '太阳光由红橙黄绿蓝靛紫七种颜色组成。当阳光穿过大气层时，蓝色光被空气散射得最厉害，所以我们看到的天空是蓝色的！傍晚时阳光穿过更厚的大气层，蓝光被散射掉了，所以夕阳是红色的。' },
  { title: '彩虹为什么有七种颜色？', body: '阳光看起来是白色的，但其实包含了很多颜色！下雨后，空气中的小水滴像三棱镜一样把阳光分解成了七种颜色：红、橙、黄、绿、青、蓝、紫。这就是我们看到的彩虹！' },
  { title: '蝴蝶是怎么长大的？', body: '蝴蝶的一生有四个阶段：卵 → 毛毛虫 → 蛹 → 蝴蝶。毛毛虫会不停地吃树叶，长大后把自己包成蛹，最后破茧而出，变成美丽的蝴蝶！这个过程叫做"变态发育"。' },
  { title: '鸟儿为什么会飞？', body: '鸟儿能飞有三个原因：1. 它们的骨头是中空的，非常轻；2. 它们有强壮的翅膀肌肉；3. 它们的身体是流线型的，可以减少空气阻力。飞机就是模仿鸟儿设计的哦！' },
  { title: '为什么月亮会变形？', body: '月亮自己不会发光，它反射的是太阳光。月亮绕着地球转的时候，我们能看到太阳照亮的部分在变化。当我们看到整个亮面时就是满月（十五），看到一半就是上弦月或下弦月。' }
];

function openDailyFact() {
  var fact = dailyFacts[Math.floor(Math.random() * dailyFacts.length)];
  var html = '<div class="video-detail-section"><h4 class="video-detail-heading">❓ ' + fact.title + '</h4>' +
    '<p class="video-detail-text">' + fact.body + '</p></div>' +
    '<button class="pow-read-btn" onclick="closeModal()">👍 知道啦，真有趣！</button>';
  openModal('🌟 每日拓展 · 小知识', html);
}

// ===== Module Card Click =====
document.querySelectorAll('.module-card').forEach(function(card) {
  card.addEventListener('click', function() {
    var name = this.dataset.module || this.querySelector('.module-name').textContent.trim();
    var info = moduleSectionMap[name];
    if (!info) { showToast('🚧 功能准备中...'); return; }

    if (name === '每日拓展') {
      openDailyFact();
      return;
    }

    if (info.tab) {
      switchTab(info.tab);
      if (info.section) {
        scrollToSection(info.section);
      }
      showToast(info.icon + ' 正在打开 ' + name + '...');
    }
  });
});

// Add section ID to math section in learn tab
(function addMathAnchor() {
  var mathHeader = document.querySelector('#tab-learn .learn-header:nth-of-type(2)');
  if (mathHeader) mathHeader.id = 'section-math';
})();

// ===== 算术天地 Logic =====
var mathCorrect = 0;
var mathTotal = 0;
var mathAnswered = false;
var mathOps = [
  { a: 3, b: 2, op: '+', ans: 5 },
  { a: 7, b: 1, op: '-', ans: 6 },
  { a: 4, b: 3, op: '+', ans: 7 },
  { a: 8, b: 2, op: '-', ans: 6 },
  { a: 5, b: 2, op: '+', ans: 7 },
  { a: 9, b: 3, op: '-', ans: 6 },
  { a: 2, b: 6, op: '+', ans: 8 },
  { a: 10, b: 4, op: '-', ans: 6 },
  { a: 1, b: 5, op: '+', ans: 6 },
  { a: 6, b: 3, op: '-', ans: 3 }
];

function generateMathQuestion() {
  var q = mathOps[mathTotal % mathOps.length];
  document.getElementById('mathQuestion').textContent = q.a + ' ' + q.op + ' ' + q.b + ' = ?';
  document.getElementById('mathFeedback').textContent = '';
  document.getElementById('mathNextBtn').style.display = 'none';
  mathAnswered = false;

  var options = [q.ans];
  while (options.length < 4) {
    var offset = Math.floor(Math.random() * 5) - 2;
    var candidate = q.ans + offset;
    if (candidate > 0 && candidate <= 15 && options.indexOf(candidate) === -1) {
      options.push(candidate);
    }
  }
  shuffle(options);

  var container = document.getElementById('mathOptions');
  container.innerHTML = '';
  options.forEach(function(opt) {
    var btn = document.createElement('button');
    btn.className = 'math-option';
    btn.textContent = opt;
    btn.addEventListener('click', function() { selectAnswer(opt, q.ans, btn); });
    container.appendChild(btn);
  });
}

function selectAnswer(chosen, correct, btn) {
  if (mathAnswered) return;
  mathAnswered = true;
  mathTotal++;
  document.querySelectorAll('.math-option').forEach(function(b) { b.style.pointerEvents = 'none'; });

  if (chosen === correct) {
    mathCorrect++;
    btn.classList.add('correct');
    document.getElementById('mathFeedback').textContent = '🎉 太棒了！答对了！';
    document.getElementById('mathFeedback').style.color = '#4CAF50';
  } else {
    btn.classList.add('wrong');
    document.querySelectorAll('.math-option').forEach(function(b) {
      if (parseInt(b.textContent) === correct) b.classList.add('correct');
    });
    document.getElementById('mathFeedback').textContent = '😅 再想想，正确答案是 ' + correct;
    document.getElementById('mathFeedback').style.color = '#EF5350';
  }
  document.getElementById('mathProgress').textContent = '已完成 ' + mathTotal + '/10';
  document.getElementById('mathNextBtn').style.display = 'flex';
}

function nextMathQuestion() {
  if (mathTotal >= mathOps.length) {
    mathTotal = 0;
    mathCorrect = 0;
    document.getElementById('mathProgress').textContent = '已完成 0/10';
  }
  generateMathQuestion();
}

document.getElementById('mathNextBtn').addEventListener('click', nextMathQuestion);
generateMathQuestion();

// ===== Task Check =====
document.querySelectorAll('.task-item').forEach(function(item) {
  item.addEventListener('click', function() {
    var check = this.querySelector('.task-check');
    var label = this.querySelector('.task-label');
    check.classList.toggle('done');
    label.classList.toggle('done');
    check.textContent = check.classList.contains('done') ? '\u2713' : '';
    if (check.classList.contains('done')) {
      showToast('\u2705 任务完成！+5 XP');
    }
  });
});

// ===== Add Task =====
document.getElementById('addTaskBtn').addEventListener('click', function() {
  var task = prompt('添加新任务：');
  if (task && task.trim()) {
    var list = document.getElementById('taskList1');
    var div = document.createElement('div');
    div.className = 'task-item';
    div.innerHTML = '<span class="task-check"></span><span class="task-label">' + task.trim() + '</span>';
    div.addEventListener('click', function() {
      var ck = this.querySelector('.task-check');
      var lb = this.querySelector('.task-label');
      ck.classList.toggle('done');
      lb.classList.toggle('done');
      ck.textContent = ck.classList.contains('done') ? '\u2713' : '';
      if (ck.classList.contains('done')) showToast('\u2705 任务完成！+5 XP');
    });
    list.appendChild(div);
  }
});

// ===== 英语工作台 Sidebar =====
document.querySelectorAll('.english-sidebar-item').forEach(function(item, idx) {
  item.addEventListener('click', function() {
    document.querySelectorAll('.english-sidebar-item').forEach(function(i) { i.classList.remove('active'); });
    this.classList.add('active');
    var subTabs = ['english-sub-animation', 'english-sub-songs', 'english-sub-oral', 'english-sub-books', 'english-sub-tpr', 'english-sub-dict'];
    subTabs.forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    if (subTabs[idx]) {
      var el = document.getElementById(subTabs[idx]);
      if (el) el.style.display = 'block';
    }
  });
});

// ===== SSS Song Category Tags (with real filtering) =====
var songFilter = 'all';
document.querySelectorAll('.tag-item').forEach(function(tag) {
  tag.addEventListener('click', function() {
    document.querySelectorAll('.tag-item').forEach(function(t) { t.classList.remove('active'); });
    this.classList.add('active');
    var raw = this.textContent.replace(/^[^\u4e00-\u9fa5]+/, '').trim();
    var catMap = { '全部': 'all', '动物': 'animal', '数字': 'number', '颜色': 'color', '身体': 'body', '食物': 'food' };
    songFilter = catMap[raw] || 'all';

    var visible = 0;
    document.querySelectorAll('.song-card').forEach(function(card) {
      if (songFilter === 'all') {
        card.classList.remove('filtered-out');
        visible++;
      } else {
        var cats = card.dataset.cat || '';
        if (cats.indexOf(songFilter) >= 0) {
          card.classList.remove('filtered-out');
          visible++;
        } else {
          card.classList.add('filtered-out');
        }
      }
    });
    showToast('🔍 筛选结果: ' + visible + ' 首');
  });
});

// ===== Video Show Data =====
var videoShows = {};
videoShows['Yakka Dee'] = {
  icon: '🦈', color: '#FF7EB3', titleEn: 'Yakka Dee',
  desc: 'BBC 出品 · 单词启蒙神作',
  intro: '每集聚焦一个核心单词，通过真人+动画反复输入，从不会说到大声说，是英语零基础宝宝开口神器。',
  why: '语速慢、重复多、画面鲜艳，2-4岁零基础宝宝也能轻松跟读。BBC 语言学团队研发，每集5分钟刚好。',
  episodes: '全3季共60集，每集5分钟', age: '适合 2-5 岁',
  links: [
    { label: '🔍 Bilibili 搜索', url: 'https://search.bilibili.com/all?keyword=Yakka+Dee+英语启蒙' },
    { label: '📺 BBC 官网', url: 'https://www.bbc.co.uk/cbeebies/shows/yakka-dee' }
  ]
};
videoShows['Super Simple Songs'] = {
  icon: '🎵', color: '#87CEEB', titleEn: 'Super Simple Songs',
  desc: '全球最火英文儿歌频道',
  intro: 'YouTube 订阅超4000万的超级儿歌品牌，动画精美、曲风多元、语速适中，是全世界非英语国家家庭的首选启蒙资源。',
  why: '画风可爱不低幼，歌词重复+手势动作，配套免费闪卡和练习纸。49首经典曲目已内置在本App儿歌模块。',
  episodes: 'YouTube 官方频道持续更新', age: '适合 1-6 岁',
  links: [
    { label: '🔍 Bilibili 搜索', url: 'https://search.bilibili.com/all?keyword=Super+Simple+Songs+英文儿歌' },
    { label: '▶️ YouTube 频道', url: 'https://www.youtube.com/@SuperSimpleSongs' }
  ]
};
videoShows["Didi's Day"] = {
  icon: '🐶', color: '#98D8A8', titleEn: "Didi's Day",
  desc: '日常情景对话动画',
  intro: '以小黄狗 Didi 的日常生活为主线，涵盖问候、吃饭、玩耍、睡觉等真实场景，每集3分钟学3-5句实用对话。',
  why: '场景贴近孩子真实生活，学完就能用。画面温暖治愈，对话自然不刻意，适合从单词过渡到句子阶段。',
  episodes: '共31集，每集3分钟', age: '适合 3-6 岁',
  links: [
    { label: '🔍 Bilibili 搜索', url: 'https://search.bilibili.com/all?keyword=Didis+Day+英语启蒙' },
    { label: '📺 观看地址', url: 'https://search.bilibili.com/all?keyword=Didi%27s+Day+幼儿英语' }
  ]
};

// ===== Song Melody Data (MIDI note numbers) =====
// C4=60 D4=62 E4=64 F4=65 G4=67 A4=69 B4=71 C5=72 D5=74 E5=76
var songMelodies = {
  'Baby Shark':            [67,1, 67,1, 67,2, 67,1, 67,1, 67,2, 64,1.5, 67,1.5, 72,2, 64,1.5, 67,1.5, 72,2, 64,1.5, 67,1.5, 72,1,72,1,72,1,72,1,72,2],
  'Twinkle Twinkle Little Star': [60,1,60,1,67,1,67,1,69,1,69,1,67,2, 65,1,65,1,64,1,64,1,62,1,62,1,60,2],
  'Old MacDonald Had a Farm':    [67,1,67,1,67,1,62,1,64,1,64,1,62,2, 71,1,71,1,67,1,67,1,64,2, 67,1,67,1,67,1,62,1,64,1,64,1,62,2],
  'If You\'re Happy and You Know It': [60,1,60,1,65,1,65,1,65,1,65,1,65,1,65,1,64,1,65,1,67,2],
  'The Wheels on the Bus':       [60,1,60,1,60,1,60,1,67,2, 60,1,60,1,60,1,60,1,67,2, 60,1,60,1,60,1,60,1,67,1,67,1,60,2],
  'BINGO':                       [67,1,65,1,64,1,65,1,67,1,67,1,67,2, 65,1,65,1,65,1,65,1,67,1,69,1,69,2],
  'Head, Shoulders, Knees and Toes': [60,1,60,1,60,1,60,1,60,1,62,1,64,1.5,62,0.5,64,0.5,65,0.5, 65,1,65,1,65,1,65,1,65,1,64,1,62,2],
  'Five Little Ducks':           [60,1,62,1,64,1,65,1,67,1,67,2, 69,1,69,1,69,1,69,1,67,4],
  'ABC Song':                    [60,1,60,1,67,1,67,1,69,1,69,1,67,2, 65,1,65,1,64,1,64,1,62,1,62,1,60,2],
  'Rain Rain Go Away':           [67,1,67,1,69,1,67,1,72,2, 67,1,67,1,69,1,67,1,72,2],
  'Row Row Row Your Boat':       [60,1,60,1,60,1.5,62,0.5,64,1, 64,0.5,62,0.5,64,0.5,65,0.5,67,2],
  'London Bridge Is Falling Down': [67,1,69,1,67,1,65,1,64,1,65,1,67,2, 62,1,64,1,65,2, 64,1,65,1,67,2],
  'Mary Had a Little Lamb':      [64,1,62,1,60,1,62,1,64,1,64,1,64,2, 62,1,62,1,62,2, 64,1,67,1,67,1.5,64,0.5,62,1,60,1,62,1,64,1,64,1,64,1,64,1,62,1,62,1,64,1,62,1,60,2]
};
var defaultMelody = [60,1, 62,1, 64,1, 65,1, 67,1, 69,1, 71,1, 72,1.5, 71,0.5, 69,1, 67,1, 65,1, 64,1, 62,1, 60,2];

var songLyrics = {
  'Baby Shark': 'Baby shark, doo doo doo doo doo doo. Baby shark, doo doo doo doo doo doo. Mommy shark, doo doo doo doo doo doo. Daddy shark, doo doo doo doo doo doo.',
  'Twinkle Twinkle Little Star': 'Twinkle twinkle little star, how I wonder what you are. Up above the world so high, like a diamond in the sky.',
  'Old MacDonald Had a Farm': 'Old MacDonald had a farm, E-I-E-I-O. And on his farm he had a cow, E-I-E-I-O. With a moo moo here and a moo moo there.',
  'If You\'re Happy and You Know It': 'If you\'re happy and you know it, clap your hands. If you\'re happy and you know it, clap your hands. If you\'re happy and you know it, then your face will surely show it.',
  'The Wheels on the Bus': 'The wheels on the bus go round and round, round and round, round and round. The wheels on the bus go round and round, all through the town.',
  'BINGO': 'There was a farmer had a dog and Bingo was his name-o. B-I-N-G-O, B-I-N-G-O, B-I-N-G-O, and Bingo was his name-o.',
  'Head, Shoulders, Knees and Toes': 'Head, shoulders, knees and toes, knees and toes. Head, shoulders, knees and toes, knees and toes. And eyes and ears and mouth and nose.',
  'Five Little Ducks': 'Five little ducks went swimming one day, over the hills and far away. Mother duck said quack quack quack, but only four little ducks came back.',
  'ABC Song': 'A B C D E F G, H I J K L M N O P, Q R S, T U V, W X, Y and Z. Now I know my ABCs, next time won\'t you sing with me.',
  'Rain Rain Go Away': 'Rain rain go away, come again another day. Little children want to play, rain rain go away.',
  'Row Row Row Your Boat': 'Row row row your boat, gently down the stream. Merrily merrily merrily merrily, life is but a dream.',
  'London Bridge Is Falling Down': 'London Bridge is falling down, falling down, falling down. London Bridge is falling down, my fair lady.',
  'Mary Had a Little Lamb': 'Mary had a little lamb, little lamb, little lamb. Mary had a little lamb, its fleece was white as snow.',
  'Itsy Bitsy Spider': 'The itsy bitsy spider climbed up the water spout. Down came the rain and washed the spider out. Out came the sun and dried up all the rain.',
  'Humpty Dumpty': 'Humpty Dumpty sat on a wall. Humpty Dumpty had a great fall. All the king\'s horses and all the king\'s men, couldn\'t put Humpty together again.',
  'Hickory Dickory Dock': 'Hickory dickory dock, the mouse ran up the clock. The clock struck one, the mouse ran down. Hickory dickory dock.',
  'One Two Buckle My Shoe': 'One two buckle my shoe. Three four knock at the door. Five six pick up sticks. Seven eight lay them straight.',
  'Ten in the Bed': 'There were ten in the bed and the little one said, roll over, roll over. So they all rolled over and one fell out.',
  'Five Little Monkeys': 'Five little monkeys jumping on the bed. One fell off and bumped his head. Mama called the doctor and the doctor said, no more monkeys jumping on the bed.',
  'This Old Man': 'This old man, he played one. He played knick knack on my thumb. With a knick knack paddy whack, give a dog a bone. This old man came rolling home.',
  'Baa Baa Black Sheep': 'Baa baa black sheep, have you any wool? Yes sir, yes sir, three bags full. One for the master, one for the dame, and one for the little boy who lives down the lane.',
  'Hey Diddle Diddle': 'Hey diddle diddle, the cat and the fiddle. The cow jumped over the moon. The little dog laughed to see such fun, and the dish ran away with the spoon.',
  'Jack and Jill': 'Jack and Jill went up the hill, to fetch a pail of water. Jack fell down and broke his crown, and Jill came tumbling after.',
  'Little Bo Peep': 'Little Bo Peep has lost her sheep, and doesn\'t know where to find them. Leave them alone and they\'ll come home, wagging their tails behind them.',
  'The Muffin Man': 'Oh do you know the muffin man, the muffin man, the muffin man? Oh do you know the muffin man, who lives on Drury Lane?'
};

function playSongByName(name) {
  var melody = songMelodies[name] || defaultMelody;
  var lyric = songLyrics[name] || name;
  showMiniPlayer(name, '🎵 正在播放...');
  playMelody(melody, 150);
  // Use child voice for lyrics - high pitch, slow rate
  speakChildVoice(lyric, 'en-US', 0.55, 2.2);
}

// ===== Video Card Click =====
document.querySelectorAll('.video-card').forEach(function(card) {
  card.addEventListener('click', function(e) {
    e.stopPropagation();
    var titleEl = this.querySelector('h4');
    var title = titleEl ? titleEl.textContent.trim() : '';
    var data = videoShows[title];
    if (!data) { showToast('🚧 内容准备中'); return; }

    var linksHTML = '';
    data.links.forEach(function(l) {
      linksHTML += '<a class="video-link-btn" href="' + l.url + '" target="_blank" rel="noopener">' + l.label + '</a>';
    });

    var html =
      '<div class="video-detail-icon" style="background:' + data.color + '">' +
        '<span>' + data.icon + '</span>' +
      '</div>' +
      '<div class="video-detail-section">' +
        '<h4 class="video-detail-heading">📖 节目介绍</h4>' +
        '<p class="video-detail-text">' + data.intro + '</p>' +
      '</div>' +
      '<div class="video-detail-section">' +
        '<h4 class="video-detail-heading">💡 为什么推荐</h4>' +
        '<p class="video-detail-text">' + data.why + '</p>' +
      '</div>' +
      '<div class="video-detail-meta">' +
        '<span class="video-meta-tag">📺 ' + data.episodes + '</span>' +
        '<span class="video-meta-tag">👶 ' + data.age + '</span>' +
      '</div>' +
      '<div class="video-detail-actions">' +
        linksHTML +
      '</div>';

    openModal(data.icon + ' ' + title, html);
  });
});

// ===== SSS Song Card Click =====
document.querySelectorAll('.song-card').forEach(function(card) {
  card.addEventListener('click', function(e) {
    e.stopPropagation();
    var titleEl = this.querySelector('.song-title');
    var title = titleEl ? titleEl.textContent : '';
    if (title) playSongByName(title);
  });
});

// ===== Oral Scene Dialogue Data =====
var oralDialogues = {
  '刷牙洗漱': {
    en: 'Brush & Wash',
    phrases: [
      { en: 'Time to brush your teeth!', cn: '该刷牙啦！', speaker: '\uD83E\uDEA5' },
      { en: 'Put some toothpaste on your brush.', cn: '挤一点牙膏在牙刷上。', speaker: '\uD83E\uDEA5' },
      { en: 'Brush up and down, left and right.', cn: '上下左右都刷一刷。', speaker: '\uD83E\uDEA5' },
      { en: 'Don\'t forget to brush your tongue!', cn: '别忘了刷舌头哦！', speaker: '\uD83D\uDC45' },
      { en: 'Rinse your mouth with water.', cn: '用水漱漱口。', speaker: '\uD83D\uDCA7' },
      { en: 'All clean! Good job!', cn: '刷干净啦！真棒！', speaker: '\uD83C\uDF1F' },
    ]
  },
  '用餐时间': {
    en: 'Meal Time',
    phrases: [
      { en: 'Wash your hands before eating.', cn: '吃饭前先洗手。', speaker: '\uD83E\uDD33' },
      { en: 'What would you like to eat?', cn: '你想吃什么呀？', speaker: '\uD83C\uDF7D\uFE0F' },
      { en: 'Try some vegetables, they\'re yummy!', cn: '尝点蔬菜吧，很好吃哦！', speaker: '\uD83E\uDD55' },
      { en: 'Don\'t play with your food.', cn: '不要玩食物哦。', speaker: '\uD83D\uDE45' },
      { en: 'Chew slowly and carefully.', cn: '慢慢嚼，小心吃。', speaker: '\uD83C\uDF7D\uFE0F' },
      { en: 'Are you full?', cn: '吃饱了吗？', speaker: '\uD83D\uDE0B' },
      { en: 'Let me wipe your mouth.', cn: '让我帮你擦擦嘴。', speaker: '\uD83E\uDDFB' },
    ]
  },
  '穿衣打扮': {
    en: 'Get Dressed',
    phrases: [
      { en: 'Let\'s get dressed!', cn: '来穿衣服吧！', speaker: '\uD83D\uDC55' },
      { en: 'Put on your shirt.', cn: '穿上你的衬衫。', speaker: '\uD83D\uDC54' },
      { en: 'Can you zip it up?', cn: '你能拉上拉链吗？', speaker: '\uD83E\uDDE5' },
      { en: 'These are your socks.', cn: '这是你的袜子。', speaker: '\uD83E\uDDE6' },
      { en: 'Which shoes do you want to wear?', cn: '你想穿哪双鞋？', speaker: '\uD83D\uDC5F' },
      { en: 'You look great!', cn: '你看起来真好看！', speaker: '\u2728' },
    ]
  },
  '出行路上': {
    en: 'On the Way',
    phrases: [
      { en: 'Buckle up your seatbelt.', cn: '系好安全带。', speaker: '\uD83D\uDE97' },
      { en: 'Look! A red car!', cn: '看！一辆红色的车！', speaker: '\uD83D\uDE98' },
      { en: 'Wait for the green light.', cn: '等绿灯再走。', speaker: '\uD83D\uDEA6' },
      { en: 'Hold my hand when crossing the road.', cn: '过马路要牵着我的手。', speaker: '\uD83E\uDD1D' },
      { en: 'Are we there yet?', cn: '我们到了吗？', speaker: '\uD83D\uDDFA\uFE0F' },
      { en: 'The weather is so nice today!', cn: '今天天气真好！', speaker: '\u2600\uFE0F' },
    ]
  },
  '游戏时间': {
    en: 'Play Time',
    phrases: [
      { en: 'What do you want to play?', cn: '你想玩什么？', speaker: '\uD83E\uDDE9' },
      { en: 'Let\'s build a tower with blocks!', cn: '我们用积木搭个塔吧！', speaker: '\uD83E\uDDF1' },
      { en: 'Can you find something blue?', cn: '你能找到蓝色的东西吗？', speaker: '\uD83D\uDD35' },
      { en: 'It\'s your turn now.', cn: '现在轮到你了。', speaker: '\uD83D\uDC46' },
      { en: 'Let\'s clean up the toys together.', cn: '我们一起收拾玩具吧。', speaker: '\uD83E\uDDF9' },
      { en: 'Good sharing!', cn: '懂得分享，真棒！', speaker: '\uD83D\uDC4F' },
    ]
  },
  '睡前时间': {
    en: 'Bedtime',
    phrases: [
      { en: 'It\'s time for bed.', cn: '该睡觉了。', speaker: '\uD83C\uDF19' },
      { en: 'Put on your pajamas.', cn: '穿上睡衣。', speaker: '\uD83C\uDF19' },
      { en: 'Let me read you a story.', cn: '我给你讲个故事。', speaker: '\uD83D\uDCD6' },
      { en: 'Close your eyes.', cn: '闭上眼睛。', speaker: '\uD83D\uDE34' },
      { en: 'Sweet dreams, my love.', cn: '做个好梦，宝贝。', speaker: '\uD83D\uDC96' },
      { en: 'I love you to the moon and back.', cn: '我爱你到月亮那么远。', speaker: '\uD83C\uDF19' },
    ]
  },
  '情绪表达': {
    en: 'Feelings',
    phrases: [
      { en: 'How are you feeling today?', cn: '你今天感觉怎么样？', speaker: '\uD83E\uDD14' },
      { en: 'I\'m so happy!', cn: '我好开心！', speaker: '\uD83D\uDE04' },
      { en: 'It\'s okay to be sad sometimes.', cn: '有时候难过也没关系。', speaker: '\uD83D\uDE22' },
      { en: 'Don\'t be scared, I\'m here.', cn: '别怕，我在呢。', speaker: '\uD83E\uDEF6' },
      { en: 'Take a deep breath.', cn: '深呼吸一下。', speaker: '\uD83C\uDF2C\uFE0F' },
      { en: 'Thank you! You made my day!', cn: '谢谢！你让我今天很开心！', speaker: '\uD83E\uDEF6' },
    ]
  },
  '礼貌用语': {
    en: 'Manners',
    phrases: [
      { en: 'Please.', cn: '请。', speaker: '\uD83D\uDE4F' },
      { en: 'Thank you!', cn: '谢谢！', speaker: '\uD83D\uDE4F' },
      { en: 'You\'re welcome.', cn: '不客气。', speaker: '\uD83D\uDE4F' },
      { en: 'Excuse me.', cn: '打扰一下。', speaker: '\uD83D\uDE4F' },
      { en: 'I\'m sorry.', cn: '对不起。', speaker: '\uD83D\uDE4F' },
      { en: 'May I have some water, please?', cn: '请问可以给我一点水吗？', speaker: '\uD83D\uDE4F' },
    ]
  }
};

// ===== Oral Scene Card Click =====
document.querySelectorAll('.oral-scene-card').forEach(function(card) {
  card.addEventListener('click', function(e) {
    e.stopPropagation();
    var name = this.querySelector('.scene-name').textContent;
    var data = oralDialogues[name];
    if (!data) { showToast('\uD83D\uDEA7 ' + name + ' 内容准备中'); return; }

    var html = '';
    data.phrases.forEach(function(p) {
      html += '<div class="dialogue-phrase">' +
        '<div class="dialogue-en"><span class="dialogue-speaker">' + p.speaker + '</span>' + p.en + '</div>' +
        '<div class="dialogue-cn">' + p.cn + '</div>' +
      '</div>';
    });
    html += '<div class="dialogue-tip">\uD83D\uDDE3\uFE0F 跟着说一遍吧！</div>';
    openModal('\uD83D\uDCAC ' + name, html);
  });
});

// ===== Oral Recommend Card =====
var oralRecCard = document.querySelector('.oral-rec-card');
if (oralRecCard) {
  oralRecCard.addEventListener('click', function() {
    var data = oralDialogues['用餐时间'];
    var html = '';
    data.phrases.forEach(function(p) {
      html += '<div class="dialogue-phrase">' +
        '<div class="dialogue-en"><span class="dialogue-speaker">' + p.speaker + '</span>' + p.en + '</div>' +
        '<div class="dialogue-cn">' + p.cn + '</div>' +
      '</div>';
    });
    html += '<div class="dialogue-tip">\uD83D\uDDE3\uFE0F 跟着说一遍吧！</div>';
    openModal('\uD83C\uDF7D\uFE0F 今日推荐 · 用餐时间', html);
  });
}

// ===== Oral Start Button Click =====
var oralStartBtn = document.querySelector('.oral-start-btn');
if (oralStartBtn) {
  oralStartBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    var data = oralDialogues['用餐时间'];
    var html = '';
    data.phrases.forEach(function(p) {
      html += '<div class="dialogue-phrase">' +
        '<div class="dialogue-en"><span class="dialogue-speaker">' + p.speaker + '</span>' + p.en + '</div>' +
        '<div class="dialogue-cn">' + p.cn + '</div>' +
      '</div>';
    });
    html += '<div class="dialogue-tip">\uD83D\uDDE3\uFE0F 跟着说一遍吧！</div>';
    openModal('\uD83C\uDF7D\uFE0F 用餐时间 · 亲子口语', html);
  });
}

// ===== Entry Cards =====
document.querySelectorAll('.entry-card').forEach(function(card) {
  card.addEventListener('click', function() {
    showToast('\uD83D\uDE80 即将打开...');
  });
});

// ===== Character Voice Button =====
document.querySelectorAll('.char-voice').forEach(function(btn) {
  btn.addEventListener('click', function(e) {
    e.stopPropagation();
    var card = this.closest('.char-card');
    var bigChar = card ? card.querySelector('.char-big').textContent : '';
    if (!bigChar) return;
    // Visual feedback - bounce animation
    this.style.transform = 'scale(1.4)';
    this.style.transition = 'transform 0.1s ease';
    var self = this;
    setTimeout(function() { self.style.transform = ''; }, 150);
    // Speak with cute child voice
    speakChildVoice(bigChar, 'zh-CN', 0.5, 2.5);
    showToast('🔊 ' + bigChar + ' 跟我读～');
  });
});

// ===== Profile Settings Lock =====
document.querySelectorAll('.profile-item').forEach(function(item) {
  item.addEventListener('click', function() {
    showToast('\uD83D\uDD12 个人资料暂不可修改');
  });
});

// ===== 思维训练 Logic =====
var thinkPuzzles = [
  { seq: '🔴 🔵 🔴 🔵 🔴 ?', opts: ['🔵', '🔴', '🟡', '🟢'], ans: 0, hint: '红蓝交替出现，所以下一个是...' },
  { seq: '⭐ 🌙 ⭐ 🌙 ⭐ ?', opts: ['⭐', '🌙', '☀️', '☁️'], ans: 1, hint: '星星月亮交替出现' },
  { seq: '1 2 3 1 2 3 1 ?', opts: ['1', '2', '3', '4'], ans: 1, hint: '1-2-3 循环重复' },
  { seq: '🐶 🐱 🐶 🐱 🐶 ?', opts: ['🐱', '🐶', '🐰', '🐹'], ans: 0, hint: '小狗小猫交替' },
  { seq: '🌞 🌝 🌞 🌝 🌞 ?', opts: ['🌞', '🌝', '⭐', '☁️'], ans: 1, hint: '太阳月亮交替' },
  { seq: '🍎 🍌 🍎 🍌 🍎 ?', opts: ['🍌', '🍎', '🍊', '🍇'], ans: 0, hint: '苹果香蕉交替' },
  { seq: '🔺 🔵 🔺 🔵 🔺 ?', opts: ['🔺', '🔵', '⬛', '🔶'], ans: 1, hint: '三角圆形交替' },
  { seq: '2 4 6 8 ?', opts: ['9', '12', '10', '8'], ans: 2, hint: '每次加2，2-4-6-8-10' }
];
var thinkIdx = 0;
var thinkAnswered = false;
var thinkCorrect = 0;
var thinkTotal = 0;

function generateThinkPuzzle() {
  var p = thinkPuzzles[thinkIdx % thinkPuzzles.length];
  document.getElementById('thinkQuestion').textContent = p.seq;
  document.getElementById('thinkFeedback').textContent = '';
  document.getElementById('thinkNextBtn').style.display = 'none';
  thinkAnswered = false;

  var container = document.getElementById('thinkOptions');
  container.innerHTML = '';
  p.opts.forEach(function(opt, i) {
    var btn = document.createElement('button');
    btn.className = 'think-option';
    btn.textContent = opt;
    (function(idx) {
      btn.addEventListener('click', function() { selectThinkAnswer(idx, p.ans, p.hint, btn); });
    })(i);
    container.appendChild(btn);
  });
}

function selectThinkAnswer(chosen, correct, hint, btn) {
  if (thinkAnswered) return;
  thinkAnswered = true;
  thinkTotal++;
  document.querySelectorAll('.think-option').forEach(function(b) { b.style.pointerEvents = 'none'; });

  if (chosen === correct) {
    thinkCorrect++;
    btn.classList.add('correct');
    document.getElementById('thinkFeedback').textContent = '🎉 太聪明了！你发现了规律！';
    document.getElementById('thinkFeedback').style.color = '#4CAF50';
  } else {
    btn.classList.add('wrong');
    document.querySelectorAll('.think-option').forEach(function(b, i) {
      if (i === correct) b.classList.add('correct');
    });
    document.getElementById('thinkFeedback').textContent = '💡 ' + hint;
    document.getElementById('thinkFeedback').style.color = '#EF5350';
  }
  document.getElementById('thinkNextBtn').style.display = 'flex';
}

function nextThinkPuzzle() {
  thinkIdx++;
  generateThinkPuzzle();
}

var thinkNextBtn = document.getElementById('thinkNextBtn');
if (thinkNextBtn) thinkNextBtn.addEventListener('click', nextThinkPuzzle);
generateThinkPuzzle();

// ===== 古诗 Data =====
var poemsData = [
  { title: '咏鹅', author: '唐 · 骆宾王', lines: '鹅，鹅，鹅，曲项向天歌。\n白毛浮绿水，红掌拨清波。', note: '这首诗是骆宾王7岁时写的！描写了一只大白鹅在水上游泳的可爱样子。白白的羽毛浮在绿色的水面上，红色的脚掌拨动着清清的水波。"曲项"就是弯着脖子的意思。', learned: true },
  { title: '静夜思', author: '唐 · 李白', lines: '床前明月光，疑是地上霜。\n举头望明月，低头思故乡。', note: '李白在一个安静的夜晚，看到床前明亮的月光，还以为是地上的白霜。抬头看看天上的月亮，低下头想起了远方的家乡。这是中国小朋友最先学会的古诗之一！', learned: true },
  { title: '春晓', author: '唐 · 孟浩然', lines: '春眠不觉晓，处处闻啼鸟。\n夜来风雨声，花落知多少。', note: '春天的早晨睡得太香了，不知不觉天都亮了。到处都能听到小鸟的叫声。想起昨夜又刮风又下雨，不知道花儿被打落了多少呢？', learned: false },
  { title: '悯农', author: '唐 · 李绅', lines: '锄禾日当午，汗滴禾下土。\n谁知盘中餐，粒粒皆辛苦。', note: '正午的大太阳下，农民伯伯还在田里锄草，汗水一滴一滴落在泥土里。有谁知道我们碗里的每一粒米饭，都是农民伯伯辛辛苦苦种出来的呢？要珍惜粮食哦！', learned: false },
  { title: '登鹳雀楼', author: '唐 · 王之涣', lines: '白日依山尽，黄河入海流。\n欲穷千里目，更上一层楼。', note: '太阳靠着山边慢慢落下去了，黄河水滚滚流向大海。如果你想看到千里之外的风景，那就要再登上一层楼！告诉我们要不断努力向上。', learned: false },
  { title: '赋得古原草送别', author: '唐 · 白居易', lines: '离离原上草，一岁一枯荣。\n野火烧不尽，春风吹又生。', note: '原野上的草长得多么茂盛啊，每年秋冬枯萎，春天又变绿。野火怎么烧也烧不完，春风一吹又长出来了！赞美了小草顽强的生命力。', learned: false },
  { title: '望庐山瀑布', author: '唐 · 李白', lines: '日照香炉生紫烟，遥看瀑布挂前川。\n飞流直下三千尺，疑是银河落九天。', note: '阳光照在香炉峰上升起紫色的烟雾，远远望去瀑布像白布一样挂在山前。水流从三千尺的高处飞泻而下，让人怀疑是不是天上的银河落到了人间！', learned: false },
  { title: '江雪', author: '唐 · 柳宗元', lines: '千山鸟飞绝，万径人踪灭。\n孤舟蓑笠翁，独钓寒江雪。', note: '所有的山上都看不到鸟的影子，所有的路上都没有人的脚印。只有一只小船，一个穿蓑衣戴斗笠的老爷爷，独自在寒冷的江上钓鱼，下着大雪。', learned: false },
  { title: '绝句', author: '唐 · 杜甫', lines: '两个黄鹂鸣翠柳，一行白鹭上青天。\n窗含西岭千秋雪，门泊东吴万里船。', note: '两只黄鹂鸟在绿绿的柳树上唱歌，一行白色的鹭鸟飞上了蓝蓝的天空。窗户外能看到西岭山上千年不化的积雪，门口停着从遥远的东吴开来的船。', learned: false },
  { title: '游子吟', author: '唐 · 孟郊', lines: '慈母手中线，游子身上衣。\n临行密密缝，意恐迟迟归。\n谁言寸草心，报得三春晖。', note: '妈妈手里拿着针线，为孩子缝衣服。孩子要出远门了，妈妈密密地缝着，担心孩子回来得晚。谁说小草的一颗心，能报答得了春天太阳的恩情呢？就像我们永远报答不了妈妈的爱！', learned: false },
  { title: '元日', author: '宋 · 王安石', lines: '爆竹声中一岁除，春风送暖入屠苏。\n千门万户曈曈日，总把新桃换旧符。', note: '在噼噼啪啪的鞭炮声中，旧的一年过去了。温暖的春风吹来，大家喝着屠苏酒。初升的太阳照耀着千家万户，人们都忙着把门上的旧对联换成新的。描写了春节的热闹景象！', learned: false },
  { title: '小池', author: '宋 · 杨万里', lines: '泉眼无声惜细流，树阴照水爱晴柔。\n小荷才露尖尖角，早有蜻蜓立上头。', note: '泉水从泉眼里悄悄地流出来，细细的水流很珍惜。树荫映在水面上，喜欢这晴天柔和的阳光。小小的荷花刚刚露出尖尖的花苞，就已经有蜻蜓站在上面了！', learned: false }
];

var currentPoemIdx = 0;
var poemsLearned = 2;
var isPoemReading = false;

function showPoem(idx) {
  currentPoemIdx = idx;
  var p = poemsData[idx];
  document.getElementById('poemTitle').textContent = p.title;
  document.getElementById('poemAuthor').textContent = p.author;
  document.getElementById('poemLines').textContent = p.lines;
  document.getElementById('poemNote').textContent = p.note;

  if (!p.learned) {
    p.learned = true;
    poemsLearned++;
    document.getElementById('poemProgress').textContent = '已学 ' + poemsLearned + '/12';
    document.getElementById('poemProgressBar').style.width = (poemsLearned / 12 * 100) + '%';
    showToast('⭐ +10 XP · 学会了《' + p.title + '》！');
  }
  renderPoemList();

  // Scroll to poem-of-week
  setTimeout(function() {
    var card = document.getElementById('poemCard');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 100);
}

function renderPoemList() {
  var list = document.getElementById('poemList');
  if (!list) return;
  list.innerHTML = '';
  poemsData.forEach(function(p, i) {
    var css = p.learned ? ' learned' : '';
    list.innerHTML += '<div class="poem-list-item" data-pidx="' + i + '">' +
      '<span class="pli-index' + css + '">' + (i + 1) + '</span>' +
      '<span class="pli-info"><span class="pli-name">' + p.title + '</span><span class="pli-author">' + p.author + '</span></span>' +
      '<span class="pli-arrow">›</span></div>';
  });
  // Bind clicks
  document.querySelectorAll('.poem-list-item').forEach(function(item) {
    item.addEventListener('click', function() {
      var idx = parseInt(this.dataset.pidx);
      showPoem(idx);
    });
  });
}

// Poem read button
var poemReadBtn = document.getElementById('poemReadBtn');
if (poemReadBtn) {
  poemReadBtn.addEventListener('click', function() {
    if (isPoemReading) return;
    isPoemReading = true;
    poemReadBtn.textContent = '🎤 正在朗读...';
    poemReadBtn.classList.add('reading');
    var p = poemsData[currentPoemIdx];
    // Break poem into lines for natural pausing
    var lines = p.lines.split('\n');
    var idx = 0;
    function speakNextLine() {
      if (idx >= lines.length) {
        isPoemReading = false;
        poemReadBtn.textContent = '🔊 朗读古诗';
        poemReadBtn.classList.remove('reading');
        return;
      }
      var line = lines[idx].trim();
      if (!line) { idx++; speakNextLine(); return; }
      speakChildVoice(line, 'zh-CN', 0.55, 2.2).then(function() {
        idx++;
        // Short pause between lines
        setTimeout(speakNextLine, 400);
      });
    }
    speakNextLine();
  });
}

// Initialize
showPoem(0);
renderPoemList();

// ===== Character Card Click =====
document.querySelectorAll('.char-card').forEach(function(card) {
  card.addEventListener('click', function() {
    var c = this.querySelector('.char-big').textContent;
    var py = this.querySelector('.char-pinyin').textContent;
    showToast('\uD83D\uDCDD ' + c + ' (' + py + ')');
  });
});

// ===== PWA Install Prompt =====
var deferredPrompt = null;
var installBanner = document.getElementById('installBanner');
var installBtn = document.getElementById('installBtn');
var installDismiss = document.getElementById('installDismiss');
var mineInstallBtn = document.getElementById('mineInstallBtn');
var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
var isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;

// Browser detection
var ua = navigator.userAgent || '';
var isWeChat = /MicroMessenger/i.test(ua);
var isQQ = /QQ\//i.test(ua) && !/MicroMessenger/i.test(ua);
var isBaidu = /baiduboxapp|baidubrowser/i.test(ua);
var isHuawei = /HuaweiBrowser|HUAWEI|HarmonyOS/i.test(ua);
var isUC = /UCBrowser|UCWEB/i.test(ua);

function getBrowserName() {
  if (isWeChat) return '微信';
  if (isQQ) return 'QQ';
  if (isBaidu) return '百度';
  if (isHuawei) return '华为';
  if (isUC) return 'UC';
  if (isIOS) return 'Safari';
  return '浏览器';
}

function getInstallInstructionsHTML() {
  var browser = getBrowserName();
  if (isIOS) {
    return '<div style="text-align:center;padding:20px">' +
      '<p style="font-size:40px;margin-bottom:12px">📲</p>' +
      '<p style="font-size:18px;margin-bottom:16px;font-family:var(--font-heading)">iPhone / iPad 操作步骤</p>' +
      '<div style="text-align:left;font-size:15px;line-height:2.5;color:var(--text-secondary);padding:0 10px">' +
      '<p>1️⃣ 点击 Safari 底部 <b>分享按钮</b> ⬆️</p>' +
      '<p>2️⃣ 向下滑动找到 <b>「添加到主屏幕」</b></p>' +
      '<p>3️⃣ 确认名称后点击右上角 <b>「添加」</b></p>' +
      '</div>' +
      '<p style="margin-top:16px;font-size:13px;color:var(--text-muted)">桌面会出现萌学乐园图标，点开就能用啦 ✨</p>' +
      '<button class="pow-read-btn" onclick="closeModal()" style="margin-top:12px">👍 知道啦</button>' +
      '</div>';
  }
  if (isWeChat) {
    return '<div style="text-align:center;padding:20px">' +
      '<p style="font-size:40px;margin-bottom:12px">🔗</p>' +
      '<p style="font-size:18px;margin-bottom:16px;font-family:var(--font-heading)">微信内无法直接安装</p>' +
      '<div style="text-align:left;font-size:15px;line-height:2.5;color:var(--text-secondary);padding:0 10px">' +
      '<p>1️⃣ 点击右上角 <b>···</b> 菜单</p>' +
      '<p>2️⃣ 选择 <b>「在浏览器中打开」</b></p>' +
      '<p>3️⃣ 在浏览器中按下方步骤操作 ⬇️</p>' +
      '</div>' +
      '<p style="margin-top:16px;font-size:13px;color:var(--text-muted)">建议用自带浏览器或 Chrome 打开效果最好 ✨</p>' +
      '<button class="pow-read-btn" onclick="closeModal()" style="margin-top:12px">👍 知道啦</button>' +
      '</div>';
  }

  // Android / Huawei / other browsers
  // Different Chinese browsers use different names; be comprehensive
  var options = '「添加到桌面」「添加到主屏幕」「安装应用」「添加快捷方式」';
  var step1 = '点击右上角 <b>⋮ 菜单</b> 或 <b>☰</b>';
  var step2 = '寻找 ' + options + ' 等类似选项';
  var fallback = '如果菜单里没有，可以先「收藏/书签」这个网页，然后去书签里长按它，选择「添加到桌面」';

  if (isHuawei) {
    step1 = '点击底部/右上角 <b>☰ 或 ⋮ 菜单</b>';
    step2 = '寻找 ' + options + '（华为浏览器也可能在「工具箱」里）';
    fallback = '如果找不到，打开「书签」→ 长按「萌学乐园」→ 选择「添加到桌面」；或长按桌面空白处 → 窗口小工具 → 浏览器 → 网址快捷方式';
  }

  return '<div style="text-align:center;padding:20px">' +
    '<p style="font-size:40px;margin-bottom:12px">📲</p>' +
    '<p style="font-size:18px;margin-bottom:16px;font-family:var(--font-heading)">' + browser + '浏览器 · 添加桌面</p>' +
    '<div style="text-align:left;font-size:15px;line-height:2.4;color:var(--text-secondary);padding:0 8px">' +
    '<p>1️⃣ ' + step1 + '</p>' +
    '<p>2️⃣ ' + step2 + '</p>' +
    '<p>3️⃣ 点击 <b>「添加」</b> 确认</p>' +
    '</div>' +
    '<div style="margin-top:14px;padding:12px 14px;background:var(--bg-warm);border-radius:12px;font-size:13px;color:var(--text-secondary);text-align:left;line-height:1.7">' +
    '<b>💡 找不到选项？</b><br>' + fallback +
    '</div>' +
    '<p style="margin-top:14px;font-size:13px;color:var(--text-muted)">不同浏览器名称可能不同，意思相近即可 ✨</p>' +
    '<button class="pow-read-btn" onclick="closeModal()" style="margin-top:12px">👍 知道啦</button>' +
    '</div>';
}

/** Main entry point — called from inline onclick on both buttons */
function doInstallBtnClick(btnEl) {
  // 1. Immediate visual feedback
  if (btnEl) {
    var originalText = btnEl.textContent;
    btnEl.textContent = '⏳ 处理中...';
    btnEl.style.opacity = '0.7';
    btnEl.style.pointerEvents = 'none';
    setTimeout(function() {
      btnEl.textContent = originalText;
      btnEl.style.opacity = '1';
      btnEl.style.pointerEvents = 'auto';
    }, 1500);
  }

  // 2. Already installed
  if (isStandalone) {
    showToast('✅ 已安装在桌面上了');
    return;
  }

  // 3. Try deferredPrompt (native PWA install)
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function(result) {
      if (result.outcome === 'accepted') {
        showToast('✅ 添加到主屏幕成功！');
        if (mineInstallBtn) {
          mineInstallBtn.textContent = '✅ 已添加到桌面';
          mineInstallBtn.disabled = true;
        }
      }
      deferredPrompt = null;
      installBanner && installBanner.classList.remove('show');
    });
    return;
  }

  // 4. Show browser-specific instructions
  openModal('📲 添加到主屏幕', getInstallInstructionsHTML());
}

/** Entry point from JS event listeners (backward compat) */
function doInstall() {
  doInstallBtnClick(null);
}

function showInstallPrompt() {
  if (isStandalone) return;
  if (installBanner) {
    if (isIOS) {
      installBanner.querySelector('.install-text').textContent = '点下方分享按钮 → 添加到主屏幕';
      if (installBtn) installBtn.textContent = '📲 如何添加';
    } else {
      installBanner.querySelector('.install-text').textContent = '把萌学乐园加到手机桌面吧 ✨';
      if (installBtn) installBtn.textContent = '📲 添加到主屏幕';
    }
    installBanner.classList.add('show');
  }
}

// Capture beforeinstallprompt
window.addEventListener('beforeinstallprompt', function(e) {
  e.preventDefault();
  deferredPrompt = e;
  if (installBanner && !isIOS) {
    installBanner.querySelector('.install-text').textContent = '把萌学乐园加到手机桌面吧 ✨';
    if (installBtn) installBtn.textContent = '📲 一键安装';
    if (!installBanner.classList.contains('show')) {
      installBanner.classList.add('show');
    }
  }
});

var installShown = false;
window.addEventListener('appinstalled', function() {
  installBanner && installBanner.classList.remove('show');
  showToast('🎉 安装成功！');
});

setTimeout(function() {
  if (!installShown && !isStandalone) {
    installShown = true;
    showInstallPrompt();
  }
}, 3000);

var installClickCount = 0;
document.addEventListener('click', function() {
  installClickCount++;
  if (installClickCount === 5 && !installShown && !isStandalone) {
    installShown = true;
    showInstallPrompt();
  }
});

if (installDismiss) {
  installDismiss.addEventListener('click', function() {
    installBanner.classList.remove('show');
    setTimeout(function() {
      if (!isStandalone) installBanner.classList.add('show');
    }, 120000);
  });
}

// Also bind JS listeners (redundant with inline onclick but safe)
if (mineInstallBtn) {
  mineInstallBtn.addEventListener('click', function() {
    if (isStandalone) { showToast('✅ 已安装在桌面上了'); return; }
    doInstall();
  });
}
if (installBtn) {
  installBtn.addEventListener('click', function() {
    doInstallBtnClick(installBtn);
  });
}

// ===== Service Worker Registration =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('./sw.js').then(function(reg) {
      console.log('SW registered:', reg.scope);
    }).catch(function(err) {
      console.log('SW registration failed:', err);
    });
  });
}

function shuffle(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}
