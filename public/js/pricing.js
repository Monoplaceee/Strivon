/* STRIVON pricing page: billing switch and the subscribe buttons.
   The prices on the page are fixed in the HTML (and checked against the server's price list by a test); this script only switches between the
   monthly and the yearly view and starts checkout. Payment state is never taken from the browser: the plan only changes when the payment provider confirms by webhook. */
(function () {
  'use strict';
  document.documentElement.classList.add('pr-js');
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var msg = document.getElementById('pr-msg'), interval = 'year', cfg = { paymentsOpen: false };
  function say(t, bad) { msg.textContent = t || ''; msg.className = 'pr-msg' + (bad ? ' err' : ''); }
  function usd(n) { return '$' + n.toFixed(2); }
  var cards = $$('.pr-card');

  function render() {
    cards.forEach(function (c) {
      var m = parseFloat(c.getAttribute('data-month')), y = parseFloat(c.getAttribute('data-year'));
      var amt = c.querySelector('[data-amt]'), per = c.querySelector('[data-per]'), bill = c.querySelector('[data-bill]'), save = c.querySelector('[data-save]');
      if (interval === 'year') {
        amt.textContent = usd(Math.round(y / 12 * 100) / 100); per.textContent = '/ month';
        bill.textContent = 'Billed yearly: ' + usd(y) + ' per year, charged once.';
        save.hidden = false; save.textContent = 'You save ' + usd(Math.round((m * 12 - y) * 100) / 100) + ' a year compared with monthly.';
      } else {
        amt.textContent = usd(m); per.textContent = '/ month';
        bill.textContent = 'Billed monthly. Or ' + usd(y) + ' billed yearly.'; save.hidden = true;
      }
      amt.classList.remove('pop'); void amt.offsetWidth; amt.classList.add('pop');
    });
    $$('.pr-switch button').forEach(function (b) { var on = b.getAttribute('data-i') === interval; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  }
  $$('.pr-switch button').forEach(function (b) { b.addEventListener('click', function () { interval = b.getAttribute('data-i'); render(); }); });
  render();

  /* signed-in visitors see "Account" instead of "Sign in" */
  var sess = null;
  try { sess = window.sb && window.sb.session ? window.sb.session() : null; } catch (e) { sess = null; }
  if (sess) { $$('[data-auth="out"]').forEach(function (e) { e.hidden = true; }); $$('[data-auth="in"]').forEach(function (e) { e.hidden = false; }); }

  fetch('/api/billing?op=config', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) { cfg = j; if (!j.paymentsOpen) say('Payments are not open yet. You can look around now, and subscribing will open soon. Nothing can be charged until it does.'); } }).catch(function () { /* page still works */ });

  async function pick(plan, btn) {
    say('');
    var s = null; try { s = window.sb ? await window.sb.ensure() : null; } catch (e) { s = null; }
    if (!s) {
      try { sessionStorage.setItem('strivon.pick', JSON.stringify({ plan: plan, interval: interval })); } catch (e) { /* ignore */ }
      location.assign('/signup.html?next=' + encodeURIComponent('/pricing.html')); return;
    }
    var label = btn.textContent; btn.disabled = true; btn.textContent = 'Opening checkout...';
    try {
      var r = await window.sb.api('/api/billing?op=checkout', 'POST', { plan: plan, interval: interval });
      if (r.ok && r.data && r.data.url) { location.assign(r.data.url); return; }
      var code = r.data && r.data.code;
      if (r.status === 409 || code === 'has_subscription') say('You already have a subscription. Change plan from your Account page.', true);
      else say((r.data && r.data.error) || 'We could not open checkout. Nothing was charged. Please try again.', true);
    } catch (e) { say('We could not reach the server. Nothing was charged. Please try again.', true); }
    btn.disabled = false; btn.textContent = label;
  }
  $$('[data-pick]').forEach(function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-pick'), b); }); });

  /* back from sign-up with a plan chosen: scroll to it, so the next click completes it */
  var saved = null; try { saved = JSON.parse(sessionStorage.getItem('strivon.pick') || 'null'); sessionStorage.removeItem('strivon.pick'); } catch (e) { saved = null; }
  if (saved && sess && /^(starter|pro|elite)$/.test(saved.plan) && /^(month|year)$/.test(saved.interval)) {
    interval = saved.interval; render();
    var card = document.getElementById('plan-' + saved.plan); if (card) { card.scrollIntoView({ block: 'center' }); say('Welcome back. Press the button on ' + card.querySelector('h3').textContent + ' to continue to payment.'); }
  }
})();
