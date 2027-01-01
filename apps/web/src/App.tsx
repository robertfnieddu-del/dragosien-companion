import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import {
  ArrowDownToLine, ArrowUpFromLine, Bot, Boxes, ChartNoAxesCombined, Clock3,
  FileUp, Hammer, Home, Package, Plus, Search, Settings, TrendingUp,
  Upload, X
} from 'lucide-react';

type Tab = 'Übersicht' | 'Lager' | 'Produktion' | 'Gebäude' | 'Chatty';
type Source = 'manual' | 'import';
type Resource = { id: string; name: string; unit: string };
type Stock = { resourceId: string; quantity: number; updatedAt: string };
type StockChange = {
  id: string; resourceId: string; previous: number; quantity: number; delta: number;
  source: Source; note: string; recordedAt: string;
};
type Store = { resources: Resource[]; stocks: Stock[]; history: StockChange[] };

const STORAGE_KEY = 'dragosien-companion-warehouse-v1';
const starterResources = [
  ['gold', 'Gold', 'Gold'], ['wood', 'Holz', 'Stück'], ['clay', 'Lehm', 'Stück'],
  ['coal', 'Kohle', 'Stück'], ['rope', 'Seile', 'Stück'], ['hemp', 'Hanf', 'Stück'],
  ['stone', 'Steine', 'Stück'], ['boards', 'Bretter', 'Stück'], ['bricks', 'Ziegel', 'Stück'],
  ['stone-bricks', 'Steinziegel', 'Stück']
] as const;
const initialStore: Store = {
  resources: starterResources.map(([id, name, unit]) => ({ id, name, unit })),
  stocks: [], history: []
};
const nav: { label: Tab; icon: typeof Home }[] = [
  { label: 'Übersicht', icon: Home }, { label: 'Lager', icon: Package },
  { label: 'Produktion', icon: ChartNoAxesCombined }, { label: 'Gebäude', icon: Hammer },
  { label: 'Chatty', icon: Bot }
];
const fmt = (n: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 3 }).format(n);
const dateFmt = (iso: string) => new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function loadStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialStore;
    const parsed = JSON.parse(raw) as Store;
    if (!Array.isArray(parsed.resources) || !Array.isArray(parsed.stocks) || !Array.isArray(parsed.history)) return initialStore;
    return parsed;
  } catch { return initialStore; }
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if ((ch === ',' || ch === ';') && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}

export default function App() {
  const [tab, setTab] = useState<Tab>('Übersicht');
  const [store, setStore] = useState<Store>(loadStore);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [resourceName, setResourceName] = useState('');
  const [resourceUnit, setResourceUnit] = useState('Stück');
  const [showAdd, setShowAdd] = useState(false);
  const [showHistory, setShowHistory] = useState(true);
  const [notice, setNotice] = useState('');
  const [chat, setChat] = useState('');
  const [messages, setMessages] = useState<string[]>(['Hallo Robert! Die Lagerverwaltung bekommt gerade ihre Datenbasis. Sobald Bestände erfasst sind, kann ich sie hier auswerten.']);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); }, [store]);
  useEffect(() => { if (notice) { const t = window.setTimeout(() => setNotice(''), 4500); return () => window.clearTimeout(t); } }, [notice]);

  const stockMap = useMemo(() => new Map(store.stocks.map(s => [s.resourceId, s])), [store.stocks]);
  const filteredResources = store.resources.filter(r => r.name.toLocaleLowerCase('de-DE').includes(search.toLocaleLowerCase('de-DE')));
  const totalRecorded = store.stocks.length;
  const lastChange = store.history[0];
  const totalHistory = store.history.length;

  function updateStock(resourceId: string, nextQuantity: number, source: Source, changeNote: string) {
    const resource = store.resources.find(r => r.id === resourceId);
    if (!resource || !Number.isFinite(nextQuantity) || nextQuantity < 0) return;
    const previous = stockMap.get(resourceId)?.quantity ?? 0;
    const now = new Date().toISOString();
    const change: StockChange = { id: newId(), resourceId, previous, quantity: nextQuantity, delta: nextQuantity - previous, source, note: changeNote.trim(), recordedAt: now };
    setStore(current => ({
      ...current,
      stocks: [...current.stocks.filter(s => s.resourceId !== resourceId), { resourceId, quantity: nextQuantity, updatedAt: now }],
      history: [change, ...current.history]
    }));
    setQuantity(''); setNote('');
    setNotice(`${resource.name}: Bestand auf ${fmt(nextQuantity)} ${resource.unit} gesetzt.`);
  }

  function saveStock(e: FormEvent) {
    e.preventDefault();
    if (!selectedId || quantity.trim() === '') return;
    const value = Number(quantity.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0) { setNotice('Bitte eine gültige Menge ab null eingeben.'); return; }
    updateStock(selectedId, value, 'manual', note || 'Manuelle Bestandserfassung');
  }

  function addResource(e: FormEvent) {
    e.preventDefault();
    const name = resourceName.trim();
    if (!name) return;
    if (store.resources.some(r => r.name.toLocaleLowerCase('de-DE') === name.toLocaleLowerCase('de-DE'))) { setNotice('Diese Ressource gibt es bereits.'); return; }
    const resource = { id: `custom-${newId()}`, name, unit: resourceUnit.trim() || 'Stück' };
    setStore(current => ({ ...current, resources: [...current.resources, resource] }));
    setResourceName(''); setResourceUnit('Stück'); setShowAdd(false); setNotice(`${name} wurde zum Ressourcenkatalog hinzugefügt.`);
  }

  async function importCsv(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const rows = parseCsv(await file.text());
      if (rows.length < 2) throw new Error('Die Datei enthält keine Datenzeilen.');
      const headers = rows[0].map(h => h.replace(/^\uFEFF/, '').toLocaleLowerCase('de-DE'));
      const nameIndex = headers.findIndex(h => ['resource', 'ressource', 'name', 'ware'].includes(h));
      const qtyIndex = headers.findIndex(h => ['quantity', 'menge', 'bestand'].includes(h));
      const unitIndex = headers.findIndex(h => ['unit', 'einheit'].includes(h));
      const noteIndex = headers.findIndex(h => ['note', 'notiz', 'bemerkung'].includes(h));
      if (nameIndex < 0 || qtyIndex < 0) throw new Error('Spalten „resource“ und „quantity“ fehlen.');
      let next = store;
      let imported = 0;
      for (const row of rows.slice(1)) {
        const name = row[nameIndex]?.trim();
        const rawQty = row[qtyIndex]?.trim().replace(/\s/g, '').replace(',', '.');
        const value = Number(rawQty);
        if (!name || rawQty === '' || !Number.isFinite(value) || value < 0) continue;
        let resource = next.resources.find(r => r.name.toLocaleLowerCase('de-DE') === name.toLocaleLowerCase('de-DE'));
        if (!resource) {
          resource = { id: `import-${newId()}`, name, unit: row[unitIndex]?.trim() || 'Stück' };
          next = { ...next, resources: [...next.resources, resource] };
        }
        const previous = next.stocks.find(s => s.resourceId === resource!.id)?.quantity ?? 0;
        const now = new Date().toISOString();
        const change: StockChange = { id: newId(), resourceId: resource.id, previous, quantity: value, delta: value - previous, source: 'import', note: row[noteIndex]?.trim() || `Import: ${file.name}`, recordedAt: now };
        next = { ...next, stocks: [...next.stocks.filter(s => s.resourceId !== resource!.id), { resourceId: resource.id, quantity: value, updatedAt: now }], history: [change, ...next.history] };
        imported++;
      }
      if (!imported) throw new Error('Keine gültigen Bestandszeilen gefunden.');
      setStore(next); setNotice(`${imported} Bestandszeile(n) aus ${file.name} importiert.`);
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Import fehlgeschlagen.'); }
    e.target.value = '';
  }

  function downloadCsv() {
    const lines = ['resource,quantity,unit,note', ...store.resources.filter(r => stockMap.has(r.id)).map(r => {
      const s = stockMap.get(r.id)!;
      return [r.name, String(s.quantity), r.unit, ''].map(v => `"${v.replace(/"/g, '""')}"`).join(',');
    })];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'dragosien-lagerbestand.csv'; a.click(); URL.revokeObjectURL(url);
  }

  function downloadTemplate() {
    const blob = new Blob(['resource,quantity,unit,note\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'dragosien-import-vorlage.csv'; a.click(); URL.revokeObjectURL(url);
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">🐉</div><div><strong>Dragosien</strong><span>COMPANION</span></div></div>
      <div className="profile"><div className="avatar">R</div><div><strong>Mein Königreich</strong><small>Privater Bereich</small></div></div>
      <nav>{nav.map(({ label, icon: Icon }) => <button key={label} className={tab === label ? 'nav-item active' : 'nav-item'} onClick={() => setTab(label)}><Icon size={18}/>{label}</button>)}</nav>
      <div className="sidebar-foot"><Settings size={16}/> Einstellungen <span className="version">v0.2.0</span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">DEIN WIRTSCHAFTSREICH</span><h1>{tab}</h1></div><div className="connection"><span className="dot"/> Browser-Speicher aktiv</div></header>
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Meldung schließen"><X size={15}/></button></div>}
      {tab === 'Übersicht' && <>
        <section className="welcome"><div><span className="eyebrow">WILLKOMMEN ZURÜCK</span><h2>Dein Reich. Deine Zahlen.<br/><em>Deine Strategie.</em></h2><p>Deine Lagerdaten werden jetzt mit Verlauf und Herkunft erfasst.</p></div><div className="welcome-dragon">🐉</div></section>
        <div className="section-heading"><div><h3>Wirtschaftsübersicht</h3><p>Echte Einträge aus deiner aktuellen Browser-Sitzung</p></div><span className="tag">{totalRecorded} BESTÄNDE</span></div>
        <section className="stats-grid">
          <Stat icon={<Boxes/>} label="Erfasste Ressourcen" value={String(totalRecorded)} detail={`von ${store.resources.length} im Katalog`}/>
          <Stat icon={<Clock3/>} label="Protokolleinträge" value={String(totalHistory)} detail="Manuell und importiert"/>
          <Stat icon={<TrendingUp/>} label="Letzte Änderung" value={lastChange ? dateFmt(lastChange.recordedAt) : '–'} detail={lastChange ? (lastChange.source === 'import' ? 'Dateiimport' : 'Manuelle Eingabe') : 'Noch keine Änderungen'}/>
          <Stat icon={<Package/>} label="Ressourcenkatalog" value={String(store.resources.length)} detail="Verwaltbare Ressourcen"/>
        </section>
        <section className="content-grid"><div className="panel"><div className="panel-head"><div><h3>Deine nächsten Schritte</h3><p>Die Lagerbasis aufbauen</p></div><span className="panel-icon"><ChartNoAxesCombined/></span></div><div className="task"><span className="task-number">01</span><div><strong>Bestände erfassen</strong><small>Manuell oder per CSV-Datei</small></div><span className="status">JETZT</span></div><div className="task"><span className="task-number">02</span><div><strong>Änderungen nachvollziehen</strong><small>Jeder Eintrag landet im Protokoll</small></div><span className="status">AKTIV</span></div><div className="task"><span className="task-number">03</span><div><strong>Produktion verknüpfen</strong><small>Auf Basis der Lagerdaten in der nächsten Ausbaustufe</small></div><span className="status">GEPLANT</span></div></div>
          <div className="panel chat-preview"><div className="chat-orb"><Bot size={25}/></div><span className="eyebrow">DEIN WIRTSCHAFTSBERATER</span><h3>Chatty wartet auf Daten.</h3><p>Erst wenn Bestände und Produktionswerte vorliegen, kann Chatty belastbar rechnen.</p><button className="primary-button" onClick={() => setTab('Lager')}>Lager öffnen <Package size={16}/></button></div></section>
      </>}
      {tab === 'Lager' && <section className="warehouse-layout">
        <div className="panel warehouse-main">
          <div className="panel-head warehouse-head"><div><h3><Package size={19}/> Lagerbestand</h3><p>Bestände erfassen, aktualisieren und importieren</p></div><div className="toolbar"><button className="secondary-button" onClick={downloadCsv}><ArrowDownToLine size={15}/> Export</button><button className="secondary-button" onClick={() => fileRef.current?.click()}><FileUp size={15}/> CSV-Import</button><input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={importCsv}/></div></div>
          <div className="import-hint"><strong>CSV-Import:</strong> Spalten <code>resource, quantity, unit, note</code>. Mengen sind absolute neue Bestände; jede importierte Zeile wird protokolliert. <button onClick={downloadTemplate}>Vorlage laden</button></div>
          <div className="search-row"><div className="search-box"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Ressource suchen …"/></div><button className="secondary-button" onClick={() => setShowAdd(v => !v)}><Plus size={15}/> Ressource</button></div>
          <div className="resource-table"><div className="resource-row table-label"><span>RESSOURCE</span><span>BESTAND</span><span>LETZTE ÄNDERUNG</span><span></span></div>
            {filteredResources.map(resource => { const stock = stockMap.get(resource.id); return <div className="resource-row" key={resource.id}><div className="resource-name"><span className="resource-glyph"><Package size={16}/></span><div><strong>{resource.name}</strong><small>{resource.unit}</small></div></div><strong className="quantity-cell">{stock ? fmt(stock.quantity) : '–'}</strong><span className="date-cell">{stock ? dateFmt(stock.updatedAt) : 'Noch nicht erfasst'}</span><button className="text-button" onClick={() => { setSelectedId(resource.id); setQuantity(stock ? String(stock.quantity).replace('.', ',') : ''); setNote(''); document.getElementById('stock-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>Bearbeiten</button></div>; })}
            {filteredResources.length === 0 && <div className="empty-inline">Keine passende Ressource gefunden.</div>}
          </div>
          {showAdd && <form className="add-resource-form" onSubmit={addResource}><strong>Neue Ressource anlegen</strong><input value={resourceName} onChange={e => setResourceName(e.target.value)} placeholder="Name, z. B. Eisen" required/><input value={resourceUnit} onChange={e => setResourceUnit(e.target.value)} placeholder="Einheit"/><button className="primary-button" type="submit">Ressource hinzufügen</button></form>}
          <form id="stock-form" className="stock-form" onSubmit={saveStock}><div><span className="eyebrow">BESTAND ERFASSEN</span><h3>Bestand aktualisieren</h3></div><label>Ressource<select value={selectedId} onChange={e => { setSelectedId(e.target.value); const current = stockMap.get(e.target.value); setQuantity(current ? String(current.quantity).replace('.', ',') : ''); }} required><option value="">Ressource auswählen</option>{store.resources.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label><label>Neuer Gesamtbestand<input inputMode="decimal" value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="z. B. 12500" required/></label><label>Notiz (optional)<input value={note} onChange={e => setNote(e.target.value)} placeholder="z. B. Lagerstand nach Ausbau"/></label><button className="primary-button" type="submit"><ArrowUpFromLine size={16}/> Bestand speichern</button><small>Es wird immer der neue Gesamtbestand gespeichert. Die Differenz zum vorherigen Wert erscheint im Änderungsprotokoll.</small></form>
        </div>
        <aside className="panel history-panel"><div className="panel-head"><div><h3><Clock3 size={18}/> Änderungsprotokoll</h3><p>{totalHistory} dokumentierte Änderung(en)</p></div><button className="icon-button" onClick={() => setShowHistory(v => !v)}>{showHistory ? 'Ausblenden' : 'Anzeigen'}</button></div>
          {showHistory && <div className="history-list">{store.history.length === 0 ? <div className="empty-history"><Clock3 size={25}/><strong>Noch keine Änderungen</strong><span>Deine manuellen Eingaben und Importe erscheinen hier chronologisch.</span></div> : store.history.slice(0, 100).map(change => { const resource = store.resources.find(r => r.id === change.resourceId); return <article className="history-item" key={change.id}><div className="history-top"><strong>{resource?.name ?? 'Unbekannte Ressource'}</strong><span className={change.source === 'import' ? 'source-pill imported' : 'source-pill'}>{change.source === 'import' ? 'IMPORT' : 'MANUELL'}</span></div><div className="history-values"><span>{fmt(change.previous)}</span><ArrowUpFromLine size={12}/><strong>{fmt(change.quantity)} {resource?.unit}</strong></div><div className={change.delta >= 0 ? 'delta positive' : 'delta negative'}>{change.delta >= 0 ? '+' : ''}{fmt(change.delta)} {resource?.unit}</div><small>{dateFmt(change.recordedAt)}{change.note ? ` · ${change.note}` : ''}</small></article>; })}</div>}
        </aside>
      </section>}
      {tab === 'Chatty' && <section className="panel chat-panel"><div className="panel-head"><div><h3><Bot size={20}/> Chatty</h3><p>Dein persönlicher Dragosien-Wirtschaftsberater</p></div><span className="tag">KI NOCH NICHT VERBUNDEN</span></div><div className="messages">{messages.map((m, i) => <div className="message" key={i}><span className="message-icon"><Bot size={17}/></span>{m}</div>)}</div><form className="chat-input" onSubmit={e => { e.preventDefault(); if (chat.trim()) { setMessages([...messages, `Du: ${chat.trim()}`, 'Chatty: Die KI-Anbindung wird in einer späteren Ausbaustufe ergänzt. Deine Lagerdaten werden bis dahin lokal im Browser gespeichert.']); setChat(''); } }}><input value={chat} onChange={e => setChat(e.target.value)} placeholder="Frag Chatty etwas …"/><button className="primary-button" type="submit">Senden</button></form></section>}
      {tab === 'Produktion' && <Placeholder icon={<ChartNoAxesCombined/>} title="Produktion" text="Als Nächstes verknüpfen wir Brutto-Produktion, Eigenverbrauch und Nettoproduktion mit deinen Lagerbeständen."/>}
      {tab === 'Gebäude' && <Placeholder icon={<Hammer/>} title="Gebäude" text="Gebäudestufen, Ausbaukosten und Produktionszuordnung folgen auf der gemeinsamen Datenbasis."/>}
      <div className="mobile-nav">{nav.map(({ label, icon: Icon }) => <button key={label} className={tab === label ? 'active' : ''} onClick={() => setTab(label)}><Icon size={17}/><span>{label}</span></button>)}</div>
      <footer>DRAGOSIEN COMPANION <span>Privater Prototyp · Keine Verbindung zum Spiel</span></footer>
    </main>
  </div>;
}
function Stat({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail: string }) { return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{detail}</small></article>; }
function Placeholder({ icon, title, text }: { icon: ReactNode; title: string; text: string }) { return <section className="panel empty-panel"><div className="empty-icon">{icon}</div><h3>{title} wird vorbereitet</h3><p>{text}</p><span className="tag">NÄCHSTE AUSBAUSTUFE</span></section>; }
