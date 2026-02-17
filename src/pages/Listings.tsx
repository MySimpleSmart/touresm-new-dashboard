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
} from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const { Title } = Typography;

interface ListingItem {
  key: string;
  name: string;
  status: string;
  views: number;
  lastUpdated: string;
}

const columns: ColumnsType<ListingItem> = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
    sorter: true,
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
    filters: [
      { text: 'Active', value: 'Active' },
      { text: 'Pending', value: 'Pending' },
      { text: 'Draft', value: 'Draft' },
    ],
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
  },
  {
    title: 'Actions',
    key: 'actions',
    align: 'right',
    render: () => (
      <Space>
        <Button type="link" size="small">
          Edit
        </Button>
        <Button type="link" size="small" danger>
          Delete
        </Button>
      </Space>
    ),
  },
];

const INITIAL_LISTINGS: ListingItem[] = [];

export default function Listings() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [listings] = useState<ListingItem[]>(INITIAL_LISTINGS);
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
          columns={columns}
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
