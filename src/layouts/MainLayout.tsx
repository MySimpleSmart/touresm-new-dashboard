import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import {
  Layout,
  Menu,
  Button,
  Dropdown,
  Avatar,
  theme,
  Badge,
  List,
  Typography,
} from 'antd';
import {
  DashboardOutlined,
  UnorderedListOutlined,
  BarChartOutlined,
  SettingOutlined,
  FileTextOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  LogoutOutlined,
  DownOutlined,
  SunOutlined,
  MoonOutlined,
  QuestionCircleOutlined,
  BellOutlined,
  CalendarOutlined,
  HomeOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = Layout;

const menuItems: MenuProps['items'] = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/analytics', icon: <BarChartOutlined />, label: 'Analytics' },
  { key: '/listings', icon: <UnorderedListOutlined />, label: 'Listings' },
  { key: '/calendar', icon: <CalendarOutlined />, label: 'Calendar' },
  { key: '/listing-rules', icon: <FileTextOutlined />, label: 'Listing Rules' },
  { key: '/hosts', icon: <HomeOutlined />, label: 'All Hosts' },
  { key: '/users', icon: <TeamOutlined />, label: 'All Users' },
];

const userMenuItems: MenuProps['items'] = [
  { key: 'profile', icon: <UserOutlined />, label: 'My Profile' },
  { key: 'settings', icon: <SettingOutlined />, label: 'Settings' },
  { type: 'divider' },
  { key: 'logout', icon: <LogoutOutlined />, label: 'Log out', danger: true },
];

const notifications = [
  {
    id: '1',
    title: 'New booking request',
    description: 'Mountain View House - Khan-Uul',
    time: '2m ago',
    unread: true,
  },
  {
    id: '2',
    title: 'Listing published',
    description: 'Erdenet City Loft is now live',
    time: '1h ago',
    unread: true,
  },
  {
    id: '3',
    title: 'Profile updated',
    description: 'Host profile details were saved',
    time: 'Yesterday',
    unread: false,
  },
];

const unreadCount = notifications.filter((n) => n.unread).length;

const NotificationDropdown = () => (
  <Dropdown
    trigger={['click']}
    placement="bottomRight"
    dropdownRender={() => (
      <div
        style={{
          backgroundColor: 'var(--ant-color-bg-elevated)',
          borderRadius: 8,
          boxShadow: 'var(--ant-box-shadow-secondary)',
          width: 320,
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--ant-color-border-secondary)' }}>
          <Typography.Text strong>Notifications</Typography.Text>
        </div>
        <List
          itemLayout="horizontal"
          dataSource={notifications}
          renderItem={(item) => (
            <List.Item style={{ padding: '10px 16px' }}>
              <List.Item.Meta
                title={
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {item.unread && <Badge status="processing" />}
                    <span>{item.title}</span>
                  </span>
                }
                description={
                  <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span>{item.description}</span>
                    <Typography.Text type="secondary" style={{ whiteSpace: 'nowrap' }}>
                      {item.time}
                    </Typography.Text>
                  </span>
                }
              />
            </List.Item>
          )}
        />
      </div>
    )}
  >
    <Button
      type="text"
      icon={
        <Badge count={unreadCount} size="small" offset={[-2, 2]}>
          <BellOutlined />
        </Badge>
      }
      title="Notifications"
    />
  </Dropdown>
);

const UserDropdown = () => (
  <Dropdown
    trigger={['click']}
    placement="bottomRight"
    dropdownRender={() => (
      <div
        style={{
          backgroundColor: 'var(--ant-color-bg-elevated)',
          borderRadius: 8,
          boxShadow: 'var(--ant-box-shadow-secondary)',
          minWidth: 180,
        }}
      >
        <Menu
          mode="vertical"
          items={userMenuItems}
          style={{ border: 'none', padding: '12px 4px' }}
        />
      </div>
    )}
  >
    <Button
      type="text"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        border: 'none',
        boxShadow: 'none',
      }}
    >
      <Avatar size="small" icon={<UserOutlined />} />
      Touresm Admin
      <DownOutlined />
    </Button>
  </Dropdown>
);

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleTheme, isDark } = useTheme();
  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken();
  const selectedKey = location.pathname.startsWith('/listings/add')
    ? '/listings'
    : location.pathname.startsWith('/listings')
      ? '/listings'
      : location.pathname === '/analytics'
        ? '/analytics'
        : location.pathname === '/calendar'
          ? '/calendar'
          : location.pathname === '/listing-rules'
            ? '/listing-rules'
            : location.pathname.startsWith('/hosts')
              ? '/hosts'
              : location.pathname === '/users'
                ? '/users'
                : '/';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        collapsedWidth={80}
        theme="light"
        trigger={null}
        style={{ borderRight: '1px solid #f0f0f0' }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            padding: '0 24px',
            fontWeight: 700,
            fontSize: 18,
            overflow: 'hidden',
          }}
        >
          <img
            src="/logo.svg"
            alt="Touresm"
            style={{
              width: collapsed ? 28 : 120,
              height: collapsed ? 28 : 32,
              objectFit: 'contain',
            }}
          />
        </div>
        <Menu
          selectedKeys={[selectedKey]}
          mode="inline"
          items={menuItems}
          style={{ borderRight: 0 }}
          onClick={({ key }) => {
            if (['/', '/analytics', '/listings', '/calendar', '/listing-rules', '/hosts', '/users'].includes(key)) navigate(key);
          }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            padding: '0 24px',
            background: colorBgContainer,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 18, marginLeft: -8 }}
          />
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Button
              type="text"
              icon={isDark ? <SunOutlined /> : <MoonOutlined />}
              onClick={toggleTheme}
              title={isDark ? 'Light mode' : 'Dark mode'}
            />
            <Button type="text" icon={<QuestionCircleOutlined />} title="Support" />
            <NotificationDropdown />
            <UserDropdown />
          </div>
        </Header>
        <Content
          style={{
            margin: '24px 16px',
            padding: 24,
            background: colorBgContainer,
            borderRadius: borderRadiusLG,
            minHeight: 360,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
