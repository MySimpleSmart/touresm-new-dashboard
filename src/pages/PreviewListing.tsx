import { useEffect, useState, useRef } from 'react';
import { useNavigate, useBlocker } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Space,
  Image,
  Tag,
  Divider,
  Empty,
  message,
  Modal,
  Tabs,
} from 'antd';
import { ArrowLeftOutlined, SaveOutlined, EditOutlined, CheckCircleOutlined } from '@ant-design/icons';
import type { StoredListing } from '../utils/listingStorage';
import { addListing, updateListing, getListingById } from '../utils/listingStorage';
import { PREVIEW_DRAFT_KEY } from '../constants/listingRules';
import {
  getLabel,
  rentalPeriodOptions,
  categoryOptions,
  sizeOptions,
  periodOptions,
  locationParentOptions,
  locationChildrenByParent,
  amenityOptions,
  chargeTypeOptions,
} from '../constants/listingOptions';

const { Title, Text } = Typography;

const SECTION_STYLE: React.CSSProperties = {
  marginTop: 24,
  marginBottom: 0,
};

const SECTION_CONTENT_STYLE: React.CSSProperties = {
  marginTop: 12,
};

function getLocationLabel(parent: string | undefined, child: string | undefined): string {
  if (!parent) return '';
  const parentOpt = locationParentOptions.find((o) => o.value === parent);
  const parentLabel = parentOpt?.label ?? parent;
  if (!child) return parentLabel;
  const children = locationChildrenByParent[parent] ?? [];
  const childOpt = children.find((o) => o.value === child);
  const childLabel = childOpt?.label ?? child;
  return `${parentLabel} → ${childLabel}`;
}

function formatTimeDisplay(val: unknown): string {
  if (val == null) return '';
  if (typeof val === 'string') {
    const m = val.match(/(\d{1,2}):(\d{2})/);
    if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
    try {
      const d = new Date(val);
      if (!isNaN(d.getTime())) {
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
    } catch {
      // ignore
    }
  }
  if (typeof val === 'object' && val !== null && '$d' in val) {
    const d = (val as { $d?: Date }).$d;
    if (d instanceof Date) {
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
  }
  return String(val);
}

function getAmenityLabels(values: string[] | undefined): string[] {
  if (!Array.isArray(values) || values.length === 0) return [];
  return values
    .map((v) => getLabel(v, amenityOptions))
    .filter(Boolean);
}

export default function PreviewListing() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<StoredListing | null>(null);
  const hasSavedRef = useRef(false);

  const blocker = useBlocker(
    ({ nextLocation }) =>
      !hasSavedRef.current &&
      draft != null &&
      nextLocation != null &&
      nextLocation.pathname !== '/listings/add'
  );
  useEffect(() => {
    if (blocker.state === 'blocked') {
      Modal.confirm({
        title: 'Leave without saving?',
        content: 'You have not saved or published this listing. Leave anyway?',
        okText: 'Leave',
        cancelText: 'Stay',
        onOk: () => blocker.proceed(),
        onCancel: () => blocker.reset(),
      });
    }
  }, [blocker.state, blocker]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (!hasSavedRef.current && draft) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [draft]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PREVIEW_DRAFT_KEY);
      if (!raw) {
        navigate('/listings');
        return;
      }
      const parsed = JSON.parse(raw) as StoredListing;
      setDraft(parsed);
    } catch {
      navigate('/listings');
    }
  }, [navigate]);

  const handleSaveDraft = () => {
    if (!draft) return;
    try {
      const toSave = { ...draft, status: 'Draft', lastUpdated: new Date().toISOString() };
      const existing = getListingById(draft.key);
      if (existing) {
        updateListing(toSave);
        message.success('Saved as draft');
      } else {
        addListing(toSave);
        message.success('Saved as draft');
      }
      sessionStorage.removeItem(PREVIEW_DRAFT_KEY);
      hasSavedRef.current = true;
      navigate('/listings');
    } catch (e) {
      message.error('Failed to save');
      console.error(e);
    }
  };

  const handleBackToEdit = () => {
    if (!draft) return;
    sessionStorage.setItem(PREVIEW_DRAFT_KEY, JSON.stringify(draft));
    navigate(`/listings/add?edit=${draft.key}`, { state: { fromPreview: true } });
  };

  if (!draft) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Empty description="No preview data" />
      </div>
    );
  }

  const d = draft.data as Record<string, unknown>;
  const prices = (d.prices as { period?: string; price?: number }[]) ?? [];
  const nightDiscounts = (d.nightDiscounts as { moreNights?: number; discountPercentType?: number }[]) ?? [];
  const guestDiscounts = (d.guestDiscounts as { lessGuests?: number; discountPercentType?: number }[]) ?? [];
  const gallery = (d.gallery as { uid: string; name: string; dataUrl?: string }[]) ?? [];
  const services = (d.additionalServices as Record<string, unknown>[]) ?? [];

  const handleConfirm = () => {
    if (!draft) return;
    try {
      const toPublish = { ...draft, status: 'Published', lastUpdated: new Date().toISOString() };
      const existing = getListingById(draft.key);
      if (existing) {
        updateListing(toPublish);
        message.success('Listing published');
      } else {
        addListing(toPublish);
        message.success('Listing published');
      }
      sessionStorage.removeItem(PREVIEW_DRAFT_KEY);
      hasSavedRef.current = true;
      navigate('/listings');
    } catch (e) {
      message.error('Failed to publish');
      console.error(e);
    }
  };

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Space>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => {
              if (!hasSavedRef.current && draft) {
                Modal.confirm({
                  title: 'Leave without saving?',
                  content: 'You have not saved or published this listing. Leave anyway?',
                  okText: 'Leave',
                  cancelText: 'Stay',
                  onOk: () => navigate('/listings'),
                });
              } else {
                navigate('/listings');
              }
            }}
          >
            Back
          </Button>
          <Title level={4} style={{ margin: 0 }}>
            Preview
          </Title>
        </Space>
      </Row>

      <Card style={{ flex: 1, padding: '24px 32px' }}>
        <div style={{ marginBottom: 24 }}>
          <Title level={3} style={{ marginTop: 0, marginBottom: 12 }}>
            {d.listingName as string}
          </Title>
          <Space size={12}>
            <Tag color={draft.status === 'Published' ? 'green' : 'default'}>{draft.status || 'Draft'}</Tag>
            <Text type="secondary">ID: {draft.key}</Text>
          </Space>
        </div>

        <Tabs
          defaultActiveKey="overview"
          items={[
            {
              key: 'overview',
              label: 'Overview',
              children: (
                <>
                  {d.description ? (
                    <div style={SECTION_STYLE}>
                      <Divider titlePlacement="left" style={{ marginTop: 0 }}>Description</Divider>
                      <div style={SECTION_CONTENT_STYLE}>
                        <Text style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{String(d.description)}</Text>
                      </div>
                    </div>
                  ) : null}
                  <div style={SECTION_STYLE}>
                    <Divider titlePlacement="left" style={{ marginTop: 0 }}>Property</Divider>
                    <div style={SECTION_CONTENT_STYLE}>
                      <Row gutter={[24, 16]}>
                        <Col span={8}>
                          <Text type="secondary">Type</Text>
                          <div>{getLabel(String(d.category ?? ''), categoryOptions)}</div>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Rental</Text>
                          <div>{getLabel(String(d.rentalPeriodType ?? ''), rentalPeriodOptions)}</div>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Size</Text>
                          <div>{getLabel(String(d.size ?? ''), sizeOptions)}</div>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Rooms</Text>
                          <div>{String(d.rooms ?? '-')}</div>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Beds</Text>
                          <div>{String(d.beds ?? '-')}</div>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Max guests</Text>
                          <div>{String(d.maxGuests ?? '-')}</div>
                        </Col>
                        <Col span={8}>
                          <Text type="secondary">Minimum stay</Text>
                          <div>{d.minimumStay != null ? `${d.minimumStay} night${Number(d.minimumStay) !== 1 ? 's' : ''}` : '-'}</div>
                        </Col>
                      </Row>
                    </div>
                  </div>
                  {(d.timeDetailsMode === 'all' || d.timeDetailsMode === 'weekdayWeekend') ? (
                    <div style={SECTION_STYLE}>
                      <Divider titlePlacement="left" style={{ marginTop: 0 }}>Check-in / Check-out</Divider>
                      <div style={SECTION_CONTENT_STYLE}>
                        {d.timeDetailsMode === 'all' ? (
                          <Text>
                            {formatTimeDisplay(d.allDaysCheckIn)} – {formatTimeDisplay(d.allDaysCheckOut)} (all days)
                          </Text>
                        ) : (
                          <div>
                            <div><Text type="secondary">Weekdays: </Text>{formatTimeDisplay(d.weekdaysCheckIn)} – {formatTimeDisplay(d.weekdaysCheckOut)}</div>
                            <div style={{ marginTop: 8 }}><Text type="secondary">Weekends: </Text>{formatTimeDisplay(d.weekendsCheckIn)} – {formatTimeDisplay(d.weekendsCheckOut)}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : null}
                </>
              ),
            },
            {
              key: 'gallery',
              label: 'Gallery',
              children: gallery.length > 0 ? (
                <div style={SECTION_STYLE}>
                  <div style={SECTION_CONTENT_STYLE}>
                    <Image.PreviewGroup>
                      <Row gutter={[8, 8]}>
                        {gallery.map((img) => (
                          <Col key={img.uid} span={6}>
                            {img.dataUrl ? (
                              <Image src={img.dataUrl} alt={img.name} style={{ objectFit: 'cover', height: 120, width: '100%' }} />
                            ) : (
                              <div style={{ height: 120, background: '#f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Text type="secondary">No image</Text>
                              </div>
                            )}
                          </Col>
                        ))}
                      </Row>
                    </Image.PreviewGroup>
                  </div>
                </div>
              ) : <Text type="secondary">No gallery images.</Text>,
            },
            {
              key: 'location',
              label: 'Location',
              children: (
                <div style={SECTION_STYLE}>
                  <Divider titlePlacement="left" style={{ marginTop: 0 }}>Location</Divider>
                  <div style={SECTION_CONTENT_STYLE}>
                    <div>{getLocationLabel(d.parentLocation as string, d.childLocation as string)}</div>
                    {d.exactLocation ? (
                      <div style={{ marginTop: 8, wordBreak: 'break-word' }}>
                        <Text type="secondary">Address: </Text>
                        {String(d.exactLocation)}
                      </div>
                    ) : null}
                    {Array.isArray(d.familiarLocations) && (d.familiarLocations as string[]).length > 0 && (
                      <Space wrap size={[8, 8]} style={{ marginTop: 12 }}>
                        {(d.familiarLocations as string[]).map((loc: string) => (
                          <Tag key={loc}>{loc}</Tag>
                        ))}
                      </Space>
                    )}
                  </div>
                </div>
              ),
            },
            {
              key: 'amenities',
              label: 'Amenities & Services',
              children: (
                <>
                  {d.amenities && typeof d.amenities === 'object' ? (
                    <div style={SECTION_STYLE}>
                      <Divider titlePlacement="left" style={{ marginTop: 0 }}>Amenities</Divider>
                      <Space wrap size={[8, 8]} style={SECTION_CONTENT_STYLE}>
                        {[
                          ...getAmenityLabels((d.amenities as Record<string, string[]>).interior),
                          ...getAmenityLabels((d.amenities as Record<string, string[]>).kitchenTools),
                          ...getAmenityLabels((d.amenities as Record<string, string[]>).environment),
                          ...getAmenityLabels((d.amenities as Record<string, string[]>).activities),
                        ].map((label) => (
                          <Tag key={label}>{label}</Tag>
                        ))}
                      </Space>
                    </div>
                  ) : null}
                  {services.length > 0 ? (
                    <div style={SECTION_STYLE}>
                      <Divider titlePlacement="left" style={{ marginTop: 0 }}>Additional Services</Divider>
                      <div style={{ ...SECTION_CONTENT_STYLE, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {services
                          .filter((s) => s.active)
                          .map((svc, i) => {
                            const banners = (svc.serviceImageBanner as { uid: string; name: string; dataUrl?: string }[]) ?? [];
                            return (
                              <div key={i} style={{ marginBottom: 8 }}>
                                <Text strong>{svc.serviceName as string}</Text>
                                {' — '}
                                <Text>₮{(svc.itemPrice as number)?.toLocaleString()}</Text>
                                {' '}
                                <Text type="secondary">({getLabel(svc.chargeType as string, chargeTypeOptions)})</Text>
                                {banners.length > 0 ? (
                                  <Row gutter={[8, 8]} style={{ marginTop: 8 }}>
                                    {banners.map((img) => (
                                      <Col key={img.uid} span={8}>
                                        {img.dataUrl ? (
                                          <Image src={img.dataUrl} alt={img.name} style={{ objectFit: 'cover', height: 80, width: '100%', borderRadius: 4 }} />
                                        ) : (
                                          <div style={{ height: 80, background: '#f5f5f5', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Text type="secondary">No image</Text>
                                          </div>
                                        )}
                                      </Col>
                                    ))}
                                  </Row>
                                ) : null}
                                {svc.serviceDescription ? (
                                  <div style={{ marginTop: 8 }}>
                                    <Text type="secondary">{String(svc.serviceDescription)}</Text>
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  ) : null}
                </>
              ),
            },
            {
              key: 'prices',
              label: 'Prices & Rules',
              children: (
                <>
                  <div style={SECTION_STYLE}>
                    <Divider titlePlacement="left" style={{ marginTop: 0 }}>Prices</Divider>
                    <Space wrap size={[8, 8]} style={SECTION_CONTENT_STYLE}>
                      {prices
                        .filter((p) => p.period && p.price)
                        .map((p) => (
                          <Tag key={p.period} color="blue">
                            {getLabel(p.period, periodOptions)}: ₮{Number(p.price).toLocaleString()}
                          </Tag>
                        ))}
                    </Space>
                  </div>
                  {d.discountsEnabled && (nightDiscounts.length > 0 || guestDiscounts.length > 0) ? (
                    <div style={SECTION_STYLE}>
                      <Divider titlePlacement="left" style={{ marginTop: 0 }}>Discounts</Divider>
                      <Space wrap size={[8, 8]} style={SECTION_CONTENT_STYLE}>
                        {nightDiscounts
                          .filter((n) => n.moreNights != null && n.discountPercentType != null)
                          .map((n) => (
                            <Tag key={`n-${n.moreNights}`}>
                              {n.moreNights}+ nights: {n.discountPercentType}% off
                            </Tag>
                          ))}
                        {guestDiscounts
                          .filter((g) => g.lessGuests != null && g.discountPercentType != null)
                          .map((g) => (
                            <Tag key={`g-${g.lessGuests}`}>
                              Up to {g.lessGuests} guests: {g.discountPercentType}% off
                            </Tag>
                          ))}
                      </Space>
                    </div>
                  ) : null}
                  {(d.videoUrl || d.socialUrl) ? (
                    <div style={SECTION_STYLE}>
                      <Divider titlePlacement="left" style={{ marginTop: 0 }}>Links</Divider>
                      <div style={{ ...SECTION_CONTENT_STYLE, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {d.videoUrl ? (
                          <div>
                            <a href={String(d.videoUrl)} target="_blank" rel="noopener noreferrer">Video</a>
                          </div>
                        ) : null}
                        {d.socialUrl ? (
                          <a href={String(d.socialUrl)} target="_blank" rel="noopener noreferrer">Social</a>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                  {(d.customRules || d.listingRulesMode === 'custom') && d.customRules ? (
                    <div style={SECTION_STYLE}>
                      <Divider titlePlacement="left" style={{ marginTop: 0 }}>Rules</Divider>
                      <div style={SECTION_CONTENT_STYLE}>
                        <Text style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{String(d.customRules)}</Text>
                      </div>
                    </div>
                  ) : null}
                </>
              ),
            },
          ]}
        />
      </Card>

      <div style={{ marginTop: 24, paddingTop: 24, borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
        <Button icon={<EditOutlined />} onClick={handleBackToEdit}>
          Back to Edit
        </Button>
        <Button
          icon={<SaveOutlined />}
          onClick={() => {
            Modal.confirm({
              title: 'Save as draft?',
              content: 'Save this listing as draft. You can publish it later.',
              okText: 'Save as draft',
              cancelText: 'Cancel',
              onOk: handleSaveDraft,
            });
          }}
        >
          Save as draft
        </Button>
        <Button
          type="primary"
          icon={<CheckCircleOutlined />}
          onClick={() => {
            const isPublished = draft.status === 'Published';
            Modal.confirm({
              title: isPublished ? 'Update listing?' : 'Publish listing?',
              content: isPublished ? 'Save changes to the published listing.' : 'This will publish the listing to the public.',
              okText: isPublished ? 'Update' : 'Publish',
              cancelText: 'Cancel',
              onOk: handleConfirm,
            });
          }}
        >
          {draft.status === 'Published' ? 'Update' : 'Confirm'}
        </Button>
      </div>
    </div>
  );
}
