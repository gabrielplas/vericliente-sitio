/*! VeriCliente · sitio web · 2026 */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var M = window.Motion, canMove = !!(M && !reduce);
  var $ = function(s, r){ return (r||document).querySelector(s); }, $$ = function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };

  // texts in the page language
  var LANG = document.documentElement.lang === 'en' ? 'en' : 'es';
  var T = {
    es:{copy:'Copiar', copied:'Copiado', toLight:'Cambiar a modo claro', toDark:'Cambiar a modo oscuro', sending:'Enviando…',
        name:'Escribe tu nombre.', company:'Escribe el nombre de tu empresa.', industry:'Selecciona el giro de tu empresa.',
        email:'Revisa el correo electrónico: debe tener el formato nombre@empresa.com.', phone:'Revisa el teléfono: usa solo números, espacios, guiones o el signo +.',
        consent:'Acepta el aviso de privacidad para continuar.', ok:'¡Gracias! Recibimos tu solicitud. Te contactaremos pronto para agendar la demostración.',
        fail:'No pudimos enviar tu solicitud. Intenta de nuevo en unos minutos o escríbenos a info@vericliente.com.', wait:'Ya recibimos una solicitud desde este navegador. Si necesitas algo más, escríbenos a info@vericliente.com.'},
    en:{copy:'Copy', copied:'Copied', toLight:'Switch to light mode', toDark:'Switch to dark mode', sending:'Sending…',
        name:'Enter your name.', company:'Enter your company name.', industry:'Select your industry.',
        email:'Check your email address: it should look like name@company.com.', phone:'Check the phone number: use only digits, spaces, dashes or the + sign.',
        consent:'Accept the privacy notice to continue.', ok:'Thank you! We received your request and will contact you soon to schedule the demo.',
        fail:'We could not send your request. Please try again in a few minutes or email info@vericliente.com.', wait:'We already received a request from this browser. If you need anything else, email info@vericliente.com.'}
  }[LANG];
  var store = {get:function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set:function(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};

  // theme: light by default, dark on request (the early script in <head> applies the saved choice before paint)
  var root = document.documentElement, themeBtn = $('#themeBtn');
  function applyTheme(t){
    if(t === 'dark') root.setAttribute('data-vc-theme','dark'); else root.removeAttribute('data-vc-theme');
    if(themeBtn) themeBtn.setAttribute('aria-label', t === 'dark' ? T.toLight : T.toDark);
    var meta = document.querySelector('meta[name="theme-color"]'); if(meta) meta.setAttribute('content', t === 'dark' ? '#0d0a1b' : '#f6f5fb');
  }
  applyTheme(root.getAttribute('data-vc-theme') === 'dark' ? 'dark' : 'light');
  if(themeBtn) themeBtn.addEventListener('click', function(){ var t = root.getAttribute('data-vc-theme') === 'dark' ? 'light' : 'dark'; applyTheme(t); store.set('vc-theme', t); });
  // remember the language the visitor picked
  $$('[data-set-lang]').forEach(function(a){ a.addEventListener('click', function(){ store.set('vc-lang', a.getAttribute('data-set-lang')); }); });

  // video in a dialog (the player loads only when opened)
  var dlg = $('#videoDialog'), frame = dlg && $('iframe', dlg);
  $$('[data-open-video]').forEach(function(btn){
    btn.addEventListener('click', function(){
      if(!dlg || typeof dlg.showModal !== 'function'){ window.open(frame ? frame.getAttribute('data-src') : '#', '_blank', 'noopener'); return; }
      if(frame && !frame.getAttribute('src')) frame.setAttribute('src', frame.getAttribute('data-src'));
      dlg.showModal();
    });
  });
  if(dlg){
    var closeV = function(){ dlg.close(); };
    $$('[data-close-video]', dlg).forEach(function(b){ b.addEventListener('click', closeV); });
    dlg.addEventListener('click', function(e){ if(e.target === dlg) closeV(); });
    dlg.addEventListener('close', function(){ if(frame) frame.removeAttribute('src'); });
  }

  // header border on scroll
  var top = $('header.top');
  addEventListener('scroll', function(){ top.classList.toggle('scrolled', scrollY > 8); }, {passive:true});

  // copy buttons
  $$('.copy').forEach(function(b){
    b.addEventListener('click', function(e){
      e.preventDefault(); e.stopPropagation();
      var v = b.getAttribute('data-copy');
      var done = function(){ b.textContent = T.copied; setTimeout(function(){ b.textContent = T.copy; }, 1600); };
      var fail = function(){ b.textContent = v; };
      try { navigator.clipboard.writeText(v).then(done, fail); } catch(err){ fail(); }
    });
  });

  // demo request: sent through the site's Mobirise/Formoid integration
  var form = $('form.demo'), note = $('.form-note', form), send = $('.send', form);
  var loadedAt = Date.now();
  function say(msg, kind){ note.className = 'form-note' + (kind ? ' ' + kind : ''); note.textContent = msg; }
  function val(n){ var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; }
  form.setAttribute('novalidate', '');
  form.addEventListener('submit', function(e){
    e.preventDefault();
    if(form.classList.contains('sending')) return;
    var msg = '', focus = null, f = form.elements;
    if(!val('nombre')){ msg = T.name; focus = f.nombre; }
    else if(!val('empresa')){ msg = T.company; focus = f.empresa; }
    else if(!val('giro')){ msg = T.industry; focus = f.giro; }
    else if(!/^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/.test(val('correo'))){ msg = T.email; focus = f.correo; }
    else if(val('telefono') && !/^[+\d][\d\s().-]{6,24}$/.test(val('telefono'))){ msg = T.phone; focus = f.telefono; }
    else if(!f.privacidad.checked){ msg = T.consent; focus = f.privacidad; }
    if(msg){ say(msg, 'err'); if(focus) focus.focus(); return; }
    // spam guards: hidden field filled, or sent seconds after loading → quietly accept and drop
    if(val('sitio_web') || Date.now() - loadedAt < 2500){ form.reset(); say(T.ok, 'ok'); return; }
    var last = +store.get('vc-demo-sent') || 0;
    if(Date.now() - last < 60000){ say(T.wait, 'err'); return; }
    var giro = f.giro.options[f.giro.selectedIndex].text;
    var payload = {
      email: form.getAttribute('data-form-token'),
      form: {
        title: form.getAttribute('data-form-title'),
        data: [
          ['Nombre', val('nombre')], ['Empresa', val('empresa')], ['Giro', giro], ['Correo', val('correo')],
          ['Teléfono', val('telefono') || '—'], ['Mensaje', val('mensaje') || '—'],
          ['Aviso de privacidad', 'Aceptado'], ['Idioma', LANG === 'en' ? 'Inglés' : 'Español'], ['Página', location.origin + location.pathname]
        ]
      }
    };
    form.classList.add('sending'); send.disabled = true;
    var label = send.textContent; send.textContent = T.sending; say('', '');
    var xhr = new XMLHttpRequest();
    xhr.open('POST', form.getAttribute('data-endpoint'));
    xhr.timeout = 15000;
    var finish = function(ok){
      form.classList.remove('sending'); send.disabled = false; send.textContent = label;
      if(ok){ form.reset(); store.set('vc-demo-sent', String(Date.now())); say(T.ok, 'ok'); }
      else say(T.fail, 'err');
    };
    xhr.onload = function(){
      var ok = false;
      if(xhr.status === 200){ try { var r = JSON.parse(xhr.responseText); ok = !r.error; } catch(err){ ok = false; } }
      finish(ok);
    };
    xhr.onerror = xhr.ontimeout = function(){ finish(false); };
    xhr.send(JSON.stringify(payload));
  });
  // clear the message once the visitor edits the form again
  form.addEventListener('input', function(){ if(note.classList.contains('err')) say('', ''); });

  // platform: callouts <-> pins
  var pins = $$('.shot .pin'), calls = $$('.callouts li');
  function hl(i, on){ if(pins[i]) pins[i].classList.toggle('hl', on); if(calls[i]) calls[i].classList.toggle('hl', on); }
  calls.forEach(function(c, i){ c.addEventListener('pointerenter', function(){ hl(i, true); }); c.addEventListener('pointerleave', function(){ hl(i, false); }); });
  pins.forEach(function(p, i){ p.addEventListener('pointerenter', function(){ hl(i, true); }); p.addEventListener('pointerleave', function(){ hl(i, false); }); });

  // demo phone: five scenes synced with the chips (works without Motion; Motion adds the choreography)
  var scenes = $$('.scene'), chips = $$('.video-sec .chips li'), bars = $$('.progress i b'), cur = -1, timer = null;
  var DUR = [2600, 2800, 2800, 2600, 3000];
  function show(i){
    cur = i;
    scenes.forEach(function(s, j){ s.classList.toggle('on', j === i); });
    chips.forEach(function(c, j){ c.classList.toggle('on', j === i); });
    bars.forEach(function(b, j){ b.style.transform = j < i ? 'scaleX(1)' : 'scaleX(0)'; });
    if(canMove){
      var s = scenes[i];
      M.animate(s.children, {opacity:[0,1], y:[14,0]}, {duration:.45, delay:M.stagger(.08), ease:[.22,1,.36,1]});
      M.animate(bars[i], {scaleX:[0,1]}, {duration:DUR[i]/1000, ease:'linear'});
      if(chips[i]) M.animate(chips[i], {scale:[.92,1.06,1]}, {duration:.4});
      if(i === 1) M.animate($('.beam', s), {top:['0%','100%','0%']}, {duration:1.8, ease:'easeInOut'});
      if(i === 2) M.animate($('.ring', s), {opacity:[0,1], scale:[.85,1], rotate:[-90,0]}, {duration:1.1, delay:.7, ease:[.22,1,.36,1]});
      if(i === 3) M.animate($$('.quiz i', s), {opacity:[0,1], x:[-6,0]}, {duration:.3, delay:M.stagger(.35, {start:.5})});
      if(i === 4) M.animate($('.success', s), {scale:[0,1.15,1]}, {duration:.6, delay:.1});
    } else {
      bars[i].style.transform = 'scaleX(1)';
    }
  }
  function loop(){ show((cur + 1) % scenes.length); timer = setTimeout(loop, DUR[cur]); }
  if(reduce){ show(4); bars.forEach(function(b){ b.style.transform='scaleX(1)'; }); }
  else { show(0); timer = setTimeout(loop, DUR[0]); }

  if(!canMove) return;
  var animate = M.animate, stagger = M.stagger, inView = M.inView, scroll = M.scroll;
  var ease = [.22,1,.36,1];

  // split a title into masked words (keeps <em>/<span> highlights)
  function splitWords(el){
    var words = [];
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType === 3){
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function(t){
            if(!t) return;
            if(/^\s+$/.test(t)){ frag.appendChild(document.createTextNode(t)); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('span'); i.className = 'wi'; i.textContent = t;
            w.appendChild(i); frag.appendChild(w); words.push(i);
          });
          n.parentNode.replaceChild(frag, n);
        } else if(n.nodeType === 1){ walk(n); }
      });
    })(el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g,' ').trim());
    return words;
  }
  function revealTitle(el, delay){
    var words = splitWords(el);
    el.style.opacity = 1; el.style.transform = 'none';
    return animate(words, {y:['105%','0%'], rotate:[4,0], opacity:[0,1]}, {duration:.75, delay:stagger(.045, {start:delay||0}), ease:ease});
  }
  // hero
  var h1 = $('.hero h1');
  animate($$('[data-h]').filter(function(e){ return e !== h1; }), {opacity:[0,1], y:[18,0]}, {duration:.7, delay:stagger(.1, {start:.05}), ease:ease});
  revealTitle(h1, .12);
  animate($$('.mosaic figure'), {opacity:[0,1], scale:[.92,1], clipPath:['inset(18% 18% 18% 18% round 16px)','inset(0% 0% 0% 0% round 16px)']}, {duration:.9, delay:stagger(.09, {start:.2}), ease:ease});
  animate($$('.mosaic figcaption'), {opacity:[0,1], y:[8,0]}, {duration:.4, delay:stagger(.09, {start:.8})});
  // slow drift on the mosaic photos
  $$('.mosaic img').forEach(function(img, i){ animate(img, {scale:[1.02,1.1]}, {duration:9 + i, repeat:Infinity, repeatType:'reverse', ease:'easeInOut', delay:i*.4}); });

  // biometric scan over the photo
  var beam = $('.scan i');
  if(beam){ inView(beam.parentElement, function(){ var a = animate(beam, {top:['18%','78%','18%'], opacity:[0,1,1,0]}, {duration:3.2, repeat:Infinity, ease:'easeInOut', repeatDelay:.6}); return function(){ a.stop(); }; }); }

  // scroll reveals: only what starts below the first screen
  var vh = innerHeight;
  var items = $$('.rv').filter(function(el){ return el.getBoundingClientRect().top > vh * .92; });
  document.documentElement.classList.add('js-reveal');
  $$('.rv').forEach(function(el){ if(items.indexOf(el) < 0){ el.style.opacity = 1; el.style.transform = 'none'; } });
  // each reveal runs once: when it enters the viewport, or on a scroll check if the observer missed it
  var pending = [];
  function once(el, fn, margin){
    var job = {el:el, done:false, run:function(){ if(job.done) return; job.done = true; fn(); }};
    pending.push(job);
    inView(el, function(){ job.run(); }, {margin:margin || '0px 0px -8% 0px'});
  }
  var checking = false;
  function sweep(){
    checking = false;
    var lim = innerHeight * .95;
    pending.forEach(function(j){ if(!j.done && j.el.getBoundingClientRect().top < lim) j.run(); });
  }
  addEventListener('scroll', function(){ if(!checking){ checking = true; requestAnimationFrame(sweep); } }, {passive:true});
  items.forEach(function(el){
    once(el, function(){
      var sibs = $$(':scope > .rv', el.parentElement), idx = sibs.indexOf(el);
      animate(el, {opacity:[0,1], y:[22,0]}, {duration:.65, delay:Math.min(Math.max(idx,0),6) * .06, ease:ease}).then(function(){ el.style.transform = 'none'; });
    });
  });
  // section titles: eyebrow fades in, the title rises word by word, then the lead
  $$('[data-head]').forEach(function(h){
    var title = $('h2', h), rest = Array.prototype.slice.call(h.children).filter(function(k){ return k !== title; });
    var words = splitWords(title);
    words.forEach(function(w){ w.style.transform = 'translateY(105%)'; w.style.opacity = 0; });
    rest.forEach(function(k){ k.style.opacity = 0; k.style.transform = 'translateY(14px)'; });
    var go = function(){
      animate(rest.slice(0,1), {opacity:[0,1], y:[14,0]}, {duration:.5, ease:ease});
      animate(words, {y:['105%','0%'], rotate:[4,0], opacity:[0,1]}, {duration:.75, delay:stagger(.045, {start:.08}), ease:ease});
      animate(rest.slice(1), {opacity:[0,1], y:[14,0]}, {duration:.6, delay:.25 + words.length*.045, ease:ease});
    };
    once(h, go, '0px 0px -12% 0px');
    items.push.apply(items, rest.concat(words));
  });
  // flow steps enter in sequence
  once($('.flow'), function(){ animate($$('.flow > .step'), {opacity:[0,1], y:[20,0]}, {duration:.55, delay:stagger(.08), ease:ease}); }, '0px 0px -10% 0px');
  setInterval(function(){ items.forEach(function(el){ if(getComputedStyle(el).opacity === '0' && el.getBoundingClientRect().top < innerHeight * .8){ el.style.opacity = 1; el.style.transform = 'none'; } }); }, 2500);

  inView('.step.vc', function(info){ var el = info.target || info; animate($$('li', el), {opacity:[0,1], x:[-8,0]}, {duration:.35, delay:stagger(.08, {start:.3})}); });

  // platform pins pop in
  inView('.shot', function(){ animate(pins, {scale:[0,1.25,1], opacity:[0,1]}, {duration:.5, delay:stagger(.12, {start:.3})}); });
})();
