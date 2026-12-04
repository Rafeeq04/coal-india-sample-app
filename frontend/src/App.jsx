import { useState } from 'react';

const NAV = [
  ['about', 'About'],
  ['operations', 'Operations'],
  ['sustainability', 'Sustainability'],
  ['contact', 'Contact'],
];

const OPERATIONS = [
  { title: 'Open-Cast Mining', text: 'Large-scale surface mining delivering the bulk of our annual production with modern heavy earth-moving machinery.' },
  { title: 'Underground Mining', text: 'Advanced underground methods with continuous monitoring and a strong focus on worker safety.' },
  { title: 'Coal Logistics', text: 'Rail, road and conveyor networks that move coal from mine to power plants and industry across the country.' },
  { title: 'Beneficiation', text: 'Washeries and processing plants that improve coal quality and reduce ash content.' },
];

const STATS = [
  ['80+', 'Years of heritage'],
  ['300+', 'Mines'],
  ['250K+', 'Employees'],
  ['8', 'Operating regions'],
];

export default function App() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    setSent(true);
    e.target.reset();
  };

  return (
    <>
      <header className="nav">
        <div className="wrap nav-inner">
          <a href="#top" className="brand">
            <span className="logo">CI</span> Coal India
          </a>
          <button className="menu-btn" aria-label="Toggle menu" onClick={() => setOpen(!open)}>☰</button>
          <nav className={open ? 'links open' : 'links'}>
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>
            ))}
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="wrap">
            <p className="eyebrow">Coal India Limited</p>
            <h1>Powering India's Growth Through Coal pod testgggggggggggggg</h1>
            <p className="lead">
              Producing energy that drives industry, lights homes and builds the nation, responsibly and reliably.
            </p>
            <a className="btn" href="#about">Learn more</a>
          </div>
        </section>

        <section className="stats">
          <div className="wrap stats-grid">
            {STATS.map(([n, l]) => (
              <div key={l}><strong>{n}</strong><span>{l}</span></div>
            ))}
          </div>
        </section>

        <section id="about" className="section">
          <div className="wrap two-col">
            <div className="placeholder img-a" role="img" aria-label="Mining landscape placeholder" />
            <div>
              <h2>About Coal India</h2>
              <p>
                Coal India is one of the world's largest coal producers, supplying the fuel that powers a large share of the
                country's electricity. Our teams work across multiple regions to deliver dependable supply to power, steel and
                cement industries.
              </p>
              <p>
                We combine decades of experience with modern technology, with safety, efficiency and community well-being at the
                centre of everything we do.
              </p>
            </div>
          </div>
        </section>

        <section id="operations" className="section alt">
          <div className="wrap">
            <h2 className="center">Our Operations</h2>
            <div className="cards">
              {OPERATIONS.map((o) => (
                <article className="card" key={o.title}>
                  <div className="card-bar" />
                  <h3>{o.title}</h3>
                  <p>{o.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="sustainability" className="section">
          <div className="wrap two-col reverse">
            <div>
              <h2>Sustainability</h2>
              <p>
                We are committed to responsible mining: reclaiming land, planting millions of trees, conserving water and
                investing in cleaner coal technologies and renewable energy.
              </p>
              <ul className="ticks">
                <li>Mine land reclamation and afforestation</li>
                <li>Water recycling and conservation</li>
                <li>Solar projects at mining sites</li>
                <li>Skill development for local communities</li>
              </ul>
            </div>
            <div className="placeholder img-b" role="img" aria-label="Green reclamation placeholder" />
          </div>
        </section>

        <section id="contact" className="section alt">
          <div className="wrap contact">
            <div>
              <h2>Contact Us</h2>
              <p>Sample address: Coal Bhawan, Premlata Building, Kolkata, India</p>
              <p>Email: info@example.com</p>
              <p>Phone: +91 00000 00000</p>
            </div>
            <form onSubmit={onSubmit}>
              <input name="name" placeholder="Your name" required />
              <input name="email" type="email" placeholder="Your email" required />
              <textarea name="message" rows="4" placeholder="Message" required />
              <button className="btn" type="submit">Send message</button>
              {sent && <p className="thanks">Thank you. This is a demo form, so no message was sent.</p>}
            </form>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <div>
            <span className="brand"><span className="logo">CI</span> Coal India</span>
            <p>Powering India's growth.</p>
          </div>
          <div className="footer-links">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`}>{label}</a>
            ))}
          </div>
        </div>
        <p className="copy">© {new Date().getFullYear()} Coal India. Sample demo website. All content is placeholder.</p>
      </footer>
    </>
  );
}
