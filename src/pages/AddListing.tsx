import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Form,
  Input,
  InputNumber,
  Button,
  Typography,
  Row,
  Col,
  Space,
  Select,
  Switch,
  message,
} from 'antd';
import { ArrowLeftOutlined, CopyOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';

const { Title } = Typography;
const { TextArea } = Input;

const LISTING_ID_MIN = 100;
const LISTING_ID_MAX = 999;
const MAX_PRICE_ROWS = 4;
const MAX_NIGHT_GUEST_DISCOUNT_ROWS = 3;

const generateListingId = () => {
  const num = LISTING_ID_MIN + Math.floor(Math.random() * (LISTING_ID_MAX - LISTING_ID_MIN + 1));
  return `TR${num}`;
};

const rentalPeriodOptions = [
  { value: 'short', label: 'Short term' },
  { value: 'long', label: 'Long term' },
  { value: 'both', label: 'Both' },
];

const categoryOptions = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'ger', label: 'Ger' },
  { value: 'unit', label: 'Unit' },
  { value: 'house', label: 'House' },
];

const sizeOptions = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'big', label: 'Big' },
];

const periodOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'fortnightly', label: 'Fortnightly' },
  { value: 'monthly', label: 'Monthly' },
];

const PricePeriodSelect = ({ name }: { name: number }) => {
  const allPrices = Form.useWatch('prices') || [];
  const currentValue = allPrices[name]?.period;
  const usedPeriods = allPrices
    .map((p: { period?: string }) => p?.period)
    .filter((p: string | undefined): p is string => Boolean(p));
  const options = periodOptions.filter(
    (opt) => !usedPeriods.includes(opt.value) || currentValue === opt.value
  );
  return (
    <Form.Item
      name={[name, 'period']}
      label="Period"
      rules={[{ required: true, message: 'Select period' }]}
      style={{ marginBottom: 0 }}
    >
      <Select options={options} placeholder="Select period" style={{ width: '100%' }} />
    </Form.Item>
  );
};

const getDiscountPercentValue = (item: {
  discountPercentType?: number | 'custom';
  discountPercentCustom?: number;
}) => {
  if (!item) return null;
  const t = item.discountPercentType;
  if (t === 'custom') return item.discountPercentCustom ?? null;
  if (typeof t === 'number') return t;
  return null;
};

const validateProgressiveTiers = (
  items: { moreNights?: number; lessGuests?: number; discountPercentType?: number | 'custom'; discountPercentCustom?: number }[],
  thresholdKey: 'moreNights' | 'lessGuests'
) => {
  const filled = items
    .map((item) => ({
      threshold: item[thresholdKey] as number | undefined,
      discount: getDiscountPercentValue(item),
    }))
    .filter((x) => x.threshold != null && x.discount != null) as { threshold: number; discount: number }[];
  if (filled.length < 2) return true;
  filled.sort((a, b) => a.threshold - b.threshold);
  for (let i = 1; i < filled.length; i++) {
    if (filled[i].discount < filled[i - 1].discount) {
      return false;
    }
  }
  return true;
};

const nightOptions = [
  { value: 3, label: '3 nights' },
  { value: 5, label: '5 nights' },
  { value: 7, label: '7 nights' },
  { value: 14, label: '14 nights' },
];

const guestOptions = [
  { value: 1, label: '1 guest' },
  { value: 2, label: '2 guests' },
  { value: 3, label: '3 guests' },
  { value: 4, label: '4 guests' },
  { value: 5, label: '5 guests' },
  { value: 6, label: '6 guests' },
];

const discountPercentOptions = [
  { value: 5, label: '5%' },
  { value: 10, label: '10%' },
  { value: 15, label: '15%' },
  { value: 20, label: '20%' },
  { value: 'custom', label: 'Custom' },
];

const NightMoreNightsSelect = ({ name }: { name: number }) => {
  const allNightDiscounts = Form.useWatch('nightDiscounts') || [];
  const currentValue = allNightDiscounts[name]?.moreNights;
  const usedValues = allNightDiscounts
    .map((item: { moreNights?: number }) => item?.moreNights)
    .filter((v: number | undefined): v is number => v != null);
  const options = nightOptions.filter(
    (opt) => !usedValues.includes(opt.value) || currentValue === opt.value
  );
  return (
    <Form.Item
      name={[name, 'moreNights']}
      label="More nights"
      rules={[{ required: true, message: 'Required' }]}
      style={{ marginBottom: 0 }}
    >
      <Select
        options={options}
        placeholder="Select"
        style={{ width: '100%' }}
        allowClear
      />
    </Form.Item>
  );
};

const GuestLessGuestsSelect = ({ name }: { name: number }) => {
  const allGuestDiscounts = Form.useWatch('guestDiscounts') || [];
  const currentValue = allGuestDiscounts[name]?.lessGuests;
  const usedValues = allGuestDiscounts
    .map((item: { lessGuests?: number }) => item?.lessGuests)
    .filter((v: number | undefined): v is number => v != null);
  const options = guestOptions.filter(
    (opt) => !usedValues.includes(opt.value) || currentValue === opt.value
  );
  return (
    <Form.Item
      name={[name, 'lessGuests']}
      label="Up to X guests"
      rules={[{ required: true, message: 'Required' }]}
      style={{ marginBottom: 0 }}
    >
      <Select
        options={options}
        placeholder="Select"
        style={{ width: '100%' }}
        allowClear
      />
    </Form.Item>
  );
};

const NightDiscountPercent = ({ name }: { name: number }) => {
  const form = Form.useFormInstance();
  const discountType = Form.useWatch(['nightDiscounts', name, 'discountPercentType']);
  const isCustom = discountType === 'custom';
  return (
    <>
      <Form.Item
        name={[name, 'discountPercentType']}
        label="Discount %"
        rules={[{ required: true, message: 'Required' }]}
        style={{ marginBottom: 0 }}
      >
        <Select
          options={discountPercentOptions}
          placeholder="Select"
          style={{ width: '100%' }}
          onChange={() => form?.setFieldValue(['nightDiscounts', name, 'discountPercentCustom'], undefined)}
        />
      </Form.Item>
      {isCustom && (
        <Form.Item
          name={[name, 'discountPercentCustom']}
          rules={[
            { required: true, message: 'Enter 1-100' },
            { type: 'number', min: 1, max: 100, message: '1-100' },
          ]}
        >
          <InputNumber min={1} max={100} style={{ width: '100%' }} placeholder="1-100" addonAfter="%" />
        </Form.Item>
      )}
    </>
  );
};

const GuestDiscountPercent = ({ name }: { name: number }) => {
  const form = Form.useFormInstance();
  const discountType = Form.useWatch(['guestDiscounts', name, 'discountPercentType']);
  const isCustom = discountType === 'custom';
  return (
    <>
      <Form.Item
        name={[name, 'discountPercentType']}
        label="Discount %"
        rules={[{ required: true, message: 'Required' }]}
        style={{ marginBottom: 0 }}
      >
        <Select
          options={discountPercentOptions}
          placeholder="Select"
          style={{ width: '100%' }}
          onChange={() => form?.setFieldValue(['guestDiscounts', name, 'discountPercentCustom'], undefined)}
        />
      </Form.Item>
      {isCustom && (
        <Form.Item
          name={[name, 'discountPercentCustom']}
          rules={[
            { required: true, message: 'Enter 1-100' },
            { type: 'number', min: 1, max: 100, message: '1-100' },
          ]}
        >
          <InputNumber min={1} max={100} style={{ width: '100%' }} placeholder="1-100" addonAfter="%" />
        </Form.Item>
      )}
    </>
  );
};

export default function AddListing() {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [listingId] = useState(() => generateListingId());
  const category = Form.useWatch('category', form);
  const discountsEnabled = Form.useWatch('discountsEnabled', form) ?? false;

  useEffect(() => {
    if (discountsEnabled) {
      const night = form.getFieldValue('nightDiscounts') || [];
      const guest = form.getFieldValue('guestDiscounts') || [];
      if (night.length === 0) {
        form.setFieldValue('nightDiscounts', [{ moreNights: nightOptions[0].value, discountPercentType: discountPercentOptions[0].value }]);
      }
      if (guest.length === 0) {
        form.setFieldValue('guestDiscounts', [{ lessGuests: guestOptions[0].value, discountPercentType: discountPercentOptions[0].value }]);
      }
    }
  }, [discountsEnabled, form]);

  const onFinish = (values: Record<string, unknown>) => {
    if (values.discountsEnabled) {
      const nightItems = (values.nightDiscounts || []) as { moreNights?: number; discountPercentType?: number | 'custom'; discountPercentCustom?: number }[];
      const guestItems = (values.guestDiscounts || []) as { lessGuests?: number; discountPercentType?: number | 'custom'; discountPercentCustom?: number }[];
      if (!validateProgressiveTiers(nightItems, 'moreNights')) {
        message.error('Night discounts: higher nights threshold must have equal or greater discount');
        return;
      }
      if (!validateProgressiveTiers(guestItems, 'lessGuests')) {
        message.error('Guest discounts: higher guest threshold must have equal or greater discount');
        return;
      }
    }
    // TODO: persist via backend when integrated
    navigate('/listings');
  };

  return (
    <>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>
          Add Listing
        </Title>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/listings')}
        >
          Back
        </Button>
      </Row>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        initialValues={{
          rooms: 1,
          beds: 1,
          maxGuests: 1,
          discountsEnabled: false,
          prices: [{ period: 'daily', price: undefined }],
          nightDiscounts: [],
          guestDiscounts: [],
        }}
      >
      <Card title="Basic Details">
          <Form.Item label="Listing ID">
            <Input
              value={listingId}
              readOnly
              size="large"
              addonAfter={
                <Button
                  type="text"
                  icon={<CopyOutlined />}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(listingId);
                      message.success('Listing ID copied!');
                    } catch {
                      message.error('Failed to copy');
                    }
                  }}
                  title="Copy ID"
                />
              }
            />
          </Form.Item>

          <Form.Item
            name="listingName"
            label="Listing Name"
            rules={[{ required: true, message: 'Please enter the listing name' }]}
          >
            <Input placeholder="Enter listing name" size="large" />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            rules={[{ required: true, message: 'Please enter the description' }]}
          >
            <TextArea rows={4} placeholder="Enter description" />
          </Form.Item>
      </Card>

      <Card title="Property Details" style={{ marginTop: 24 }}>
          <Row gutter={24}>
            <Col xs={24} lg={12}>
              <Form.Item
                name="rentalPeriodType"
                label="Rental Period Type"
                rules={[{ required: true, message: 'Please select rental period type' }]}
              >
                <Select
                  options={rentalPeriodOptions}
                  placeholder="Select rental period type"
                  size="large"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} lg={12}>
              <Form.Item
                name="category"
                label="Category"
                rules={[{ required: true, message: 'Please select category' }]}
              >
                <Select
                  options={categoryOptions}
                  placeholder="Select category"
                  size="large"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item
                name="size"
                label="Size"
                rules={[{ required: true, message: 'Please select size' }]}
              >
                <Select
                  options={sizeOptions}
                  placeholder="Select size"
                  size="large"
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item name="rooms" label="Rooms">
                <InputNumber
                  min={1}
                  size="large"
                  style={{ width: '100%' }}
                  placeholder="1"
                  disabled={category === 'ger'}
                />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item name="beds" label="Beds">
                <InputNumber min={1} size="large" style={{ width: '100%' }} placeholder="1" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item name="maxGuests" label="Max guests">
                <InputNumber min={1} size="large" style={{ width: '100%' }} placeholder="1" />
              </Form.Item>
            </Col>
          </Row>
      </Card>

      <Card title="Price Details" style={{ marginTop: 24 }}>
          <Form.List
            name="prices"
            rules={[
              {
                validator: async (_, prices) => {
                  if (!prices || prices.length === 0) {
                    return Promise.reject(new Error('Add at least one price'));
                  }
                  const periods = (prices as { period?: string }[])
                    .map((p) => p?.period)
                    .filter((p: string | undefined): p is string => Boolean(p));
                  const unique = new Set(periods);
                  if (periods.length !== unique.size) {
                    return Promise.reject(new Error('Period must be unique per row'));
                  }
                  if (!periods.includes('daily')) {
                    return Promise.reject(new Error('Daily price is required as fallback'));
                  }
                },
              },
            ]}
          >
            {(fields, { add, remove }) => {
              const handleAddPriceRow = () => {
                const prices = form.getFieldValue('prices') || [];
                const usedPeriods = (prices as { period?: string }[])
                  .map((p) => p?.period)
                  .filter((p: string | undefined): p is string => Boolean(p));
                const nextPeriod = periodOptions.find((opt) => !usedPeriods.includes(opt.value));
                add(nextPeriod ? { period: nextPeriod.value, price: undefined } : {});
              };
              return (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <div
                    key={key}
                    style={{
                      display: 'flex',
                      gap: 12,
                      alignItems: 'flex-end',
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <PricePeriodSelect name={name} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Form.Item
                        {...restField}
                        name={[name, 'price']}
                        label="Price"
                        rules={[
                          { required: true, message: 'Enter price' },
                          { type: 'number', min: 0.01, message: 'Price must be positive' },
                        ]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber
                          min={0.01}
                          step={0.01}
                          style={{ width: '100%' }}
                          placeholder="0.00"
                          addonBefore="$"
                        />
                      </Form.Item>
                    </div>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => remove(name)}
                      disabled={fields.length === 1}
                      style={{ flexShrink: 0 }}
                    />
                  </div>
                ))}
                {fields.length < MAX_PRICE_ROWS && (
                  <Form.Item>
                    <Button type="dashed" onClick={handleAddPriceRow} icon={<PlusOutlined />} block>
                      Add Price Row
                    </Button>
                  </Form.Item>
                )}
              </>
            );
            }}
          </Form.List>
      </Card>

      <Card title="Discount Details" style={{ marginTop: 24 }}>
          <Form.Item
            name="discountsEnabled"
            label="Discounts Enabled"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: -8, marginBottom: 8 }}>
            When enabled, only the best qualifying discount (night or guest) applies—no stacking.
          </Typography.Text>

          {discountsEnabled && (
            <>
              <Typography.Title level={5} style={{ marginTop: 24, marginBottom: 8 }}>
                Night Based
              </Typography.Title>
              <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                Each nights option (3, 5, 7, 14) can only be used once. Apply highest qualifying rule.
              </Typography.Text>
              <Form.List name="nightDiscounts">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name }) => (
                      <div
                        key={key}
                        style={{
                          display: 'flex',
                          gap: 12,
                          alignItems: 'flex-end',
                          marginBottom: 16,
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <NightMoreNightsSelect name={name} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <NightDiscountPercent name={name} />
                        </div>
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => remove(name)}
                          style={{ flexShrink: 0 }}
                        />
                      </div>
                    ))}
                    {fields.length < MAX_NIGHT_GUEST_DISCOUNT_ROWS && (
                      <Form.Item>
                        <Button
                          type="dashed"
                          onClick={() => add()}
                          icon={<PlusOutlined />}
                          block
                        >
                          Add Night Based
                        </Button>
                      </Form.Item>
                    )}
                  </>
                )}
              </Form.List>

              <Typography.Title level={5} style={{ marginTop: 24, marginBottom: 8 }}>
                Guest Based
              </Typography.Title>
              <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                Each guest option can only be used once. Only one discount applies (highest of night or guest).
              </Typography.Text>
              <Form.List name="guestDiscounts">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name }) => (
                      <div
                        key={key}
                        style={{
                          display: 'flex',
                          gap: 12,
                          alignItems: 'flex-end',
                          marginBottom: 16,
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <GuestLessGuestsSelect name={name} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <GuestDiscountPercent name={name} />
                        </div>
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => remove(name)}
                          style={{ flexShrink: 0 }}
                        />
                      </div>
                    ))}
                    {fields.length < MAX_NIGHT_GUEST_DISCOUNT_ROWS && (
                      <Form.Item>
                        <Button
                          type="dashed"
                          onClick={() => add()}
                          icon={<PlusOutlined />}
                          block
                        >
                          Add Guest Based
                        </Button>
                      </Form.Item>
                    )}
                  </>
                )}
              </Form.List>
            </>
          )}

          <Form.Item style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
            <Space>
              <Button type="primary" htmlType="submit" size="large">
                Create Listing
              </Button>
              <Button size="large" onClick={() => navigate('/listings')}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
      </Card>
      </Form>
    </>
  );
}
