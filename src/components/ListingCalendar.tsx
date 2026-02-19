import { useState, useMemo } from 'react';
import { Card, Typography, Button, Space, Modal, theme } from 'antd';
import { LeftOutlined, RightOutlined, PlusCircleOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import {
  getDayStatus,
  setDayStatus,
  getCalendarData,
  formatDateKey,
  getDaysInMonth,
  type DayStatus,
} from '../utils/calendarStorage';

const { Text } = Typography;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface ListingCalendarProps {
  listingKey: string;
  /** When status is changed, parent can refresh (e.g. re-read calendar state). */
  onStatusChange?: () => void;
}

export default function ListingCalendar({ listingKey, onStatusChange }: ListingCalendarProps) {
  const { token } = theme.useToken();
  const [currentMonth, setCurrentMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const [calendarState, setCalendarState] = useState<Record<string, Record<string, DayStatus>>>(getCalendarData);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const year = currentMonth.year();
  const month = currentMonth.month();
  const daysInMonth = useMemo(() => getDaysInMonth(year, month), [year, month]);

  // Build calendar grid: first row starts with the weekday of the 1st
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const leadingBlanks = firstDayOfWeek;

  const gridCells = useMemo(() => {
    const cells: { type: 'blank' | 'day'; date?: Date; dateKey?: string }[] = [];
    for (let i = 0; i < leadingBlanks; i++) cells.push({ type: 'blank' });
    for (const d of daysInMonth) {
      cells.push({ type: 'day', date: d, dateKey: formatDateKey(d) });
    }
    return cells;
  }, [leadingBlanks, daysInMonth]);

  const monthStats = useMemo(() => {
    let available = 0, booked = 0, blocked = 0;
    for (const cell of gridCells) {
      if (cell.type !== 'day' || !cell.dateKey) continue;
      const status = calendarState[listingKey]?.[cell.dateKey] ?? 'available';
      if (status === 'available') available++;
      else if (status === 'booked') booked++;
      else blocked++;
    }
    return { available, booked, blocked };
  }, [gridCells, calendarState, listingKey]);

  const todayKey = formatDateKey(new Date());

  const openModal = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setModalOpen(true);
  };

  const setStatusAndClose = (status: DayStatus) => {
    if (!selectedDateKey) return;
    setDayStatus(listingKey, selectedDateKey, status);
    setCalendarState(getCalendarData());
    onStatusChange?.();
    setModalOpen(false);
    setSelectedDateKey(null);
  };

  return (
    <>
      <style>{`
        .listing-calendar-status-btns .calendar-status-btn-available:hover,
        .listing-calendar-status-btns .calendar-status-btn-available:focus {
          border-color: var(--btn-available) !important;
          color: var(--btn-available) !important;
        }
        .listing-calendar-status-btns .calendar-status-btn-available:hover .anticon,
        .listing-calendar-status-btns .calendar-status-btn-available:focus .anticon {
          color: var(--btn-available) !important;
        }
        .listing-calendar-status-btns .calendar-status-btn-booked:hover,
        .listing-calendar-status-btns .calendar-status-btn-booked:focus {
          border-color: var(--btn-booked) !important;
          color: var(--btn-booked) !important;
        }
        .listing-calendar-status-btns .calendar-status-btn-booked:hover .anticon,
        .listing-calendar-status-btns .calendar-status-btn-booked:focus .anticon {
          color: var(--btn-booked) !important;
        }
        .listing-calendar-status-btns .calendar-status-btn-blocked:hover,
        .listing-calendar-status-btns .calendar-status-btn-blocked:focus {
          border-color: var(--btn-blocked) !important;
          color: var(--btn-blocked) !important;
        }
        .listing-calendar-status-btns .calendar-status-btn-blocked:hover .anticon,
        .listing-calendar-status-btns .calendar-status-btn-blocked:focus .anticon {
          color: var(--btn-blocked) !important;
        }
      `}</style>

      <Card size="small" style={{ marginTop: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <Typography.Text strong>Calendar — day status</Typography.Text>
          <Space>
            <Button
              type="text"
              size="small"
              icon={<LeftOutlined />}
              onClick={() => setCurrentMonth((m) => m.subtract(1, 'month'))}
              aria-label="Previous month"
            />
            <Text style={{ minWidth: 120, textAlign: 'center', display: 'inline-block' }}>
              {currentMonth.format('MMMM YYYY')}
            </Text>
            <Button
              type="text"
              size="small"
              icon={<RightOutlined />}
              onClick={() => setCurrentMonth((m) => m.add(1, 'month'))}
              aria-label="Next month"
            />
          </Space>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, textAlign: 'center' }}>
            {WEEKDAYS.map((wd) => (
              <div key={wd} style={{ fontSize: 11, color: token.colorTextSecondary, fontWeight: 600 }}>
                {wd}
              </div>
            ))}
            {gridCells.map((cell, i) => {
              if (cell.type === 'blank') {
                return <div key={`b-${i}`} style={{ aspectRatio: '1', minHeight: 28 }} />;
              }
              const dateKey = cell.dateKey!;
              const status = calendarState[listingKey]?.[dateKey] ?? 'available';
              const isToday = dateKey === todayKey;
              const color = status === 'booked' ? token.blue : status === 'blocked' ? token.red : token.green;
              const Icon =
                status === 'available' ? PlusCircleOutlined
                : status === 'booked' ? CheckCircleOutlined
                : CloseCircleOutlined;
              return (
                <div
                  key={dateKey}
                  role="button"
                  tabIndex={0}
                  onClick={() => openModal(dateKey)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openModal(dateKey); }}
                  title={`${cell.date!.getDate()} — ${status} (click to change)`}
                  style={{
                    aspectRatio: '1',
                    minHeight: 28,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    borderRadius: 4,
                    background: isToday ? `${token.colorPrimary}12` : undefined,
                  }}
                >
                  <span style={{ fontSize: 10, marginRight: 2 }}>{cell.date!.getDate()}</span>
                  <Icon style={{ fontSize: 14, color }} />
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${token.colorBorderSecondary}`, fontSize: 12, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Text strong>This month:</Text>
            <span style={{ color: token.green }}><PlusCircleOutlined /> {monthStats.available} available</span>
            <span style={{ color: token.blue }}><CheckCircleOutlined /> {monthStats.booked} booked</span>
            <span style={{ color: token.red }}><CloseCircleOutlined /> {monthStats.blocked} blocked</span>
          </div>
        </div>
      </Card>

      <Modal
        title="Set day status"
        open={modalOpen}
        onCancel={() => { setModalOpen(false); setSelectedDateKey(null); }}
        footer={null}
        destroyOnClose
        centered
      >
        {selectedDateKey && (
          <div
            className="listing-calendar-status-btns"
            style={{
              ['--btn-available' as string]: token.green,
              ['--btn-booked' as string]: token.blue,
              ['--btn-blocked' as string]: token.red,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <Text type="secondary">
              Choose status for this day
              {(() => {
                const [y, m, d] = selectedDateKey.split('-');
                const date = new Date(Number(y), Number(m) - 1, Number(d));
                return ` (${date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })})`;
              })()}
            </Text>
            <Space size="middle" wrap>
              <Button
                className="calendar-status-btn-available"
                type="default"
                icon={<PlusCircleOutlined style={{ color: token.green }} />}
                onClick={() => setStatusAndClose('available')}
              >
                Available
              </Button>
              <Button
                className="calendar-status-btn-booked"
                type="default"
                icon={<CheckCircleOutlined style={{ color: token.blue }} />}
                onClick={() => setStatusAndClose('booked')}
              >
                Booked
              </Button>
              <Button
                className="calendar-status-btn-blocked"
                type="default"
                icon={<CloseCircleOutlined style={{ color: token.red }} />}
                onClick={() => setStatusAndClose('blocked')}
              >
                Blocked
              </Button>
            </Space>
          </div>
        )}
      </Modal>
    </>
  );
}
