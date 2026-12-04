import { GI_EXPLAINER_CONTENT, resolveConfigurableUrl } from '../config/content.js';
import { SealVector } from './TeaInfographics.jsx';

export function GIExplainerCard({ id = 'gi-explainer', content = GI_EXPLAINER_CONTENT }) {
  const safeUrl = resolveConfigurableUrl(content?.teaBoardUrl);

  return (
    <section id={id} className="card gi-explainer-card" aria-label={content.title}>
      <div className="gi-card-head">
        <div className="gi-seal-frame" aria-hidden="true">
          <SealVector kind="gi" status={true} />
        </div>
        <div>
          <span className="community-kicker">{content.kicker}</span>
          <h3 className="community-title">{content.title}</h3>
        </div>
      </div>

      <p className="community-copy">{content.summary}</p>

      <div className="gi-pillars-row">
        {(content.pillars || []).map((pillar) => (
          <span key={pillar} className="community-mark-pill">
            {pillar}
          </span>
        ))}
      </div>

      {safeUrl && (
        <div className="gi-link-row">
          <a href={safeUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
            {content.linkLabel || 'Tea Board GI Information ↗'}
          </a>
        </div>
      )}
    </section>
  );
}
