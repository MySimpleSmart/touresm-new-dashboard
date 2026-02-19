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
} from '@ant-design/icons';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = Layout;

const menuItems: MenuProps['items'] = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: 'analytics', icon: <BarChartOutlined />, label: 'Analytics' },
  { key: '/listings', icon: <UnorderedListOutlined />, label: 'Listings' },
  { key: '/calendar', icon: <CalendarOutlined />, label: 'Calendar' },
  { key: '/listing-rules', icon: <FileTextOutlined />, label: 'Listing Rules' },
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
      : location.pathname === '/calendar'
        ? '/calendar'
        : location.pathname === '/listing-rules'
          ? '/listing-rules'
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
          {!collapsed && 'Touresm'}
        </div>
        <Menu
          selectedKeys={[selectedKey]}
          mode="inline"
          items={menuItems}
          style={{ borderRight: 0 }}
          onClick={({ key }) => {
            if (key === '/' || key === '/listings' || key === '/calendar' || key === '/listing-rules') navigate(key);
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
            <Button type="text" icon={<BellOutlined />} title="Notifications" />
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
