const API = 'https://jsonplaceholder.typicode.com/posts';

const els = {
  list: document.getElementById('list'),
  status: document.getElementById('status'),
  q: document.getElementById('q'),
  userFilter: document.getElementById('userFilter'),
  order: document.getElementById('order'),
  refresh: document.getElementById('refresh'),
  theme: document.getElementById('theme'),
  prev: document.getElementById('prev'),
  next: document.getElementById('next'),
  pageInfo: document.getElementById('pageInfo'),
};

let all = [];        // dados originais
let view = [];       // dados filtrados/ordenados
let page = 1;        // página atual
const perPage = 25;  // itens por página

/* ------------- Utilidades ------------- */
const escapeHtml = (str) =>
  String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#039;');

const debounce = (fn, ms=300) => {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
};

const setStatus = (msg, isError=false) => {
  els.status.textContent = msg;
  els.status.classList.toggle('error', isError);
  els.status.style.display = msg ? 'block' : 'none';
};

/* ------------- Fetch & boot ------------- */
async function fetchPosts(){
  setStatus('Carregando posts…');
  renderSkeleton(12);

  try{
    const res = await fetch(API);
    if(!res.ok) throw new Error('HTTP '+res.status);
    all = await res.json();

    fillUsers(all);
    applyPipeline();      // filtra/ordena e renderiza
    setStatus('');
  }catch(err){
    setStatus('Falha ao carregar. Tente novamente.', true);
    els.list.innerHTML = '';
  }
}

function fillUsers(data){
  const ids = [...new Set(data.map(p => p.userId))].sort((a,b)=>a-b);
  els.userFilter.innerHTML = `<option value="">Todos os usuários</option>` +
    ids.map(id => `<option value="${id}">Usuário #${id}</option>`).join('');
}

/* ------------- Filtro / Ordenação / Paginação ------------- */
function applyPipeline(){
  const term = els.q.value.trim().toLowerCase();
  const userId = els.userFilter.value;
  const order = els.order.value;

  // filtro
  view = all.filter(p => {
    const okUser = userId === '' || String(p.userId) === userId;
    const okTerm =
      term === '' ||
      p.title.toLowerCase().includes(term) ||
      p.body.toLowerCase().includes(term);
    return okUser && okTerm;
  });

  // ordenação
  const [field, dir] = order.split('-');
  view.sort((a,b)=>{
    let va = field === 'title' ? a.title.toLowerCase() : a.id;
    let vb = field === 'title' ? b.title.toLowerCase() : b.id;
    if(va < vb) return dir === 'asc' ? -1 : 1;
    if(va > vb) return dir === 'asc' ? 1 : -1;
    return 0;
  });

  // paginação
  page = 1;
  renderPage();
}

function renderPage(){
  const total = view.length;
  const pages = Math.max(1, Math.ceil(total / perPage));
  page = Math.min(page, pages);

  const start = (page - 1) * perPage;
  const slice = view.slice(start, start + perPage);

  els.pageInfo.textContent = `Página ${page}/${pages}`;
  els.prev.disabled = page <= 1;
  els.next.disabled = page >= pages;

  renderCards(slice);
}

function renderCards(items){
  els.list.innerHTML = items.map(p => `
    <li class="card">
      <span class="user">Usuário #${p.userId} — ID ${p.id}</span>
      <h2 class="title">${escapeHtml(p.title)}</h2>
      <p class="body">${escapeHtml(p.body)}</p>
    </li>
  `).join('');
}

/* ------------- Skeletons ------------- */
function renderSkeleton(n=8){
  els.list.innerHTML = Array.from({length:n}).map(()=> `
    <li class="card">
      <div class="skeleton skel-user"></div>
      <div class="skeleton skel-title" style="margin-top:8px"></div>
      <div class="skeleton skel-body"></div>
      <div class="skeleton skel-body" style="width:90%"></div>
      <div class="skeleton skel-body" style="width:75%"></div>
    </li>
  `).join('');
}

/* ------------- Eventos ------------- */
els.q.addEventListener('input', debounce(applyPipeline, 300));
els.userFilter.addEventListener('change', applyPipeline);
els.order.addEventListener('change', applyPipeline);
els.refresh.addEventListener('click', fetchPosts);
els.prev.addEventListener('click', () => { page--; renderPage(); });
els.next.addEventListener('click', () => { page++; renderPage(); });

/* Tema */
(function initTheme(){
  const saved = localStorage.getItem('theme') || 'light';
  if(saved === 'dark') document.documentElement.classList.add('dark');
  els.theme.textContent = saved === 'dark' ? '☀️' : '🌙';
})();
els.theme.addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.classList.toggle('dark');
  localStorage.setItem('theme', dark ? 'dark' : 'light');
  els.theme.textContent = dark ? '☀️' : '🌙';
});

/* Go! */
fetchPosts();
