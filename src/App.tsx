import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { ConfigProvider, theme as antdTheme } from 'antd';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Listings from './pages/Listings';
import AddListing from './pages/AddListing';
import ListingRules from './pages/ListingRules';
import PreviewListing from './pages/PreviewListing';
import ViewListing from './pages/ViewListing';
import Calendar from './pages/Calendar';

const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'listings', element: <Listings /> },
      { path: 'listings/add', element: <AddListing /> },
      { path: 'listings/preview', element: <PreviewListing /> },
      { path: 'listings/view/:id', element: <ViewListing /> },
      { path: 'listing-rules', element: <ListingRules /> },
      { path: 'calendar', element: <Calendar /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

function AppContent() {
  const { isDark } = useTheme();
  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: '#ed1c3c',
          borderRadius: 6,
        },
      }}
    >
      <RouterProvider router={router} />
    </ConfigProvider>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
