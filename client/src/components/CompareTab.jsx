import { useEffect, useMemo, useState } from 'react';
import iconLeafImg from '../assets/share/icon-leaf.png';
import iconTempImg from '../assets/share/icon-temp.png';
import iconTimeImg from '../assets/share/icon-time.png';
import {
  formatList,
  formatValue,
  getLiquorSwatchColor,
  isUnverified,
  toRating,
} from '../utils/format.js';
import SeasonBadge from './SeasonBadge.jsx';

function MiniScoreBar({ value }) {
  const score = toRating(value);
  if (!score) return <span className="muted-inline">Not available</span>;
  return (
    <div className="compare-score-wrap" aria-label={`${score} out of 5`}>
      <div className="compare-bar-track" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={`compare-bar-seg ${n <= score ? 'on' : ''}`} />
        ))}
      </div>
      <strong className="compare-score-num">{score}/5</strong>
    </div>
  );
}

function CompareBrewCell({ tea }) {
  const hasTemp = !isUnverified(tea.brew_temp_c);
  const hasTime = !isUnverified(tea.brew_time_min);
  const hasGrams = !isUnverified(tea.grams_per_cup);

  if (!hasTemp && !hasTime && !hasGrams) {
    return <span className="muted-inline">Not available</span>;
  }
  return (
    <div className="compare-brew-pills">
      {hasTemp && (
        <span className="compare-brew-pill">
          <img src={iconTempImg} alt="" className="compare-mini-icon" aria-hidden="true" />
          {tea.brew_temp_c}°C
        </span>
      )}
      {hasTime && (
        <span className="compare-brew-pill">
          <img src={iconTimeImg} alt="" className="compare-mini-icon" aria-hidden="true" />
          {tea.brew_time_min}m
        </span>
      )}
      {hasGrams && (
        <span className="compare-brew-pill">
          <img src={iconLeafImg} alt="" className="compare-mini-icon" aria-hidden="true" />
          {tea.grams_per_cup}g
        </span>
      )}
    </div>
  );
}

function CompareRow({ label, leftVal, rightVal }) {
  return (
    <div className="compare-row">
      <div className="compare-row-label">{label}</div>
      <div className="compare-cells">
        <div className="compare-cell">{leftVal}</div>
        <div className="compare-cell">{rightVal}</div>
      </div>
    </div>
  );
}

export default function CompareTab({ teas }) {
  const comparableEstates = useMemo(() => {
    const byEstate = new Map();
    for (const tea of teas) {
      if (!tea.estate) continue;
      if (!byEstate.has(tea.estate)) {
        byEstate.set(tea.estate, {});
      }
      const entry = byEstate.get(tea.estate);
      const f = String(tea.flush || '').toLowerCase();
      if ((f === 'first' || f === 'second') && !entry[f]) {
        entry[f] = tea;
      }
    }
    return [...byEstate.entries()]
      .filter(([, flushes]) => flushes.first && flushes.second)
      .map(([estate, flushes]) => ({ estate, ...flushes }));
  }, [teas]);

  const [selectedEstate, setSelectedEstate] = useState('');

  useEffect(() => {
    if (comparableEstates.length > 0 && !comparableEstates.some((e) => e.estate === selectedEstate)) {
      setSelectedEstate(comparableEstates[0].estate);
    }
  }, [comparableEstates, selectedEstate]);

  const pair = comparableEstates.find((e) => e.estate === selectedEstate);

  if (comparableEstates.length === 0) {
    return (
      <section className="card">
        <h2 className="card-title">Flush Comparison</h2>
        <p className="card-subtitle">No estate pairs with both First &amp; Second Flush yet.</p>
      </section>
    );
  }

  const first = pair?.first;
  const second = pair?.second;

  const formatMilk = (val) => {
    if (isUnverified(val)) return 'Not available';
    return String(val).toLowerCase() === 'yes' ? 'With milk' : 'Plain (no milk)';
  };

  const renderLiquor = (tea) => {
    const swatch = getLiquorSwatchColor(tea.liquor_color);
    return (
      <span className="swatch-line">
        {swatch && (
          <span className="liquor-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
        )}
        <span>{formatValue(tea.liquor_color)}</span>
      </span>
    );
  };

  return (
    <section className="card">
      <div className="atlas-head-row">
        <div>
          <h2 className="card-title">First vs Second Flush</h2>
          <p className="card-subtitle compact-sub">Spring delicacy vs summer muscatel</p>
        </div>
        <span className="atlas-count-pill">{comparableEstates.length} gardens</span>
      </div>

      {comparableEstates.length > 1 && (
        <label className="picker-field compare-picker">
          <span>Garden</span>
          <select
            value={selectedEstate}
            onChange={(e) => setSelectedEstate(e.target.value)}
          >
            {comparableEstates.map((item) => (
              <option key={item.estate} value={item.estate}>
                {item.estate}
              </option>
            ))}
          </select>
        </label>
      )}

      {first && second && (
        <div className="compare-table">
          <div className="compare-head">
            <div className="compare-col-title">
              <span className="flush-pill">First Flush</span>
              <strong>{first.estate}</strong>
              <SeasonBadge flush={first.flush} compact />
            </div>
            <div className="compare-col-title">
              <span className="flush-pill">Second Flush</span>
              <strong>{second.estate}</strong>
              <SeasonBadge flush={second.flush} compact />
            </div>
          </div>

          <CompareRow
            label="Flavor Notes"
            leftVal={formatList(first.flavor_notes).slice(0, 3).join(', ') || 'Not available'}
            rightVal={formatList(second.flavor_notes).slice(0, 3).join(', ') || 'Not available'}
          />
          <CompareRow
            label="Liquor Colour"
            leftVal={renderLiquor(first)}
            rightVal={renderLiquor(second)}
          />
          <CompareRow
            label="Strength"
            leftVal={<MiniScoreBar value={first.strength_1to5} />}
            rightVal={<MiniScoreBar value={second.strength_1to5} />}
          />
          <CompareRow
            label="Astringency"
            leftVal={<MiniScoreBar value={first.astringency_1to5} />}
            rightVal={<MiniScoreBar value={second.astringency_1to5} />}
          />
          <CompareRow
            label="Aroma"
            leftVal={formatValue(first.aroma)}
            rightVal={formatValue(second.aroma)}
          />
          <CompareRow
            label="Best Time"
            leftVal={formatValue(first.best_time_of_day)}
            rightVal={formatValue(second.best_time_of_day)}
          />
          <CompareRow
            label="Milk"
            leftVal={formatMilk(first.milk_recommended)}
            rightVal={formatMilk(second.milk_recommended)}
          />
          <CompareRow
            label="Brew Guide"
            leftVal={<CompareBrewCell tea={first} />}
            rightVal={<CompareBrewCell tea={second} />}
          />
        </div>
      )}
    </section>
  );
}
