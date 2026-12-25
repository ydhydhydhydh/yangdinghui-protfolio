/* 四页共用：滚动入场、进度条、数字计数、邮箱复制 */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 首次进入开场：整站只弹一次；localStorage 跨刷新/导航/新标签持久 */
  var welcome = document.getElementById('welcome');
  if (welcome && !document.documentElement.classList.contains('entered')) {
    document.body.style.overflow = 'hidden';
    function enterSite() {
      if (welcome.classList.contains('bye')) return;
      welcome.classList.add('bye');
      document.body.style.overflow = '';
      try { localStorage.setItem('ydh_entered_v1', '1'); } catch (e) {}
      setTimeout(function () { welcome.style.display = 'none'; }, reduce ? 0 : 800);
    }
    var wbtn = welcome.querySelector('.welcome-btn');
    if (wbtn) wbtn.addEventListener('click', enterSite);
    welcome.addEventListener('click', function (e) { if (e.target === welcome) enterSite(); });
  }

  /* 页脚“重播开场” */
  document.querySelectorAll('.foot .fl').forEach(function (fl) {
    if (fl.querySelector('.replay-welcome')) return;
    var rb = document.createElement('button');
    rb.type = 'button'; rb.className = 'replay-welcome'; rb.textContent = '重播开场';
    rb.addEventListener('click', function () {
      try { localStorage.removeItem('ydh_entered_v1'); } catch (e) {}
      location.reload();
    });
    fl.appendChild(rb);
  });

  /* 顶部进度条 */
  var bar = document.createElement('div');
  bar.id = 'bar';
  document.body.appendChild(bar);

  function progress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
    bar.style.width = (p * 100).toFixed(2) + '%';
  }
  window.addEventListener('scroll', progress, { passive: true });
  window.addEventListener('resize', progress);
  progress();

  /* 滚动入场 */
  var items = document.querySelectorAll('[data-rv]');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var el = e.target;
          var group = el.parentElement ? el.parentElement.querySelectorAll('[data-rv]') : null;
          if (group && group.length > 1 && !el.style.getPropertyValue('--d')) {
            var i = Array.prototype.indexOf.call(group, el);
            el.style.setProperty('--d', Math.min(i * 0.08, 0.32) + 's');
          }
          el.classList.add('in');
          io.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* 数字从 0 计数（.n[data-num]） */
  var nums = document.querySelectorAll('.n[data-num]');
  function run(el) {
    var target = parseFloat(el.getAttribute('data-num'));
    var fix = parseInt(el.getAttribute('data-fix') || '0', 10);
    var dur = 1100, t0 = null, done = false;
    function fin() { if (!done) { done = true; el.textContent = target.toFixed(fix); } }
    function step(t) {
      if (done) return;
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * e).toFixed(fix);
      if (k < 1) requestAnimationFrame(step);
      else fin();
    }
    requestAnimationFrame(step);
    setTimeout(fin, dur + 400);
  }
  if (nums.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      nums.forEach(function (el) {
        el.textContent = parseFloat(el.getAttribute('data-num')).toFixed(parseInt(el.getAttribute('data-fix') || '0', 10));
      });
    } else {
      var io2 = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { run(e.target); io2.unobserve(e.target); }
        });
      }, { threshold: 0.5 });
      nums.forEach(function (el) { io2.observe(el); });
    }
  }

  /* 邮箱点击复制 */
  var addr = document.querySelector('[data-copy]');
  if (addr) {
    var toast = document.createElement('div');
    toast.className = 'toast term-t';
    toast.textContent = '> 邮箱已复制到剪贴板，随时准备接收消息';
    document.body.appendChild(toast);
    var timer = null;

    function show() {
      toast.classList.add('show');
      clearTimeout(timer);
      timer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
    }

    addr.addEventListener('click', function (ev) {
      var text = addr.getAttribute('data-copy');
      if (!text || text.indexOf('【') === 0) return;            // 占位符不复制
      ev.preventDefault();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(show, show);
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        show();
      }
    });
  }

  /* 图片轻微视差倾斜（仅项目截图） */
  if (!reduce) {
    document.querySelectorAll('.shot').forEach(function (box) {
      var img = box.querySelector('img');
      if (!img) return;
      box.addEventListener('mousemove', function (e) {
        var r = box.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        img.style.transform = 'scale(1.055) translate(' + (x * -8).toFixed(1) + 'px,' + (y * -8).toFixed(1) + 'px)';
      });
      box.addEventListener('mouseleave', function () {
        img.style.transform = '';
      });
    });
  }

  /* ---------- 留言墙（v2：清空早期测试留言） ---------- */
  var wall = document.getElementById('wall');
  if (wall) {
    var KEY = 'ydh_wall_v2';
    try { localStorage.removeItem('ydh_wall_v1'); } catch (e) {}
    var form = document.getElementById('wform');
    var nickEl = document.getElementById('wnick');
    var textEl = document.getElementById('wtext');
    var cntEl = document.getElementById('wcnt');

    function load() {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; }
      catch (e) { return []; }
    }
    function save(list) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    }
    function esc(t) {
      return String(t).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    }
    function stamp(ts) {
      var d = new Date(ts);
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }

    function render() {
      var list = load();
      if (!list.length) {
        wall.innerHTML = '<div class="empty">墙上还是空的。写第一张，我会回你。</div>';
        return;
      }
      wall.innerHTML = '';
      list.slice().reverse().forEach(function (m) {
        var el = document.createElement('div');
        el.className = 'note';
        el.innerHTML =
          '<div class="meta"><span class="who">' + esc(m.nick) + '</span>' +
          '<span class="when">' + stamp(m.time) + '</span></div>' +
          '<div class="msg">' + esc(m.text) + '</div>' +
          (m.reply
            ? '<div class="rep"><span>我回：</span>' + esc(m.reply) + '</div>'
            : '<button class="say" type="button">回复这句</button>' +
              '<div class="rform"><input type="text" maxlength="160" placeholder="写一句回复，回车保存">' +
              '<div class="row"><button type="button" data-ok>保存回复</button>' +
              '<button type="button" data-no>取消</button></div></div>');
        wall.appendChild(el);

        var btn = el.querySelector('.say');
        if (btn) {
          var box = el.querySelector('.rform');
          var input = el.querySelector('.rform input');
          btn.addEventListener('click', function () {
            box.classList.add('on');
            btn.style.display = 'none';
            input.focus();
          });
          el.querySelector('[data-no]').addEventListener('click', function () {
            box.classList.remove('on');
            btn.style.display = '';
          });
          function commit() {
            var v = input.value.trim();
            if (!v) return;
            var all = load();
            for (var i = 0; i < all.length; i++) {
              if (all[i].id === m.id) { all[i].reply = v; all[i].rtime = Date.now(); }
            }
            save(all);
            render();
          }
          el.querySelector('[data-ok]').addEventListener('click', commit);
          input.addEventListener('keydown', function (e) { if (e.key === 'Enter') commit(); });
        }
      });
    }

    if (textEl && cntEl) {
      textEl.addEventListener('input', function () { cntEl.textContent = textEl.value.length; });
    }

    function showWallToast (msg) {
      var t = document.createElement('div');
      t.className = 'toast term-t';
      t.textContent = msg;
      document.body.appendChild(t);
      requestAnimationFrame(function () { t.classList.add('show'); });
      setTimeout(function () {
        t.classList.remove('show');
        setTimeout(function () { t.remove(); }, 300);
      }, 2200);
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var text = textEl.value.trim();
        if (!text) { textEl.focus(); return; }
        var all = load();
        all.push({
          id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
          nick: (nickEl.value.trim() || '匿名').slice(0, 16),
          text: text.slice(0, 200),
          time: Date.now(),
          reply: ''
        });
        save(all);
        textEl.value = '';
        if (cntEl) cntEl.textContent = '0';
        render();
        showWallToast('> 已贴到墙上（仅保存在当前浏览器）');
        var first = wall.querySelector('.note');
        if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    }

    render();
  }

  /* ---------- 背景代码雨 ---------- */
  (function codeRain () {
    if (reduce) return;
    var c = document.createElement('canvas');
    c.id = 'bgcode';
    document.body.appendChild(c);
    var ctx = c.getContext('2d');
    var cols, drops = [];
    function resize () {
      c.width = innerWidth; c.height = innerHeight;
      cols = Math.floor(c.width / 16);
      drops = Array.from({ length: cols }, function () { return Math.random() * -50; });
    }
    resize(); addEventListener('resize', resize);
    var chars = '0101·0101';
    function draw () {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.font = '12px monospace';
      for (var i = 0; i < cols; i++) {
        var ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillStyle = 'rgba(46,139,87,' + (0.08 + Math.random() * 0.12).toFixed(2) + ')';
        ctx.fillText(ch, i * 16, drops[i] * 16);
        if (drops[i] * 16 > c.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.25;
      }
      requestAnimationFrame(draw);
    }
    draw();
  })();

  /* ---------- 首页打字机 ---------- */
  var typeEl = document.getElementById('typeTarget');
  if (typeEl) {
    var full = typeEl.getAttribute('data-text') || typeEl.textContent;
    var caret = document.createElement('span');
    caret.className = 'type-caret';
    typeEl.textContent = '';
    typeEl.appendChild(caret);
    if (reduce) { typeEl.textContent = full; }
    else {
      var ti = 0;
      (function t () {
        if (ti < full.length) {
          typeEl.insertBefore(document.createTextNode(full[ti]), caret);
          ti++; setTimeout(t, 110);
        }
      })();
    }
  }

  /* ---------- 轮播副标题 ---------- */
  var rot = document.getElementById('rotLine');
  if (rot) {
    var lines = (rot.getAttribute('data-rot') || '').split('||');
    var li = 0;
    if (reduce || lines.length < 2) { rot.textContent = lines[0] || ''; }
    else {
      (function cycle () {
        rot.textContent = lines[li];
        li = (li + 1) % lines.length;
        setTimeout(cycle, 2600);
      })();
    }
  }

  /* ---------- 进度条填充 ---------- */
  var fills = document.querySelectorAll('.pbar .fill');
  function fillBar (el) { el.style.width = (el.getAttribute('data-w') || '75') + '%'; }
  if (reduce || !('IntersectionObserver' in window)) {
    fills.forEach(fillBar);
  } else {
    var io3 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { fillBar(e.target); io3.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    fills.forEach(function (f) { io3.observe(f); });
  }

  /* ---------- 描述折叠 ---------- */
  document.querySelectorAll('.desc-more').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.closest('.desc-fold').classList.toggle('open');
    });
  });

  /* 「写一封邮件」：mailto 唤起邮件客户端，同时复制邮箱兜底 */
  var mailBtn = document.querySelector('.btn-mail');
  if (mailBtn) {
    mailBtn.addEventListener('click', function () {
      var email = mailBtn.getAttribute('href').replace(/^mailto:/, '');
      var toast = document.createElement('div');
      toast.className = 'toast term-t';
      toast.textContent = '> 若没有弹出邮件窗口，请点「打开 QQ 邮箱网页版」，或复制邮箱：' + email;
      document.body.appendChild(toast);
      requestAnimationFrame(function () { toast.classList.add('show'); });
      setTimeout(function () {
        toast.classList.remove('show');
        setTimeout(function () { toast.remove(); }, 300);
      }, 3200);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).catch(function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = email;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  /* 「去豆包问 AI」：复制针对性问题并打开豆包对话页 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('.ai-ask');
    if (!a) return;
    var q = a.getAttribute('data-q') || '';
    if (!q) return;
    var toast = document.createElement('div');
    toast.className = 'toast term-t';
    toast.textContent = '> 问题已复制，在豆包输入框粘贴发送即可';
    document.body.appendChild(toast);
    requestAnimationFrame(function () { toast.classList.add('show'); });
    setTimeout(function () {
      toast.classList.remove('show');
      setTimeout(function () { toast.remove(); }, 300);
    }, 2600);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(q).catch(function () {});
    } else {
      var ta = document.createElement('textarea');
      ta.value = q;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta);
    }
  });

  /* ---------- 作品图点击灯箱 ---------- */
  var lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = '<button class="lb-x" type="button" aria-label="关闭">✕</button><img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"><div class="lb-cap"></div>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img');
  var lbCap = lb.querySelector('.lb-cap');
  function closeLb () { lb.classList.remove('show'); document.body.style.overflow = ''; }
  document.addEventListener('click', function (e) {
    var img = e.target.closest('.shot img, .plate img');
    if (!img) return;
    lbImg.src = img.src;
    lbImg.alt = img.alt || '';
    lbCap.textContent = img.alt || '';
    lb.classList.add('show');
    document.body.style.overflow = 'hidden';
  });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-x')) closeLb(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });

  /* ---------- 控制台彩蛋 ---------- */
  console.log('%c嘿，你发现了我的控制台！', 'color:#2e8b57;font-size:18px;font-weight:bold;');
  console.log('%c既然来了，不如交个朋友。', 'color:#3aa6a0;');

})();