import chiyaGuideImg from '../assets/brand/chiya-guide.png';
import darjeelingGardenFooterImg from '../assets/brand/darjeeling-garden-footer.png';
import localCommunityImg from '../assets/brand/local-community.png';
import himalayaPeaksImg from '../assets/share/himalaya-peaks.png';
import teaHillTopImg from '../assets/share/tea-hill-top.png';
import { HOME_GARDEN_TAGLINE, WHY_THIS_APP_ITEMS } from '../config/content.js';

const THEME_MEDIA = {
  heritage: {
    img: teaHillTopImg,
    alt: 'Misty terraced tea hill slopes in Darjeeling',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 20h18M5 20V10l7-5 7 5v10M9 20v-6h6v6" />
      </svg>
    ),
  },
  visitor: {
    img: chiyaGuideImg,
    alt: 'Brewed Darjeeling tea cup and tasting notes guide',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7" />
        <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
      </svg>
    ),
  },
  communities: {
    img: localCommunityImg,
    alt: 'Local Darjeeling tea counter and artisan tea caddies',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z" />
        <path d="M11 20v-7" />
      </svg>
    ),
  },
  tourism: {
    img: himalayaPeaksImg,
    alt: 'Snow-capped Himalayas overlooking Darjeeling valleys',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" />
        <circle cx="12" cy="11" r="2.2" />
      </svg>
    ),
  },
};

export function WhyThisAppStrip({ onSelectTheme = null }) {
  return (
    <section className="card why-app-card" aria-label="Why this app — Ghum Festival 2026">
      <svg className="why-topo-bg" viewBox="0 0 420 260" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-20 46 Q95 10 215 44 T440 28" fill="none" stroke="rgba(31,77,58,0.09)" strokeWidth="1.2" />
        <path d="M-20 128 Q125 90 250 132 T440 102" fill="none" stroke="rgba(217,142,4,0.14)" strokeWidth="1" />
        <path d="M-20 220 Q110 175 240 212 T440 185" fill="none" stroke="rgba(31,77,58,0.08)" strokeWidth="1.1" />
      </svg>

      <div className="why-app-head">
        <div>
          <span className="community-kicker">Ghum Festival · 2026</span>
          <h3 className="why-app-title">Why This App</h3>
        </div>
        <span className="why-festival-pill" aria-hidden="true">
          4 Themes
        </span>
      </div>

      <div className="why-app-list">
        {WHY_THIS_APP_ITEMS.map((item, idx) => {
          const media = THEME_MEDIA[item.id] || THEME_MEDIA.heritage;
          const reverse = idx % 2 === 1;
          return (
            <button
              key={item.id}
              type="button"
              className={`why-theme-row ${reverse ? 'is-alt' : ''}`}
              onClick={() => onSelectTheme && onSelectTheme(item.target)}
            >
              <div className="why-theme-thumb-wrap">
                <img src={media.img} alt={media.alt} className="why-theme-thumb" loading="lazy" />
              </div>
              <span className="why-theme-icon-badge" aria-hidden="true">
                {media.icon}
              </span>
              <div className="why-theme-copy">
                <span className="why-theme-title">{item.title}</span>
                <span className="why-theme-caption">{item.caption}</span>
              </div>
              <span className="why-theme-arrow" aria-hidden="true">
                &rarr;
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function HomeGardenClosingBanner() {
  return (
    <footer className="home-garden-banner" aria-label="Darjeeling tea gardens outlook">
      <img
        src={darjeelingGardenFooterImg}
        alt="Iconic Darjeeling terraced tea garden beneath mist and Himalayan peaks"
        className="home-garden-art"
        loading="lazy"
      />
      <div className="home-garden-scrim" aria-hidden="true" />
      <div className="home-garden-tagline-wrap">
        <span className="home-garden-kicker">Darjeeling · High Hills</span>
        <p className="home-garden-tagline">{HOME_GARDEN_TAGLINE}</p>
      </div>
    </footer>
  );
}
