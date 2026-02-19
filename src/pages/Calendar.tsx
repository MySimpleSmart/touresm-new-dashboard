import { useState, useEffect, useMemo } from 'react';
import { Typography, Table, theme, Card, Tag, DatePicker, Input, Space, Segmented, Select, Modal, Button } from 'antd';
import { CalendarOutlined, PlusCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, SearchOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { loadListings } from '../utils/listingStorage';
import type { StoredListing } from '../utils/listingStorage';
import {
  formatDateKey,
  getCalendarData,
  setDayStatus,
  getDaysInMonth,
  type DayStatus,
} from '../utils/calendarStorage';

const { Title, Text } = Typography;

type ViewMode = 'weekly' | 'fortnightly' | 'monthly';

export default function Calendar() {
  const { token } = theme.useToken();
  const [listings, setListings] = useState<StoredListing[]>([]);
  const [calendarState, setCalendarState] = useState<Record<string, Record<string, DayStatus>>>(getCalendarData);
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(() => dayjs().startOf('month'));
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Draft' | 'Published'>('Published');
  const [viewMode, setViewMode] = useState<ViewMode>('monthly');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ listingKey: string; dateKey: string } | null>(null);

  useEffect(() => {
    setListings(loadListings());
  }, []);

  const listingsByStatus = useMemo(() => {
    if (statusFilter === 'all') return listings;
    return listings.filter((l) => l.status === statusFilter);
  }, [listings, statusFilter]);

  const filteredListings = useMemo(() => {
    if (!searchQuery.trim()) return listingsByStatus;
    const q = searchQuery.trim().toLowerCase();
    return listingsByStatus.filter(
      (l) => l.name.toLowerCase().includes(q) || l.key.toLowerCase().includes(q)
    );
  }, [listingsByStatus, searchQuery]);

  const days = useMemo(() => {
    const y = selectedMonth.year();
    const m = selectedMonth.month();
    const allDays = getDaysInMonth(y, m);
    if (viewMode === 'weekly') return allDays.slice(0, 7);
    if (viewMode === 'fortnightly') return allDays.slice(0, 14);
    return allDays;
  }, [selectedMonth, viewMode]);

  const dateKeys = useMemo(() => days.map((d) => formatDateKey(d)), [days]);

  const listingStats = useMemo(() => {
    const map: Record<string, { available: number; booked: number; blocked: number }> = {};
    for (const listing of filteredListings) {
      let available = 0, booked = 0, blocked = 0;
      for (const dateKey of dateKeys) {
        const status = calendarState[listing.key]?.[dateKey] ?? 'available';
        if (status === 'available') available++;
        else if (status === 'booked') booked++;
        else blocked++;
      }
      map[listing.key] = { available, booked, blocked };
    }
    return map;
  }, [filteredListings, dateKeys, calendarState]);

  const totalStats = useMemo(() => {
    let available = 0, booked = 0, blocked = 0;
    for (const s of Object.values(listingStats)) {
      available += s.available;
      booked += s.booked;
      blocked += s.blocked;
    }
    return { available, booked, blocked };
  }, [listingStats]);

  const openStatusModal = (listingKey: string, dateKey: string) => {
    setSelectedCell({ listingKey, dateKey });
    setStatusModalOpen(true);
  };

  const setStatusAndClose = (status: DayStatus) => {
    if (!selectedCell) return;
    setDayStatus(selectedCell.listingKey, selectedCell.dateKey, status);
    setCalendarState(getCalendarData());
    setStatusModalOpen(false);
    setSelectedCell(null);
  };

  const columns = useMemo(() => {
    const todayKey = formatDateKey(new Date());
    const dayCols = days.map((d) => {
      const dateKey = formatDateKey(d);
      const isToday = dateKey === todayKey;
      return {
        title: (
          <div style={{ textAlign: 'center', whiteSpace: 'nowrap', fontSize: 11 }}>
            <div style={{ color: token.colorTextSecondary }}>{d.toLocaleDateString(undefined, { weekday: 'short' })}</div>
            <div style={{ fontWeight: 600 }}>{d.getDate()} {d.toLocaleDateString(undefined, { month: 'short' })}</div>
          </div>
        ),
        dataIndex: dateKey,
        key: dateKey,
        width: 56,
        align: 'center' as const,
        ...(isToday && {
          onHeaderCell: () => ({ className: 'calendar-today-col' }),
          onCell: () => ({ className: 'calendar-today-col' }),
        }),
        render: (_: unknown, record: StoredListing) => {
          const status = calendarState[record.key]?.[dateKey] ?? 'available';
          const color = status === 'booked' ? token.blue : status === 'blocked' ? token.red : token.green;
          const Icon =
            status === 'available' ? PlusCircleOutlined
            : status === 'booked' ? CheckCircleOutlined
            : CloseCircleOutlined;
          return (
            <div
              role="button"
              tabIndex={0}
              onClick={() => openStatusModal(record.key, dateKey)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openStatusModal(record.key, dateKey);
              }}
              style={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title={`${status} — click to change`}
            >
              <Icon style={{ fontSize: 20, color }} />
            </div>
          );
        },
      };
    });
    return [
      {
        title: 'Listings',
        dataIndex: 'name',
        key: 'name',
        fixed: 'left' as const,
        width: 200,
        render: (name: string, record: StoredListing) => {
          const size = (record.data?.size as string) || '—';
          const sizeLabel = typeof size === 'string' ? size.charAt(0).toUpperCase() + size.slice(1) : '—';
          return (
            <div>
              <Text strong ellipsis style={{ display: 'block' }}>{name}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>{record.key}</Text>
              <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                <Tag color={record.status === 'Published' ? 'green' : 'default'} style={{ margin: 0, fontSize: 10 }}>
                  {record.status}
                </Tag>
                <Tag color="blue" style={{ margin: 0, fontSize: 10 }}>
                  {sizeLabel}
                </Tag>
              </div>
            </div>
          );
        },
      },
      {
        title: 'Stats',
        key: 'stats',
        width: 120,
        align: 'left' as const,
        render: (_: unknown, record: StoredListing) => {
          const s = listingStats[record.key];
          if (!s) return '—';
          return (
            <div style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'flex-start' }}>
              <span style={{ color: token.green }}><PlusCircleOutlined /> {s.available}</span>
              <span style={{ color: token.blue }}><CheckCircleOutlined /> {s.booked}</span>
              <span style={{ color: token.red }}><CloseCircleOutlined /> {s.blocked}</span>
            </div>
          );
        },
      },
      ...dayCols,
    ];
  }, [days, calendarState, token, listingStats]);

  return (
    <>
      <style>{`
        .calendar-status-btns .calendar-status-btn-available:hover,
        .calendar-status-btns .calendar-status-btn-available:focus {
          border-color: var(--btn-available) !important;
          color: var(--btn-available) !important;
        }
        .calendar-status-btns .calendar-status-btn-available:hover .anticon,
        .calendar-status-btns .calendar-status-btn-available:focus .anticon {
          color: var(--btn-available) !important;
        }
        .calendar-status-btns .calendar-status-btn-booked:hover,
        .calendar-status-btns .calendar-status-btn-booked:focus {
          border-color: var(--btn-booked) !important;
          color: var(--btn-booked) !important;
        }
        .calendar-status-btns .calendar-status-btn-booked:hover .anticon,
        .calendar-status-btns .calendar-status-btn-booked:focus .anticon {
          color: var(--btn-booked) !important;
        }
        .calendar-status-btns .calendar-status-btn-blocked:hover,
        .calendar-status-btns .calendar-status-btn-blocked:focus {
          border-color: var(--btn-blocked) !important;
          color: var(--btn-blocked) !important;
        }
        .calendar-status-btns .calendar-status-btn-blocked:hover .anticon,
        .calendar-status-btns .calendar-status-btn-blocked:focus .anticon {
          color: var(--btn-blocked) !important;
        }
      `}</style>
      <Title level={4} style={{ marginTop: 0, marginBottom: 16 }}>
        <CalendarOutlined style={{ marginRight: 8 }} />
        Calendar
      </Title>

      <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <Space wrap>
          <DatePicker
            picker="month"
            value={selectedMonth}
            onChange={(d) => d && setSelectedMonth(d.startOf('month'))}
            allowClear={false}
          />
          <Segmented
            options={[
              { label: 'Weekly', value: 'weekly' },
              { label: 'Fortnightly', value: 'fortnightly' },
              { label: 'Monthly', value: 'monthly' },
            ]}
            value={viewMode}
            onChange={(v) => setViewMode(v as ViewMode)}
          />
          <Select
            placeholder="Status"
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as 'all' | 'Draft' | 'Published')}
            options={[
              { label: 'Published', value: 'Published' },
              { label: 'Draft', value: 'Draft' },
              { label: 'All', value: 'all' },
            ]}
            style={{ width: 120 }}
          />
          <Input
            placeholder="Search listings by name or ID..."
            prefix={<SearchOutlined />}
            allowClear
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: 260 }}
          />
        </Space>
      </div>

      {filteredListings.length > 0 && (
        <div style={{ marginBottom: 16, padding: '12px 16px', background: token.colorFillQuaternary, borderRadius: token.borderRadius, display: 'inline-flex', gap: 24, flexWrap: 'wrap' }}>
          <Text strong>Period summary:</Text>
          <span style={{ color: token.green, display: 'flex', alignItems: 'center', gap: 6 }}>
            <PlusCircleOutlined /> {totalStats.available} available
          </span>
          <span style={{ color: token.blue, display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircleOutlined /> {totalStats.booked} booked
          </span>
          <span style={{ color: token.red, display: 'flex', alignItems: 'center', gap: 6 }}>
            <CloseCircleOutlined /> {totalStats.blocked} blocked
          </span>
        </div>
      )}

      <Card
        className="calendar-timeline-wrapper"
        style={{ ['--calendar-divider' as string]: token.colorBorder, ['--calendar-today-bg' as string]: `${token.colorPrimary}12` }}
      >
        <style>{`
          .calendar-timeline-wrapper .calendar-today-col {
            background: var(--calendar-today-bg, rgba(237, 28, 60, 0.08)) !important;
          }
          .calendar-timeline-wrapper table > thead > tr > th,
          .calendar-timeline-wrapper table > tbody > tr > td,
          .calendar-timeline-wrapper .ant-table-thead > tr > th,
          .calendar-timeline-wrapper .ant-table-tbody > tr > td {
            border-right: none !important;
            background-image: radial-gradient(circle at 100% 50%, var(--calendar-divider, #d9d9d9) 1px, transparent 1px) !important;
            background-size: 8px 8px !important;
            background-position: right center !important;
            background-repeat: repeat-y !important;
          }
          .calendar-timeline-wrapper table > thead > tr > th:last-child,
          .calendar-timeline-wrapper table > tbody > tr > td:last-child,
          .calendar-timeline-wrapper .ant-table-thead > tr > th:last-child,
          .calendar-timeline-wrapper .ant-table-tbody > tr > td:last-child {
            background-image: none !important;
          }
        `}</style>
        {listingsByStatus.length === 0 ? (
          <Text type="secondary">No listings match the status filter.</Text>
        ) : filteredListings.length === 0 ? (
          <Text type="secondary">No listings match your search.</Text>
        ) : (
          <Table
            dataSource={filteredListings}
            columns={columns}
            rowKey="key"
            pagination={false}
            size="small"
            scroll={{ x: 320 + days.length * 56 }}
          />
        )}
      </Card>

      <Modal
        title="Set day status"
        open={statusModalOpen}
        onCancel={() => { setStatusModalOpen(false); setSelectedCell(null); }}
        footer={null}
        destroyOnClose
        centered
      >
        {selectedCell && (
          <div
            className="calendar-status-btns"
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
                const [y, m, d] = selectedCell.dateKey.split('-');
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
