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
  isPlaying = false;
  currentSong = '';
  miniPlayerPlay.textContent = '▶️';
  miniPlayerPlay.classList.remove('playing');
}

miniPlayerPlay.addEventListener('click', function() {
  if (isPlaying) {
    isPlaying = false;
    miniPlayerPlay.textContent = '▶️';
    miniPlayerPlay.classList.remove('playing');
    showToast('⏸ 已暂停');
  } else if (currentSong) {
    isPlaying = true;
    miniPlayerPlay.textContent = '⏸';
    miniPlayerPlay.classList.add('playing');
    showToast('▶️ 正在播放: ' + currentSong);
  }
});

miniPlayerClose.addEventListener('click', hideMiniPlayer);

// ===== Module Card to Tab Mapping =====
var moduleTabMap = {
  '汉字学习': 'learn',
  '算术天地': 'learn',
  '思维训练': 'learn',
  '英语启蒙': 'english',
  '古诗100首': 'learn',
  '每日拓展': 'learn'
};

// ===== Module Card Click =====
document.querySelectorAll('.module-card').forEach(function(card) {
  card.addEventListener('click', function() {
    var name = this.dataset.module || this.querySelector('.module-name').textContent;
    var targetTab = moduleTabMap[name];
    if (targetTab) {
      switchTab(targetTab);
      showToast('正在打开 ' + name + '...');
    }
  });
});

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

// ===== SSS Song Category Tags =====
document.querySelectorAll('.tag-item').forEach(function(tag) {
  tag.addEventListener('click', function() {
    document.querySelectorAll('.tag-item').forEach(function(t) { t.classList.remove('active'); });
    this.classList.add('active');
    var cat = this.textContent.replace(/^[^\u4e00-\u9fa5]+/, '').trim();
    showToast('\uD83D\uDD0D 筛选分类: ' + cat);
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
    var subEl = this.querySelector('.song-sub');
    var title = titleEl ? titleEl.textContent : '';
    var sub = subEl ? subEl.textContent : '';
    showMiniPlayer(title, sub);
    showToast('\uD83C\uDFB5 正在播放: ' + title);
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
    showToast('\uD83D\uDD0A 发音: ' + bigChar);
  });
});

// ===== Character Card Click =====
document.querySelectorAll('.char-card').forEach(function(card) {
  card.addEventListener('click', function() {
    var c = this.querySelector('.char-big').textContent;
    var py = this.querySelector('.char-pinyin').textContent;
    showToast('\uD83D\uDCDD ' + c + ' (' + py + ')');
  });
});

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
