const portable =
  location.protocol === 'file:' ? '<!doctype html>' + document.documentElement.outerHTML : '';
const $ = (id) => document.getElementById(id);
const searchInput = $('q');
const searchResults = $('results');

let selectedLine;
let mapMode = 2;

function normalizeSearch(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function showSearchResults() {
  const query = normalizeSearch(searchInput.value);
  const matches = Object.values(lines).filter((line) => {
    if (line.id === '1906M') return false;
    const extra = line.id === '1906' ? 'Mirueira' : '';
    const terms = [line.id, ...line.now, ...line.next, ...line.names, extra, line.kind];
    return normalizeSearch(terms.join(' ')).includes(query);
  });
  const count = matches.length;
  const summary = count === 1 ? 'linha encontrada' : 'linhas encontradas';
  const buttons = matches
    .map((line) => `<button data-id="${line.id}"><b>${line.id}</b>${line.now.join(' / ')}</button>`)
    .join('');
  const hint = count ? '' : '<p>Tente um número ou bairro, como 1931 ou Mirueira.</p>';
  searchResults.innerHTML = `<p>${count} ${summary}</p>${buttons}${hint}`;
  searchResults.hidden = false;
}

function initSearch() {
  searchInput.onfocus = searchInput.oninput = searchInput.onclick = showSearchResults;
  $('all').onclick = () => {
    if (!searchResults.hidden) {
      searchResults.hidden = true;
      return;
    }
    searchInput.value = '';
    searchInput.focus();
    showSearchResults();
  };
  searchResults.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const id = button.dataset.id;
    const viaMirueira = id === '1906' && normalizeSearch(searchInput.value).includes('mirue');
    goToLine(viaMirueira ? '1906M' : id, 2);
  };
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.finder')) searchResults.hidden = true;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') searchResults.hidden = true;
    if (event.target !== searchInput) return;
    if (event.key === 'Enter') searchResults.querySelector('button')?.click();
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      searchResults.querySelector('button')?.focus();
    }
  });
}

function goToLine(id, mode) {
  if (!Object.hasOwn(lines, id)) return;
  location.hash = `${id}-${mode}`;
  if (selectedLine === lines[id] && mapMode === mode) selectLine();
}

function renderLinePanel(line, code, currentName) {
  const proposedName = line.next.join(' / ');
  const variant = line.id === '1906M';
  const variantButtons =
    code === '1906'
      ? `<div class="variant">
        <button aria-pressed="${!variant}" data-id="1906">Principal</button>
        <button aria-pressed="${variant}" data-id="1906M">Via Mirueira</button>
      </div>`
      : '';
  const external = line.kind === 'Passagem externa' ? ' · sem entrar no TI Pelópidas' : '';
  const stops = line.names.map((name) => `<li>${name}</li>`).join('');
  $('panel').innerHTML = `
    <div class="linehead"><span class="code">${code}</span>${line.kind}</div>
    <h1>${currentName}</h1>
    ${variantButtons}
    <div class="pair">
      <i class="sw"></i><div><small>Atual · GTFS de 14 dez 2026</small>${currentName}</div>
    </div>
    <div class="pair new">
      <i class="sw"></i><div><small>Simulação · jan 2027</small>${proposedName}${external}</div>
    </div>
    <p class="desc">${line.note}</p>
    <div class="estimate">
      <div class="estimateH"><b>Traçado viário</b><button id="roads"></button></div>
      <div id="distances"></div>
      <p id="distanceHint"></p>
    </div>
    <details open>
      <summary>Percurso simulado</summary>
      <ol>${stops}</ol>
    </details>
    <details>
      <summary>Operação atual em dias úteis</summary>
      <p>${line.f} veículos · ${line.v} viagens por dia, segundo o RUMO em 17/12/2026. A oferta durante as obras ainda não foi confirmada.</p>
    </details>
    <a id="official" target="_blank" rel="noopener"
      href="https://virtual.granderecife.pe.gov.br/rumo/itinerarios/?codigo-linha=${code}">Consultar ${code} no RUMO</a>
  `;
}

function selectLine() {
  const [id, mode] = location.hash.slice(1).split('-');
  selectedLine = Object.hasOwn(lines, id) ? lines[id] : lines[1906];
  mapMode = ['0', '1', '2'].includes(mode) ? Number(mode) : 2;

  const code = String(selectedLine.id).slice(0, 4);
  const currentName = selectedLine.now.join(' / ');
  document.title = `${code} • ${currentName} | Simulação Pelópidas`;
  searchInput.value = '';
  searchResults.hidden = true;
  renderLinePanel(selectedLine, code, currentName);
  MapView.renderLegend(code);

  document.querySelector('aside').scrollTop = 0;
  window.scrollTo(0, 0);
  Roads.init();
  Roads.update();
  MapView.fit();
}

async function shareLine() {
  if (location.protocol === 'file:') {
    try {
      const file = new File([portable], 'Mapa-Pelopidas.html', { type: 'text/html' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Mapa do Pelópidas',
          text: 'Simulação independente • Linha ' + selectedLine.id,
        });
        return;
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
    alert(
      `Envie o arquivo Mapa-Pelopidas.html como documento. Quem receber pode abrir no navegador e buscar a linha ${selectedLine.id}.`,
    );
    return;
  }

  const url = location.href.split('#')[0] + '#' + selectedLine.id + '-' + mapMode;
  try {
    if (navigator.share) {
      await navigator.share({
        title: document.title,
        text: 'Simulação não oficial das linhas do Pelópidas',
        url,
      });
      return;
    }
    await navigator.clipboard.writeText(url);
    $('toast').innerText = 'Link da linha copiado';
    $('toast').hidden = false;
    setTimeout(() => ($('toast').hidden = true), 2200);
  } catch (error) {
    if (error.name !== 'AbortError') prompt('Copie o link desta simulação', url);
  }
}

function initApp() {
  window.onhashchange = selectLine;
  $('panel').onclick = (event) => {
    if (event.target.dataset.id) goToLine(event.target.dataset.id, mapMode);
  };
  $('about').onclick = () => document.querySelector('dialog').showModal();
  $('close').onclick = () => document.querySelector('dialog').close();
  $('share').onclick = shareLine;

  initSearch();
  MapView.init(goToLine);
  Feed.init();
  Base.init();
  selectLine();
}

initApp();
