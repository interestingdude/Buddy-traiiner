const storageKey = 'buddy-training-tracker-v3';
  const validStatuses = new Set(['todo','practice','done']);
  let commands = [];

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && Array.isArray(saved.commands)) commands = normalizeCommands(saved.commands);
  } catch (_) { commands = []; }

  const list = document.getElementById('commands');
  const panel = document.getElementById('addPanel');
  const addPanel = document.getElementById('addPanel');

  function normalizeCommands(items) {
    return items.filter(c => c && typeof c.name === 'string' && c.name.trim()).map((c, i) => ({
      id: typeof c.id === 'string' && c.id ? c.id : `command-${Date.now()}-${i}`,
      name: c.name.trim().slice(0,60),
      meaning: typeof c.meaning === 'string' ? c.meaning.slice(0,120) : '',
      status: validStatuses.has(c.status) ? c.status : 'todo'
    }));
  }
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify({version:1,commands})); } catch (_) {}
  }
  function updateProgress() {
    const mastered = commands.filter(c => c.status === 'done').length;
    document.getElementById('progressText').textContent = `${mastered} / ${commands.length} beheerst`;
    document.getElementById('bar').style.width = (commands.length ? mastered / commands.length * 100 : 0) + '%';
  }
  function render() {
    list.innerHTML = '';
    if (!commands.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.innerHTML = '<div style="font-size:30px;margin-bottom:8px">🐾</div><b>Nog geen commando\\'s</b><br>Druk op “Commando toevoegen” om je eerste oefening aan te maken.';
      list.append(empty);
    }
    commands.forEach(command => {
      const article = document.createElement('article');
      article.className = 'command';
      const top = document.createElement('div');
      top.className = 'command-top';
      const info = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = command.name;
      const meaning = document.createElement('div');
      meaning.className = 'meaning';
      meaning.textContent = command.meaning || 'Eigen commando';
      info.append(name, meaning);
      top.append(info);

      const remove = document.createElement('button');
      remove.className = 'remove danger';
      remove.type = 'button';
      remove.textContent = 'Verwijder';
      remove.setAttribute('aria-label', `Verwijder ${command.name}`);
      remove.addEventListener('click', () => {
        if (confirm(`Commando '${command.name}' verwijderen?`)) {
          commands = commands.filter(c => c.id !== command.id);
          persist(); render();
        }
      });
      top.append(remove);

      const select = document.createElement('select');
      select.setAttribute('aria-label', `Status ${command.name}`);
      [['todo','⬜ Nog niet geleerd'],['practice','🟡 Aan het oefenen'],['done','🟢 Beheerst']].forEach(([value,label]) => {
        const option = document.createElement('option');
        option.value = value; option.textContent = label; select.append(option);
      });
      select.value = command.status;
      select.addEventListener('change', () => {
        command.status = select.value; persist(); updateProgress();
      });
      article.append(top, select);
      list.append(article);
    });
    updateProgress();
  }

  document.getElementById('addButton').addEventListener('click', () => {
    addPanel.classList.add('open');
    document.getElementById('newName').focus();
  });
  document.getElementById('cancelAdd').addEventListener('click', () => {
    addPanel.classList.remove('open');
    document.getElementById('newName').value = '';
    document.getElementById('newMeaning').value = '';
  });
  document.getElementById('saveCommand').addEventListener('click', () => {
    const name = document.getElementById('newName').value.trim();
    const meaning = document.getElementById('newMeaning').value.trim();
    if (!name) { alert('Vul eerst een commando in.'); document.getElementById('newName').focus(); return; }
    if (commands.some(c => c.name.toLowerCase() === name.toLowerCase())) { alert('Dat commando bestaat al.'); return; }
    commands.push({id:`command-${Date.now()}`,name,meaning,status:'todo'});
    persist(); render();
    document.getElementById('newName').value = '';
    document.getElementById('newMeaning').value = '';
    addPanel.classList.remove('open');
  });

  document.getElementById('exportButton').addEventListener('click', () => {
    const data = {app:'Buddy Training Tracker',version:1,exportedAt:new Date().toISOString(),commands};
    const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'buddy-checklist.json';
    document.body.append(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  });

  const importFile = document.getElementById('importFile');
  document.getElementById('importButton').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async () => {
    const file = importFile.files && importFile.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = Array.isArray(parsed) ? parsed : parsed.commands;
      if (!Array.isArray(incoming)) throw new Error('Geen commands-lijst gevonden.');
      const imported = normalizeCommands(incoming);
      if (incoming.length && !imported.length) throw new Error('Geen geldige commando’s gevonden.');
      if (!confirm(`Deze import bevat ${imported.length} commando('s). Je huidige checklist wordt vervangen. Doorgaan?`)) return;
      commands = imported;
      persist(); render();
      alert('Checklist succesvol geïmporteerd!');
    } catch (error) {
      alert('Dit JSON-bestand kon niet worden geïmporteerd. Controleer of het een Buddy-checklistbestand is.\\n' + error.message);
    } finally {
      importFile.value = '';
    }
  });

  document.getElementById('reset').addEventListener('click', () => {
    if (!confirm('Alle statussen terugzetten naar “Nog niet geleerd”? Je commando’s blijven behouden.')) return;
    commands = commands.map(c => ({...c,status:'todo'}));
    persist(); render();
  });
  render();
