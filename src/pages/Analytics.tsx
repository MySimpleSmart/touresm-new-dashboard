import { Card, Empty, Typography } from 'antd';

const { Title } = Typography;

export default function Analytics() {
  return (
    <>
      <Title level={4} style={{ marginTop: 0, marginBottom: 24 }}>
        Analytics
      </Title>
      <Card>
        <Empty description="No analytics data yet" />
      </Card>
    </>
  );
}
