// The rain-date call. Full-width, above everything, only when the party
// is NOT simply "on". People check the board — this is the announcement.
export default function StatusBanner({ settings }) {
  const status = settings.party_status;
  if (!status || status === 'on') return null;

  const rescheduled = status === 'rescheduled';
  // The new date lives in rain_date once the admin makes the call;
  // fall back to party_date if they edited that instead.
  const rawDate = settings.rain_date && settings.rain_date !== 'TBD' ? settings.rain_date : settings.party_date;

  return (
    <div className={`status-banner status-banner--${status}`} role="status">
      <p className="status-banner-title">{rescheduled ? '📅 NEW DATE!' : '☔ RAIN CHECK!'}</p>
      {rescheduled && rawDate && (
        <p className="status-banner-date">We&apos;re on for {rawDate}</p>
      )}
      {settings.status_message && <p className="status-banner-msg">{settings.status_message}</p>}
    </div>
  );
}
