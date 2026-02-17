import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Typography,
} from 'antd';

const { Title } = Typography;

const columns = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: 'Status',
    dataIndex: 'status',
    key: 'status',
  },
  {
    title: 'Views',
    dataIndex: 'views',
    key: 'views',
  },
  {
    title: 'Last Updated',
    dataIndex: 'lastUpdated',
    key: 'lastUpdated',
  },
];

export default function Dashboard() {
  return (
    <>
      <Title level={4} style={{ marginBottom: 24 }}>
        Overview
      </Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Total Listings" value={0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Active" value={0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Total Views" value={0} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Pending" value={0} />
          </Card>
        </Col>
      </Row>

      <Title level={5} style={{ marginBottom: 16 }}>
        Recent Listings
      </Title>
      <Table
        columns={columns}
        dataSource={[]}
        pagination={false}
        size="middle"
      />
    </>
  );
}
