// Horizontal scroll of popsicle-stick time chips.
export default function ScheduleStrip({ schedule }) {
  if (schedule.length === 0) return null;
  return (
    <div className="schedule-strip" role="list" aria-label="Party schedule">
      {schedule.map((row) => (
        <div key={row.id} className="stick-chip" role="listitem">
          <span className="stick-chip-time">{row.time}</span>
          <span className="stick-chip-title">{row.title}</span>
          {row.note && <span className="stick-chip-note">{row.note}</span>}
        </div>
      ))}
    </div>
  );
}
