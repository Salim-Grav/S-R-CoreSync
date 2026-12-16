
function cp(btn){
  var t = btn.parentElement.textContent.replace('📋 نسخ','').trim();
  if (navigator.clipboard) { navigator.clipboard.writeText(t); }
  else {
    var ta = document.createElement('textarea'); ta.value = t;
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  btn.textContent = '✅ نُسخ';
  setTimeout(function(){ btn.textContent = '📋 نسخ'; }, 1600);
}
