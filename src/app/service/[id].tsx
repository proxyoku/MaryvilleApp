import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';

import { config } from '@/config';
import {
  ADVISING, CAMPUS_CONTACTS, COURSE_MATERIALS, DINING_SERVICES_PHONE, DINING_SPOTS, EVENTS_NEWS_URL, HEALTH, hoursNotice, LAST_CHECKED, LIBRARY,
  PUBLIC_SAFETY, SAFETY_CONTACTS, STUDENT_SERVICE_CENTER, TECH_HELP, type Contact,
} from '@/data/maryville';
import { useData, useLoad } from '@/data/DataContext';
import { isServiceId, SERVICES, type ServiceId } from '@/home/services';
import { Button, Card, formatTime, ListGroup, LoadState, Pill, relativeDay, Row, SampleNote, ToneIcon } from '@/ui/components';
import { useTheme } from '@/ui/theme';

/** One screen per service. Services without a screen yet show a "coming soon" card. */
export default function ServiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const { isSample } = useData();
  if (!isServiceId(id)) return <Redirect href="/" />;
  const s = SERVICES[id];
  const Body = BODIES[id];

  return (
    <>
      <Stack.Screen options={{ title: s.name }} />
      <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <ToneIcon icon={s.icon} tone={s.tone} size={48} />
          <Text style={{ color: t.muted, fontSize: 14, flex: 1 }}>{s.description}</Text>
        </View>
        {Body ? (
          <>
            {isSample && SAMPLE_SERVICES.includes(id) ? <SampleNote text={`${s.name} shows sample data until Maryville systems are connected.`} /> : null}
            <Body />
          </>
        ) : (
          <ComingSoon id={id} />
        )}
      </ScrollView>
    </>
  );
}

function ComingSoon({ id }: { id: ServiceId }) {
  const t = useTheme();
  return (
    <Card>
      <Text style={{ color: t.text, fontWeight: '700', fontSize: 15 }}>Coming soon</Text>
      <Text style={{ color: t.muted, fontSize: 13, marginTop: 4, lineHeight: 19 }}>
        {SERVICES[id].name} will connect here once the right Maryville office shares its data or link.
      </Text>
    </Card>
  );
}

function OpenLink({ url, label }: { url: string; label: string }) {
  const t = useTheme();
  if (!url) return <Text style={{ color: t.muted, fontSize: 12.5 }}>Link not set yet. Add it in .env.local.</Text>;
  return <Button label={label} onPress={() => Linking.openURL(url)} />;
}

function Canvas() {
  const assignments = useLoad((s) => s.assignments());
  const grades = useLoad((s) => s.grades());
  const t = useTheme();
  return (
    <>
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Upcoming</Text>
      <ListGroup>
        <LoadState loading={assignments.loading} error={assignments.error} onRetry={assignments.reload} />
        {(assignments.data ?? []).map((a, i) => {
          const day = relativeDay(a.dueAt);
          return <Row key={a.id} first={i === 0} title={a.title} detail={`${a.course} · ${day} ${formatTime(a.dueAt)}`}
            onPress={a.url ? () => Linking.openURL(a.url!) : undefined}
            right={<Pill label={day} kind={day === 'Today' ? 'warn' : 'off'} />} />;
        })}
      </ListGroup>
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Grades</Text>
      <ListGroup>
        <LoadState loading={grades.loading} error={grades.error} onRetry={grades.reload} />
        {(grades.data ?? []).map((g, i) => (
          <Row key={g.course} first={i === 0} title={g.course} detail={g.name} right={<Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>{g.grade}</Text>} />
        ))}
      </ListGroup>
      <OpenLink url={config.links.canvas} label="Open Canvas" />
    </>
  );
}

function Dining() {
  const dining = useLoad((s) => s.dining());
  const balances = useLoad((s) => s.balances());
  const t = useTheme();
  const notice = hoursNotice();
  return (
    <>
      {notice ? <SampleNote text={notice} /> : null}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Stat label="Dining Dollars" value={balances.data ? `$${balances.data.diningDollars.toFixed(2)}` : '—'} />
        <Stat label="Meal swipes left" value={balances.data ? String(balances.data.mealSwipesLeft) : '—'} />
      </View>
      <Text style={{ color: t.muted, fontSize: 12 }}>Balances above are sample data until the campus card system is connected.</Text>
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Right now</Text>
      <ListGroup>
        <LoadState loading={dining.loading} error={dining.error} onRetry={dining.reload} />
        {(dining.data ?? []).map((d, i) => (
          <Row key={d.id} first={i === 0} title={d.name} detail={d.detail}
            right={<Pill label={d.status === 'open' ? 'Open' : 'Closed'} kind={d.status === 'open' ? 'ok' : 'off'} />} />
        ))}
      </ListGroup>
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Weekly hours</Text>
      <ListGroup>
        {DINING_SPOTS.map((d, i) => (
          <Row key={d.id} first={i === 0} title={d.name} detail={[d.where, ...d.summary].join('\n')} detailLines={5} />
        ))}
      </ListGroup>
      <Source text="Hours from Fresh Ideas (Maryville dining). Holiday hours differ in December and January." />
      <ContactList contacts={[{ name: 'Dining Services', phone: DINING_SERVICES_PHONE }]} />
    </>
  );
}

function Parking() {
  const parking = useLoad((s) => s.parking());
  return (
    <ListGroup>
      <LoadState loading={parking.loading} error={parking.error} onRetry={parking.reload} />
      {(parking.data ?? []).map((p, i) => (
        <Row key={p.id} first={i === 0} title={p.name} detail={`${p.open} of ${p.capacity} spaces open`}
          right={<Pill label={p.open === 0 ? 'Full' : p.open < 15 ? 'Filling' : 'Open'} kind={p.open === 0 ? 'off' : p.open < 15 ? 'warn' : 'ok'} />} />
      ))}
    </ListGroup>
  );
}

function Events() {
  const events = useLoad((s) => s.events());
  const t = useTheme();
  return (
    <>
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Recent event news</Text>
      <ListGroup>
        <LoadState loading={events.loading} error={events.error} onRetry={events.reload} />
        {(events.data ?? []).map((e, i) => (
          <Row key={e.id} first={i === 0} title={e.title}
            detail={`${new Date(e.startsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${e.location}`}
            onPress={e.url ? () => Linking.openURL(e.url!) : undefined} />
        ))}
      </ListGroup>
      <Source text="From Maryville News. An upcoming-events calendar will appear here once Student Engagement shares one." />
      <OpenLink url={config.links.events || EVENTS_NEWS_URL} label="More on Maryville News" />
    </>
  );
}

function WorkOrder() {
  const t = useTheme();
  return (
    <>
      <Card style={{ gap: 12 }}>
        <Text style={{ color: t.text, fontSize: 14, lineHeight: 20 }}>
          Report a maintenance problem in your room or residence hall. For anything urgent (flooding, no heat, a lockout), call.
        </Text>
        {config.links.workOrder ? <OpenLink url={config.links.workOrder} label="Open work order form" /> : null}
      </Card>
      <ContactList contacts={CAMPUS_CONTACTS.filter((c) => /Residential|Facilities/.test(c.name))} />
      <Source text="Maryville’s online work order form isn’t public. Add its link here once Residential Life shares it." />
    </>
  );
}

function Health() {
  const t = useTheme();
  const { studentHealth: h, counseling: c } = HEALTH;
  return (
    <>
      <Card style={{ gap: 4 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Student Health</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>{h.hours}</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>{h.where}</Text>
      </Card>
      <Card style={{ gap: 4 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Counseling and Mental Health</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>{c.hours}</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>{c.where}</Text>
      </Card>
      <Button label="Schedule an appointment" onPress={() => Linking.openURL(HEALTH.bookingUrl)} />
      <ContactList contacts={[
        { name: '24/7 counseling support line', phone: c.crisisLine },
        { name: 'Student Health', phone: h.phone, note: h.email },
        { name: 'Counseling', phone: c.phone, note: c.email },
      ]} />
      <Source text="From Maryville Student Health and Counseling Services." />
    </>
  );
}

function Safety() {
  const t = useTheme();
  return (
    <>
      <Card style={{ gap: 10 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Need help now?</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
          Call 911 for police, fire or medical emergencies. For anything else on campus, Public Safety answers 24 hours a day, every day of the year.
        </Text>
        <Button label="Call 911" onPress={() => call('911')} accessibilityHint="Calls emergency services" />
        <Button label="Call Public Safety" variant="secondary" onPress={() => call(PUBLIC_SAFETY.phone)}
          accessibilityHint={`Calls Maryville Public Safety at ${PUBLIC_SAFETY.phone}`} />
      </Card>
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>What Public Safety can help with</Text>
      <ListGroup>
        {PUBLIC_SAFETY.services.map((s, i) => (
          <Row key={s.title} first={i === 0} title={s.title} detail={s.detail} detailLines={4} />
        ))}
      </ListGroup>
      <Text style={{ color: t.muted, fontSize: 13 }}>Public Safety’s office is in {PUBLIC_SAFETY.where}.</Text>
      <ShowOnMap building={PUBLIC_SAFETY.buildingId} />
      <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Emergency numbers</Text>
      <ContactList contacts={SAFETY_CONTACTS} />
      <Source text="From Maryville Public Safety’s website and emergency numbers page." />
    </>
  );
}

/** Opens the phone dialer. Keeps only digits so "314-529-9500" becomes tel:3145299500. */
function call(phone: string) {
  Linking.openURL(`tel:${phone.replace(/[^0-9]/g, '')}`);
}

function Library() {
  const t = useTheme();
  return (
    <>
      <Card style={{ gap: 4 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>University Library</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>{LIBRARY.address}</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>Starbucks and Counseling are in the library.</Text>
      </Card>
      <ShowOnMap building="library" />
      <Button label="Ask a Librarian" onPress={() => Linking.openURL(LIBRARY.askUrl)} />
      <Button label="Library website" variant="secondary" onPress={() => Linking.openURL(LIBRARY.url)} />
      <ContactList contacts={[{ name: 'Library', phone: LIBRARY.phone, note: LIBRARY.email }]} />
      <Source text="Hours aren’t published on the library site. Ask the library for a feed or page to show them here." />
    </>
  );
}

function Gym() {
  const t = useTheme();
  return (
    <>
      <Card style={{ gap: 4 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>John E. and Adaline Simon Athletic Center</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>Building 8 on the campus map.</Text>
      </Card>
      <ShowOnMap building="simon" />
      <Source text="Fitness center hours aren’t posted on Maryville’s public site. Ask Athletics for them, or for a live capacity feed." />
    </>
  );
}

function Advising() {
  const t = useTheme();
  const ssc = STUDENT_SERVICE_CENTER;
  return (
    <>
      <Card style={{ gap: 6 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Life Coaching</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
          Every first-year student is assigned a life coach, who also serves as their academic adviser. Coaches help with academic and career planning and the move to college life. They’re in the {ADVISING.lifeCoachWhere}.
        </Text>
      </Card>
      <Button label="Email Life Coaching" onPress={() => Linking.openURL(`mailto:${ADVISING.lifeCoachEmail}`)}
        accessibilityHint={`Opens an email to ${ADVISING.lifeCoachEmail}`} />
      <Button label="Find your life coach" variant="secondary" onPress={() => Linking.openURL(ADVISING.lifeCoachingUrl)} />
      <Card style={{ gap: 4 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Student Service Center</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>Registration, records, financial aid and your student account, all in one place.</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>{ssc.where} · {ssc.hours}</Text>
      </Card>
      <ContactList contacts={[{ name: 'Student Service Center', phone: ssc.phone, note: ssc.email }]} />
      <ShowOnMap building={ssc.buildingId} />
      <Source text="From Maryville Student Success and the Student Service Center." />
    </>
  );
}

function Bookstore() {
  const t = useTheme();
  return (
    <>
      <Card style={{ gap: 6 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Textbooks and course materials</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
          Look up the books for each of your courses. For many programs, textbooks are included in Maryville’s One Fee, so check before you buy.
        </Text>
      </Card>
      <Button label="Find my course materials" onPress={() => Linking.openURL(COURSE_MATERIALS.url)} />
      <Button label="Is my textbook included?" variant="secondary" onPress={() => Linking.openURL(COURSE_MATERIALS.textbookProgramUrl)} />
      <Card style={{ gap: 4 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>The M Store</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>Maryville’s campus store for Saints apparel, gifts and supplies.</Text>
      </Card>
      <Source text="From Maryville’s course materials and textbook program pages." />
    </>
  );
}

function TechHelp() {
  const t = useTheme();
  return (
    <>
      <Card style={{ gap: 6 }}>
        <Text style={{ color: t.text, fontWeight: '800', fontSize: 16 }}>Maryville Help Desk</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
          Help with getting on campus Wi-Fi, your Maryville email and login, Canvas, and other technology for class.
        </Text>
      </Card>
      <Button label="Get tech support" onPress={() => Linking.openURL(TECH_HELP.url)} />
      <Button label="Email login help" variant="secondary" onPress={() => Linking.openURL(TECH_HELP.emailHelpUrl)} />
      <Source text="From Maryville’s technology support pages." />
    </>
  );
}

function ContactList({ contacts }: { contacts: Contact[] }) {
  const t = useTheme();
  return (
    <ListGroup>
      {contacts.map((c, i) => {
        const dialable = c.phone.replace(/[^0-9]/g, '').length >= 3 && !c.note?.startsWith('Extension');
        return (
          <Row key={c.name} first={i === 0} title={c.name} detail={c.note ? `${c.phone} · ${c.note}` : c.phone}
            onPress={dialable ? () => call(c.phone) : undefined}
            accessibilityHint={dialable ? `Calls ${c.name}` : undefined}
            right={dialable ? <Text style={{ color: t.accentText, fontWeight: '700', fontSize: 13 }}>Call</Text> : undefined} />
        );
      })}
    </ListGroup>
  );
}

function ShowOnMap({ building }: { building: string }) {
  const router = useRouter();
  return <Button label="Show on campus map" variant="secondary" onPress={() => router.navigate({ pathname: '/map', params: { building } })} />;
}

function Source({ text }: { text: string }) {
  const t = useTheme();
  return <Text style={{ color: t.muted, fontSize: 12, lineHeight: 17 }}>{text} Checked {LAST_CHECKED}.</Text>;
}

function Stat({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1 }}>
      <Text style={{ color: t.muted, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] }}>{value}</Text>
    </Card>
  );
}

const BODIES: Partial<Record<ServiceId, () => ReactNode>> = {
  canvas: Canvas,
  dining: Dining,
  parking: Parking,
  events: Events,
  workorder: WorkOrder,
  health: Health,
  safety: Safety,
  library: Library,
  gym: Gym,
  advising: Advising,
  bookstore: Bookstore,
  techhelp: TechHelp,
};

/** Services whose page shows sample (not real) data. */
const SAMPLE_SERVICES: ServiceId[] = ['canvas', 'parking'];
