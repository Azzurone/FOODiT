import { useRef, useState } from 'react';
import {
  Apple, Camera, ChevronRight, Clock3, FileText, FlaskConical,
  Home, Info, ScanLine, ShieldCheck, Sparkles, UserRound, X
} from 'lucide-react';

const tabs = [
  { id: 'Home', label: 'Home', icon: Home },
  { id: 'Scan', label: 'Scan', icon: ScanLine },
  { id: 'Saved', label: 'Saved', icon: Apple },
  { id: 'Profile', label: 'Profile', icon: UserRound },
];

const insightCards = [
  { icon: FlaskConical, title: 'Ingredient intelligence', detail: 'Understand what each ingredient does.' },
  { icon: ShieldCheck, title: 'Allergen awareness', detail: 'Bring declared allergens into focus.' },
  { icon: Clock3, title: 'Storage guidance', detail: 'Find the storage instructions on-pack.' },
];

function Brand() {
  return <span className="brand" aria-label="FOODDiT"><span>FOOD</span><span className="brand-orange">DiT</span></span>;
}

function App() {
  const inputRef = useRef(null);
  const [activeTab, setActiveTab] = useState('Home');
  const [photo, setPhoto] = useState(null);
  const [fileName, setFileName] = useState('');
  const [showPrototypeNote, setShowPrototypeNote] = useState(false);

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(URL.createObjectURL(file));
    setFileName(file.name);
    setShowPrototypeNote(false);
    setActiveTab('Scan');
  }

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(null);
    setFileName('');
    setShowPrototypeNote(false);
    if (inputRef.current) inputRef.current.value = '';
  }

  function openScanner() {
    setActiveTab('Scan');
    requestAnimationFrame(() => document.getElementById('scan-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a href="#" className="brand-link" aria-label="FOODDiT home" onClick={() => setActiveTab('Home')}><Brand /></a>
        <button className="header-avatar" aria-label="Profile"><UserRound size={18} /></button>
      </header>

      <main className="main-content">
        {activeTab === 'Home' && (
          <>
            <section className="welcome-block">
              <div className="eyebrow"><span className="eyebrow-dot" /> FOOD INTELLIGENCE</div>
              <h1>Know what’s<br /><span>really inside.</span></h1>
              <p>Every ingredient has a story. Know yours.</p>
            </section>

            <button className="scan-hero-card" onClick={openScanner}>
              <div className="scan-hero-copy">
                <span className="scan-card-kicker">YOUR NEXT SCAN STARTS HERE</span>
                <strong>Take a closer<br />look at your food.</strong>
                <span className="scan-card-action">Scan a label <span className="action-arrow">↗</span></span>
              </div>
              <div className="scan-hero-visual"><div className="scan-focus"><ScanLine size={39} strokeWidth={1.35} /></div><span className="visual-glow" /></div>
            </button>

            <section className="home-section">
              <div className="section-title-row"><div><span className="eyebrow">WHAT FOODDiT LOOKS FOR</span><h2>More than a label.</h2></div><Sparkles className="section-sparkle" size={19} /></div>
              <div className="insight-list">
                {insightCards.map(({ icon: Icon, title, detail }) => (
                  <article className="insight-row" key={title}>
                    <span className="insight-icon"><Icon size={19} /></span>
                    <span className="insight-copy"><b>{title}</b><small>{detail}</small></span>
                    <ChevronRight size={17} className="row-chevron" />
                  </article>
                ))}
              </div>
            </section>

            <section className="trust-card">
              <span className="trust-icon"><ShieldCheck size={20} /></span>
              <div><b>Clarity, not false certainty.</b><p>Missing information stays missing. Unverified claims stay unverified.</p></div>
            </section>
          </>
        )}

        {activeTab === 'Scan' && (
          <section className="scan-workspace" id="scan-workspace">
            <div className="page-heading">
              <span className="eyebrow">LABEL SCANNER</span>
              <h1>Let’s read<br /><span>the fine print.</span></h1>
              <p>Photograph the ingredients list or nutrition panel on your package.</p>
            </div>

            {!photo ? (
              <button className="camera-panel" onClick={() => inputRef.current?.click()}>
                <span className="camera-ring"><Camera size={27} /></span>
                <b>Add a label photo</b>
                <small>Use your camera or choose an existing image.</small>
                <span className="camera-button"><Camera size={17} /> Open camera</span>
                <span className="camera-secondary">You can add more sides after the first photo.</span>
              </button>
            ) : (
              <div className="uploaded-card">
                <div className="uploaded-image"><img src={photo} alt="Uploaded food package label" /></div>
                <div className="uploaded-meta"><span className="status-dot" /> PHOTO ADDED</div>
                <b className="uploaded-name">{fileName}</b>
                <div className="uploaded-actions">
                  <button className="orange-button" onClick={() => setShowPrototypeNote(true)}><Sparkles size={16} /> Analyse label</button>
                  <button className="quiet-button" onClick={clearPhoto}><X size={16} /> Remove</button>
                </div>
                {showPrototypeNote && <div className="prototype-note"><Info size={17} /><p><b>Analysis isn't connected yet.</b><br />The photo is uploaded locally for this prototype. OCR and AI analysis still need to be integrated.</p></div>}
              </div>
            )}

            <div className="scan-guidance"><Info size={16} /><p>Keep the full text in frame, avoid glare, and use good lighting. For a complete analysis, include the ingredients and nutrition panels.</p></div>
            <div className="privacy-note"><ShieldCheck size={16} /><span>Your photo stays in this preview. No analysis is sent to a server.</span></div>
          </section>
        )}

        {activeTab === 'Saved' && (
          <section className="empty-state-page">
            <span className="eyebrow">YOUR FOOD LIBRARY</span>
            <div className="empty-icon"><FileText size={28} /></div>
            <h1>Your saved<br /><span>products.</span></h1>
            <p>Products you analyse can live here, ready when you need them. Your library is not connected yet.</p>
            <button className="orange-button" onClick={openScanner}><ScanLine size={17} /> Scan a product</button>
          </section>
        )}

        {activeTab === 'Profile' && (
          <section className="empty-state-page">
            <span className="eyebrow">YOUR SETTINGS</span>
            <div className="empty-icon"><UserRound size={28} /></div>
            <h1>Your food<br /><span>preferences.</span></h1>
            <p>Dietary preferences, allergies and privacy controls will be managed here. Profiles are not connected yet.</p>
          </section>
        )}
      </main>

      <input ref={inputRef} className="file-input" type="file" accept="image/*" capture="environment" onChange={e => handleFile(e.target.files?.[0])} />

      <nav className="tab-bar" aria-label="Main navigation">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} className={activeTab === id ? 'tab-item active' : 'tab-item'} onClick={() => setActiveTab(id)} aria-current={activeTab === id ? 'page' : undefined}>
            <span className="tab-icon-wrap"><Icon size={20} strokeWidth={activeTab === id ? 2.25 : 1.8} /></span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
