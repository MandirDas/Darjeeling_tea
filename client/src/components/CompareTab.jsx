import { useEffect, useMemo, useState } from 'react';
import { formatList, formatValue, isUnverified, toRating } from '../utils/format.js';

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
        <h2 className="card-title">First vs Second Flush</h2>
        <p className="card-subtitle">
          Add both a First Flush and Second Flush row for an estate in <code>data/teas.json</code> to
          compare them side by side.
        </p>
      </section>
    );
  }

  const first = pair?.first;
  const second = pair?.second;

  const formatMilk = (val) => {
    if (isUnverified(val)) return 'Not available';
    return String(val).toLowerCase() === 'yes' ? 'With milk' : 'No milk';
  };

  const formatScore = (val) => {
    const r = toRating(val);
    return r ? `${r}/5` : 'Not available';
  };

  const formatBrewGuide = (tea) => {
    const parts = [
      !isUnverified(tea.brew_temp_c) ? `${tea.brew_temp_c}°C` : null,
      !isUnverified(tea.brew_time_min) ? `${tea.brew_time_min} min` : null,
      !isUnverified(tea.grams_per_cup) ? `${tea.grams_per_cup} g` : null,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : 'Not available';
  };

  return (
    <section className="card">
      <h2 className="card-title">First vs Second Flush</h2>
      <p className="card-subtitle">
        Compare harvest character side-by-side for one estate.
      </p>

      {comparableEstates.length > 1 && (
        <label className="picker-field compare-picker">
          <span>Estate</span>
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
            </div>
            <div className="compare-col-title">
              <span className="flush-pill">Second Flush</span>
              <strong>{second.estate}</strong>
            </div>
          </div>

          <CompareRow
            label="Flavor Notes"
            leftVal={formatList(first.flavor_notes).join(', ') || 'Not available'}
            rightVal={formatList(second.flavor_notes).join(', ') || 'Not available'}
          />
          <CompareRow
            label="Aroma"
            leftVal={formatValue(first.aroma)}
            rightVal={formatValue(second.aroma)}
          />
          <CompareRow
            label="Liquor Colour"
            leftVal={formatValue(first.liquor_color)}
            rightVal={formatValue(second.liquor_color)}
          />
          <CompareRow
            label="Strength"
            leftVal={formatScore(first.strength_1to5)}
            rightVal={formatScore(second.strength_1to5)}
          />
          <CompareRow
            label="Astringency"
            leftVal={formatScore(first.astringency_1to5)}
            rightVal={formatScore(second.astringency_1to5)}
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
            leftVal={formatBrewGuide(first)}
            rightVal={formatBrewGuide(second)}
          />
        </div>
      )}
    </section>
  );
}
