(function () {
  var PHONE = '+15706776103';

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  document.getElementById('year').textContent = new Date().getFullYear();

  // Estimate form
  var form = document.getElementById('estimateForm');
  var errorEl = document.getElementById('formError');
  var done = document.getElementById('formDone');
  var doneMsg = document.getElementById('formDoneMsg');
  var submitBtn = form.querySelector('button[type="submit"]');

  function collect() {
    var fd = new FormData(form);
    return {
      name: (fd.get('name') || '').trim(),
      phone: (fd.get('phone') || '').trim(),
      email: (fd.get('email') || '').trim(),
      contact: fd.get('contact') || '',
      address: (fd.get('address') || '').trim(),
      services: fd.getAll('services'),
      details: (fd.get('details') || '').trim()
    };
  }

  function validate(d) {
    var missing = [];
    [['f-name', d.name, 'your name'],
     ['f-phone', d.phone.replace(/\D/g, '').length >= 10 ? d.phone : '', 'a phone number with area code'],
     ['f-address', d.address, 'an address or town']].forEach(function (f) {
      var el = document.getElementById(f[0]);
      el.setAttribute('aria-invalid', f[1] ? 'false' : 'true');
      if (!f[1]) missing.push(f[2]);
    });
    return missing;
  }

  function smsBody(d) {
    return 'Estimate request from website\n' +
      'Name: ' + d.name + '\nPhone: ' + d.phone + (d.email ? '\nEmail: ' + d.email : '') +
      '\nBest way to reach: ' + d.contact + '\nAddress: ' + d.address +
      (d.services.length ? '\nServices: ' + d.services.join(', ') : '') +
      (d.details ? '\nDetails: ' + d.details : '');
  }

  function showDone(msg) {
    if (msg) doneMsg.textContent = msg;
    done.hidden = false;
    done.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = collect();
    var missing = validate(d);
    if (missing.length) {
      errorEl.textContent = 'Add ' + missing.join(', ') + ' so we can get back to you.';
      errorEl.hidden = false;
      return;
    }
    errorEl.hidden = true;

    var endpoint = form.getAttribute('data-endpoint');
    if (!endpoint) {
      // No form backend configured: hand off to a pre-filled text message.
      window.location.href = 'sms:' + PHONE + '?&body=' + encodeURIComponent(smsBody(d));
      showDone('Your messages app should open with the request filled in. Tap send to reach us. If it didn’t open, call or text (570) 677-6103.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.assign({}, d, { services: d.services.join(', '), _subject: 'Estimate request: ' + d.name }))
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      form.reset();
      showDone();
    }).catch(function () {
      errorEl.textContent = 'The request didn’t go through. Call or text (570) 677-6103 and we’ll take it from there.';
      errorEl.hidden = false;
    }).then(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send request';
    });
  });
  // ---------------------------------------------------------------
  // Booking picker
  // BOOKING_WINDOWS: the time windows customers can request, by weekday
  // (0 = Sunday ... 6 = Saturday). Confirmed by Jamie Dec 1.
  // start = hour the window opens (24h), used for the notice rule.
  // ---------------------------------------------------------------
  var BOOKING_WINDOWS = {
    1: [{ label: '3–5 PM', start: 15 }, { label: '4–6 PM', start: 16 }],
    2: [{ label: '3–5 PM', start: 15 }, { label: '4–6 PM', start: 16 }],
    3: [{ label: '3–5 PM', start: 15 }, { label: '4–6 PM', start: 16 }],
    4: [{ label: '3–5 PM', start: 15 }, { label: '4–6 PM', start: 16 }],
    5: [{ label: '3–5 PM', start: 15 }, { label: '4–6 PM', start: 16 }],
    6: [{ label: '9–10:30 AM', start: 9 }, { label: '10:30 AM–12 PM', start: 10.5 }]
  };
  var MIN_NOTICE_HOURS = 24;   // no requests for windows starting sooner than this
  var DAYS_AHEAD = 30;         // how far out customers can book

  var bookForm = document.getElementById('bookForm');
  if (bookForm) {
    var dayRow = document.getElementById('dayRow');
    var slotRow = document.getElementById('slotRow');
    var bookError = document.getElementById('bookError');
    var bookDone = document.getElementById('bookDone');
    var bookDoneMsg = document.getElementById('bookDoneMsg');
    var bookSubmit = document.getElementById('bookSubmit');
    var picked = { day: null, slot: null };
    var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    var bookingUrl = bookForm.getAttribute('data-booking-url');
    if (bookingUrl) {
      // Square (or other) booking page in use: replace the picker with a button.
      bookForm.innerHTML = '<a class="btn btn-lime btn-lg btn-block" href="' + bookingUrl + '" target="_blank" rel="noopener">Book online</a>' +
        '<p class="book-note">Opens our booking page. Nothing is booked until we confirm.</p>';
    } else {
      buildDays();
    }

    function openSlots(date) {
      var list = BOOKING_WINDOWS[date.getDay()] || [];
      var cutoff = Date.now() + MIN_NOTICE_HOURS * 3600e3;
      return list.filter(function (w) {
        var t = new Date(date); t.setHours(Math.floor(w.start), (w.start % 1) * 60, 0, 0);
        return t.getTime() >= cutoff;
      });
    }

    function radio(btn, group, on) {
      Array.prototype.forEach.call(group.querySelectorAll('[role="radio"]'), function (b) {
        b.setAttribute('aria-checked', b === btn ? 'true' : 'false');
        b.tabIndex = b === btn ? 0 : -1;
      });
    }

    function buildDays() {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var first = true;
      for (var i = 0; i <= DAYS_AHEAD; i++) {
        var d = new Date(today); d.setDate(today.getDate() + i);
        if (!openSlots(d).length) continue;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'day-btn';
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
        b.tabIndex = first ? 0 : -1; first = false;
        b.innerHTML = '<small>' + DOW[d.getDay()] + '</small><strong>' + d.getDate() + '</strong><small>' + MON[d.getMonth()] + '</small>';
        b.setAttribute('aria-label', DOW[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate());
        b._date = d;
        b.addEventListener('click', function () {
          picked.day = this._date; picked.slot = null;
          radio(this, dayRow); buildSlots(this._date);
        });
        dayRow.appendChild(b);
      }
    }

    function buildSlots(date) {
      slotRow.innerHTML = '';
      openSlots(date).forEach(function (w, idx) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'slot-btn';
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
        b.tabIndex = idx === 0 ? 0 : -1;
        b.textContent = w.label;
        b.addEventListener('click', function () { picked.slot = w.label; radio(this, slotRow); });
        slotRow.appendChild(b);
      });
    }

    function dayText(d) { return DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); }

    bookForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var fd = new FormData(bookForm);
      var b = {
        name: (fd.get('name') || '').trim(), phone: (fd.get('phone') || '').trim(),
        email: (fd.get('email') || '').trim(), address: (fd.get('address') || '').trim(),
        service: fd.get('service') || '',
        notes: (fd.get('notes') || '').trim()
      };
      var missing = [];
      if (!picked.day) missing.push('a day');
      if (!picked.slot) missing.push('a time window');
      [['b-name', b.name, 'your name'],
       ['b-phone', b.phone.replace(/\D/g, '').length >= 10 ? b.phone : '', 'a phone number with area code'],
       ['b-address', b.address, 'an address or town']].forEach(function (f) {
        document.getElementById(f[0]).setAttribute('aria-invalid', f[1] ? 'false' : 'true');
        if (!f[1]) missing.push(f[2]);
      });
      if (missing.length) {
        bookError.textContent = 'Add ' + missing.join(', ') + ' so we can confirm your time.';
        bookError.hidden = false; return;
      }
      bookError.hidden = true;
      var when = dayText(picked.day) + ', ' + picked.slot;
      var doneText = 'You asked for ' + when + '. We’ll confirm by text' + (b.email ? ' or email' : '') +
        '. If that time doesn’t work, we’ll suggest another.';
      var endpoint = bookForm.getAttribute('data-endpoint');
      if (!endpoint) {
        var body = 'Estimate booking request from website\nWhen: ' + when + '\nFor: ' + b.service +
          '\nName: ' + b.name + '\nPhone: ' + b.phone + (b.email ? '\nEmail: ' + b.email : '') + '\nAddress: ' + b.address +
          (b.notes ? '\nNotes: ' + b.notes : '');
        window.location.href = 'sms:' + PHONE + '?&body=' + encodeURIComponent(body);
        bookDoneMsg.textContent = doneText + ' Your messages app should open with the request filled in. Tap send to reach us.';
        bookDone.hidden = false; bookDone.focus(); return;
      }
      bookSubmit.disabled = true; bookSubmit.textContent = 'Sending…';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(Object.assign({ requested_time: when }, b, { _subject: 'Estimate booking request: ' + when + ' (' + b.name + ')' }))
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        bookDoneMsg.textContent = doneText; bookDone.hidden = false; bookDone.focus();
      }).catch(function () {
        bookError.textContent = 'The request didn’t go through. Call or text (570) 677-6103 and we’ll book it with you.';
        bookError.hidden = false;
      }).then(function () { bookSubmit.disabled = false; bookSubmit.textContent = 'Request this time'; });
    });
  }

  // ---------------------------------------------------------------
  // v2 design helpers: header shadow on scroll, live booking summary,
  // and "Book an estimate" links on service cards that preselect the service.
  // ---------------------------------------------------------------
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  var sumDay = document.getElementById('sumDay');
  var sumTime = document.getElementById('sumTime');
  var sumService = document.getElementById('sumService');
  var serviceSel = document.getElementById('b-service');
  function setSum(el, text) {
    if (!el) return;
    el.textContent = text || 'Not picked yet';
    el.classList.toggle('empty', !text);
  }
  function refreshSummary() {
    var day = document.querySelector('#dayRow [aria-checked="true"]');
    var slot = document.querySelector('#slotRow [aria-checked="true"]');
    setSum(sumDay, day ? day.getAttribute('aria-label') : '');
    setSum(sumTime, slot ? slot.textContent : '');
    if (sumService && serviceSel) setSum(sumService, serviceSel.value);
  }
  ['dayRow', 'slotRow'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', function () { setTimeout(refreshSummary, 0); });
  });
  if (serviceSel) serviceSel.addEventListener('change', refreshSummary);
  refreshSummary();

  Array.prototype.forEach.call(document.querySelectorAll('[data-service]'), function (a) {
    a.addEventListener('click', function () {
      if (serviceSel) { serviceSel.value = a.getAttribute('data-service'); refreshSummary(); }
    });
  });

  // Arrow keys move between options in the day and time pickers (radio group pattern).
  ['dayRow', 'slotRow'].forEach(function (id) {
    var group = document.getElementById(id);
    if (!group) return;
    group.addEventListener('keydown', function (e) {
      var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      var opts = Array.prototype.slice.call(group.querySelectorAll('[role="radio"]'));
      var i = opts.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      var next = opts[(i + keys[e.key] + opts.length) % opts.length];
      next.focus(); next.click();
    });
  });

  // ---------------------------------------------------------------
  // v4: "The A to Z list". Tapping jobs builds a list that carries into
  // the booking form (service + notes) and the quick request checkboxes.
  // ---------------------------------------------------------------
  var jobs = Array.prototype.slice.call(document.querySelectorAll('.job[data-job]'));
  var pill = document.getElementById('listPill');
  var pillCount = document.getElementById('listCount');
  var pillText = document.getElementById('listText');
  var notesEl = document.getElementById('b-notes');
  var LIST_PREFIX = 'Jobs to price: ';
  function syncList() {
    var on = jobs.filter(function (j) { return j.classList.contains('on'); });
    var names = on.map(function (j) { return j.getAttribute('data-job'); });
    if (pill) {
      pill.hidden = !on.length;
      pillCount.textContent = on.length;
      pillText.textContent = on.length === 1 ? 'job added' : 'jobs added';
      pill.setAttribute('aria-label', on.length + ' added to your estimate: ' + names.join(', ') + '. Book a free estimate.');
      pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    }
    if (serviceSel) {
      if (on.length === 1) serviceSel.value = on[0].getAttribute('data-svc');
      else if (on.length > 1) serviceSel.value = 'A few of these';
    }
    if (notesEl && (!notesEl.value || notesEl.value.indexOf(LIST_PREFIX) === 0)) {
      notesEl.value = names.length ? LIST_PREFIX + names.join(', ') : '';
    }
    jobs.forEach(function (j) {
      var box = document.querySelector('#estimateForm input[name="services"][value="' + j.getAttribute('data-check') + '"]');
      if (box) box.checked = j.classList.contains('on');
    });
    refreshSummary();
  }
  jobs.forEach(function (j) {
    var b = j.querySelector('.add');
    if (!b) return;
    b.addEventListener('click', function () {
      var on = !j.classList.contains('on');
      j.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? 'Added' : 'Add to estimate';
      b.querySelector('use').setAttribute('href', on ? '#i-check' : '#i-plus');
      syncList();
    });
  });

  // Work reel arrows
  var reel = document.getElementById('reel');
  Array.prototype.forEach.call(document.querySelectorAll('.work-nav [data-dir]'), function (b) {
    b.addEventListener('click', function () {
      if (!reel) return;
      var step = Math.max(260, reel.clientWidth * 0.7) * Number(b.getAttribute('data-dir'));
      if (reel.scrollBy) reel.scrollBy({ left: step, behavior: 'smooth' }); else reel.scrollLeft += step;
    });
  });
})();
