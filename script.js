/* ========= Estado e dados ========= */
const players = [
  {id:'luna', name:'Luna', emoji:'🦊'},
  {id:'tico', name:'Tico', emoji:'🐦'},
  {id:'lili', name:'Lili', emoji:'🐰'}
];

let state = {
  player: null,
  stickers: 0,
  mathDone: 0,
  lettersDone: 0,
  captions: true
};

/* ========= Util: fala (speechSynthesis) + legendas ========= */
function speak(text, opts={rate:1,lang:'pt-BR'}) {
  if(!('speechSynthesis' in window)) {
    showCaption(text);
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = opts.lang || 'pt-BR';
  utter.rate = opts.rate || 1;

  // prefer a childlike voice if available (heuristic)
  const voices = speechSynthesis.getVoices();
  if(voices && voices.length){
    // try to pick a voice with "child" or "kids" or "female" in name, fallback to first
    const pick = voices.find(v=>/child|kid|infant|female|female/i.test(v.name)) || voices[0];
    if(pick) utter.voice = pick;
  }
  utter.onstart = ()=> showCaption(text);
  utter.onend = ()=> { if(!state.captions) hideCaption(); };
  speechSynthesis.cancel(); // cancel any previous
  speechSynthesis.speak(utter);
}

function showCaption(text){
  const c = document.getElementById('caption');
  if(!state.captions) return;
  c.textContent = text;
  c.classList.add('show');
  // hide after 6s
  clearTimeout(c._t);
  c._t = setTimeout(()=> c.classList.remove('show'), 6000);
}

function hideCaption(){
  document.getElementById('caption').classList.remove('show');
}

/* ========= UI helpers ========= */
function showScene(id){
  document.querySelectorAll('.scene').forEach(s=>s.classList.remove('active'));
  document.getElementById('scene-'+id).classList.add('active');
}

function updateHUD(){
  document.getElementById('score').textContent = 'Adesivos: ' + state.stickers;
  document.getElementById('playerLabel').textContent = 'Jogador: ' +
    (state.player ? state.player.name : '—');
  document.getElementById('matProg').textContent = 'Atividades: ' + state.mathDone + ' / 2';
  document.getElementById('letProg').textContent = 'Atividades: ' + state.lettersDone + ' / 2';
  document.getElementById('toggleCaptions').textContent = 'Legendas: ' +
    (state.captions ? 'On' : 'Off');
}

/* ========= Init character select ========= */
const charsEl = document.getElementById('chars');
players.forEach(p=>{
  const el = document.createElement('div');
  el.className = 'card';
  el.style.minWidth='140px';
  el.style.cursor='pointer';
  el.innerHTML = `<div style="font-size:48px">${p.emoji}</div><div style="font-weight:700">${p.name}</div><div class="small">Clique para escolher</div>`;
  el.onclick = ()=> {
    state.player = p;
    document.querySelectorAll('#chars .card').forEach(x=>x.style.outline='none');
    el.style.outline='4px solid rgba(76,175,80,0.16)';
    document.getElementById('enterBtn').disabled = false;
    updateHUD();
    speak('Olá! Eu sou a ' + p.name + '. Vamos aprender juntos?');
  };
  charsEl.appendChild(el);
});

/* ========= Menu interactions ========= */
document.getElementById('enterBtn').onclick = ()=> {
  if(!state.player) { alert('Escolha um personagem!'); return; }
  speak('Vamos para o menu! Escolha a sala de Matemática ou Letras.');
  updateHUD();
};

document.querySelectorAll('.door').forEach(d=>{
  d.onclick = ()=> {
    const room = d.dataset.room;
    navigateToRoom(room);
  };
});

/* footer buttons */
document.getElementById('btnMat').onclick = ()=> navigateToRoom('matematica');
document.getElementById('btnLet').onclick = ()=> navigateToRoom('letras');

/* help */
document.getElementById('btnHelp').onclick = ()=> showScene('help');
document.getElementById('closeHelp').onclick = ()=> showScene('menu');

/* caption toggle */
document.getElementById('toggleCaptions').onclick = ()=> {
  state.captions = !state.captions;
  updateHUD();
  if(!state.captions) hideCaption();
};

/* save/load */
document.getElementById('saveBtn').onclick = ()=> {
  localStorage.setItem('mini_escola_save', JSON.stringify(state));
  alert('Progresso salvo localmente!');
};

(function loadSave(){
  try{
    const s = localStorage.getItem('mini_escola_save');
    if(s){ state = JSON.parse(s); updateHUD(); }
  }catch(e){}
})();

/* ========= Navigation to rooms ========= */
function navigateToRoom(room){
  if(room === 'matematica'){
    renderMath();
    showScene('matematica');
    speak('Bem-vindo à Sala de Matemática! Aqui vamos contar e somar, você consegue.');
  } else if(room === 'letras'){
    renderLetters();
    showScene('letras');
    speak('Bem-vindo à Sala de Letras! Vamos formar palavras e ouvir os sons das letras.');
  }
}

/* ========= MATEMÁTICA: Contagem (drag-target) ========= */
/* setup utils for drag & drop (pointer/mouse friendly) */
function makeDraggable(el){
  el.draggable = true;
  el.addEventListener('dragstart', (ev)=> {
    ev.dataTransfer.setData('text/plain', el.dataset.value || el.textContent);
    // store id
    ev.dataTransfer.setData('text/id', el.id || '');
    setTimeout(()=> el.style.opacity = '0.4', 20);
  });
  el.addEventListener('dragend', ()=> el.style.opacity = '1');
}

/* render math activities */
function renderMath(){
  // reset count activity
  const target = randomBetween(3,7);
  document.getElementById('targetNumber').textContent = target;
  const basketCount = document.getElementById('basketCount');
  basketCount.textContent = '0';
  const bubbles = document.getElementById('bubbles');
  bubbles.innerHTML = '';

  // create 8 draggable bubbles (some extra)
  for(let i=0;i<8;i++){
    const b = document.createElement('div');
    b.className = 'draggable';
    b.id = 'bubble'+i;
    b.dataset.value = '1';
    b.textContent = '●';
    makeDraggable(b);
    bubbles.appendChild(b);
  }

  // dragover / drop on basket
  const basket = document.getElementById('basket');
  basket.ondragover = (e)=> e.preventDefault();
  basket.ondrop = (e)=> {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/id');
    let el = id ? document.getElementById(id) : null;
    if(!el){
      // fallback read value
      const val = parseInt(e.dataTransfer.getData('text/plain')) || 1;
      // ignore fallback for this simple prototype
      return;
    }
    // move element into basket (append)
    el.style.cursor = 'default';
    el.draggable = false;
    basket.appendChild(el);
    // update count
    const cnt = basket.querySelectorAll('.draggable').length;
    basketCount.textContent = cnt;
    speak('Contou ' + cnt);
    // check target
    if(cnt == target){
      // complete
      completeMathActivity('count');
    } else if(cnt > target){
      // too many
      speak('Ops! Colocou demais. Reinicie se quiser tentar novamente.');
      showCaption('Ops! Colocou demais. Clique em Reiniciar.');
    }
  };

  document.getElementById('resetBubbles').onclick = ()=> {
    // move all bubbles back to pool
    const pool = document.getElementById('bubbles');
    const all = document.querySelectorAll('#basket .draggable');
    all.forEach(a=> pool.appendChild(a));
    document.getElementById('basketCount').textContent = '0';
    speak('Comece de novo. Arraste as bolinhas para o cesto.');
  };

  // render addition activity
  renderAddition();
}

/* Addition: show visual objects and clickable options */
function renderAddition(){
  const left = randomBetween(1,4);
  const right = randomBetween(1,4);
  document.getElementById('leftAdd').textContent = left;
  document.getElementById('rightAdd').textContent = right;
  const visual = document.getElementById('addVisual');
  visual.innerHTML = '';

  // show left group and right group visually
  const g = document.createElement('div');
  g.style.display='flex';
  g.style.gap='8px';

  const leftGroup = document.createElement('div');
  leftGroup.className='row';
  for(let i=0;i<left;i++){
    const d=document.createElement('div');
    d.className='draggable';
    d.textContent='🍎';
    d.style.cursor='default';
    leftGroup.appendChild(d);
  }

  const plus = document.createElement('div');
  plus.style.alignSelf='center';
  plus.style.fontSize='20px';
  plus.textContent=' + ';

  const rightGroup = document.createElement('div');
  rightGroup.className='row';
  for(let i=0;i<right;i++){
    const d=document.createElement('div');
    d.className='draggable';
    d.textContent='🍐';
    d.style.cursor='default';
    rightGroup.appendChild(d);
  }

  g.appendChild(leftGroup);
  g.appendChild(plus);
  g.appendChild(rightGroup);
  visual.appendChild(g);

  // options (3 choices)
  const correct = left + right;
  const opts = shuffleArray([correct, correct+1, Math.max(0,correct-1)]);
  const optContainer = document.getElementById('addOptions');
  optContainer.innerHTML = '';

  opts.forEach(o=>{
    const b = document.createElement('button');
    b.className='btn secondary';
    b.textContent = o;
    b.onclick = ()=> {
      if(o === correct){
        speak('Isso mesmo! ' + correct + ' é a resposta.');
        setTimeout(()=> completeMathActivity('add'), 300);
      } else {
        speak('Quase! Tente novamente.');
        showCaption('Resposta incorreta — tente outra opção.');
      }
    };
    optContainer.appendChild(b);
  });
}

/* mark math activity completed */
function completeMathActivity(part){
  // ensure we only increment once per part (simple tracking)
  if(part === 'count') {
    if(!document.getElementById('mathCount').dataset.done){
      document.getElementById('mathCount').dataset.done='1';
      state.stickers++;
      state.mathDone++;
      updateHUD();
      speak('Parabéns! Você completou a atividade de contagem. Ganhou um adesivo.');
      showCaption('Atividade concluída! +1 adesivo');
    }
  } else if(part === 'add'){
    if(!document.getElementById('mathAdd').dataset.done){
      document.getElementById('mathAdd').dataset.done='1';
      state.stickers++;
      state.mathDone++;
      updateHUD();
      speak('Muito bem! Você fez a soma. Aqui está um adesivo.');
      showCaption('Atividade concluída! +1 adesivo');
    }
  }
}

/* ========= LETRAS: formar palavra & letra som ========= */
const wordList = [
  {word:'GATO', letters:['G','A','T','O'], img:'🐱'},
  {word:'PATO', letters:['P','A','T','O'], img:'🦆'},
  {word:'BOLA', letters:['B','O','L','A'], img:'⚽️'},
  {word:'CASA', letters:['C','A','S','A'], img:'🏠'}
];

function renderLetters(){
  // Word Maker: choose a random word
  const item = wordList[randomBetween(0, wordList.length-1)];
  renderWordMaker(item);
  renderLetterSound();
}

function renderWordMaker(item){
  const imgBox = document.getElementById('imgBox');
  const dropSlots = document.getElementById('dropSlots');
  const pool = document.getElementById('lettersPool');
  pool.innerHTML = '';
  dropSlots.innerHTML = '';
  imgBox.textContent = item.img;

  // create drop slots equal to letters length
  item.letters.forEach((l,i)=>{
    const slot = document.createElement('div');
    slot.className = 'dropzone';
    slot.style.minWidth = '44px';
    slot.style.display = 'inline-flex';
    slot.style.alignItems='center';
    slot.style.justifyContent='center';
    slot.dataset.index = i;
    slot.dataset.letter = l;
    slot.ondragover = (e)=> e.preventDefault();
    slot.ondrop = (e)=> {
      e.preventDefault();
      const id = e.dataTransfer.getData('text/id');
      const el = id ? document.getElementById(id) : null;
      if(!el) return;
      // move letter into slot
      slot.innerHTML = '';
      slot.appendChild(el);
      el.style.cursor='default';
      el.draggable = false;
      checkWordSlots(dropSlots, item.word);
    };
    dropSlots.appendChild(slot);
  });

  // pool: shuffle letters
  const shuffled = shuffleArray(item.letters.slice());
  shuffled.forEach((l,i)=>{
    const d = document.createElement('div');
    d.className = 'draggable';
    d.id = 'letterPool'+i;
    d.dataset.letter = l;
    d.textContent = l;
    makeDraggable(d);
    pool.appendChild(d);
  });

  // simple click fallback: click a letter then click a slot to place (for touch)
  let selectedLetter = null;
  pool.querySelectorAll('.draggable').forEach(d=>{
    d.onclick = ()=> {
      selectedLetter = d;
      showCaption('Letra selecionada: ' + d.textContent + '. Clique em uma posição vazia.');
    };
  });

  dropSlots.querySelectorAll('.dropzone').forEach(slot=>{
    slot.onclick = ()=> {
      if(selectedLetter && slot.children.length===0){
        slot.appendChild(selectedLetter);
        selectedLetter.draggable = false;
        selectedLetter.style.cursor='default';
        selectedLetter = null;
        checkWordSlots(dropSlots, item.word);
      }
    };
  });

  // speak instruction
  speak('Forme a palavra que corresponde à imagem. Arraste as letras para os espaços.');
}

function checkWordSlots(slotsContainer, correctWord){
  const slots = Array.from(slotsContainer.children);
  let assembled = '';
  for(const s of slots){
    if(s.children.length === 0) return; // not complete
    assembled += s.children[0].textContent;
  }
  if(assembled.toUpperCase() === correctWord.toUpperCase()){
    // success
    if(!slotsContainer.dataset.done){
      slotsContainer.dataset.done='1';
      state.stickers++;
      state.lettersDone++;
      updateHUD();
      speak('Exatamente! Você formou a palavra ' + correctWord + '. Ganhou um adesivo.');
      showCaption('Palavra correta! +1 adesivo');
    }
  } else {
    speak('Quase! Tente novamente.');
    showCaption('Errado — tente outra combinação.');
  }
}

/* Letter sound activity */
function renderLetterSound(){
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letter = letters[randomBetween(0, letters.length-1)];
  document.getElementById('soundLetter').textContent = letter;

  // create 3 images, one starting with that letter
  const options = document.getElementById('soundOptions');
  options.innerHTML = '';
  const poolImages = [
    {img:'🍎', name:'Maçã', startsWith:'M'},
    {img:'🐶', name:'Cachorro', startsWith:'C'},
    {img:'⚽️', name:'Bola', startsWith:'B'},
    {img:'🏠', name:'Casa', startsWith:'C'},
    {img:'🐦', name:'Pássaro', startsWith:'P'},
    {img:'🐱', name:'Gato', startsWith:'G'},
    {img:'🦆', name:'Pato', startsWith:'P'},
    {img:'🚗', name:'Carro', startsWith:'C'},
    {img:'🌼', name:'Flor', startsWith:'F'}
  ];

  // pick a correct option that matches the letter if possible, else pick random
  const match = poolImages.find(p=> p.startsWith === letter);
  // build choices: ensure at least one correct or force letter from word list
  const correctOption = match || poolImages[randomBetween(0,poolImages.length-1)];
  // pick two distractors
  const others = shuffleArray(poolImages.filter(p=> p !== correctOption)).slice(0,2);
  const choices = shuffleArray([correctOption, ...others]);

  choices.forEach(c => {
    const b = document.createElement('button');
    b.className = 'card';
    b.style.minWidth='120px';
    b.style.cursor='pointer';
    b.innerHTML = `<div style="font-size:36px">${c.img}</div><div style="font-weight:700">${c.name}</div>`;
    b.onclick = ()=> {
      // check if initial letter matches displayed letter
      const target = document.getElementById('soundLetter').textContent;
      if(c.name.charAt(0).toUpperCase() === target.toUpperCase()){
        if(!document.getElementById('letterSound').dataset.done){
          document.getElementById('letterSound').dataset.done='1';
          state.stickers++;
          state.lettersDone++;
          updateHUD();
          speak('Muito bem! ' + c.name + ' começa com ' + target);
          showCaption('Correto! +1 adesivo');
        }
      } else {
        speak('Tente outra imagem.');
        showCaption('Não é essa — tente outra.');
      }
    };
    options.appendChild(b);
  });

  // play letter pronunciation
  document.getElementById('playLetter').onclick = ()=> {
    const L = document.getElementById('soundLetter').textContent;
    speak('A letra ' + L);
  };
}

/* ========= Utilities ========= */
function randomBetween(min,max){
  return Math.floor(Math.random()*(max-min+1)) + min;
}

function shuffleArray(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

/* ========= Initialize default view & handlers ========= */
document.getElementById('backMenu').onclick = ()=> showScene('menu');
document.getElementById('backMenu2').onclick = ()=> showScene('menu');
document.getElementById('scene-menu').style.display='block';

// clicking the door on menu
document.querySelectorAll('.door').forEach(d=>{
  d.addEventListener('click', ()=> {
    const room = d.getAttribute('data-room');
    navigateToRoom(room);
  });
});

// on load, attempt to warm up voices (some browsers need a user gesture)
window.addEventListener('click', ()=> {
  if(window.speechSynthesis){
    speechSynthesis.getVoices();
  }
}, {once:true});

// initial HUD
updateHUD();
