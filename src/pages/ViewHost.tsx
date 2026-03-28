import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card,
  Typography,
  Button,
  Space,
  Avatar,
  Tag,
  Empty,
  Table,
} from 'antd';
import { ArrowLeftOutlined, EditOutlined, UserOutlined, SafetyCertificateOutlined, EyeOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { getHostById, type Host } from '../utils/hostStorage';
import { loadListings } from '../utils/listingStorage';
import type { StoredListing } from '../utils/listingStorage';
import { getLabel, locationParentOptions, locationChildrenByParent } from '../constants/listingOptions';

const { Title, Text } = Typography;

function getLocationLabel(host: Host): string {
  const h = host as unknown as Record<string, unknown>;
  const parentValue = host.locationCityOrProvince ?? (h.locationCity as string | undefined);
  const districtValue = host.locationDistrict;
  const parentLabel = parentValue ? getLabel(parentValue, locationParentOptions) : '';
  const districtLabel = parentValue && districtValue
    ? getLabel(districtValue, locationChildrenByParent[parentValue] ?? [])
    : '';
  return [parentLabel, districtLabel].filter(Boolean).join(', ') || '—';
}

export default function ViewHost() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [host, setHost] = useState<Host | null>(null);

  useEffect(() => {
    if (!id) return;
    setHost(getHostById(id) ?? null);
  }, [id]);

  const relatedListings = host
    ? loadListings().filter((l) => (l.data as Record<string, unknown>)?.hostId === host.id)
    : [];

  if (id == null) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Empty description="Missing host ID" />
        <Button type="link" onClick={() => navigate('/hosts')}>Back to All Hosts</Button>
      </div>
    );
  }

  if (!host) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Empty description="Host not found" />
        <Button type="link" onClick={() => navigate('/hosts')}>Back to All Hosts</Button>
      </div>
    );
  }

  const displayName = [host.firstName, host.lastName].filter(Boolean).join(' ') || (host as unknown as Record<string, unknown>).name as string;

  const listingColumns: ColumnsType<StoredListing> = [
    {
      title: 'Listing',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: StoredListing) => (
        <Button type="link" style={{ padding: 0 }} onClick={() => navigate(`/listings/view/${encodeURIComponent(record.key)}`)}>
          {name}
        </Button>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'Published' ? 'green' : 'default'}>{status || 'Draft'}</Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/listings/view/${encodeURIComponent(record.key)}`)}>
            View
          </Button>
          <Button type="link" size="small" onClick={() => navigate(`/listings/add?edit=${encodeURIComponent(record.key)}`)}>
            Edit
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/hosts')}
        style={{ marginBottom: 24 }}
      >
        Back to All Hosts
      </Button>

      <Card style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <Avatar src={host.avatar} icon={<UserOutlined />} size={80} style={{ flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <Title level={3} style={{ margin: 0 }}>{displayName}</Title>
              {host.verified && <SafetyCertificateOutlined style={{ color: '#52c41a', fontSize: 20 }} title="Verified" />}
              <Tag color={host.status === 'inactive' ? 'default' : 'green'}>
                {host.status === 'inactive' ? 'Inactive' : 'Active'}
              </Tag>
            </div>
            <div style={{ marginBottom: 4 }}><Text type="secondary">Email: </Text>{host.email}</div>
            <div style={{ marginBottom: 4 }}><Text type="secondary">Phone: </Text>{host.phone}</div>
            <div style={{ marginBottom: 4 }}><Text type="secondary">Location: </Text>{getLocationLabel(host)}</div>
            {Array.isArray(host.languages) && host.languages.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <Text type="secondary">Languages: </Text>
                <Space size={[8, 4]} wrap>
                  {host.languages.map((lang) => <Tag key={lang}>{lang}</Tag>)}
                </Space>
              </div>
            )}
            {host.bio && (
              <div style={{ marginTop: 16 }}>
                <Text type="secondary">Bio: </Text>
                <div style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{host.bio}</div>
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              <Text type="secondary">Host since </Text>
              <Text>{new Date(host.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
            </div>
            <div style={{ marginTop: 24 }}>
              <Button type="primary" icon={<EditOutlined />} onClick={() => navigate(`/hosts/profile/${host.id}`)}>
                Edit profile
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Related listings">
        {relatedListings.length === 0 ? (
          <Empty description="No related listings" image={Empty.PRESENTED_IMAGE_SIMPLE}>
            <Text type="secondary">Assign this host to a listing when adding or editing a listing.</Text>
          </Empty>
        ) : (
          <Table
            columns={listingColumns}
            dataSource={relatedListings}
            rowKey="key"
            pagination={false}
            size="middle"
          />
        )}
      </Card>
    </div>
  );
}
