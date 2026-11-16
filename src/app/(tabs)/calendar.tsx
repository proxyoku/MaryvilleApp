import { useData, useLoad } from '@/data/DataContext';
import { formatTime, ListGroup, LoadState, relativeDay, Row, SampleNote, SectionHeader, ToneIcon } from '@/ui/components';
import { Page } from '@/ui/Page';

export default function Calendar() {
  const { isSample } = useData();
  const schedule = useLoad((s) => s.schedule());

  return (
    <Page title="Calendar" subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}>
      {isSample ? <SampleNote text="Class schedule is sample data until the student records system is connected." /> : null}
      <SectionHeader title="Classes" />
      <ListGroup>
        <LoadState loading={schedule.loading} error={schedule.error} onRetry={schedule.reload} />
        {(schedule.data ?? []).map((c, i) => (
          <Row key={c.id} first={i === 0} title={`${c.course} · ${c.name}`} detail={`${relativeDay(c.startsAt)} ${formatTime(c.startsAt)} · ${c.location}`}
            left={<ToneIcon icon="clock" tone="blue" size={40} iconSize={18} />} />
        ))}
      </ListGroup>
    </Page>
  );
}
