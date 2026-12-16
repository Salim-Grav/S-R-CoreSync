
(function(){
  var items = document.querySelectorAll('#rot span'), i = 0;
  setInterval(function(){
    items[i].classList.remove('is-on');
    i = (i + 1) % items.length;
    items[i].classList.add('is-on');
  }, 3600);

  document.getElementById('va').onclick = function(){
    document.body.classList.remove('vb');
    this.classList.add('on'); document.getElementById('vb').classList.remove('on');
  };
  document.getElementById('vb').onclick = function(){
    document.body.classList.add('vb');
    this.classList.add('on'); document.getElementById('va').classList.remove('on');
  };
})();
