import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Table,
  Typography,
  Button,
  Space,
  Empty,
  Avatar,
  Tag,
} from 'antd';
import { PlusOutlined, UserOutlined, EditOutlined, EyeOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { loadHosts } from '../utils/hostStorage';
import type { Host } from '../utils/hostStorage';
import { getLabel, locationParentOptions, locationChildrenByParent } from '../constants/listingOptions';

const { Title } = Typography;

export default function AllHosts() {
  const navigate = useNavigate();
  const location = useLocation();
  const [hosts, setHosts] = useState<Host[]>(() => loadHosts());

  useEffect(() => {
    setHosts(loadHosts());
  }, [location.pathname]);

  const getLocationLabel = (record: Host) => {
    const r = record as unknown as Record<string, unknown>;
    const parentValue = record.locationCityOrProvince ?? (r.locationCity as string | undefined);
    const districtValue = record.locationDistrict;
    const parentLabel = parentValue ? getLabel(parentValue, locationParentOptions) : '';
    const districtLabel = parentValue && districtValue
      ? getLabel(districtValue, locationChildrenByParent[parentValue] ?? [])
      : '';
    return [parentLabel, districtLabel].filter(Boolean).join(', ') || '—';
  };

  const columns: ColumnsType<Host> = [
    {
      title: 'Host',
      key: 'host',
      render: (_, record) => (
        <Space>
          <Avatar src={record.avatar} icon={<UserOutlined />} size="default" />
          <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
            {[record.firstName, record.lastName].filter(Boolean).join(' ') || (record as unknown as Record<string, unknown>).name as string}
            {record.verified && <SafetyCertificateOutlined title="Verified" style={{ color: '#52c41a', fontSize: 14 }} />}
          </div>
        </Space>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Location',
      key: 'location',
      render: (_, record) => getLocationLabel(record),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'inactive' ? 'default' : 'green'}>
          {status === 'inactive' ? 'Inactive' : 'Active'}
        </Tag>
      ),
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/hosts/view/${record.id}`)}
          >
            View
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => navigate(`/hosts/profile/${record.id}`)}
          >
            Edit
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={4} style={{ margin: 0 }}>
            All Hosts
          </Title>
        </Col>
        <Col>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/hosts/profile')}
          >
            Add host profile
          </Button>
        </Col>
      </Row>
      <Card>
        {hosts.length === 0 ? (
          <Empty
            description="No hosts yet"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          >
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/hosts/profile')}>
              Add host profile
            </Button>
          </Empty>
        ) : (
          <Table
            columns={columns}
            dataSource={hosts}
            rowKey="id"
            pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (t) => `Total ${t} hosts` }}
            size="middle"
          />
        )}
      </Card>
    </>
  );
}
