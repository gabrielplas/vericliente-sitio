/*! VeriCliente · landing pages por actividad vulnerable · 2026 */
(function(){
  var $ = function(s, r){ return (r||document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
  var root = document.documentElement;
  var store = {get:function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set:function(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }};

  // tema: misma preferencia que el resto del sitio (clave vc-theme)
  var themeBtn = $('#themeBtn');
  function applyTheme(t){
    if(t === 'dark') root.setAttribute('data-vc-theme','dark'); else root.removeAttribute('data-vc-theme');
    if(themeBtn) themeBtn.setAttribute('aria-label', t === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    var meta = $('meta[name="theme-color"]'); if(meta) meta.setAttribute('content', t === 'dark' ? '#0d0a1b' : '#f6f5fb');
  }
  applyTheme(root.getAttribute('data-vc-theme') === 'dark' ? 'dark' : 'light');
  if(themeBtn) themeBtn.addEventListener('click', function(){ var t = root.getAttribute('data-vc-theme') === 'dark' ? 'light' : 'dark'; applyTheme(t); store.set('vc-theme', t); });

  // borde de la cabecera al desplazar
  var top = $('header.top');
  if(top) addEventListener('scroll', function(){ top.classList.toggle('scrolled', scrollY > 8); }, {passive:true});

  // entrada suave de los bloques
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var blocks = $$('.lp-rv');
  if(!reduce && 'IntersectionObserver' in window && blocks.length){
    root.classList.add('lp-js');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -6% 0px'});
    blocks.forEach(function(b){ io.observe(b); });
    // red de seguridad: nada se queda oculto
    setTimeout(function(){ blocks.forEach(function(b){ if(b.getBoundingClientRect().top < innerHeight) b.classList.add('in'); }); }, 1200);
  }

  // cuestionario para solicitar la guía
  var form = $('form.lp-form');
  if(!form) return;
  var note = $('.form-note', form), send = $('.send', form), preview = $('.lp-preview', form);
  var loadedAt = Date.now();
  // Solo el sitio publicado envía; en cualquier otra dirección (copia local, pruebas) el formulario no envía nada.
  // Prueba local: en localhost, con ?envio-real en la dirección, también envía de verdad a HubSpot (para probar antes de publicar).
  var PRUEBA = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]envio-real(=|&|$)/.test(location.search);
  var LIVE = PRUEBA || /^(www\.)?vericliente\.com$/.test(location.hostname);
  // Destino: formulario de HubSpot (Forms API v3). El servidor debe permitir api.hsforms.com en connect-src.
  var HS = {portal: form.getAttribute('data-hs-portal'), form: form.getAttribute('data-hs-form')};
  var PAGE = location.origin + location.pathname;
  var MSG = {
    nombre:'Escribe tu nombre.', empresa:'Escribe el nombre de tu empresa.',
    correo:'Revisa el correo electrónico: debe tener el formato nombre@empresa.com.',
    telefono:'Revisa el teléfono: usa solo números, espacios, guiones o el signo +.',
    pregunta:'Responde las preguntas sobre tu negocio para enviarte la guía.',
    privacidad:'Acepta el aviso de privacidad para continuar.',
    ok:'¡Gracias! Recibimos tu solicitud. Te enviaremos la guía al correo que indicaste.',
    fail:'No pudimos enviar tu solicitud. Intenta de nuevo en unos minutos o escríbenos a info@vericliente.com.',
    wait:'Ya recibimos una solicitud desde este navegador. Si necesitas algo más, escríbenos a info@vericliente.com.',
    draft:'Vista previa: el formulario es válido, pero desde esta copia local no se envía nada.'
  };
  function say(msg, kind){ note.className = 'form-note' + (kind ? ' ' + kind : ''); note.textContent = msg; }
  function val(n){ var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; }
  function labelOf(el){ var s = el.closest('label'); s = s && s.querySelector('span'); return s ? s.textContent.replace(/\s*\(opcional\)\s*$/,'').trim() : el.name; }
  // preguntas de varias respuestas (casillas): las marcadas viajan juntas, separadas por «; »
  function multis(){ return $$('[data-q-multi]', form); }
  function picked(g){ return $$('input[type=checkbox]:checked', g).map(function(i){ return i.value; }); }
  function utm(){
    var out = [], q;
    try { q = new URLSearchParams(location.search); } catch(e){ return out; }
    ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'].forEach(function(k){ var v = q.get(k); if(v) out.push([k, v.slice(0,120), 'vc_' + k]); });
    if(document.referrer) out.push(['Llegó desde', document.referrer.split('?')[0].slice(0,160), 'vc_referente']);
    return out;
  }
  // Cada fila: etiqueta, valor y la propiedad de contacto de HubSpot que la recibe (sin propiedad, no viaja como campo).
  function rows(){
    // El enlace al PDF no viaja desde la página: HubSpot lo asigna según la guía solicitada (así no queda público en el código).
    var f = form.elements, data = [['Guía solicitada', form.getAttribute('data-guia'), 'vc_guia_actividad']];
    data.push(['Nombre', val('nombre'), 'firstname'], ['Empresa', val('empresa'), 'company'], ['Correo', val('correo'), 'email'], ['Teléfono', val('telefono'), 'phone']);
    $$('select[data-q]', form).forEach(function(s){ data.push([labelOf(s), s.value ? s.options[s.selectedIndex].text : '', s.getAttribute('data-hs')]); });
    multis().forEach(function(g){ var t = $('.lp-multi-t', g); data.push([t ? t.textContent.trim() : g.id, picked(g).join('; '), g.getAttribute('data-hs')]); });
    data.push(['Quiere una demostración', f.demo && f.demo.checked ? 'Sí' : 'No', 'vc_guia_quiere_demo']);
    data.push(['Acepta recibir información', f.comunicaciones && f.comunicaciones.checked ? 'Sí' : 'No', 'vc_guia_acepta_informacion']);
    data.push(['Aviso de privacidad', 'Aceptado', 'vc_guia_aviso_privacidad'], ['Página', PAGE, '']);
    return data.concat(utm());
  }
  function showPreview(data){
    if(!preview) return;
    var dl = $('dl', preview);
    while(dl.firstChild) dl.removeChild(dl.firstChild);
    data.forEach(function(r){
      var dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = r[0] + (r[2] ? ' (' + r[2] + ')' : ''); dd.textContent = r[1] || '—';
      dl.appendChild(dt); dl.appendChild(dd);
    });
    preview.hidden = false;
  }
  form.setAttribute('novalidate', '');
  form.addEventListener('submit', function(e){
    e.preventDefault();
    if(form.classList.contains('sending')) return;
    var msg = '', focus = null, f = form.elements;
    if(!val('nombre')){ msg = MSG.nombre; focus = f.nombre; }
    else if(!val('empresa')){ msg = f.empresa.getAttribute('data-msg') || MSG.empresa; focus = f.empresa; }
    else if(!/^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/.test(val('correo'))){ msg = MSG.correo; focus = f.correo; }
    else if(val('telefono') && !/^[+\d][\d\s().-]{6,24}$/.test(val('telefono'))){ msg = MSG.telefono; focus = f.telefono; }
    if(!msg){
      var pending = $$('select[data-q]', form).filter(function(s){ return s.required && !s.value; })[0];
      var empty = multis().filter(function(g){ return !picked(g).length; })[0];
      if(pending){ msg = MSG.pregunta; focus = pending; }
      else if(empty){ msg = MSG.pregunta; focus = $('input', empty); }
      else if(!f.privacidad.checked){ msg = MSG.privacidad; focus = f.privacidad; }
    }
    if(msg){ say(msg, 'err'); if(focus) focus.focus(); return; }
    var data = rows();
    if(!LIVE){ say(MSG.draft, 'ok'); showPreview(data); return; }
    // filtros contra spam: campo oculto lleno o envío a segundos de cargar → se acepta en silencio y se descarta
    if(val('sitio_web') || Date.now() - loadedAt < 2500){ form.reset(); say(MSG.ok, 'ok'); return; }
    var last = +store.get('vc-guia-sent') || 0;
    if(Date.now() - last < 60000){ say(MSG.wait, 'err'); return; }
    if(!HS.portal || !HS.form){ say(MSG.fail, 'err'); return; }
    var payload = {
      fields: data.filter(function(r){ return r[2] && r[1]; }).map(function(r){ return {objectTypeId: '0-1', name: r[2], value: r[1]}; }),
      context: {pageUri: PAGE, pageName: document.title}
    };
    form.classList.add('sending'); send.disabled = true;
    var label = send.textContent; send.textContent = 'Enviando…'; say('', '');
    var xhr = new XMLHttpRequest();
    xhr.open('POST', 'https://api.hsforms.com/submissions/v3/integration/submit/' + HS.portal + '/' + HS.form);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.timeout = 15000;
    var finish = function(ok){
      form.classList.remove('sending'); send.disabled = false; send.textContent = label;
      if(ok){
        form.reset(); store.set('vc-guia-sent', String(Date.now())); say(MSG.ok, 'ok');
        // página de confirmación con dirección propia, para poder medir las solicitudes
        var next = form.getAttribute('data-gracias'); if(next) location.href = next;
      }
      else say(MSG.fail, 'err');
    };
    xhr.onload = function(){ finish(xhr.status === 200); };
    xhr.onerror = xhr.ontimeout = function(){ finish(false); };
    xhr.send(JSON.stringify(payload));
  });
  form.addEventListener('input', function(){ if(note.classList.contains('err')) say('', ''); });
})();
