
(function(){
  'use strict';
  var a = document.getElementById('scrollA');
  var b = document.getElementById('scrollB');
  var panelB = document.getElementById('panelB');
  var syncBox = document.getElementById('sync');
  var guard = false;

  function onScroll(src, dst){
    if (!syncBox.checked) { return; }
    if (guard) { return; }
    guard = true;
    dst.scrollTop = src.scrollTop;
    guard = false;
  }

  a.addEventListener('scroll', function(){ onScroll(a, b); });
  b.addEventListener('scroll', function(){ onScroll(b, a); });

  /* panel B: pin the mini floor once the real floor has scrolled away */
  b.addEventListener('scroll', function(){
    var hero = b.querySelector('.hero');
    var floor = b.querySelector('.floor');
    var trigger = floor.offsetTop + floor.offsetHeight;
    panelB.classList.toggle('is-pinned', b.scrollTop > trigger);
  });
})();
