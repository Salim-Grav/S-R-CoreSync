
(function(){
  'use strict';
  function q(id){ return document.getElementById(id); }
  function h(el){ if(!el) return 0; var s=getComputedStyle(el);
    if(s.display==='none'||s.visibility==='hidden') return 0;
    var r=el.getBoundingClientRect(); return r.height>4?r.height:0; }
  function measure(){
    var pb=q('srPrivacyBannerWrap'), ph=0;
    if(pb){ var r=pb.getBoundingClientRect(); if(r.height>4){ ph=Math.max(r.height, window.innerHeight-r.top); } }
    var c=document.querySelector('.sr-consent'), ch=0;
    if(c){ var cs=getComputedStyle(c); if(cs.display!=='none'&&cs.visibility!=='hidden'){ ch=c.getBoundingClientRect().height||0; } }
    document.documentElement.style.setProperty('--privacy-h', Math.round(ph)+'px');
    document.documentElement.style.setProperty('--consent-h', Math.round(ch)+'px');
    document.documentElement.style.setProperty('--chrome-h', Math.round(Math.max(h(q('srPrivacyBannerWrap')), h(q('srQuickDockContainer')), 0))+16+'px');
    var hero=q('hero');
    if(hero){ hero.style.setProperty('min-height', Math.max(460, Math.round(window.innerHeight-142-ch-ph))+'px', 'important'); }
  }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', measure, {once:true}); } else { measure(); }
  window.addEventListener('load', measure, {once:true});
  setTimeout(measure, 900); setTimeout(measure, 2200);
  window.addEventListener('resize', measure, {passive:true});
  // measure() forces a layout (getComputedStyle + getBoundingClientRect) and the
  // page adds body children all the time (dock, consent, live feed), so an
  // observer calling it directly burned ~900ms of every second and froze the
  // tab. Coalesce to one pass per 400ms, and stop watching after 40 passes:
  // everything this belt exists for shows up long before that.
  var belt = null, beltTimer = 0, beltPasses = 0;
  function measureSoon(){
    if(beltTimer || beltPasses >= 40) return;
    beltTimer = setTimeout(function(){
      beltTimer = 0;
      beltPasses++;
      if(belt){ belt.disconnect(); }
      try { measure(); } finally {
        if(belt && beltPasses < 40){ belt.observe(document.body, {childList:true}); } else if(belt){ belt.disconnect(); belt = null; }
      }
    }, 400);
  }
  if(window.MutationObserver){ belt = new MutationObserver(measureSoon); belt.observe(document.body, {childList:true}); }
  window.addEventListener('resize', measureSoon, {passive:true});
})();
