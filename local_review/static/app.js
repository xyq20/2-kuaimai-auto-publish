'use strict';

const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  history: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/><path d="M12 7v5l3 2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-1 .5-1 1.2-1 2.2M12 17h.01"/>',
  spark: '<path d="m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6L12 3ZM20 2v4M18 4h4"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  sheet: '<path d="M14 3H5v18h14V8l-5-5Z"/><path d="M14 3v5h5M8 12h8M8 16h8M12 12v7"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.4"/><path d="m3 17 5-5 4 4 4-6 5 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  edit: '<path d="m15 4 5 5M4 20l4-1 13-13a2 2 0 0 0-5-5L3 14l1 6Z"/>',
  save: '<path d="M4 3h13l4 4v14H3V3h1ZM7 3v6h9V3M7 21v-8h10v8"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 14v7h16v-7"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  route: '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="M8 5h7a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h7"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  play: '<path d="m7 4 14 8-14 8V4Z"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  up: '<path d="m6 14 6-6 6 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  search: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  box: '<path d="m12 3 9 5v9l-9 5-9-5V8l9-5Zm0 10 9-5M3 8l9 5v9M7 6l10 5"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3V7Z"/>',
  shirt: '<path d="m8 3-6 4 3 6 3-1v9h8v-9l3 1 3-6-6-4c0 4-8 4-8 0Z"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.box}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
const $ = id => document.getElementById(id);
const platforms = [
  {id:'douyin', name:'抖音', mark:'<span>♪</span>'},
  {id:'taobao', name:'淘宝', mark:'淘'},
  {id:'tmall', name:'天猫', mark:'天'},
  {id:'pdd', name:'拼多多', mark:'拼'},
  {id:'wxsph', name:'微信小店', mark:'微'},
  {id:'xhs', name:'小红书', mark:'小红书'},
  {id:'youzan', name:'有赞', mark:'赞'},
  {id:'jd', name:'京东', mark:'JD'},
  {id:'dewu', name:'得物', mark:'得', independent:true},
  {id:'bilibili', name:'bilibili', mark:'哔', independent:true},
];
const platform = id => platforms.find(p => p.id === id);
const logo = p => `<span class="platform-logo ${p.id}" aria-hidden="true">${p.mark}</span>`;
const modes = [
  {id:'preview', name:'仅填写', description:'检查字段，不保存', icon:'edit', note:'填写与校验后结束，保留检查结果。'},
  {id:'save', name:'只保存', description:'保存资料，不提交店铺', icon:'save', note:'资料保存后结束，不提交到店铺。'},
  {id:'publish', name:'保存并铺货', description:'保存后提交指定店铺', icon:'upload', note:'会保存资料并提交到已配置的店铺。'},
];
const state = {selected:['douyin','jd','xhs'], product:null, products:[], productFilter:'unprocessed', mode:'save', learning:true,
  operation:'platforms', history:[], historySearchResults:null, historySearchTotal:0, active:null, opened:null, draft:null, admin:false, learningAvailable:false, reviewCount:0};
const labels = {pending:'等待执行', running:'运行中', waiting_review:'等待审核', stopping:'正在停止',
  stopped:'已停止', interrupted:'运行中断', failed:'失败', completed:'已完成', success:'已完成', skipped:'已跳过'};
const errors = {
  dewu_products_unavailable:'得物上款目录暂不可用，请连接美工共享盘后刷新。',
  invalid_product_source:'商品目录来源不正确，请重新选择平台和商品。',
  review_submission_confirmation_required:'请确认本次要向得物提交审核。',
  products_unavailable:'产品资料库暂不可用，请连接共享文件盘并确认 products 目录，再刷新列表。',
  product_not_found:'商品已移动或删除，请刷新后重新选择。', product_unreadable:'无法读取这个商品的 Excel，请检查文件。',
  product_excel_missing:'请在当前商品文件夹中放入产品信息.xlsx，再刷新列表。',
  product_excel_ambiguous:'这个商品匹配到多个 Excel，请将确认的产品信息.xlsx 放入当前商品文件夹。',
  job_already_running:'已有任务正在运行，请先查看当前任务。', external_job_running:'命令行有任务正在运行，结束后再从网页启动。',
  publish_confirmation_required:'请确认本次要保存并铺货。', review_not_configured:'审核服务尚未配置，请通过 run-review-center.command 启动。',
  admin_required:'当前账号可审核和查看记录；启动或停止任务需要管理员账号。', unauthorized:'登录已过期，请重新登录。',
  invalid_platforms:'请至少选择一个平台，且不要重复选择。', base_requires_save:'基础资料和新建商品使用“只保存”模式。',
  launch_failed:'任务进程启动失败，请检查本机运行环境。', process_check_failed:'无法确认本机任务状态，请稍后重试。',
  folder_open_unavailable:'审核服务所在电脑不支持打开文件夹。', folder_open_failed:'文件夹未能打开，请检查共享盘是否已连接。',
};
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dewuModes = {
  save:{id:'save', name:'保存草稿', description:'填写并保存得物草稿', icon:'save', note:'保存草稿后结束，不提交审核。'},
  publish:{id:'publish', name:'提交审核', description:'校验通过后提交得物审核', icon:'upload', note:'会真实提交得物审核；平台校验错误会阻止提交。'},
};
const bilibiliModes = {
  preview:{id:'preview', name:'仅填写', description:'填写并校验 B 站表单', icon:'edit', note:'只填写并校验，保留页面供检查。'},
  save:{id:'save', name:'保存草稿', description:'保存 B 站商品草稿', icon:'save', note:'校验后保存 B 站草稿。'},
  publish:{id:'publish', name:'发布商品', description:'校验后发布至 B 站店铺', icon:'upload', note:'将真实发布到当前登录的 B 站店铺。'},
};
const independent = operation => ['dewu','bilibili'].includes(operation);
const modeFor = (operation, id) => operation === 'dewu' ? dewuModes[id] : operation === 'bilibili' ? bilibiliModes[id] : modes.find(m => m.id === id);
const mode = () => modeFor(state.operation, state.mode);
const platformName = id => platform(id)?.name || (id === 'base' ? '基础资料' : id);
const operationName = id => ({platforms:'平台资料',base:'基础资料',create:'新建商品',dewu:'得物独立上款',bilibili:'B 站独立上款'}[id] || id);
const productSource = () => independent(state.operation) ? state.operation : 'default';
const productApi = (suffix='', source=productSource()) => '/api/launcher/products'+suffix+(source !== 'default' ? '?source='+encodeURIComponent(source) : '');
const emptyCatalogMessage = () => independent(state.operation) ? `${platformName(state.operation)}上款目录没有找到带产品信息.xlsx 的商品，补齐资料后刷新列表。` : '产品资料库没有找到带产品信息.xlsx 的商品，补齐资料后刷新列表。';
const isActive = job => job && ['running','waiting_review','stopping'].includes(job.status);
const uuid = () => crypto.randomUUID().replaceAll('-','');
let toastTimer, pollTimer, productRetryTimer, historySearchTimer, productRequest = 0, catalogRequest = 0, historyRequest = 0, actionBusy = false, productLoading = false;

async function api(path, data) {
  const response = await fetch(path, {method:data === undefined ? 'GET' : 'POST', credentials:'same-origin',
    headers:{'content-type':'application/json'}, body:data === undefined ? undefined : JSON.stringify(data)});
  let body;
  try { body = await response.json(); }
  catch (_) { throw Error('服务暂时无法响应，请稍后重试。'); }
  if (!response.ok) {
    if (response.status === 401) { window.top.location.assign('/'); }
    throw Error(errors[body.error] || `操作未完成（${body.error || response.status}），请检查后重试。`);
  }
  return body;
}
function toast(message) {
  clearTimeout(toastTimer); $('toast').textContent = message; $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4000);
}
function notice(message) { $('notice').textContent = message; $('notice').hidden = !message; }
function remember() {
  try {
    const snapshot = {selected:state.selected, operation:state.operation, mode:state.mode, productId:state.product?.id};
    // `learning:false` was written by older builds even when the review
    // service was unavailable.  Keep an explicit preference under a new key
    // so that stale automatic state cannot disable review after a restart.
    if (state.learningAvailable) snapshot.learning_preference = state.learning;
    localStorage.setItem('kuaimai.workbench', JSON.stringify(snapshot));
  } catch (_) { /* Browsing still works without storage. */ }
}
function renderProduct() {
  const p = state.product;
  $('product-image').replaceChildren();
  if (p?.image) { const img = document.createElement('img'); img.src = p.image; img.alt = p.title; $('product-image').append(img); }
  else $('product-image').innerHTML = `<div class="demo-art">${icon('shirt')}</div>`;
  $('product-code').textContent = p?.style_code || (p?.runnable === false ? '待补充 Excel' : '待选择');
  $('product-title').textContent = p?.title || '请选择本次处理的商品';
  $('product-category').textContent = p?.category || '';
  $('plan-product').textContent = p?.style_code || '待选择';
  $('open-product-folder').hidden = !state.admin;
  $('open-product-folder').disabled = !p || !state.admin;
  renderPlan();
}
function renderPlatformSelection() {
  document.querySelectorAll('[data-platform]').forEach(button => button.setAttribute('aria-pressed', String(state.selected.includes(button.dataset.platform))));
  $('selected-count').textContent = `已选 ${state.selected.length} 个`;
  renderPlan();
}
function renderPlan() {
  const normal = state.operation === 'platforms';
  const dewu = state.operation === 'dewu';
  const autoBase = normal && state.mode !== 'preview' && state.product && state.product.base_saved === false;
  const bili = state.operation === 'bilibili';
  const ids = independent(state.operation) ? [state.operation] : normal ? (autoBase ? ['base', ...state.selected] : state.selected) : ['base'];
  $('platform-section').hidden = !normal && !independent(state.operation);
  $('operation-banner').hidden = normal;
  $('operation-label').textContent = bili ? `B 站独立上款 · ${mode().name}` : dewu ? `得物独立上款 · ${mode().name}` : `${operationName(state.operation)} · 保存快麦商品，不铺货`;
  $('product-source-note').hidden = false;
  $('product-source-note').textContent = independent(state.operation) ? `当前商品来自${platformName(state.operation)}上款专用目录` : '资料表与图片均来自原商品目录。';
  $('platform-description').textContent = bili ? '直接在 B 站商家后台上款，使用当前商品的 Excel 和素材。' : dewu ? '得物独立运行，使用专用商品目录。选择其他平台可切回多平台流程。' : '点选一个或多个平台，运行顺序可在右侧调整。';
  $('platform-footnote-copy').textContent = bili ? '默认保存草稿，可选择仅填写或发布商品。' : dewu ? '保存后可在运行记录中查看得物草稿。' : '只处理选中的平台，沿用各平台已配置的店铺。';
  $('start-caption').textContent = bili ? mode().note : dewu ? (state.mode === 'publish' ? '校验通过后提交得物审核' : '保存草稿后结束，不提交审核') : '默认只保存，可按需选择其他模式';
  $('page-footnote-copy').textContent = bili ? 'B 站独立上款 · 与其他平台共用学习库和审核流程' : dewu ? '默认保存草稿；选择提交审核并确认后，将提交到得物后台'  : '与命令行共用执行程序和学习库 · 审核后自动继续当前任务';
  $('mode-grid').classList.toggle('dewu-mode', dewu);
  $('plan-count').textContent = normal ? `${ids.length} 个平台` : operationName(state.operation);
  $('plan-list').innerHTML = ids.map((id,index) => {
    const p = platform(id);
    const name = normal || independent(state.operation) ? platformName(id) : operationName(state.operation);
    const reorder = normal && id !== 'base' ? `<div class="reorder"><button data-move="${id}" data-direction="-1" aria-label="上移${name}" ${index === 0 || ids[index - 1] === 'base' ? 'disabled' : ''}>${icon('up')}</button><button data-move="${id}" data-direction="1" aria-label="下移${name}" ${index === ids.length-1 ? 'disabled' : ''}>${icon('down')}</button></div>` : '';
    return `<li><span class="queue-number">${index+1}</span><span class="queue-logo">${p ? logo(p) : icon('box')}</span><span class="queue-name">${name}</span>${reorder}</li>`;
  }).join('');
  $('empty-plan').hidden = ids.length > 0;
  $('preview-run').disabled = !state.admin || !state.product || productLoading || state.product.runnable === false || !ids.length || !!state.active;
  $('preview-run').innerHTML = icon('play') + (state.active ? '已有任务运行中' : '开始运行') + icon('arrow');
  $('plan-mode').textContent = mode().name;
  $('plan-learning').innerHTML = state.learning && (normal || independent(state.operation)) ? '<i></i>已开启' : '已关闭';
  $('mode-note').classList.toggle('publish', state.mode === 'publish');
  const baseNote = autoBase ? '新商品会先保存基础资料，再继续所选平台。' : '';
  $('mode-note').innerHTML = icon(state.mode === 'publish' ? 'info' : 'shield') + `<p>${baseNote || mode().note}</p>`;
  $('learning-toggle').disabled = !(normal || independent(state.operation)) || !state.learningAvailable;
  $('learning-toggle').checked = state.learning && (normal || independent(state.operation));
  $('learning-toggle').closest('.learning-row').hidden = false;
  document.querySelectorAll('[data-mode]').forEach(button => {
    const description = modeFor(state.operation, button.dataset.mode) || modes.find(m => m.id === button.dataset.mode);
    button.querySelector('.mode-top > span').textContent = description.name;
    button.querySelector('p').textContent = description.description;
    button.hidden = dewu && button.dataset.mode === 'preview';
    button.disabled = normal || bili ? false : dewu ? button.dataset.mode === 'preview' : button.dataset.mode !== 'save';
    button.setAttribute('aria-checked', String(button.dataset.mode === state.mode));
    button.tabIndex = button.dataset.mode === state.mode ? 0 : -1;
  });
}
function setOperation(operation) {
  const sourceChanged = (independent(operation) ? operation : 'default') !== productSource();
  const operationChanged = operation !== state.operation;
  state.operation = operation;
  if (operationChanged || operation !== 'platforms' || sourceChanged) state.mode = 'save';
  if (!independent(operation)) state.selected = state.selected.filter(id => !platform(id)?.independent);
  if (sourceChanged) {
    ++productRequest; ++catalogRequest; productLoading = false;
    clearTimeout(productRetryTimer); productRetryTimer = null;
    state.product = null; state.products = []; state.draft = null;
    renderProducts(); renderProduct();
    loadProducts();
  }
  renderPlatformSelection(); remember();
}
function setMode(id) { state.mode = id; renderPlan(); remember(); }
function showView(view, reviewRun='', reviewId='') {
  document.body.classList.toggle('review-active', view === 'review');
  ['home','history','review'].forEach(name => {
    $(name+'-view').hidden = name !== view;
    $('nav-'+name).classList.toggle('active', name === view);
  });
  document.querySelector('.breadcrumb strong').textContent = {home:'商品运行',history:'运行记录',review:'商品属性审核'}[view];
  if (view === 'review') {
    const src = '/review?embedded=1' + (reviewRun ? '&run_id='+encodeURIComponent(reviewRun) : '') + (reviewId ? '&review_id='+encodeURIComponent(reviewId) : '');
    if ($('review-frame').getAttribute('src') !== src) $('review-frame').src = src;
    else $('review-frame').contentWindow.postMessage({type:'refresh-review'}, location.origin);
  }
  if (location.hash !== '#'+view) history.replaceState(null,'','#'+view);
}
function openDialog(id) { if (!$(id).open) $(id).showModal(); }
document.querySelectorAll('[data-close]').forEach(button => button.onclick = () => $(button.dataset.close).close());
$('nav-home').onclick = () => showView('home');
$('nav-history').onclick = () => { renderHistory(); showView('history'); };
$('nav-review').onclick = () => showView('review');
$('nav-help').onclick = () => openDialog('help-dialog');
$('more-button').onclick = () => openDialog('more-dialog');
$('refresh-review').onclick = () => { $('review-frame').contentWindow.postMessage({type:'refresh-review'}, location.origin); };
$('review-frame').addEventListener('load', () => { if (!$('review-view').hidden) $('review-frame').contentWindow?.postMessage({type:'refresh-review'}, location.origin); });
$('copy-diagnostics').onclick = async () => {
  const button = $('copy-diagnostics'); button.disabled = true;
  try {
    const health = await api('/api/health');
    const lines = ['快麦工作台诊断信息', `时间: ${new Date().toISOString()}`, `页面: ${location.href}`,
      `服务: ${health.ok ? '正常' : '异常'}`, `共享盘: ${health.share_available ? '可用' : '不可用'}`,
      `商品目录: ${health.products_root_exists ? '可读' : '不可用'}`, `目录路径: ${health.products_root}`,
      `当前商品: ${state.product?.style_code || '未选择'}`, `活动任务: ${state.active?.id || '无'}`,
      `浏览器: ${navigator.userAgent}`];
    const text = lines.join('\n');
    try { await navigator.clipboard.writeText(text); }
    catch (_) { const area = document.createElement('textarea'); area.value = text; area.style.position='fixed'; area.style.opacity='0'; document.body.append(area); area.select(); document.execCommand('copy'); area.remove(); }
    toast('诊断信息已复制，可直接粘贴发送');
  } catch (e) { toast(`诊断信息获取失败：${e.message}`); }
  finally { button.disabled = false; }
};
$('logout').onclick = async () => { try { await api('/api/logout', {}); location.assign('/'); } catch (e) { toast(e.message); } };
$('platform-grid').innerHTML = platforms.map(p => `<button class="platform-card${p.independent ? ' independent-platform' : ''}" data-platform="${p.id}" aria-label="${p.name}" aria-pressed="false">${logo(p)}<span class="platform-name">${p.name}${p.independent ? '<small>独立上款</small>' : ''}</span><span class="select-check">${icon('check')}</span></button>`).join('');
$('platform-grid').onclick = event => {
  const button = event.target.closest('[data-platform]'); if (!button) return;
  const id = button.dataset.platform;
  if (platform(id)?.independent) { state.selected = [id]; setOperation(id); return; }
  if (independent(state.operation)) { state.selected = [id]; setOperation('platforms'); return; }
  state.selected = state.selected.includes(id) ? state.selected.filter(item => item !== id) : [...state.selected,id];
  renderPlatformSelection(); remember();
};
$('select-all').onclick = () => { state.selected = [...state.selected.filter(id => !platform(id)?.independent), ...platforms.filter(p => !p.independent).map(p => p.id).filter(id => !state.selected.includes(id))]; setOperation('platforms'); };
$('clear-all').onclick = () => { state.selected = []; setOperation('platforms'); };
$('plan-list').onclick = event => {
  const button = event.target.closest('[data-move]'); if (!button || button.disabled) return;
  const index = state.selected.indexOf(button.dataset.move), target = index + Number(button.dataset.direction);
  if (index < 0 || target < 0 || target >= state.selected.length) return;
  [state.selected[index],state.selected[target]] = [state.selected[target],state.selected[index]];
  renderPlan(); remember();
};
$('mode-grid').innerHTML = modes.map(m => `<button class="mode-card" role="radio" data-mode="${m.id}" aria-checked="false"><div class="mode-top">${icon(m.icon)}<span>${m.name}</span><span class="radio-mark"></span></div><p>${m.description}</p></button>`).join('');
$('mode-grid').onclick = event => { const button = event.target.closest('[data-mode]'); if (button && !button.disabled) setMode(button.dataset.mode); };
$('mode-grid').onkeydown = event => {
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key) || !['platforms','dewu','bilibili'].includes(state.operation)) return;
  event.preventDefault(); const options = state.operation === 'dewu' ? Object.values(dewuModes) : state.operation === 'bilibili' ? Object.values(bilibiliModes) : modes;
  const index = options.findIndex(m => m.id === state.mode);
  setMode(options[(index+(['ArrowLeft','ArrowUp'].includes(event.key) ? options.length - 1 : 1))%options.length].id);
  document.querySelector(`[data-mode="${state.mode}"]`).focus();
};
$('learning-toggle').onchange = event => { state.learning = event.target.checked; renderPlan(); remember(); };
document.querySelectorAll('[data-operation]').forEach(button => button.onclick = () => {
  $('more-dialog').close(); setOperation(button.dataset.operation);
});
$('back-platforms').onclick = () => setOperation('platforms');

async function chooseProduct(id) {
  const request = ++productRequest;
  const source = productSource();
  productLoading = true;
  // Keep the selected card visible while the workbook details are loading.
  // Clearing it first made a normal SMB read look like the page had frozen.
  const summary = state.products.find(item => item.id === id);
  if (summary) {
    const identity = productIdentity(summary);
    state.product = {...summary, folder: summary.folder || summary.title,
      title: summary.title || identity.name, style_code: summary.style_code || identity.code,
      category: summary.category || ''};
    renderProduct();
  }
  try {
    const p = await api(productApi('/'+id, source));
    if (request !== productRequest || source !== productSource()) return;
    productLoading = false;
    state.product = p; renderProduct(); remember(); $('product-dialog').close();
    notice(p.runnable === false ? (p.excel_status === 'ambiguous' ? errors.product_excel_ambiguous : errors.product_excel_missing) : '');
  } catch (e) { if (request === productRequest) { productLoading = false; renderPlan(); notice(e.message); } }
}
function productIdentity(p) {
  const folder = p.folder || p.title || '';
  const parts = folder.split(/[+＋]/).map(part => part.trim()).filter(Boolean);
  const code = p.style_code || (parts.length > 1 ? parts.pop() : (folder.match(/NGBL-[A-Z0-9-]+/i)?.[0] || ''));
  const name = parts.length && parts.join(' · ') !== code ? parts.join(' · ') : folder;
  return {name, code, folder};
}
function renderProducts() {
  const terms = $('product-search').value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const processedCount = state.products.filter(p => p.processed).length;
  $('unprocessed-count').textContent = state.products.length - processedCount;
  $('processed-count').textContent = processedCount;
  $('all-products-count').textContent = state.products.length;
  document.querySelectorAll('[data-product-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.productFilter === state.productFilter)));
  const group = state.products.filter(p => state.productFilter === 'all' || Boolean(p.processed) === (state.productFilter === 'processed'));
  const products = group.filter(p => {
    const identity = productIdentity(p);
    const text = `${identity.folder} ${identity.name} ${identity.code}`.toLocaleLowerCase();
    return terms.every(term => text.includes(term));
  });
  $('product-results').textContent = terms.length ? `找到 ${products.length} / ${group.length} 件商品` : `共 ${products.length} 件商品`;
  $('product-list').innerHTML = products.map(p => {
    const {name, code, folder} = productIdentity(p);
    const selected = p.id === state.product?.id;
    return `<button class="product-choice ${selected ? 'selected' : ''}" data-product="${escapeHTML(p.id)}" aria-pressed="${selected}">
      <span class="choice-image">${icon('shirt')}<img src="${escapeHTML(p.image || productApi('/'+encodeURIComponent(p.id)+'/image'))}" alt="" loading="lazy" decoding="async"></span>
      <span class="choice-info"><strong title="${escapeHTML(folder)}">${escapeHTML(name)}</strong><span class="choice-code">${escapeHTML(p.runnable === false ? (p.excel_status === 'ambiguous' ? '待确认 Excel' : '待补充 Excel') : code || 'Excel 资料已就绪')}</span>${p.processed ? `<span class="product-status-note" title="${escapeHTML((p.processed_platforms || []).join('、'))}">已保存 · ${escapeHTML((p.processed_platforms || []).join('、') || '商品资料')}</span>` : ''}</span>
      <span class="choice-state">${selected ? `<span>当前商品</span>${icon('check')}` : icon('chevron')}</span>
    </button>`;
  }).join('');
  $('product-list').querySelectorAll('img').forEach(img => { img.onerror = () => img.remove(); });
  $('product-empty').hidden = products.length > 0;
  $('product-empty').textContent = !state.products.length ? emptyCatalogMessage() : terms.length ? '没有匹配的商品，试试其他关键词或切换到“全部”。' : state.productFilter === 'unprocessed' ? '当前商品都有保存记录了，可到“已处理”查看或继续处理其他平台。' : '这个分组暂时没有商品。';
}
async function loadProducts(preferred, refreshOnly = false) {
  const request = ++catalogRequest;
  const source = productSource();
  clearTimeout(productRetryTimer); productRetryTimer = null;
  $('refresh-products').disabled = true;
  try {
    const data = await api(productApi('', source));
    if (request !== catalogRequest || source !== productSource()) return;
    state.products = data.products; renderProducts();
    notice(state.products.length ? (!state.admin ? errors.admin_required : '') : emptyCatalogMessage());
    const selected = state.products.find(p => p.id === (preferred || state.product?.id)) || state.products.find(p => p.runnable !== false && !p.processed) || state.products.find(p => p.runnable !== false) || state.products[0];
    if (!refreshOnly) {
      if (selected) await chooseProduct(selected.id); else { state.product = null; renderProduct(); }
    } else if (state.product) {
      const current = state.products.find(p => p.id === state.product.id);
      if (!current) { state.product = null; renderProduct(); }
      else { state.product = {...state.product, ...current}; renderProduct(); }
    }
  } catch (e) {
    if (request !== catalogRequest || source !== productSource()) return;
    state.product = null; renderProduct(); notice(e.message);
    if (e.message === errors.products_unavailable || e.message === errors.dewu_products_unavailable) {
      productRetryTimer = setTimeout(() => loadProducts(preferred, refreshOnly), 5000);
      notice(`${e.message} 正在自动重试…`);
    }
  }
  finally { if (request === catalogRequest) $('refresh-products').disabled = false; }
}
$('change-product').onclick = () => { $('product-search').value=''; renderProducts(); openDialog('product-dialog'); $('product-search').focus(); loadProducts(undefined, true); };
$('open-product-folder').onclick = async () => {
  const id = state.product?.id;
  if (!id) { toast('请先选择商品。'); return; }
  if (!state.admin) { toast(errors.admin_required); return; }
  $('open-product-folder').disabled = true;
  try { await api(productApi('/'+encodeURIComponent(id)+'/open-folder'), {}); toast('已在审核服务所在电脑打开商品文件夹'); }
  catch (e) { toast(e.message); }
  finally { $('open-product-folder').disabled = !state.product || !state.admin; }
};
$('product-search').oninput = renderProducts;
document.querySelectorAll('[data-product-filter]').forEach(button => button.onclick = () => { state.productFilter = button.dataset.productFilter; renderProducts(); });
$('refresh-products').onclick = () => loadProducts(undefined, true);
$('product-list').onclick = event => { const b = event.target.closest('[data-product]'); if (b) chooseProduct(b.dataset.product); };

function renderHistory() {
  $('history-count').textContent = state.history.length;
  const searching = !!$('history-search').value.trim();
  const jobs = searching ? state.historySearchResults : state.history;
  $('history-results').textContent = searching
    ? jobs === null ? '正在搜索运行记录…' : `找到 ${state.historySearchTotal} 条记录`
    : `最近 ${state.history.length} 条运行记录`;
  $('history-list').innerHTML = jobs?.length ? jobs.map(job => `<button class="history-row" data-job="${job.id}"><div><strong>${escapeHTML(job.style_code)} · ${escapeHTML(job.title)}</strong><p>${escapeHTML(job.platforms.map(platformName).join(' → '))} · ${modeFor(job.operation, job.mode)?.name || ''}<br>${escapeHTML(new Date(job.created_at).toLocaleString('zh-CN'))} · ${escapeHTML(job.created_by)}</p></div><span class="history-status ${job.status}">${labels[job.status] || job.status} ${icon('chevron')}</span></button>`).join('') : `<p class="empty-message">${searching ? jobs === null ? '正在搜索…' : '没有匹配的运行记录。' : '还没有网页运行记录。开始一次任务后会记录在这里。'}</p>`;
}
async function loadHistorySearch() {
  const query = $('history-search').value.trim();
  const request = ++historyRequest;
  if (!query) { state.historySearchResults = null; renderHistory(); return; }
  try {
    const data = await api('/api/launcher/jobs?search='+encodeURIComponent(query));
    if (request !== historyRequest || query !== $('history-search').value.trim()) return;
    state.historySearchResults = data.jobs;
    state.historySearchTotal = data.total_matches;
    renderHistory();
  } catch (e) {
    if (request === historyRequest) {
      state.historySearchResults = []; renderHistory(); $('history-results').textContent = e.message;
    }
  }
}
$('history-search').oninput = () => {
  clearTimeout(historySearchTimer); ++historyRequest;
  state.historySearchResults = null; renderHistory();
  historySearchTimer = setTimeout(loadHistorySearch, 180);
};
$('history-list').onclick = event => { const b = event.target.closest('[data-job]'); if (b) openJob(b.dataset.job); };
$('active-job').onclick = () => { if (state.active) openJob(state.active.id); };
function renderJob(job) {
  const dewu = job.operation === 'dewu';
  const bili = job.operation === 'bilibili';
  if (job.base_auto_added && job.product_id === state.product?.id &&
      job.stages?.some(stage => stage.platform === 'base' && stage.status === 'success')) {
    state.product.base_saved = true;
    renderPlan();
  }
  $('run-title').textContent = `${job.style_code} · ${labels[job.status] || job.status}`;
  $('run-subtitle').textContent = bili ? `B 站独立上款 · ${modeFor(job.operation, job.mode)?.name}。${isActive(job) ? '关闭此窗口不影响任务。' : ''}` : dewu ? (job.dewu_status === 'submitted_for_review' || job.dewu_status === 'already_submitted' ? '已提交得物审核。' : job.mode === 'publish' ? '得物独立上款，校验通过后提交审核。关闭此窗口不影响任务。' : '得物独立上款，只保存草稿，不提交审核。关闭此窗口不影响任务。') : isActive(job) ? '关闭此窗口不影响任务。需要人工确认时可进入商品属性审核。' : '以下为实际运行结果；已保存或已铺货的操作不会因关闭窗口而撤回。';
  $('run-summary').innerHTML = `<span>商品</span><strong>${escapeHTML(job.style_code)}</strong><span>执行模式</span><strong>${modeFor(job.operation, job.mode)?.name}</strong><span>任务编号</span><strong>${job.id.slice(0,8)}</strong>`;
  const draftLink = $('dewu-draft-link');
  let draftUrl = null;
  try {
    const parsed = new URL(job.draft_url);
    if (dewu && parsed.protocol === 'https:' && parsed.hostname === 'stark.dewu.com' &&
        (!parsed.port || parsed.port === '443') && !parsed.username && !parsed.password &&
        /^\/vueProduct\/newProductApply\/spuEdit\/operation\/\d+$/.test(parsed.pathname)) draftUrl = parsed.href;
  } catch (_) { /* No verified draft address yet. */ }
  if (bili && job.draft_url) {
    try { const parsed = new URL(job.draft_url);
      if (parsed.protocol === 'https:' && parsed.hostname === 'shop.bilibili.com' && !parsed.username && !parsed.password && (!parsed.port || parsed.port === '443') && parsed.pathname === '/' && /^#\/g\/goods\/publish\?draftId=\d+$/.test(parsed.hash)) draftUrl = parsed.href;
    } catch (_) {}
  }
  draftLink.textContent = bili ? '查看 B 站草稿' : '查看得物草稿';
  draftLink.hidden = !draftUrl;
  if (draftUrl) draftLink.href = draftUrl; else draftLink.removeAttribute('href');
  $('run-stages').innerHTML = job.stages.map(s => `<div class="run-stage ${s.status === 'success' ? 'done' : s.status}">${platform(s.platform) ? logo(platform(s.platform)) : icon('box')}<span>${platformName(s.platform)}</span><span class="run-stage-status">${labels[s.status] || s.status}</span></div>`).join('');
  $('log-details').hidden = false;
  let judgment = $('model-judgment-details');
  if (!judgment) {
    judgment = document.createElement('details'); judgment.id = 'model-judgment-details';
    judgment.className = 'log-details'; judgment.open = true;
    $('run-stages').before(judgment);
    $('log-details').open = false;
  }
  const decisions = job.model_decisions || [];
  const events = job.model_events || [];
  const summary = job.model_summary || {};
  judgment.hidden = false;
  const failure = job.status === 'failed' ? (summary.stop_reason || job.error || '运行失败，请查看错误日志') : '';
  $('run-error').hidden = !failure;
  $('run-error').textContent = failure ? '运行失败：' + failure : '';
  $('run-summary').before($('run-error'));

  const judgmentStates = {adopted:'自动采用', review_required:'待人工审核', rejected:'校验拒绝', verified:'回读通过',
    mismatch:'回读不一致', pending:'暂无保存回读', source_validated:'原图数据校验通过',
    requesting:'正在请求', unavailable:'判断不可用'};
  const callCount = summary.api_call_count == null ? '未知' : `${summary.api_call_count} 次`;
  const metrics = [['接口调用',callCount],['自动采用',`${summary.adopted_count || 0} 项`],
    ['待处理审核',`${job.pending_reviews || 0} 项`],['异常',`${(summary.unavailable_count || 0)+(summary.rejected_count || 0)} 次`]];
  const visibleEvents = events.filter(row => row.status !== 'skipped' &&
    !decisions.some(decision => decision.key === row.key || decision.request_key === row.key));
  const cards = [...decisions, ...visibleEvents].filter(row => row.selected_labels?.length &&
    !(job.review_tasks || []).some(task => ['pending','claimed'].includes(task.status) &&
      task.platform_id === row.platform_id && task.field_id === row.field_id &&
      task.snapshot_version === row.snapshot_version));
  const activityHTML = visibleEvents.filter(row => ['requesting','unavailable','rejected'].includes(row.status))
    .map(row => `<p class="model-explanation"><strong>${escapeHTML(platformName(row.platform_id))} · ${escapeHTML(row.field_label)} · ${escapeHTML(judgmentStates[row.status])}</strong><br>${escapeHTML(row.reason || '')}</p>`).join('');
  const expandedTraces = new Set([...judgment.querySelectorAll('.model-trace[open]')].map(node => node.closest('article').dataset.judgmentKey));
  const judgmentScroll = judgment.querySelector('.model-judgment-list')?.scrollTop || 0;
  const cardHTML = cards.map(row => {
    const confidence = typeof row.confidence === 'number' ? ` · ${row.confidence.toLocaleString(undefined,{style:'percent',maximumFractionDigits:1})}` : '';
    const detail = [row.treatment_reason, row.model ? `模型：${row.model}` : '',
      row.adoption_policy ? `判断类型：${({equivalent:'同义映射',inferred:'事实推断',preference:'运营选择',unclassified:'依据不完整'})[row.adoption_policy.relation] || row.adoption_policy.relation}；门槛：${Math.round(row.adoption_policy.threshold*100)}%；策略：${row.adoption_policy.version}` : '',
      row.acceptable_labels?.length ? `同样适用的候选：${row.acceptable_labels.join('、')}` : '',
      row.rule_validation ? `学习规则：${row.rule_validation.id}；${row.rule_validation.passed ? "验证通过" : "仅供参考"}；独立款号 ${row.rule_validation.independent_products}；${row.rule_validation.reason}` : '',
      row.history_summary ? `历史检索：人工匹配 ${row.history_summary.human_records_matched || 0} 条，提供 ${row.history_summary.human_records_supplied || 0} 条；保存回读 ${row.history_summary.verified_readbacks_supplied || 0} 条` : '',
      row.snapshot_version ? `候选快照：${row.snapshot_version}` : '',
      row.learning_review_ids?.length ? `参考人工审核：${row.learning_review_ids.join('、')}` : '',
      row.source_image ? `OCR 来源：${row.source_image}` : ''].filter(Boolean);
    return `<article class="model-judgment-item ${escapeHTML(row.status || '')}"><div><strong>${escapeHTML(platformName(row.platform_id))} · ${escapeHTML(row.field_label)}</strong><span class="model-state ${escapeHTML(row.status || '')}">${escapeHTML(judgmentStates[row.status] || row.status)}${confidence}</span></div><p class="model-choice"><span>${escapeHTML(row.excel_value || '无原值')}</span><span aria-hidden="true">→</span><strong>${escapeHTML((row.selected_labels || []).join('、') || '无确定建议')}</strong></p><p>${escapeHTML(row.reason || '')}</p>${row.readback_status ? `<small>${escapeHTML(judgmentStates[row.readback_status] || row.readback_status)}${row.readback_values ? ` · 实际：${escapeHTML(row.readback_values.join('、') || '空')}` : ''}</small>` : ''}${detail.length ? `<details class="model-trace"><summary>查看依据与溯源</summary><p>${detail.map(escapeHTML).join('<br>')}</p></details>` : ''}</article>`;
  }).join('');
  const skipReasons = summary.skip_reasons || [];
  const skipped = events.filter(row => row.status === 'skipped');
  judgment.innerHTML = `<summary>大模型判断 · ${cards.length} 项选择结果</summary><div class="model-metrics">${metrics.map(([label,value]) => `<div class="model-metric"><span>${label}</span><strong>${escapeHTML(value)}</strong></div>`).join('')}</div>${summary.not_called_reason ? `<p class="model-explanation">${escapeHTML(summary.not_called_reason)}</p>` : ''}${summary.stop_reason ? `<p class="model-explanation">运行中断：${escapeHTML(summary.stop_reason)}</p>` : ''}${summary.unknown_call_count ? `<p class="model-explanation">${summary.unknown_call_count} 次判断服务请求未返回完整调用状态。</p>` : ''}${activityHTML}<p class="model-help">核对模型建议、采用结果和保存回读。置信度为模型自评。</p><div class="model-judgment-list">${cardHTML || '<p class="model-empty">本次暂无模型选择结果；调用状态、异常或未调用原因见本看板。</p>'}</div>${skipped.length ? `<details class="model-skipped"><summary>无需模型判断的字段 · ${skipped.length} 项</summary>${skipReasons.map(row => `<p>${escapeHTML(row.reason)} · ${row.count} 项</p>`).join('')}<div>${skipped.map(row => `<p>${escapeHTML(platformName(row.platform_id))} · ${escapeHTML(row.field_label)}：${escapeHTML(row.reason)}</p>`).join('')}</div></details>` : ''}`;
  if (job.log !== undefined) { const log = $('run-log'); const bottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40; log.textContent = job.log || (isActive(job) ? '任务已创建，等待程序输出…' : '这次任务没有可读取的运行日志。'); if (bottom) log.scrollTop = log.scrollHeight; }
  judgment.querySelectorAll('.model-judgment-item').forEach((card,index) => {
    const row = cards[index];
    card.dataset.judgmentKey = row.key || String(index);
    const trace = card.querySelector('.model-trace');
    if (trace) trace.open = expandedTraces.has(card.dataset.judgmentKey);
    if (row.status !== 'review_required') return;
    const review = (job.review_tasks || []).find(task => task.platform_id === row.platform_id && task.snapshot_version === row.snapshot_version && task.field_id === row.field_id);
    if (review && ['pending','claimed'].includes(review.status)) {
      const button = document.createElement('button'); button.textContent = '审核这一项';
      button.onclick = () => { $('run-dialog').close(); showView('review',job.id,review.id); };
      card.append(button);
    } else {
      card.querySelector('.model-state').textContent = review ? '审核已处理' : '审核任务异常，请查看运行错误';
    }
  });
  judgment.querySelector('.model-judgment-list').scrollTop = judgmentScroll;
  $('run-confirm').hidden = true;
  $('run-review').hidden = !job.pending_reviews;
  $('run-review').onclick = () => { $('run-dialog').close(); showView('review',job.id); };
  $('run-secondary').textContent = job.status === 'stopping' ? '正在停止…' : isActive(job) && state.admin ? '停止任务' : '关闭';
  $('run-secondary').classList.toggle('stop', !!isActive(job));
  $('run-secondary').disabled = job.status === 'stopping' || actionBusy;
}
async function openJob(id) {
  state.opened = id; state.draft = null; $('run-error').hidden = true;
  $('run-title').textContent='读取任务…'; $('run-log').textContent='';
  try { const job = await api('/api/launcher/jobs/'+id); if (state.opened !== id) return; renderJob(job); openDialog('run-dialog'); }
  catch(e) { toast(e.message); }
}
$('preview-run').onclick = () => {
  if (!state.product || productLoading || state.active || !state.admin) return;
  const dewu = state.operation === 'dewu';
  state.opened = null;
  state.draft = {request_key:uuid(), product_id:state.product.id, platforms:independent(state.operation) ? [state.operation] : [...state.selected], mode:state.mode,
    operation:state.operation, learning:(state.operation === 'platforms' || independent(state.operation)) && state.learning};
  $('run-title').textContent = '确认这次运行';
  const autoBase = state.operation === 'platforms' && state.mode !== 'preview' && state.product.base_saved === false;
  const runIds = independent(state.operation) ? [state.operation] : state.operation === 'platforms' ? (autoBase ? ['base', ...state.selected] : state.selected) : ['base'];
  $('run-subtitle').textContent = state.operation === 'bilibili' ? (state.mode === 'publish' ? '将向当前登录的 B 站店铺发布商品，请核对商品。' : mode().note) : dewu ? (state.mode === 'publish' ? '本次会真实提交得物审核，请核对商品；平台校验错误将阻止提交。' : '本次使用得物专用商品资料，填写并保存草稿，不提交审核。') : autoBase ? '本次会先保存基础资料，再继续所选平台。' : state.mode === 'publish' ? '本次会真实保存并铺货到已配置的店铺，请核对商品与平台。' : state.mode === 'save' ? '本次会保存快麦商品资料，不提交到店铺。' : '本次只填写并校验，不保存、不铺货。';
  $('run-summary').innerHTML = `<span>商品</span><strong>${escapeHTML(state.product.style_code)}</strong><span>执行模式</span><strong>${mode().name}</strong><span>处理范围</span><strong>${runIds.map(platformName).join(' → ')}</strong>`;
  $('run-stages').replaceChildren(); $('log-details').hidden = true; $('run-error').hidden = true; $('run-review').hidden = true; $('dewu-draft-link').hidden = true;
  if ($('model-judgment-details')) $('model-judgment-details').hidden = true;
  $('run-confirm').hidden = false; $('run-confirm').disabled = false;
  $('run-confirm').textContent = state.operation === 'bilibili' ? (state.mode === 'publish' ? '确认发布商品' : '确认开始') : dewu ? (state.mode === 'publish' ? '确认提交审核' : '确认保存草稿') : state.mode === 'publish' ? '确认保存并铺货' : '确认开始';
  $('run-secondary').textContent = '返回调整'; $('run-secondary').disabled = false; $('run-secondary').classList.remove('stop');
  openDialog('run-dialog');
};
$('run-confirm').onclick = async () => {
  if (actionBusy || !state.draft) return;
  actionBusy = true; $('run-confirm').disabled = true; $('run-error').hidden = true;
  try {
    const job = await api('/api/launcher/jobs', {...state.draft, confirm_publish:state.draft.mode === 'publish'});
    state.opened = job.id; state.active = job; state.draft = null; renderJob(job); renderPlan();
  } catch(e) { $('run-error').textContent=e.message; $('run-error').hidden=false; }
  finally { actionBusy = false; $('run-confirm').disabled = false; $('run-secondary').disabled = false; }
};
$('run-secondary').onclick = async () => {
  if (!state.opened) { $('run-dialog').close(); return; }
  const job = state.history.find(j=>j.id === state.opened) || state.active;
  if (!isActive(job) || !state.admin) { $('run-dialog').close(); return; }
  if (actionBusy || !window.confirm('停止当前任务？已经保存或铺货的部分会保留，后续步骤将停止。')) return;
  actionBusy = true; $('run-secondary').disabled = true;
  try { renderJob(await api('/api/launcher/jobs/'+state.opened+'/stop', {})); }
  catch(e) { $('run-error').textContent=e.message; $('run-error').hidden=false; }
  finally { actionBusy = false; }
};
$('run-review').onclick = () => { $('run-dialog').close(); showView('review'); };
async function poll() {
  try {
    const [historyData, reviewData] = await Promise.all([api('/api/launcher/jobs'),api('/api/reviews')]);
    state.history = historyData.jobs; state.active = state.history.find(isActive) || null;
    renderHistory(); renderPlan();
    if ($('history-search').value.trim()) loadHistorySearch();
    $('active-job').hidden = !state.active;
    if (state.active) $('active-job').innerHTML = icon(state.active.status === 'waiting_review' ? 'edit' : 'play') + `<strong>${escapeHTML(state.active.style_code)} · ${labels[state.active.status]}</strong><span>查看任务 ${icon('chevron')}</span>`;
    const count = reviewData.tasks.length; $('review-count').textContent = count;
    if (count !== state.reviewCount && !$('review-view').hidden) $('review-frame').contentWindow.postMessage({type:'refresh-review'}, location.origin);
    state.reviewCount = count;
    if (state.opened && $('run-dialog').open && !actionBusy) {
      const id = state.opened, job = await api('/api/launcher/jobs/'+id);
      if (state.opened === id && !actionBusy) renderJob(job);
    }
    document.querySelector('.preview-badge').innerHTML = icon('lock')+'本机运行';
  } catch (e) { document.querySelector('.preview-badge').textContent = '连接中断，正在重试'; }
  finally { pollTimer = setTimeout(poll, state.active ? 2500 : 5000); }
}
async function boot() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('kuaimai.workbench') || '{}'); } catch (_) {}
  if (saved.operation === 'bilibili' || (Array.isArray(saved.selected) && saved.selected.length === 1 && saved.selected[0] === 'bilibili')) {
    state.operation = 'bilibili'; state.selected = ['bilibili'];
  } else if (saved.operation === 'dewu' || (Array.isArray(saved.selected) && saved.selected.length === 1 && saved.selected[0] === 'dewu')) {
    state.operation = 'dewu'; state.selected = ['dewu'];
  } else if (Array.isArray(saved.selected)) state.selected = [...new Set(saved.selected.filter(id=>platform(id) && !platform(id).independent))];
  // Every new session defaults to saving only; publishing needs a deliberate choice.
  state.mode = 'save';
  renderProduct(); renderPlatformSelection();
  try {
    const config = await api('/api/launcher/config');
    state.admin = config.user.role === 'admin'; state.learningAvailable = config.learning_available;
    state.learning = config.learning_available && saved.learning_preference !== false;
    $('account').textContent = config.user.username + (state.admin ? ' · 管理员' : ' · 审核员');
    document.querySelector('.avatar').textContent = config.user.username.slice(0,1).toUpperCase();
    renderPlan();
    showView(['home','history','review'].includes(location.hash.slice(1)) ? location.hash.slice(1) : state.admin ? 'home' : 'review');
    await Promise.all([loadProducts(saved.productId), poll()]);
  } catch(e) { notice(e.message); }
}
boot();
