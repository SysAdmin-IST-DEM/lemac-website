// Builds the iCalendar (RFC 5545) feed with the shifts of one monitor

export interface CalendarShift {
  id: number;
  entry: Date;
  exit: Date;
}

function escapeText(text: string) {
  return text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');
}

function formatDate(date: Date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

// All-day events have a date with no time zone, so use the day in Lisbon
function formatDay(date: Date) {
  return date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' }).replace(/-/g, '');
}

// Lines can't be longer than 75 bytes; the rest continues in a new line that starts with a space
function foldLine(line: string) {
  let folded = '';
  let length = 0;
  for (const char of line) {
    const size = Buffer.byteLength(char);
    if (length + size > 75) {
      folded += '\r\n ';
      length = 1;
    }
    folded += char;
    length += size;
  }
  return folded;
}

export function buildScheduleCalendar(name: string, shifts: CalendarShift[], expiresAt: Date, now = new Date()) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LEMAC//Monitors Schedule//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeText(`LEMAC - ${name}`)}`,
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    ...shifts.flatMap((shift) => [
      'BEGIN:VEVENT',
      `UID:monitor-schedule-${shift.id}@lemac`,
      `DTSTAMP:${formatDate(now)}`,
      `DTSTART:${formatDate(shift.entry)}`,
      `DTEND:${formatDate(shift.exit)}`,
      'SUMMARY:LEMAC',
      `LOCATION:${escapeText('LEMAC, Pavilhão de Mecânica II')}`,
      'END:VEVENT',
    ]),
    // Reminder on the day the link expires, since the calendar stops updating after that
    'BEGIN:VEVENT',
    `UID:calendar-link-expiry-${formatDate(expiresAt)}@lemac`,
    `DTSTAMP:${formatDate(now)}`,
    `DTSTART;VALUE=DATE:${formatDay(expiresAt)}`,
    'SUMMARY:Renovar link do calendário LEMAC',
    `DESCRIPTION:${escapeText(
      'O link deste calendário expira hoje e os turnos deixam de ser atualizados. ' +
      'Gera um novo link no site do LEMAC, em "Monitor\'s Schedule" > "My Calendar Link", e volta a subscrever.'
    )}`,
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.map((line) => `${foldLine(line)}\r\n`).join('');
}
