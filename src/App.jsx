import { useRef, useState } from 'react';
import {
  ArrowDown, ArrowRight, Camera, Check, ChevronDown, ChevronRight,
  CircleHelp, Clock3, FileImage, FlaskConical, Info, Leaf, Menu,
  Plus, ScanLine, ShieldCheck, Sparkles, Upload, X
} from 'lucide-react';

const features = [
  { icon: FlaskConical, title: 'Ingredient intelligence', text: 'Understand what each ingredient does and what the evidence says.' },
  { icon: ShieldCheck, title: 'Allergen awareness', text: 'Bring declared allergens and cross-contact warnings into focus.' },
  { icon: Clock3, title: 'Storage clarity', text: 'Find the storage guidance actually printed on the package.' },
];

function Brand({ compact = false }) {
  return <span className={compact ? 'brand brand-small' : 'brand'} aria-label="FOODDiT">
    <span>FOOD</span><span className="brand-orange">DiT</span>
  </span>;
}

function App() {
  const inputRef = useRef(null);
  const [photo, setPhoto] = useState(null);
  const [fileName, setFileName] = useState('');
  const [activeTab, setActiveTab] = useState('Scan');
  const [showDetails, setShowDetails] = useState(false);

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(URL.createObjectURL(file));
    setFileName(file.name);
    setShowDetails(false);
    setActiveTab('Scan');
  }

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(null);
    setFileName('');
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand-link" href="#" aria-label="FOODDiT home"><Brand /></a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {['Home', 'Scan', 'Discover', 'Compare', 'My Food'].map(item =>
            <button key={item} className={activeTab === item ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab(item)}>{item}</button>
          )}
        </nav>
        <button className="profile-button" aria-label="Open profile"><span> A </span></button>
        <button className="mobile-menu" aria-label="Open navigation"><Menu size={21} /></button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> FOOD INTELLIGENCE, DECODED</div>
            <h1>Know what’s<br /> <span>really inside.</span></h1>
            <p className="hero-description">One photo of the label. A clearer picture of what you’re eating.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => inputRef.current?.click()}>
                <ScanLine size={18} /> Scan a food label <ArrowRight size={17} />
              </button>
              <span className="micro-note"><ShieldCheck size={14} /> Label-first. Evidence-aware.</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="scan-card">
              <div className="scan-card-top"><span className="live-dot" /> LABEL PREVIEW <span className="scan-corners">⌜　⌝</span></div>
              <div className="mock-label">
                <div className="mock-label-brand">NOURISH<span>+</span></div>
                <div className="mock-label-line" />
                <div className="mock-label-title">Nutrition<br />Information</div>
                <div className="nutrition-line"><span>Energy</span><b>412 kcal</b></div>
                <div className="nutrition-line"><span>Protein</span><b>12.4 g</b></div>
                <div className="nutrition-line"><span>Total sugars</span><b>8.2 g</b></div>
                <div className="nutrition-line"><span>Sodium</span><b>340 mg</b></div>
                <div className="mock-label-foot">ILLUSTRATIVE LABEL · NOT A REAL PRODUCT</div>
              </div>
              <div className="scan-sweep" />
            </div>
            <div className="floating-chip chip-top"><Sparkles size={14} /> Ingredient insights</div>
            <div className="floating-chip chip-bottom"><span className="chip-check"><Check size={12} /></span> Label detected</div>
          </div>
        </section>

        <section className="scan-section" id="scan">
          <div className="section-heading">
            <div><div className="eyebrow">START WITH THE PACKAGE</div><h2>Your label. <span>Decoded.</span></h2></div>
            <p>Photograph the ingredients or nutrition panel. FOODDiT starts with what the manufacturer actually declares.</p>
          </div>

          <div className={photo ? 'upload-panel has-photo' : 'upload-panel'}>
            {!photo ? (
              <button className="upload-inner" onClick={() => inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}>
                <span className="upload-icon"><Camera size={25} /></span>
                <strong>Drop a label photo here</strong>
                <span className="upload-subtitle">or choose an image from your device</span>
                <span className="upload-cta"><Upload size={16} /> Choose photo</span>
                <span className="upload-formats">JPG, PNG or WEBP · Multiple label sides can be added later</span>
              </button>
            ) : (
              <div className="photo-preview">
                <div className="preview-image-wrap"><img src={photo} alt="Uploaded food label preview" /></div>
                <div className="preview-info">
                  <div className="eyebrow"><span className="eyebrow-dot" /> PHOTO ADDED</div>
                  <h3>Label image ready.</h3>
                  <p>{fileName}</p>
                  <div className="preview-actions">
                    <button className="primary-button compact" onClick={() => setShowDetails(true)}><Sparkles size={16} /> Continue</button>
                    <button className="text-button" onClick={clearPhoto}><X size={15} /> Remove</button>
                  </div>
                  {showDetails && <div className="prototype-notice"><Info size={16} /><span><b>Analysis service not connected.</b> The image preview works, but OCR and AI analysis have not been integrated yet. No product facts have been generated.</span></div>}
                </div>
              </div>
            )}
          </div>
          <input ref={inputRef} className="visually-hidden" type="file" accept="image/*" capture="environment" onChange={e => handleFile(e.target.files?.[0])} />
          <div className="scan-footnote"><Info size={14} /> For best results, photograph the full ingredients list and nutrition panel in good lighting.</div>
        </section>

        <section className="feature-section">
          <div className="eyebrow">MORE THAN A NUTRITION SCANNER</div>
          <h2>Look beyond the numbers.</h2>
          <p className="feature-intro">A food label is a starting point. The context is what makes it useful.</p>
          <div className="feature-grid">
            {features.map(({ icon: Icon, title, text }, i) => <article className="feature-card" key={title}>
              <div className="feature-icon"><Icon size={20} /></div>
              <div className="feature-number">0{i + 1}</div>
              <h3>{title}</h3><p>{text}</p><ChevronRight className="feature-arrow" size={18} />
            </article>)}
          </div>
        </section>

        <section className="trust-strip">
          <div className="trust-icon"><ShieldCheck size={21} /></div>
          <div><b>Clarity, not false certainty.</b><span>Missing information stays missing. Unverified claims stay unverified.</span></div>
          <ArrowRight size={18} className="trust-arrow" />
        </section>
      </main>

      <footer><Brand compact /><span>Every ingredient has a story. Know yours.</span><span className="footer-right">FOOD INTELLIGENCE PLATFORM · EARLY BUILD</span></footer>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button className={activeTab === 'Home' ? 'selected' : ''} onClick={() => setActiveTab('Home')}><Leaf size={18} />Home</button>
        <button className={activeTab === 'Scan' ? 'selected' : ''} onClick={() => { setActiveTab('Scan'); document.getElementById('scan')?.scrollIntoView({ behavior: 'smooth' }); }}><ScanLine size={19} />Scan</button>
        <button className={activeTab === 'Discover' ? 'selected' : ''} onClick={() => setActiveTab('Discover')}><Sparkles size={18} />Discover</button>
        <button className={activeTab === 'My Food' ? 'selected' : ''} onClick={() => setActiveTab('My Food')}><Clock3 size={18} />My Food</button>
      </nav>
    </div>
  );
}

export default App;
