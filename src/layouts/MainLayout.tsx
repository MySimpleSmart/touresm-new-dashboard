import { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Layout,
  Menu,
  Button,
  Dropdown,
  Avatar,
  theme,
} from 'antd';
import {
  DashboardOutlined,
  UnorderedListOutlined,
  BarChartOutlined,
  SettingOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  LogoutOutlined,
  DownOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = Layout;

const menuItems: MenuProps['items'] = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/listings', icon: <UnorderedListOutlined />, label: 'Listings' },
  { key: 'analytics', icon: <BarChartOutlined />, label: 'Analytics' },
  { key: 'settings', icon: <SettingOutlined />, label: 'Settings' },
];

const userMenuItems: MenuProps['items'] = [
  { key: 'profile', icon: <UserOutlined />, label: 'My Profile' },
  { key: 'settings', icon: <SettingOutlined />, label: 'Settings' },
  { type: 'divider' },
  { key: 'logout', icon: <LogoutOutlined />, label: 'Log out', danger: true },
];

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
        marginLeft: 'auto',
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
  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken();
  const selectedKey = location.pathname.startsWith('/listings') ? '/listings' : '/';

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
          {!collapsed && 'Touresm'}
        </div>
        <Menu
          selectedKeys={[selectedKey]}
          mode="inline"
          items={menuItems}
          style={{ borderRight: 0 }}
          onClick={({ key }) => {
            if (key === '/' || key === '/listings') navigate(key);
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
          <UserDropdown />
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
