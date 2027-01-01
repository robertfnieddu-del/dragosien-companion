import { useState } from 'react';
import { Bot, Boxes, ChartNoAxesCombined, Coins, Hammer, Home, MessageCircle, Package, Settings, TrendingUp } from 'lucide-react';

type Tab = 'Übersicht' | 'Lager' | 'Produktion' | 'Gebäude' | 'Chatty';
const nav: { label: Tab; icon: typeof Home }[] = [
  { label: 'Übersicht', icon: Home }, { label: 'Lager', icon: Package },
  { label: 'Produktion', icon: ChartNoAxesCombined }, { label: 'Gebäude', icon: Hammer },
  { label: 'Chatty', icon: MessageCircle }
];

export default function App() {
  const [tab, setTab] = useState<Tab>('Übersicht');
  const [chat, setChat] = useState('');
  const [messages, setMessages] = useState<string[]>(['Hallo Robert! Ich bin bereit für deine Dragosien-Wirtschaft. Sobald deine Daten eingetragen sind, kann ich sie auswerten.']);
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">🐉</div><div><strong>Dragosien</strong><span>COMPANION</span></div></div>
      <div className="profile"><div className="avatar">R</div><div><strong>Mein Königreich</strong><small>Privater Bereich</small></div></div>
      <nav>{nav.map(({label, icon: Icon}) => <button key={label} className={tab === label ? 'nav-item active' : 'nav-item'} onClick={() => setTab(label)}><Icon size={18}/>{label}</button>)}</nav>
      <div className="sidebar-foot"><Settings size={16}/> Einstellungen <span className="version">v0.1.0</span></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><span className="eyebrow">DEIN WIRTSCHAFTSREICH</span><h1>{tab}</h1></div><div className="connection"><span className="dot"/> Lokaler Prototyp</div></header>
      {tab === 'Übersicht' && <>
        <section className="welcome"><div><span className="eyebrow">WILLKOMMEN ZURÜCK</span><h2>Dein Reich. Deine Zahlen.<br/><em>Deine Strategie.</em></h2><p>Behalte Produktion, Lager und Ausbauziele an einem Ort im Blick.</p></div><div className="welcome-dragon">🐉</div></section>
        <div className="section-heading"><div><h3>Wirtschaftsübersicht</h3><p>Startwerte aus deinen bisherigen Aufzeichnungen · nicht live</p></div><span className="tag">BEISPIELDATEN</span></div>
        <section className="stats-grid">
          <Stat icon={<Coins/>} label="Goldbestand" value="574.276" detail="Gold" />
          <Stat icon={<Boxes/>} label="Holzbestand" value="74.319" detail="Stück" />
          <Stat icon={<Package/>} label="Lehmbestand" value="82.763" detail="Stück" />
          <Stat icon={<TrendingUp/>} label="Steinbestand" value="76.008" detail="Stück" />
        </section>
        <section className="content-grid"><div className="panel"><div className="panel-head"><div><h3>Deine nächsten Schritte</h3><p>Der Aufbau beginnt hier</p></div><span className="panel-icon"><ChartNoAxesCombined/></span></div><div className="task"><span className="task-number">01</span><div><strong>Wirtschaftsdaten erfassen</strong><small>Lager, Gebäude und Produktionswerte eintragen</small></div><span className="status">OFFEN</span></div><div className="task"><span className="task-number">02</span><div><strong>Produktionsketten aufbauen</strong><small>Brutto, Verbrauch und Netto vergleichen</small></div><span className="status">OFFEN</span></div><div className="task"><span className="task-number">03</span><div><strong>Chatty aktivieren</strong><small>KI-Analysen mit deinen echten Daten</small></div><span className="status">GEPLANT</span></div></div>
          <div className="panel chat-preview"><div className="chat-orb"><Bot size={25}/></div><span className="eyebrow">DEIN WIRTSCHAFTSBERATER</span><h3>Chatty ist bereit.</h3><p>Frage nach Produktionsmengen, Ausbaukosten oder der Rentabilität deiner Gebäude.</p><button className="primary-button" onClick={() => setTab('Chatty')}>Chat öffnen <MessageCircle size={16}/></button><small className="muted">KI-Anbindung wird in Phase 3 ergänzt.</small></div></section>
      </>}
      {tab === 'Chatty' && <section className="panel chat-panel"><div className="panel-head"><div><h3><Bot size={20}/> Chatty</h3><p>Dein persönlicher Dragosien-Wirtschaftsberater</p></div><span className="tag">PROTOTYP</span></div><div className="messages">{messages.map((m,i)=><div className="message" key={i}><span className="message-icon"><Bot size={17}/></span>{m}</div>)}</div><form className="chat-input" onSubmit={e=>{e.preventDefault(); if(chat.trim()){setMessages([...messages, 'Du: '+chat.trim(), 'Chatty: Die KI-Anbindung ist noch nicht aktiv. In der nächsten Ausbaustufe verbinde ich diese Unterhaltung mit deinen gespeicherten Wirtschaftsdaten.']);setChat('')}}}><input value={chat} onChange={e=>setChat(e.target.value)} placeholder="Frag Chatty etwas …"/><button className="primary-button" type="submit">Senden</button></form></section>}
      {tab !== 'Übersicht' && tab !== 'Chatty' && <section className="panel empty-panel"><div className="empty-icon">{tab === 'Lager' ? <Package/> : tab === 'Produktion' ? <ChartNoAxesCombined/> : <Hammer/>}</div><h3>{tab} wird vorbereitet</h3><p>Dieser Bereich bekommt in Phase 2 seine Datenverwaltung und Berechnungsfunktionen.</p><span className="tag">PHASE 2</span></section>}
      <div className="mobile-nav">{nav.map(({label, icon: Icon}) => <button key={label} className={tab === label ? 'active' : ''} onClick={() => setTab(label)}><Icon size={17}/><span>{label}</span></button>)}</div>
      <footer>DRAGOSIEN COMPANION <span>Ein privates Projekt · Keine Verbindung zum Spiel</span></footer>
    </main>
  </div>;
}
function Stat({icon,label,value,detail}:{icon:React.ReactNode;label:string;value:string;detail:string}) { return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{detail}</small></article> }
