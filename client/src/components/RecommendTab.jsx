import { useMemo, useState } from 'react';
import { getTeaKey } from '../utils/format.js';
import ChiyaSommelier from './ChiyaSommelier.jsx';
import TeaResultCard from './TeaResultCard.jsx';

export default function RecommendTab({ teas = [], savedKeys = [], onToggleBookmark = null }) {
  const [selectedTeaItem, setSelectedTeaItem] = useState(null);
  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);

  if (selectedTeaItem?.tea) {
    return (
      <div className="tab-stack">
        <div className="result-page-nav">
          <button
            type="button"
            className="btn btn-secondary back-btn"
            onClick={() => setSelectedTeaItem(null)}
          >
            &larr; Back to Chiya Sommelier
          </button>
        </div>

        <TeaResultCard
          tea={selectedTeaItem.tea}
          teas={teas}
          sourceLabel={selectedTeaItem.sourceLabel}
          isSaved={savedSet.has(getTeaKey(selectedTeaItem.tea))}
          onToggleBookmark={onToggleBookmark}
          onSelectTea={(nextTea) =>
            setSelectedTeaItem({ tea: nextTea, sourceLabel: 'Chiya Concierge' })
          }
        />
      </div>
    );
  }

  return (
    <div className="tab-stack">
      <ChiyaSommelier
        teas={teas}
        savedKeys={savedKeys}
        onToggleBookmark={onToggleBookmark}
        mode="tab"
        onSelectTea={(tea, sourceLabel = 'Chiya Sommelier') =>
          setSelectedTeaItem({ tea, sourceLabel })
        }
      />
    </div>
  );
}
