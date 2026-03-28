import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Table,
  Typography,
  Button,
  Input,
  Space,
  Modal,
  message,
  Tag,
} from 'antd';
import { PlusOutlined, SearchOutlined, EyeOutlined, StarFilled } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { loadListings, deleteListing } from '../utils/listingStorage';

const { Title } = Typography;

interface ListingItem {
  key: string;
  name: string;
  status: string;
  featured: boolean;
  views: number;
  lastUpdated: string;
}

const formatDate = (iso: string) => {
  try {
    const d = new Date(iso);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { dateStyle: 'short' });
  } catch {
    return iso;
  }
};

const getColumns = (
  onView: (id: string) => void,
  onEdit: (id: string) => void,
  onDelete: (id: string, name: string) => void
): ColumnsType<ListingItem> => [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
    sorter: true,
    render: (name: string, record: ListingItem) => (
      <Space size={8} wrap>
        <Button type="link" style={{ padding: 0 }} onClick={() => onView(record.key)}>
          {name}
        </Button>
        {record.featured && <Tag color="gold" icon={<StarFilled />}>Featured</Tag>}
      </Space>
    ),
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    filters: [
      { text: 'Draft', value: 'Draft' },
      { text: 'Published', value: 'Published' },
    ],
    render: (status: string) => (
      <Tag color={status === 'Published' ? 'green' : 'default'}>{status || 'Draft'}</Tag>
    ),
  },
  {
    title: 'Views',
    dataIndex: 'views',
    key: 'views',
    sorter: true,
  },
  {
    title: 'Last Updated',
    dataIndex: 'lastUpdated',
    key: 'lastUpdated',
    sorter: true,
    render: (v: string) => formatDate(v),
  },
  {
    title: 'Actions',
    key: 'actions',
    align: 'right',
    render: (_: unknown, record: ListingItem) => (
      <Space>
        <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => onView(record.key)}>
          View
        </Button>
        <Button type="link" size="small" onClick={() => onEdit(record.key)}>
          Edit
        </Button>
        <Button type="link" size="small" danger onClick={() => onDelete(record.key, record.name)}>
          Delete
        </Button>
      </Space>
    ),
  },
];

export default function Listings() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [listings, setListings] = useState<ListingItem[]>(() =>
    loadListings().map((s) => ({
      key: s.key,
      name: s.name,
      status: s.status,
      featured: s.data?.featured === true,
      views: s.views,
      lastUpdated: s.lastUpdated,
    }))
  );

  const handleView = (id: string) => {
    navigate(`/listings/view/${encodeURIComponent(id)}`);
  };

  const handleEdit = (id: string) => {
    navigate(`/listings/add?edit=${encodeURIComponent(id)}`);
  };

  const handleDelete = (id: string, name: string) => {
    Modal.confirm({
      title: 'Delete listing?',
      content: `"${name}" will be removed from local storage.`,
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: () => {
        deleteListing(id);
        setListings((prev) => prev.filter((l) => l.key !== id));
        message.success('Listing removed');
      },
    });
  };
  const filteredData = listings.filter(
    (item) => !searchText || item.name.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={4} style={{ margin: 0 }}>
            Listings
          </Title>
        </Col>
        <Col>
          <Space>
            <Input
              placeholder="Search listings..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ width: 240 }}
              allowClear
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/listings/add')}
            >
              Add Listing
            </Button>
          </Space>
        </Col>
      </Row>

      <Card>
        <Table
          columns={getColumns(handleView, handleEdit, handleDelete)}
          dataSource={filteredData}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} listings`,
          }}
          size="middle"
        />
      </Card>
    </>
  );
}
