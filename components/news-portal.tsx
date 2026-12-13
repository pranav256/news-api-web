'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUpRight, GitBranch, Github, Globe2, Menu, Rss, X } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThemeToggle } from '@/components/controls';
import NewsMark from '@/components/news-mark';
import FeedOrbit from '@/components/feed-orbit';
import { ApiReference } from '@/components/api-reference';
import FeedHealth from '@/components/feed-health';
import { useResource } from '@/hooks/use-resource';
import {
  CATEGORIES,
  COUNTRIES,
  endpoint,
  parseNews,
  parseStatus,
  readSelection,
  STATUS_URL,
  type Selection,
} from '@/lib/news';

const navigation = [
  { id: 'docs', name: 'API playground' },
  { id: 'status', name: 'Feed health' },
  { id: 'architecture', name: 'How it works' },
];

export default function NewsPortal() {
  const [selection, setSelection] = useState<Selection>({
    country: 'in',
    category: 'all',
    format: 'simple',
  });
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const [active, setActive] = useState('docs');
  const [menuOpen, setMenuOpen] = useState(false);
  const news = useResource(ready ? endpoint(selection) : null, parseNews, 120000);
  const health = useResource(STATUS_URL, parseStatus, 60000);
  useEffect(() => {
    const restore = () => setSelection(readSelection(window.location.search));
    restore();
    setReady(true);
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    window.addEventListener('popstate', restore);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('popstate', restore);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(selection)) url.searchParams.set(key, value);
    window.history.replaceState(window.history.state, '', url);
  }, [selection, ready]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: '-15% 0px -65% 0px', threshold: 0 },
    );
    navigation.forEach((item) => {
      const section = document.getElementById(item.id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (menuOpen) document.querySelector<HTMLAnchorElement>('#primary-navigation a')?.focus();
  }, [menuOpen]);
  const onSelect = (value: Partial<Selection>) => {
      const next = { ...selection, ...value };
      const url = new URL(window.location.href);
      for (const [key, item] of Object.entries(next)) url.searchParams.set(key, item);
      window.history.pushState(window.history.state, '', url);
      setSelection(next);
  };
  return (
    <>
      <a href="#docs" className="skip-link">
        Skip to API playground
      </a>
      <header className="site-header">
        <div className="shell header-inner">
          <a href="/" className="wordmark" aria-label="news-api home">
            <NewsMark />
            <span>
              news-api<span className="accent-dot">.</span>
            </span>
          </a>
          <nav
            id="primary-navigation"
            className={`main-nav ${menuOpen ? 'is-open' : ''}`}
            aria-label="Main navigation"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setMenuOpen(false);
                document.getElementById('menu-toggle')?.focus();
              }
            }}
          >
            {navigation.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={active === item.id ? 'location' : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {item.name}
              </a>
            ))}
            <a
              href="https://24x7.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
            >
              24x7 reader <ArrowUpRight size={14} />
            </a>
          </nav>
          <div className="header-actions">
            <a
              href="https://github.com/pranav256/news-api"
              target="_blank"
              rel="noopener noreferrer"
              className="github-link"
              aria-label="Open news-api on GitHub"
            >
              <Github size={19} />
              <span>GitHub</span>
            </a>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon-lg"
              id="menu-toggle"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </Button>
          </div>
        </div>
      </header>
      <main>
        <section className="hero shell" aria-labelledby="page-title">
          <div className="hero-copy">
            <h1 id="page-title">
              News moves fast.
              <br />
              <em>Build with it.</em>
            </h1>
            <p>One URL. Five countries. The world’s reporting, ready for your next project. No signup or API key.</p>
            <div className="hero-actions">
                <a href="#docs" className={buttonVariants({ size: 'lg' })}>
                  Explore the API <ArrowDown size={17} aria-hidden="true" />
                </a>
                <a href="https://24x7.vercel.app" target="_blank" rel="noopener noreferrer" className="text-link">Open the reader <ArrowUpRight size={16} /></a>
            </div>
            <div className="hero-facts">
              <div>
                <strong>{COUNTRIES.length}</strong>
                <span>Countries</span>
              </div>
              <div>
                <strong>{COUNTRIES.length * CATEGORIES.length}</strong>
                <span>Public feeds</span>
              </div>
              <div>
                <strong>
                  1<span>hr</span>
                </strong>
                <span>Scheduled refresh</span>
              </div>
            </div>
          </div>
          <FeedOrbit />
        </section>
        <div className="shell">
          <ApiReference
            selection={selection}
            onSelect={onSelect}
            feed={news.data}
            loading={news.loading}
            error={news.error}
            refresh={news.refresh}
          />
          <FeedHealth
            data={health.data}
            loading={health.loading}
            error={health.error}
            refresh={health.refresh}
            checkedAt={health.checkedAt}
            now={now}
            onSelect={onSelect}
          />
          <section
            id="architecture"
            className="architecture-section section-space"
            aria-labelledby="architecture-title"
          >
            <div className="architecture-intro">
              <h2 id="architecture-title">
                Small files.
                <br />
                <em>A wide open web.</em>
              </h2>
              <p>Scheduled collection. Static files. Nothing for you to host.</p>
              <a
                href="https://github.com/pranav256/news-api/actions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                Watch the workflow <ArrowUpRight size={17} />
              </a>
            </div>
            <div className="pipeline-list">
              <div>
                <span className="pipeline-number">01</span>
                <Rss size={23} strokeWidth={1.5} />
                <div>
                  <h3>Collect from publishers</h3>
                  <p>An hourly workflow collects public RSS feeds and selected publisher listings.</p>
                </div>
              </div>
              <div>
                <span className="pipeline-number">02</span>
                <GitBranch size={23} strokeWidth={1.5} />
                <div>
                  <h3>Publish to Git</h3>
                  <p>
                    Duplicate URLs are removed. Atomic writes keep the previous feed if a refresh
                    fails.
                  </p>
                </div>
              </div>
              <div>
                <span className="pipeline-number">03</span>
                <Globe2 size={23} strokeWidth={1.5} />
                <div>
                  <h3>Fetch from anywhere</h3>
                  <p>
                    Read public JSON directly from GitHub. Open CORS means no proxy or credentials.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
        <section id="reader" className="reference-section" aria-labelledby="reference-title">
          <div className="shell reference-inner">
            <div>
              <h2 id="reference-title">
                For the stories
                <br />
                <em>you want to return to.</em>
              </h2>
              <p>The 24x7 reader saves your reading list in this browser.</p>
            </div>
                <a href="https://24x7.vercel.app" className={buttonVariants({ size: 'lg' })} target="_blank" rel="noopener noreferrer">
                  Open the 24x7 reader <ArrowUpRight size={18} />
                </a>
          </div>
        </section>
      </main>
      <footer className="site-footer shell">
        <div className="footer-grid">
          <div>
            <a href="/" className="wordmark">
              <NewsMark />
              <span>
                news-api<span className="accent-dot">.</span>
              </span>
            </a>
            <p>Public news. A shared resource.</p>
            <a
              href="https://pranav256.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-link"
            >
              Built by Pranav PK <ArrowUpRight size={14} />
            </a>
          </div>
          <div className="footer-links">
            <span>Explore</span>
            {navigation.map((item) => (
              <a key={item.id} href={`#${item.id}`}>
                {item.name}
              </a>
            ))}
            <a href="https://24x7.vercel.app" target="_blank" rel="noopener noreferrer">
              24x7 reader <ArrowUpRight size={14} />
            </a>
          </div>
          <div className="footer-links">
            <span>Open source</span>
            <a
              href="https://github.com/pranav256/news-api"
              target="_blank"
              rel="noopener noreferrer"
            >
              Data repository <ArrowUpRight size={14} />
            </a>
            <a
              href="https://github.com/pranav256/news-api-web"
              target="_blank"
              rel="noopener noreferrer"
            >
              Website source <ArrowUpRight size={14} />
            </a>
            <a href={STATUS_URL} target="_blank" rel="noopener noreferrer">
              Live health manifest <ArrowUpRight size={14} />
            </a>
            <a href="/ASSET-LICENSES.txt" target="_blank" rel="noopener noreferrer">
              Paper credits and licenses <ArrowUpRight size={14} />
            </a>
            <a
              href="mailto:pranav628@proton.me?subject=news-api%20issue"
            >
              Report an issue <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>Reporting and photography belong to their respective publishers.</span>
          <a href="#page-title">
            Back to the top <ArrowUpRight size={15} />
          </a>
        </div>
      </footer>
    </>
  );
}
