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

  // English tab: reset sub-tabs to animation + reset sidebar
  if (tabId === 'english') {
    const subs = ['animation','songs','oral','books','tpr','dict'];
    subs.forEach((s, i) => {
      const el = document.getElementById('english-sub-' + s);
      if (el) el.style.display = i === 0 ? 'block' : 'none';
    });
    document.querySelectorAll('.english-sidebar-item').forEach((item, i) => {
      item.classList.toggle('active', i === 0);
    });
  }
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => switchTab(item.dataset.tab));
});

// ===== Status Bar Clock =====
function updateClock() {
  const now = new Date();
  document.getElementById('statusTime').textContent =
    now.getHours().toString().padStart(2,'0') + ':' +
    now.getMinutes().toString().padStart(2,'0');
}
updateClock();
setInterval(updateClock, 30000);

// ===== Toast =====
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1800);
}

// ===== Module Card to Tab Mapping =====
const moduleTabMap = {
  '汉字学习': 'learn',
  '算术天地': 'learn',
  '思维训练': 'learn',
  '英语启蒙': 'english',
  '古诗100首': 'learn',
  '每日拓展': 'learn'
};

// ===== Module Card Click =====
document.querySelectorAll('.module-card').forEach(card => {
  card.addEventListener('click', function() {
    const name = this.dataset.module || this.querySelector('.module-name').textContent;
    const targetTab = moduleTabMap[name];
    if (targetTab) {
      switchTab(targetTab);
      showToast('正在打开 ' + name + '...');
    }
  });
});

// ===== 算术天地 Logic =====
let mathCorrect = 0;
let mathTotal = 0;
let mathAnswered = false;
const mathOps = [
  { a: 3, b: 2, op: '+', ans: 5 },
  { a: 7, b: 1, op: '-', ans: 6 },
  { a: 4, b: 3, op: '+', ans: 7 },
  { a: 8, b: 2, op: '-', ans: 6 },
  { a: 5, b: 2, op: '+', ans: 7 },
  { a: 9, b: 3, op: '-', ans: 6 },
  { a: 2, b: 6, op: '+', ans: 8 },
  { a: 10, b: 4, op: '-', ans: 6 },
  { a: 1, b: 5, op: '+', ans: 6 },
  { a: 6, b: 3, op: '-', ans: 3 },
];

function generateMathQuestion() {
  const q = mathOps[mathTotal % mathOps.length];
  document.getElementById('mathQuestion').textContent = q.a + ' ' + q.op + ' ' + q.b + ' = ?';
  document.getElementById('mathFeedback').textContent = '';
  document.getElementById('mathNextBtn').style.display = 'none';
  mathAnswered = false;

  // Generate wrong options
  const options = [q.ans];
  while (options.length < 4) {
    const offset = Math.floor(Math.random() * 5) - 2;
    const candidate = q.ans + offset;
    if (candidate > 0 && candidate <= 15 && !options.includes(candidate)) {
      options.push(candidate);
    }
  }
  shuffle(options);

  const container = document.getElementById('mathOptions');
  container.innerHTML = '';
  options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'math-option';
    btn.textContent = opt;
    btn.addEventListener('click', () => selectAnswer(opt, q.ans, btn));
    container.appendChild(btn);
  });
}

function selectAnswer(chosen, correct, btn) {
  if (mathAnswered) return;
  mathAnswered = true;
  mathTotal++;
  const allBtns = document.querySelectorAll('.math-option');
  allBtns.forEach(b => b.style.pointerEvents = 'none');

  if (chosen === correct) {
    mathCorrect++;
    btn.classList.add('correct');
    document.getElementById('mathFeedback').textContent = '🎉 太棒了！答对了！';
    document.getElementById('mathFeedback').style.color = '#4CAF50';
  } else {
    btn.classList.add('wrong');
    allBtns.forEach(b => {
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
document.querySelectorAll('.task-item').forEach(item => {
  item.addEventListener('click', function() {
    const check = this.querySelector('.task-check');
    const label = this.querySelector('.task-label');
    check.classList.toggle('done');
    label.classList.toggle('done');
    check.textContent = check.classList.contains('done') ? '✓' : '';
    if (check.classList.contains('done')) {
      showToast('✅ 任务完成！+5 XP');
    }
  });
});

// ===== Add Task =====
document.getElementById('addTaskBtn').addEventListener('click', () => {
  const task = prompt('添加新任务：');
  if (task && task.trim()) {
    const list = document.getElementById('taskList1');
    const div = document.createElement('div');
    div.className = 'task-item';
    div.innerHTML = '<span class="task-check"></span><span class="task-label">' + task.trim() + '</span>';
    div.addEventListener('click', function() {
      const ck = this.querySelector('.task-check');
      const lb = this.querySelector('.task-label');
      ck.classList.toggle('done');
      lb.classList.toggle('done');
      ck.textContent = ck.classList.contains('done') ? '✓' : '';
      if (ck.classList.contains('done')) showToast('✅ 任务完成！+5 XP');
    });
    list.appendChild(div);
  }
});

// ===== 英语工作台 Sidebar =====
document.querySelectorAll('.english-sidebar-item').forEach((item, idx) => {
  item.addEventListener('click', function() {
    document.querySelectorAll('.english-sidebar-item').forEach(i => i.classList.remove('active'));
    this.classList.add('active');
    const subTabs = ['english-sub-animation', 'english-sub-songs', 'english-sub-oral', 'english-sub-books', 'english-sub-tpr', 'english-sub-dict'];
    subTabs.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    if (subTabs[idx]) {
      const el = document.getElementById(subTabs[idx]);
      if (el) el.style.display = 'block';
    }
  });
});

// ===== SSS Song Category Tags =====
document.querySelectorAll('.tag-item').forEach(tag => {
  tag.addEventListener('click', function() {
    document.querySelectorAll('.tag-item').forEach(t => t.classList.remove('active'));
    this.classList.add('active');
  });
});

// ===== Entry Cards =====
document.querySelectorAll('.entry-card').forEach(card => {
  card.addEventListener('click', function() {
    showToast('🚀 即将打开...');
  });
});

// ===== Service Worker Registration =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(reg => {
      console.log('SW registered:', reg.scope);
    }).catch(err => {
      console.log('SW registration failed:', err);
    });
  });
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
