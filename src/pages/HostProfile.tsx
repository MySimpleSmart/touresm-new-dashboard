import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Card,
  Form,
  Input,
  Button,
  Typography,
  message,
  Empty,
  Avatar,
  Upload,
  Select,
  Switch,
  Row,
  Col,
} from 'antd';
import { ArrowLeftOutlined, UserOutlined } from '@ant-design/icons';
import { getHostById, addHost, updateHost, generateHostId, type Host } from '../utils/hostStorage';
import { locationParentOptions, locationChildrenByParent } from '../constants/listingOptions';

const { Title } = Typography;
const { TextArea } = Input;

const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English' },
  { value: 'Mongolian', label: 'Mongolian' },
];

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function HostProfile() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [host, setHost] = useState<Host | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [selectedCityOrProvince, setSelectedCityOrProvince] = useState<string | undefined>(undefined);

  const isEdit = Boolean(id);
  const districtOptions = selectedCityOrProvince ? (locationChildrenByParent[selectedCityOrProvince] ?? []) : [];

  useEffect(() => {
    if (id) {
      const found = getHostById(id);
      setHost(found ?? null);
      if (found) {
        const parts = (found as { name?: string }).name?.trim().split(/\s+/) ?? [];
            const first = found.firstName ?? parts[0] ?? '';
            const last = found.lastName ?? (parts.length > 1 ? parts.slice(1).join(' ') : '');
            form.setFieldsValue({
          firstName: first,
          lastName: last,
          email: found.email,
          phone: found.phone,
          bio: found.bio ?? '',
          locationCityOrProvince: found.locationCityOrProvince ?? (found as { locationCity?: string }).locationCity ?? undefined,
          locationDistrict: found.locationDistrict ?? undefined,
          languages: (() => {
            const raw = (found as { languages?: string[] | string }).languages;
            if (Array.isArray(raw)) return raw;
            if (typeof raw === 'string') return raw.split(',').map((s) => s.trim()).filter(Boolean);
            return [];
          })(),
          verified: found.verified ?? false,
          status: found.status ?? 'active',
        });
        setAvatarUrl(found.avatar);
        const parentValue = found.locationCityOrProvince ?? (found as { locationCity?: string }).locationCity;
        setSelectedCityOrProvince(parentValue ?? undefined);
      }
    }
  }, [id, form]);

  const handleCityOrProvinceChange = (value: string | undefined) => {
    setSelectedCityOrProvince(value);
    form.setFieldValue('locationDistrict', undefined);
  };

  const onFinish = async (values: Record<string, unknown>) => {
    setLoading(true);
    try {
      const payload = {
        firstName: (values.firstName as string)?.trim() ?? '',
        lastName: (values.lastName as string)?.trim() ?? '',
        email: values.email as string,
        phone: values.phone as string,
        bio: (values.bio as string) ?? '',
        avatar: avatarUrl,
        locationCityOrProvince: (values.locationCityOrProvince as string)?.trim() || undefined,
        locationDistrict: (values.locationDistrict as string)?.trim() || undefined,
        languages: Array.isArray(values.languages) ? values.languages : [],
        verified: Boolean(values.verified),
        status: (values.status === 'inactive' ? 'inactive' : 'active') as 'active' | 'inactive',
      };
      if (isEdit && host) {
        updateHost({
          ...host,
          ...payload,
        });
        message.success('Host profile updated (saved locally)');
      } else {
        addHost({
          id: generateHostId(),
          ...payload,
        });
        message.success('Host profile created (saved locally)');
      }
      navigate('/hosts');
    } catch (e) {
      message.error('Failed to save');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch {
      message.error('Failed to load image');
    }
  };

  if (isEdit && id && host === null) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Empty description="Host not found" />
        <Button type="link" onClick={() => navigate('/hosts')}>Back to All Hosts</Button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/hosts')}
        style={{ marginBottom: 24 }}
      >
        Back to All Hosts
      </Button>
      <Title level={4} style={{ marginTop: 0, marginBottom: 24 }}>
        {isEdit ? 'Edit host profile' : 'Add host profile'}
      </Title>
      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ bio: '', languages: [], verified: false, status: 'active' }}
        >
          <Form.Item label="Profile photo" style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Avatar
                size={80}
                src={avatarUrl}
                icon={!avatarUrl ? <UserOutlined /> : undefined}
                style={{ flexShrink: 0 }}
              />
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={(file) => {
                  handleAvatarChange(file);
                  return false;
                }}
              >
                <Button type="default">Upload photo</Button>
              </Upload>
              {avatarUrl && (
                <Button type="text" danger onClick={() => setAvatarUrl(undefined)}>
                  Remove
                </Button>
              )}
            </div>
          </Form.Item>
          <Form.Item
            name="firstName"
            label="First name"
            rules={[{ required: true, message: 'Please enter first name' }]}
          >
            <Input placeholder="First name" size="large" />
          </Form.Item>
          <Form.Item
            name="lastName"
            label="Last name"
            rules={[{ required: true, message: 'Please enter last name' }]}
          >
            <Input placeholder="Last name" size="large" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Please enter email' },
              { type: 'email', message: 'Please enter a valid email' },
            ]}
          >
            <Input placeholder="email@example.com" size="large" type="email" />
          </Form.Item>
          <Form.Item
            name="phone"
            label="Phone"
            rules={[{ required: true, message: 'Please enter phone number' }]}
          >
            <Input placeholder="Phone number" size="large" />
          </Form.Item>
          <Form.Item name="bio" label="Bio">
            <TextArea rows={4} placeholder="Short bio or description" />
          </Form.Item>

          <Typography.Title level={5} style={{ marginTop: 24, marginBottom: 16 }}>Location & languages</Typography.Title>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="locationCityOrProvince" label="City or Province">
                <Select
                  placeholder="Select city or province"
                  allowClear
                  options={locationParentOptions}
                  onChange={handleCityOrProvinceChange}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="locationDistrict" label="District">
                <Select
                  placeholder={selectedCityOrProvince ? 'Select district' : 'Select city or province first'}
                  allowClear
                  options={districtOptions}
                  disabled={!selectedCityOrProvince}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="languages" label="Languages spoken">
            <Select
              mode="multiple"
              placeholder="Select languages"
              options={LANGUAGE_OPTIONS}
              style={{ width: '100%' }}
              maxTagCount="responsive"
            />
          </Form.Item>

          <Typography.Title level={5} style={{ marginTop: 24, marginBottom: 16 }}>Status & verification</Typography.Title>
          <Form.Item name="status" label="Status" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </Form.Item>
          <Form.Item name="verified" label="Verified" valuePropName="checked">
            <Switch />
          </Form.Item>

          {isEdit && host && (
            <Form.Item label="Host since" style={{ marginBottom: 0 }}>
              <Typography.Text type="secondary">
                {new Date(host.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </Typography.Text>
            </Form.Item>
          )}

          <Form.Item style={{ marginTop: 24, marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" loading={loading} size="large">
              {isEdit ? 'Update profile' : 'Create host profile'}
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
