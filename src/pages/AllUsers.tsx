import { Card, Empty, Typography } from 'antd';

const { Title } = Typography;

export default function AllUsers() {
  return (
    <>
      <Title level={4} style={{ marginTop: 0, marginBottom: 24 }}>
        All Users
      </Title>
      <Card>
        <Empty description="No users yet" />
      </Card>
    </>
  );
}
