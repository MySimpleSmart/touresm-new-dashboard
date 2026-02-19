import { useState, useEffect } from 'react';
import {
  Card,
  Row,
  Col,
  Typography,
  Button,
  Table,
  Modal,
  Form,
  Input,
  Checkbox,
  message,
  Space,
  theme,
} from 'antd';
import { PlusOutlined, EditOutlined, StarOutlined, StarFilled, DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { LISTING_RULES_STORAGE_KEY, DEFAULT_TEMPLATE_ID_KEY, ensureDefaultListingRuleExists } from '../constants/listingRules';

const { Title } = Typography;
const { TextArea } = Input;

interface RuleTemplate {
  key: string;
  name: string;
  content: string;
  createdAt: string;
}

const loadTemplates = (): RuleTemplate[] => {
  ensureDefaultListingRuleExists();
  try {
    const stored = localStorage.getItem(LISTING_RULES_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as RuleTemplate[]) : [];
  } catch {
    return [];
  }
};

const saveTemplates = (templates: RuleTemplate[]) => {
  localStorage.setItem(LISTING_RULES_STORAGE_KEY, JSON.stringify(templates));
};

const getDefaultTemplateId = () => {
  try {
    return localStorage.getItem(DEFAULT_TEMPLATE_ID_KEY) || null;
  } catch {
    return null;
  }
};

export default function ListingRules() {
  const { token } = theme.useToken();
  const [templates, setTemplates] = useState<RuleTemplate[]>(loadTemplates);
  const [defaultId, setDefaultId] = useState<string | null>(getDefaultTemplateId);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    saveTemplates(templates);
  }, [templates]);

  const handleAdd = () => {
    setEditingKey(null);
    form.resetFields();
    form.setFieldsValue({ setAsDefault: true });
    setModalOpen(true);
  };

  const handleEdit = (record: RuleTemplate) => {
    setEditingKey(record.key);
    form.setFieldsValue({
      name: record.name,
      content: record.content,
      setAsDefault: record.key === defaultId,
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    form.validateFields().then((values) => {
      if (editingKey) {
        setTemplates((prev) =>
          prev.map((t) =>
            t.key === editingKey
              ? { ...t, name: values.name, content: values.content }
              : t
          )
        );
        if (values.setAsDefault) {
          localStorage.setItem(DEFAULT_TEMPLATE_ID_KEY, editingKey);
          setDefaultId(editingKey);
        }
        message.success('Template updated');
      } else {
        const key = `tpl-${Date.now()}`;
        const newTemplate: RuleTemplate = {
          key,
          name: values.name,
          content: values.content,
          createdAt: new Date().toLocaleDateString(),
        };
        setTemplates((prev) => [...prev, newTemplate]);
        if (values.setAsDefault) {
          localStorage.setItem(DEFAULT_TEMPLATE_ID_KEY, key);
          setDefaultId(key);
        }
        message.success('Template saved');
      }
      setModalOpen(false);
      setEditingKey(null);
      form.resetFields();
    });
  };

  const handleSetDefault = (key: string) => {
    localStorage.setItem(DEFAULT_TEMPLATE_ID_KEY, key);
    setDefaultId(key);
    message.success('Set as default');
  };

  const handleDelete = (key: string) => {
    setTemplates((prev) => prev.filter((t) => t.key !== key));
    if (defaultId === key) {
      localStorage.removeItem(DEFAULT_TEMPLATE_ID_KEY);
      setDefaultId(null);
    }
    message.success('Template removed');
  };

  const columns: ColumnsType<RuleTemplate> = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record) => (
        <>
          {name}
          {record.key === defaultId && (
            <Typography.Text style={{ marginLeft: 8, fontSize: 12, color: token.colorPrimary }}>
              (Default)
            </Typography.Text>
          )}
        </>
      ),
    },
    {
      title: 'Content',
      dataIndex: 'content',
      key: 'content',
      ellipsis: true,
      render: (text: string) => (text?.length > 60 ? `${text.slice(0, 60)}...` : text),
    },
    { title: 'Created', dataIndex: 'createdAt', key: 'createdAt', width: 120 },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            title="Edit"
          />
          <Button
            type="text"
            size="small"
            icon={
              record.key === defaultId ? (
                <StarFilled style={{ color: token.colorPrimary }} />
              ) : (
                <StarOutlined />
              )
            }
            onClick={() => handleSetDefault(record.key)}
            title={record.key === defaultId ? 'Default' : 'Set as default'}
          />
          <Button
            type="text"
            danger
            size="small"
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record.key)}
            title="Delete"
          />
        </Space>
      ),
    },
  ];

  return (
    <>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Col>
          <Title level={4} style={{ margin: 0 }}>
            Listing Rules
          </Title>
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: 4 }}>
            Create and manage rule templates to use when adding listings.
          </Typography.Text>
        </Col>
        <Col>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Add Template
          </Button>
        </Col>
      </Row>

      <Card>
        <Table
          columns={columns}
          dataSource={templates}
          pagination={{ pageSize: 10, showTotal: (total) => `Total ${total} templates` }}
          size="middle"
          locale={{ emptyText: 'No templates yet. Click "Add Template" to create one.' }}
        />
      </Card>

      <Modal
        title={editingKey ? 'Edit Rule Template' : 'Add Rule Template'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => { setModalOpen(false); setEditingKey(null); }}
        okText="Save"
        width={560}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="Template Name"
            rules={[{ required: true, message: 'Enter template name' }]}
          >
            <Input placeholder="e.g. Standard house rules" />
          </Form.Item>
          <Form.Item
            name="content"
            label="Rules Content"
            rules={[{ required: true, message: 'Enter rules content' }]}
          >
            <TextArea
              rows={8}
              placeholder="Enter the rule content (e.g. check-in times, house rules, cancellation policy)"
            />
          </Form.Item>
          <Form.Item name="setAsDefault" valuePropName="checked">
            <Checkbox>Set as default (selected by default when adding listings)</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
