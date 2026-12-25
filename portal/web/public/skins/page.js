/* The buyer's page: it tells the agent it was opened and which parts were read (the page says so),
   answers three questions from its own facts, and takes a reply. What is tried in the fees stays here. */
(function () {
  'use strict';
  var F = JSON.parse(document.getElementById('facts').textContent);
  var sheet = document.getElementById('sheet');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function send(body) {
    return fetch('/p/' + F.token + '/event', { method: 'POST', headers: { 'content-type': 'application/json', 'x-atlas': '1' }, body: JSON.stringify(body) }).then(function (r) { if (!r.ok) throw new Error('no'); return r.json(); });
  }
  var quiet = function () {};
  // An agent who looks at the page from the Studio does not count as the buyer.
  var watch = !/[?&]look=1/.test(location.search);
  if (watch) {
    send({ kind: 'opened' }).catch(quiet);
    if ('IntersectionObserver' in window) {
      var timers = {};
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var p = e.target.getAttribute('data-block');
          // Most of the part is in view, or it is so tall that it fills most of the screen.
          var there = e.isIntersecting && (e.intersectionRatio >= 0.6 || e.intersectionRect.height >= innerHeight * 0.5);
          if (there) timers[p] = timers[p] || setTimeout(function () { send({ kind: 'read', part: p }).catch(quiet); io.unobserve(e.target); }, 1500);
          else { clearTimeout(timers[p]); timers[p] = 0; }
        });
      }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] });
      document.querySelectorAll('[data-block]').forEach(function (b) { io.observe(b); });
    }
  }
  try { if (localStorage.getItem('ok:' + F.token)) { var s = $('#say'); if (s) s.hidden = true; } } catch (e) { /* no storage */ }

  // The sums, the same as the Studio's.
  var full = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var aed = function (n) { return n >= 1e6 ? 'AED ' + (n / 1e6).toFixed(2) + 'M' : n >= 1e5 ? 'AED ' + Math.round(n / 1e3) + 'k' : n >= 1e4 ? 'AED ' + (n / 1e3).toFixed(1) + 'k' : 'AED ' + full(n); };
  function fees(box) {
    var price = +box.dataset.price, fee = +box.dataset.fee, off = box.dataset.off === '1';
    var down = +$('[data-fee-in=down]', box).value, years = +$('[data-fee-in=years]', box).value;
    var d = Math.round(price * down / 100), loan = Math.max(0, price - d), dld = Math.round(price * 0.04), ag = Math.round(price * fee / 100 * 1.05), rest = off ? 0 : 4200 + 580;
    if (loan > 0) rest += Math.round(loan * 0.0025) + 290 + 3150 + Math.round(loan * 0.005);
    var r = 0.045 / 12, n = years * 12, m = loan ? loan * r / (1 - Math.pow(1 + r, -n)) : 0;
    var st = box.querySelectorAll('.eg-stat b');
    st[0].textContent = aed(d + dld + ag + rest);
    st[1].textContent = loan ? aed(m) : 'Nothing';
    var em = $('.eg-stat em', box); if (em) em.textContent = loan ? 'sample rate' : 'no loan';
    var h = box.querySelectorAll('.eg-slh b'); h[0].textContent = down + '%'; h[1].textContent = years;
    [d, dld, ag, rest].forEach(function (v, i) { box.querySelectorAll('.eg-stack i')[i].style.flexGrow = Math.max(1, v); box.querySelectorAll('.eg-leg b')[i].textContent = aed(v).replace('AED ', ''); });
    box.querySelector('.eg-leg span').childNodes[1].textContent = 'Down payment, ' + down + '%';
    var src = $('.eg-src', box); if (src) src.textContent = loan ? 'Mortgage ' + aed(loan) + ' · 4.5% over ' + years + ' years, a sample rate' : 'No mortgage';
  }
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('.prange')) return;
    t.style.setProperty('--x', (t.value - t.min) / (t.max - t.min));
    fees(t.closest('.fees'));
  });

  function open(html) { sheet.innerHTML = html; sheet.showModal(); var i = $('textarea,input', sheet); if (i) i.focus(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function form(title, label, kind, picks) {
    open('<h2>' + esc(title) + '</h2>' + (picks ? '<div class="picks">' + picks.map(function (p) { return '<button type="button" data-pick="1">' + esc(p) + '</button>'; }).join('') + '</div>' : '') + '<label><span>' + esc(label) + '</span><textarea maxlength="600"></textarea></label><div class="row"><button type="button" class="eg-btn alt" data-shut="1">Close</button><button type="button" class="eg-btn f" data-go="' + kind + '">Send to ' + esc(F.agent) + '</button></div>');
  }
  function thanks(t) { sheet.innerHTML = '<h2>' + esc(t) + '</h2><div class="row"><button type="button" class="eg-btn f" data-shut="1">OK</button></div>'; if (!sheet.open) sheet.showModal(); }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button,a');
    if (!t) return;
    if (t.dataset.view != null) { var u = new URL(location.href); u.searchParams.set('home', t.dataset.view); u.searchParams.set('look', '1'); location.replace(u); return; }
    if (t.dataset.q) {
      send({ kind: 'asked', q: t.dataset.q, view: F.view }).then(function (r) {
        var a = t.closest('section').querySelector('.answers');
        var p = document.createElement('p'); p.textContent = r.answer.text;
        if (r.answer.from) { var s = document.createElement('small'); s.textContent = 'From: ' + r.answer.from; p.appendChild(s); }
        a.replaceChildren(p);
      }, function () { thanks('That did not go through. Try again.'); });
      return;
    }
    if (t.dataset.shut) return sheet.close();
    if (t.dataset.pick) {
      sheet.querySelectorAll('[data-pick]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      return;
    }
    if (t.dataset.go) {
      var on = $('[aria-pressed=true]', sheet), w = $('textarea', sheet).value.trim();
      var text = [on ? on.textContent : '', w].filter(Boolean).join('. ');
      if (!text) { $('textarea', sheet).focus(); return; }
      t.disabled = true;
      send({ kind: t.dataset.go, text: text }).then(function () { thanks(F.agent + ' has it, and will answer you.'); }, function () { t.disabled = false; thanks('That did not go through. Try again.'); });
      return;
    }
    switch (t.dataset.do) {
      case 'ok': $('#say').hidden = true; try { localStorage.setItem('ok:' + F.token, '1'); } catch (x) { /* no storage */ } break;
      case 'answer': form('Two short answers', F.missing.join(' · '), 'answered'); break;
      case 'changed': form('What changed?', 'Budget, area, time: say it in your own words', 'changed'); break;
      case 'reply': form('Reply to the price', 'Add a line if you like', 'reply', ['I accept the price', 'I offer less', 'Not for me']); break;
      case 'viewing': form(F.viewing ? 'The viewing, ' + F.viewing : 'Book a viewing', F.viewing ? 'Want to say something first?' : 'When suits you?', 'viewing', F.viewing ? ['I will be there', 'Another time', 'I can’t come'] : ['This week', 'At the weekend', 'Next week']); break;
      case 'ask': form('Ask ' + F.agent, 'Your question', 'question'); break;
      case 'wa': window.open('https://wa.me/' + (F.phone || '').replace(/\D/g, '') + '?text=' + encodeURIComponent('Hi ' + F.agent + ', about ' + F.title + ': '), '_blank', 'noopener'); break;
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target.matches('.eg-in input')) return;
    var v = e.target.value.trim(); if (!v) return;
    var el = e.target;
    send({ kind: 'question', text: v }).then(function () { el.value = ''; thanks(F.agent + ' has your question.'); }, function () { thanks('That did not go through. Try again.'); });
  });
})();
