/* ====== THEME ====== */
(function(){
  var t=localStorage.getItem('theme');
  if(t==='dark'||((!t)&&window.matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark');
})();
function toggleTheme(){
  document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme',document.documentElement.classList.contains('dark')?'dark':'light');
  document.querySelectorAll('.theme-icon').forEach(function(el){el.textContent=document.documentElement.classList.contains('dark')?'☀️':'🌙'});
}

/* ====== MOBILE MENU (legacy) ====== */
function toggleMobileMenu(){
  var m=document.getElementById('mobileMenu');
  if(m)m.classList.toggle('hidden');
}

/* ====== LANGUAGE DROPDOWN (mobile header) ====== */
function toggleLangDropdown(btn){
  var dd=btn.closest('.lang-dropdown');
  if(!dd)return;
  dd.classList.toggle('open');
}
document.addEventListener('click',function(e){
  if(!e.target.closest('.lang-dropdown')){
    document.querySelectorAll('.lang-dropdown.open').forEach(function(el){el.classList.remove('open')});
  }
});

/* ====== PACKAGES PER TYPE ====== */
var FORM_PACKAGES={
  'Website':[
    {v:'Single Page — $250',   l:'Single Page — $250'},
    {v:'Multi Page — $850',    l:'Multi Page — $850'},
    {v:'Pro Website — $2,500', l:'Pro Website — $2,500'}
  ],
  'Web App':[
    {v:'Web App — $8K–$15K', l:'Web App — $8K–$15K'},
    {v:'Enterprise — Custom', l:'Enterprise — Custom'}
  ],
  'Logo Design':[
    {v:'Image Logo — $150',    l:'Image Logo — $150'},
    {v:'SVG Logo — $250',      l:'SVG Logo — $250'},
    {v:'Animated Logo — $500', l:'Animated Logo — $500'}
  ]
};

function filterModalPackages(type, preselect){
  var sel=document.getElementById('fi-package')||document.querySelector('#formModal [name="package"]');
  if(!sel)return;
  sel.innerHTML='';
  if(!type||!FORM_PACKAGES[type]){
    var ph=document.createElement('option');
    ph.value='';ph.textContent='Select type first…';
    sel.appendChild(ph);return;
  }
  var ph=document.createElement('option');
  ph.value='';ph.textContent='Select package…';
  sel.appendChild(ph);
  FORM_PACKAGES[type].forEach(function(p){
    var o=document.createElement('option');
    o.value=p.v;o.textContent=p.l;
    if(preselect&&p.v===preselect)o.selected=true;
    sel.appendChild(o);
  });
}

/* ====== FORM MODAL ====== */
var _tsWidgetId=null; // track single turnstile instance

function openFormModal(svc,pkg){
  var m=document.getElementById('formModal');
  if(!m)return;

  // Reset form if present
  var form=m.querySelector('form');
  if(form){
    form.reset();
    form.style.display='';
    form.classList.remove('hidden');
  }
  // Hide success state
  var succ=document.getElementById('formSuccess');
  if(succ)succ.classList.add('hidden');

  // Reset submit button
  var btn=m.querySelector('button[type="submit"]');
  if(btn)btn.disabled=false;
  var spin=m.querySelector('.form-spinner');
  if(spin)spin.classList.add('hidden');

  // Pre-fill type
  var typeEl=document.getElementById('fi-type')||m.querySelector('[name="websiteType"]');
  if(typeEl&&svc){typeEl.value=svc;}

  // Update modal title
  var title=document.getElementById('modalTitle');
  if(title)title.textContent=svc?'Get Started — '+svc:'Get Started';

  // Filter packages
  filterModalPackages(svc||'', pkg||'');

  // Show modal
  m.classList.add('open');
  document.body.style.overflow='hidden';

  // ── Turnstile: render once, reset on reopen — never duplicate ──
  _initTurnstile();
}

function _initTurnstile(){
  var container=document.getElementById('ts-container')||document.querySelector('#formModal .modal-turnstile');
  if(!container)return;

  if(_tsWidgetId!==null&&window.turnstile){
    // Widget already exists — just reset it
    try{turnstile.reset(_tsWidgetId);}catch(e){_tsWidgetId=null;}
    if(_tsWidgetId!==null)return;
  }

  if(!window.turnstile){
    // Not loaded yet — poll
    var poll=setInterval(function(){
      if(window.turnstile){clearInterval(poll);_renderTurnstile(container);}
    },300);
    setTimeout(function(){clearInterval(poll);},10000);
    return;
  }
  _renderTurnstile(container);
}

function _renderTurnstile(container){
  // Clear any leftover widgets (prevents stacking if called twice)
  container.innerHTML='';
  _tsWidgetId=turnstile.render(container,{
    sitekey:'0x4AAAAAACfCZj-QpOGkijgu',
    theme:document.documentElement.classList.contains('dark')?'dark':'light'
  });
}

function closeFormModal(){
  var m=document.getElementById('formModal');
  if(!m)return;
  m.classList.remove('open');
  document.body.style.overflow='';
}

/* ====== FORM SUBMIT (modal) ====== */
function submitForm(e,form){
  e.preventDefault();
  var btn=form.querySelector('button[type="submit"]');
  var spin=form.querySelector('.form-spinner');
  if(spin)spin.classList.remove('hidden');
  if(btn)btn.disabled=true;

  var fd=new FormData(form);
  var data={};
  fd.forEach(function(v,k){data[k]=v});

  fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  .then(function(r){
    if(spin)spin.classList.add('hidden');
    if(btn)btn.disabled=false;
    if(r.ok){
      var succ=document.getElementById('formSuccess');
      if(succ){form.classList.add('hidden');succ.classList.remove('hidden');}
      else{
        form.innerHTML='<div class="text-center py-8"><div class="text-4xl mb-3">✅</div><h3 class="text-xl font-bold text-heading mb-2">'+(form.dataset.success||'Message Sent!')+'</h3><p class="text-muted">'+(form.dataset.successMsg||"We'll get back to you within 24 hours.")+'</p></div>';
      }
    } else {throw new Error('Server error');}
  })
  .catch(function(){
    if(spin)spin.classList.add('hidden');
    if(btn)btn.disabled=false;
    var err=form.querySelector('.form-error');
    if(!err){err=document.createElement('p');err.className='form-error text-red-500 text-sm mt-2';form.appendChild(err);}
    err.textContent=form.dataset.error||'Something went wrong. Please try again.';
  });
}

/* ====== INLINE CONTACT FORM (contact pages) ====== */
document.addEventListener('DOMContentLoaded',function(){

  // Inline contact form on /contact pages
  var cf=document.getElementById('contactForm');
  if(cf){cf.addEventListener('submit',function(e){submitForm(e,cf)});}

  // Inline turnstile widget (contact page, not modal)
  var tw=document.getElementById('turnstile-widget');
  if(tw&&!tw.querySelector('iframe')){
    if(window.turnstile){
      turnstile.render(tw,{sitekey:'0x4AAAAAACfCZj-QpOGkijgu'});
    } else {
      var chk=setInterval(function(){
        if(window.turnstile){
          turnstile.render(tw,{sitekey:'0x4AAAAAACfCZj-QpOGkijgu'});
          clearInterval(chk);
        }
      },500);
      setTimeout(function(){clearInterval(chk);},10000);
    }
  }

  // Dynamic package filter when type dropdown changes (modal already open)
  var typeEl=document.getElementById('fi-type');
  if(typeEl){
    typeEl.addEventListener('change',function(){
      filterModalPackages(this.value,'');
    });
  }

  // Close modal on Escape
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape')closeFormModal();
  });

    // Theme icons
    document.querySelectorAll('.theme-icon').forEach(function(el){
      el.textContent=document.documentElement.classList.contains('dark')?'☀️':'🌙';
    });

    // Scroll reveal
    if('IntersectionObserver' in window){
      var obs=new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){entry.target.classList.add('visible');obs.unobserve(entry.target);}
        });
      },{threshold:.1,rootMargin:'0px 0px -40px 0px'});
      document.querySelectorAll('.reveal').forEach(function(el){obs.observe(el);});
    } else {
      document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('visible');});
    }

    // Toman conversion for FA pages
    if(document.documentElement.lang==='fa') fetchTomanRate();
});

/* ====== TOMAN CONVERSION ====== */
// Uses your Cloudflare Worker proxy instead of direct Bitbarg API
function fetchTomanRate(){
  fetch('https://usdtir.garpozmaster.workers.dev/')
  .then(function(r){return r.json();})
  .then(function(data){
    // Worker returns {usdtPrice: 164500} or {price: ...} or {rate: ...}
    var rate=data.usdtPrice||data.price||data.rate||
    (data.result&&data.result.meta&&data.result.meta.usdtPrice);
    if(rate){tomanRate=parseFloat(rate);updateTomanPrices();}
  })
  .catch(function(){});
}

var tomanRate=null;

function updateTomanPrices(){
  if(!tomanRate)return;
  document.querySelectorAll('[data-usd]').forEach(function(el){
    var usd=parseFloat(el.getAttribute('data-usd'));
    if(isNaN(usd))return;
    var mil=usd*tomanRate/1000000;
    var text=mil>=1
    ? mil.toLocaleString('fa-IR',{maximumFractionDigits:1})+' میلیون تومان'
    : (usd*tomanRate/1000).toLocaleString('fa-IR',{maximumFractionDigits:0})+' هزار تومان';
    el.innerHTML=
    '<span class="price-usd" dir="ltr">$'+usd.toLocaleString('en')+'</span>'+
    '<span class="price-toman">'+text+'</span>';
  });
}
