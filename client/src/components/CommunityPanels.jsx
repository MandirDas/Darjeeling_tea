import communityVignetteImg from '../assets/brand/local-community.png';
import { BUY_LOCAL_CONTENT } from '../config/content.js';
import { formatPlaceType, getVerifiedPlaces } from '../utils/places.js';

export function BuyLocalCard({ compact = false, id }) {
  return (
    <section
      id={id}
      className={`card community-buy-card ${compact ? 'is-compact' : ''}`}
      aria-label={BUY_LOCAL_CONTENT.title}
    >
      <div className="community-buy-media">
        <img
          src={communityVignetteImg}
          alt="Darjeeling local tea shop counter with tins and terracotta cups"
          className="community-buy-img"
        />
      </div>
      <div className="community-buy-body">
        <span className="community-kicker">{BUY_LOCAL_CONTENT.kicker}</span>
        <h3 className="community-title">{BUY_LOCAL_CONTENT.title}</h3>
        <p className="community-copy">{BUY_LOCAL_CONTENT.summary}</p>
        <div className="community-marks-row">
          {BUY_LOCAL_CONTENT.checklist.map((item) => (
            <span key={item} className="community-mark-pill">
              <span aria-hidden="true">✓</span> {item}
            </span>
          ))}
        </div>
        <p className="community-disclaimer">{BUY_LOCAL_CONTENT.disclaimer}</p>
      </div>
    </section>
  );
}

export function WhereToBuySection({ places = [], estate = '', id = 'where-to-buy' }) {
  const verifiedPlaces = getVerifiedPlaces(places, { estate });
  if (verifiedPlaces.length === 0) return null;

  return (
    <section id={id} className="card where-to-buy-card" aria-label="Where to buy">
      <div className="where-to-buy-head">
        <div>
          <span className="community-kicker">Verified Counters &amp; Shops</span>
          <h3 className="section-heading">Where to buy{estate ? ` · ${estate}` : ''}</h3>
        </div>
        <span className="atlas-count-pill">{verifiedPlaces.length} verified</span>
      </div>

      <div className="places-list">
        {verifiedPlaces.map((place) => (
          <article key={place.id} className="place-row-card">
            <div className="place-row-main">
              <div className="place-title-row">
                <h4 className="place-name">{place.name}</h4>
                <span className="place-type-pill">{formatPlaceType(place.type)}</span>
              </div>
              <p className="place-area">{place.area}</p>
              {place.estate && !estate && (
                <span className="place-estate-tag">{place.estate} Estate</span>
              )}
            </div>
            <div className="place-actions">
              {place.mapUrl && (
                <a
                  href={place.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Map ↗
                </a>
              )}
              {place.website && (
                <a
                  href={place.website}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  Site ↗
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
