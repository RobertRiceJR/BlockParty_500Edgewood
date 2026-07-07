import { computeReadiness, readinessLabel } from './readiness';

// A popsicle lying on its side, filling toward the stick as the block signs up.
export default function ReadinessMeter({ cards, households }) {
  const pct = computeReadiness(cards, households);
  const label = readinessLabel(pct);

  return (
    <section className="meter-card" aria-label="Party readiness meter">
      <div className="meter-head">
        <h2 className="meter-title">Party Readiness</h2>
        <span className="meter-score">{pct}%</span>
      </div>
      <div className="meter-pop">
        <div
          className="meter-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-valuetext={`${pct}% — ${label}`}
        >
          <div className="meter-fill" style={{ width: `${pct}%` }}>
            {pct > 6 && pct < 100 && <span className="meter-drip" aria-hidden="true" />}
          </div>
          {[25, 50, 75].map((m) => (
            <span
              key={m}
              className={`meter-tick${pct >= m ? ' meter-tick--passed' : ''}`}
              style={{ left: `${m}%` }}
              aria-hidden="true"
            />
          ))}
        </div>
        <div className="meter-stick" aria-hidden="true" />
      </div>
      <p className={`meter-label${pct >= 100 ? ' meter-label--ready' : ''}`}>{label}</p>
    </section>
  );
}
