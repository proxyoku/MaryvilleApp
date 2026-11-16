import { ScrollView } from 'react-native';

import { useLoad } from '@/data/DataContext';
import { ListGroup, LoadState, Row, ToneIcon } from '@/ui/components';
import { useTheme } from '@/ui/theme';

export default function Notifications() {
  const t = useTheme();
  const notices = useLoad((s) => s.notices());
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16 }}>
      <ListGroup>
        <LoadState loading={notices.loading} error={notices.error} onRetry={notices.reload} />
        {(notices.data ?? []).map((n, i) => (
          <Row key={n.id} first={i === 0} title={n.title} detail={n.detail} left={<ToneIcon icon="bell" tone="amber" size={40} iconSize={18} />} />
        ))}
        {notices.data?.length === 0 ? <Row first title="You’re all caught up" /> : null}
      </ListGroup>
    </ScrollView>
  );
}
