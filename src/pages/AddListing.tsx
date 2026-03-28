import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, useLocation, useBlocker } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Anchor,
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
  Modal,
  Table,
  Radio,
  TimePicker,
  Upload,
  Image,
  Tag,
} from 'antd';
import {
  ArrowLeftOutlined,
  CopyOutlined,
  PlusOutlined,
  DeleteOutlined,
  SnippetsOutlined,
  UploadOutlined,
  HolderOutlined,
  CarOutlined,
  WifiOutlined,
  DesktopOutlined,
  FireOutlined,
  CloudOutlined,
  CoffeeOutlined,
  ForkOutlined,
  ToolOutlined,
  EnvironmentOutlined,
  ApartmentOutlined,
  RiseOutlined,
  ThunderboltOutlined,
  CompassOutlined,
  RocketOutlined,
  CarryOutOutlined,
  SafetyCertificateOutlined,
  ArrowUpOutlined,
  TeamOutlined,
  VideoCameraOutlined,
  KeyOutlined,
  SunOutlined,
  InboxOutlined,
  BankOutlined,
  GlobalOutlined,
  ContainerOutlined,
  HddOutlined,
  AppstoreOutlined,
  CameraOutlined,
  AudioMutedOutlined,
  HeartOutlined,
  FallOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd';
import { LISTING_RULES_STORAGE_KEY, DEFAULT_TEMPLATE_ID_KEY, PREVIEW_DRAFT_KEY, ensureDefaultListingRuleExists } from '../constants/listingRules';
import type { StoredListing } from '../utils/listingStorage';
import {
  serializeListingForStorage,
  addListing,
  updateListing,
  getListingById,
  storedDataToFormValues,
  clearFeaturedFromOtherListings,
} from '../utils/listingStorage';
import { loadHosts } from '../utils/hostStorage';

const GALLERY_REORDER_TYPE = 'application/x-gallery-reorder';
const GALLERY_MAX_FILE_SIZE_MB = 5;
const GALLERY_MAX_FILE_SIZE_BYTES = GALLERY_MAX_FILE_SIZE_MB * 1024 * 1024;

const createDragPreview = () => {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;top:-9999px;width:100px;height:100px;background:rgba(255,255,255,0.95);border:2px solid #ed1c3c;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,0.35);pointer-events:none;';
  el.innerHTML = '<span style="position:absolute;top:8px;left:8px;color:#ed1c3c;font-size:12px;opacity:0.7;">Move</span>';
  document.body.appendChild(el);
  return el;
};

const { Title } = Typography;

const getRuleTemplateOptions = () => {
  ensureDefaultListingRuleExists();
  try {
    const stored = localStorage.getItem(LISTING_RULES_STORAGE_KEY);
    const templates = stored ? (JSON.parse(stored) as { key: string; name: string }[]) : [];
    return templates.map((t) => ({ value: t.key, label: t.name }));
  } catch {
    return [];
  }
};

const getDefaultSelectedTemplateId = () => {
  ensureDefaultListingRuleExists();
  try {
    const defaultId = localStorage.getItem(DEFAULT_TEMPLATE_ID_KEY);
    if (!defaultId) return undefined;
    const stored = localStorage.getItem(LISTING_RULES_STORAGE_KEY);
    const templates = stored ? (JSON.parse(stored) as { key: string }[]) : [];
    return templates.some((t) => t.key === defaultId) ? defaultId : undefined;
  } catch {
    return undefined;
  }
};
const { TextArea } = Input;

/** Preview image as square thumbnail with cover (fill/crop) instead of Ant Design's default contain (letterbox) */
const previewImageCover = (file: File | Blob): Promise<string> =>
  new Promise((resolve) => {
    if (!file.type?.startsWith('image/')) {
      resolve('');
      return;
    }
    if (file.type === 'image/gif') {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string) || '');
      reader.readAsDataURL(file);
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      const size = 200;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('');
        return;
      }
      const { width, height } = img;
      const scale = Math.max(size / width, size / height);
      const sw = size / scale;
      const sh = size / scale;
      const sx = (width - sw) / 2;
      const sy = (height - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
      const dataUrl = canvas.toDataURL();
      if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
      resolve(dataUrl);
    };
    img.onerror = () => resolve('');
    img.src = URL.createObjectURL(file);
  });

const arrayMove = <T,>(arr: T[], from: number, to: number): T[] => {
  const result = [...arr];
  const [removed] = result.splice(from, 1);
  result.splice(to, 0, removed);
  return result;
};

const SortableUploadItem = ({
  originNode,
  index,
  onReorder,
}: {
  originNode: React.ReactElement;
  file: UploadFile;
  index: number;
  fileList: UploadFile[];
  onReorder: (from: number, to: number) => void;
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData(GALLERY_REORDER_TYPE, String(index));
    e.dataTransfer.effectAllowed = 'move';
    const preview = createDragPreview();
    e.dataTransfer.setDragImage(preview, 50, 50);
    setTimeout(() => preview.remove(), 0);
    setIsDragging(true);
  };
  const handleDragEnd = () => {
    setIsDragging(false);
    setIsDragOver(false);
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (e.dataTransfer.types.includes(GALLERY_REORDER_TYPE)) {
      setIsDragOver(true);
    }
  };
  const handleDragLeave = () => setIsDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const from = parseInt(e.dataTransfer.getData(GALLERY_REORDER_TYPE), 10);
    if (from === index || isNaN(from)) return;
    onReorder(from, index);
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="gallery-sortable-item"
      data-dragging={isDragging}
      data-drag-over={isDragOver}
      style={{
        position: 'relative',
        cursor: isDragging ? 'grabbing' : 'grab',
        transition: 'opacity 0.2s, transform 0.2s, outline 0.15s',
      }}
    >
      <span style={{ position: 'absolute', top: 4, left: 4, zIndex: 10, color: 'rgba(255,255,255,0.85)' }}>
        <HolderOutlined />
      </span>
      {originNode}
    </div>
  );
};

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

const locationParentOptions = [
  { value: 'arkhangai', label: 'Arkhangai Province' },
  { value: 'darkhan-uul', label: 'Darkhan-Uul Province' },
  { value: 'ulaanbaatar', label: 'Ulaanbaatar City' },
  { value: 'orkhon', label: 'Orkhon Province' },
];

const locationChildrenByParent: Record<string, { value: string; label: string }[]> = {
  arkhangai: [
    { value: 'ondor-ulaan', label: 'Öndör-Ulaan Soum' },
    { value: 'khotont', label: 'Khotont Soum' },
    { value: 'tsetserleg', label: 'Tsetserleg Soum' },
  ],
  'darkhan-uul': [
    { value: 'darkhan-city', label: 'Darkhan City' },
    { value: 'zaluuchuud', label: 'Zaluuchuud' },
    { value: 'nairamdal', label: 'Nairamdal' },
    { value: 'khan-tugul', label: 'Khan Tugul' },
  ],
  ulaanbaatar: [
    { value: 'sukhbaatar', label: 'Sukhbaatar District' },
    { value: 'khan-uul', label: 'Khan-Uul District' },
    { value: 'chingeltei', label: 'Chingeltei District' },
  ],
  orkhon: [
    { value: 'erdenet', label: 'Erdenet City' },
    { value: 'ar-mergen', label: 'Ar Mergen' },
    { value: 'baylag', label: 'Baylag' },
    { value: 'tugul', label: 'Tugul' },
  ],
};

const familiarLocationSuggestions = [
  'Talbai',
  'Zaluuchuud ordon',
  'Tsetserleg',
  'Erdenet',
  'Darkhan',
  'Sukhbaatar',
  'Chingeltei',
  'Khan-Uul',
  'Nairamdal',
  'Khan Tugul',
];

const amenitiesInterior = [
  { value: 'carParking', label: 'Car Parking' },
  { value: 'internet', label: 'Internet' },
  { value: 'smartTV', label: 'Smart TV' },
  { value: 'heating', label: 'Heating' },
  { value: 'airConditioning', label: 'Air Conditioning' },
  { value: 'washerDryer', label: 'Washer / Dryer' },
  { value: 'workspace', label: 'Workspace / Desk' },
  { value: 'safe', label: 'Safe' },
  { value: 'elevator', label: 'Elevator' },
  { value: 'doorman', label: 'Doorman' },
  { value: 'pool', label: 'Pool' },
  { value: 'storage', label: 'Storage' },
  { value: 'fireplace', label: 'Fireplace' },
  { value: 'cctv', label: 'CCTV' },
  { value: 'keyCard', label: 'Key Card Access' },
  { value: 'accessible', label: 'Accessible' },
  { value: 'furnished', label: 'Furnished' },
  { value: 'bikeStorage', label: 'Bike Storage' },
  { value: 'solarPower', label: 'Solar Power' },
];

const amenitiesKitchenTools = [
  { value: 'cup', label: 'Cup' },
  { value: 'fork', label: 'Fork' },
  { value: 'ladle', label: 'Ladle' },
  { value: 'plates', label: 'Plates & Bowls' },
  { value: 'potsPans', label: 'Pots & Pans' },
  { value: 'microwave', label: 'Microwave' },
  { value: 'oven', label: 'Oven' },
  { value: 'fridge', label: 'Fridge' },
  { value: 'kettle', label: 'Kettle' },
  { value: 'toaster', label: 'Toaster' },
  { value: 'dishwasher', label: 'Dishwasher' },
];

const amenitiesEnvironment = [
  { value: 'riverside', label: 'Riverside' },
  { value: 'forest', label: 'Forest' },
  { value: 'mountainView', label: 'Mountain View' },
  { value: 'garden', label: 'Garden' },
  { value: 'lakeView', label: 'Lake View' },
  { value: 'countryside', label: 'Countryside' },
  { value: 'cityView', label: 'City View' },
  { value: 'quietArea', label: 'Quiet Area' },
  { value: 'balcony', label: 'Balcony' },
  { value: 'yard', label: 'Yard' },
];

const amenitiesActivities = [
  { value: 'ps5Gaming', label: 'PS5 Gaming' },
  { value: 'hiking', label: 'Hiking' },
  { value: 'fishing', label: 'Fishing' },
  { value: 'horseRiding', label: 'Horse Riding' },
  { value: 'biking', label: 'Biking' },
  { value: 'camping', label: 'Camping' },
  { value: 'skiing', label: 'Skiing' },
  { value: 'yoga', label: 'Yoga' },
  { value: 'barbecue', label: 'Barbecue' },
  { value: 'boardGames', label: 'Board Games' },
  { value: 'swimming', label: 'Swimming' },
  { value: 'photography', label: 'Photography' },
];

const AMENITIES_TOTAL =
  amenitiesInterior.length +
  amenitiesKitchenTools.length +
  amenitiesEnvironment.length +
  amenitiesActivities.length;

const amenityIconMap: Record<string, React.ReactNode> = {
  carParking: <CarOutlined />,
  internet: <WifiOutlined />,
  smartTV: <DesktopOutlined />,
  heating: <FireOutlined />,
  airConditioning: <CloudOutlined />,
  washerDryer: <CarryOutOutlined />,
  workspace: <DesktopOutlined />,
  safe: <SafetyCertificateOutlined />,
  elevator: <ArrowUpOutlined />,
  doorman: <TeamOutlined />,
  pool: <RiseOutlined />,
  storage: <InboxOutlined />,
  fireplace: <FireOutlined />,
  cctv: <VideoCameraOutlined />,
  keyCard: <KeyOutlined />,
  accessible: <HeartOutlined />,
  furnished: <AppstoreOutlined />,
  bikeStorage: <CarOutlined />,
  solarPower: <SunOutlined />,
  cup: <CoffeeOutlined />,
  fork: <ForkOutlined />,
  ladle: <ToolOutlined />,
  plates: <AppstoreOutlined />,
  potsPans: <ContainerOutlined />,
  microwave: <ThunderboltOutlined />,
  oven: <FireOutlined />,
  fridge: <HddOutlined />,
  kettle: <CoffeeOutlined />,
  toaster: <ThunderboltOutlined />,
  dishwasher: <ToolOutlined />,
  riverside: <EnvironmentOutlined />,
  forest: <ApartmentOutlined />,
  mountainView: <RiseOutlined />,
  garden: <BankOutlined />,
  lakeView: <CloudOutlined />,
  countryside: <GlobalOutlined />,
  cityView: <BankOutlined />,
  quietArea: <AudioMutedOutlined />,
  balcony: <ApartmentOutlined />,
  yard: <EnvironmentOutlined />,
  ps5Gaming: <ThunderboltOutlined />,
  hiking: <CompassOutlined />,
  fishing: <RocketOutlined />,
  horseRiding: <RocketOutlined />,
  biking: <RocketOutlined />,
  camping: <ApartmentOutlined />,
  skiing: <FallOutlined />,
  yoga: <HeartOutlined />,
  barbecue: <FireOutlined />,
  boardGames: <AppstoreOutlined />,
  swimming: <RiseOutlined />,
  photography: <CameraOutlined />,
};

function AmenityChipGroup({
  options,
  value = [],
  onChange,
  iconMap = amenityIconMap,
}: {
  options: { value: string; label: string }[];
  value?: string[];
  onChange?: (next: string[]) => void;
  iconMap?: Record<string, React.ReactNode>;
}) {
  const toggle = (val: string) => {
    const next = value.includes(val) ? value.filter((v) => v !== val) : [...value, val];
    onChange?.(next);
  };
  return (
    <div className="amenity-chip-grid">
      {options.map((opt) => {
        const selected = value.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            className={`amenity-chip ${selected ? 'amenity-chip-selected' : ''}`}
            onClick={() => toggle(opt.value)}
          >
            <span className="amenity-chip-icon">{iconMap[opt.value] ?? null}</span>
            <span className="amenity-chip-label">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const MAX_ADDITIONAL_SERVICES = 3;

const chargeTypeOptions = [
  { value: 'perGuest', label: 'Per guest' },
  { value: 'perNight', label: 'Per night' },
  { value: 'both', label: 'Both' },
];

const AdditionalServiceTitle = ({ name, form }: { name: number; form: ReturnType<typeof Form.useForm>[0] }) => {
  const serviceName = Form.useWatch(['additionalServices', name, 'serviceName'], form);
  const title = serviceName?.trim() || `Service ${name + 1}`;
  return <Typography.Text type="secondary">{title}</Typography.Text>;
};

const UrlInputWithButton = ({
  value,
  onChange,
  placeholder,
  ...rest
}: {
  value?: string;
  onChange?: (v: string) => void;
  placeholder?: string;
}) => (
  <Input
    value={value}
    onChange={(e) => onChange?.(e.target.value)}
    placeholder={placeholder}
    addonAfter={
      value ? (
        <Button type="text" size="small" icon={<DeleteOutlined />} onClick={() => onChange?.('')} title="Remove" />
      ) : (
        <Button
          type="text"
          size="small"
          icon={<SnippetsOutlined />}
          title="Paste"
          onClick={async () => {
            try {
              const t = await navigator.clipboard.readText();
              onChange?.(t);
            } catch {
              message.error('Failed to paste');
            }
          }}
        />
      )
    }
    {...rest}
  />
);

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

const computeBestDiscount = (
  nights: number,
  guests: number,
  nightDiscounts: { moreNights?: number; discountPercentType?: number | 'custom'; discountPercentCustom?: number }[],
  guestDiscounts: { lessGuests?: number; discountPercentType?: number | 'custom'; discountPercentCustom?: number }[]
): { source: 'night' | 'guest' | null; percent: number } => {
  const nightPct = nightDiscounts
    .filter((d) => d.moreNights != null && nights >= d.moreNights)
    .map((d) => getDiscountPercentValue(d))
    .filter((p): p is number => p != null);
  const bestNightPct = nightPct.length > 0 ? Math.max(...nightPct) : 0;
  const guestPct = guestDiscounts
    .filter((d) => d.lessGuests != null && guests <= d.lessGuests)
    .map((d) => getDiscountPercentValue(d))
    .filter((p): p is number => p != null);
  const bestGuestPct = guestPct.length > 0 ? Math.max(...guestPct) : 0;
  if (bestNightPct > 0 || bestGuestPct > 0) {
    if (bestNightPct >= bestGuestPct) return { source: 'night', percent: bestNightPct };
    return { source: 'guest', percent: bestGuestPct };
  }
  return { source: null, percent: 0 };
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

const NightDiscountPercent = ({ name }: { name: number }) => (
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
    />
  </Form.Item>
);

const GuestDiscountPercent = ({ name }: { name: number }) => (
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
    />
  </Form.Item>
);

export default function AddListing() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [form] = Form.useForm();
  const editId = searchParams.get('edit');
  const [listingId] = useState(() => editId ?? generateListingId());
  const [isEditMode] = useState(!!editId);
  const category = Form.useWatch('category', form);
  const discountsEnabled = Form.useWatch('discountsEnabled', form) ?? false;
  const timeDetailsMode = Form.useWatch('timeDetailsMode', form) ?? 'all';
  const listingRulesMode = Form.useWatch('listingRulesMode', form) ?? 'template';
  const parentLocation = Form.useWatch('parentLocation', form);
  const amenities = Form.useWatch('amenities', form) || {};
  const amenitiesSelected =
    (amenities.interior?.length ?? 0) +
    (amenities.kitchenTools?.length ?? 0) +
    (amenities.environment?.length ?? 0) +
    (amenities.activities?.length ?? 0);
  const amenitiesUnselected = AMENITIES_TOTAL - amenitiesSelected;
  const prices = Form.useWatch('prices', form) || [];
  const nightDiscounts = Form.useWatch('nightDiscounts', form) || [];
  const guestDiscounts = Form.useWatch('guestDiscounts', form) || [];
  const gallery = Form.useWatch('gallery', form) || [];
  const additionalServices = Form.useWatch('additionalServices', form) || [];
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const [isDirty, setIsDirty] = useState(false);

  const hostOptions = useMemo(
    () =>
      loadHosts().map((h) => ({
        value: h.id,
        label: [h.firstName, h.lastName].filter(Boolean).join(' ') || 'Unnamed',
      })),
    []
  );

  const blocker = useBlocker(
    ({ nextLocation }) =>
      !!isDirty &&
      nextLocation != null &&
      nextLocation.pathname !== '/listings/preview'
  );
  useEffect(() => {
    if (blocker.state === 'blocked') {
      Modal.confirm({
        title: 'Unsaved changes',
        content: 'You have unsaved changes. Leave anyway?',
        okText: 'Leave',
        cancelText: 'Stay',
        onOk: () => blocker.proceed(),
        onCancel: () => blocker.reset(),
      });
    }
  }, [blocker.state, blocker]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const handleImagePreview = (file: { url?: string; thumbUrl?: string; response?: { url?: string }; originFileObj?: File }) => {
    // Use full image for modal: prefer originFileObj (full file) over thumbUrl (thumbnail from previewFile)
    let url = '';
    if (file.originFileObj instanceof File) {
      url = URL.createObjectURL(file.originFileObj);
    } else {
      url = file.url || file.response?.url || file.thumbUrl || '';
    }
    setPreviewImageUrl(url);
    setPreviewOpen(true);
  };

  const handlePreviewClose = (visible: boolean) => {
    if (!visible && previewImageUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewImageUrl);
    }
    setPreviewOpen(visible);
  };

  const handleGalleryReorder = (fromIndex: number, toIndex: number) => {
    const newList = arrayMove(gallery, fromIndex, toIndex);
    form.setFieldsValue({ gallery: newList });
  };

  const dailyRate = (() => {
    const daily = (prices as { period?: string; price?: number }[]).find((p) => p?.period === 'daily');
    return typeof daily?.price === 'number' && daily.price > 0 ? daily.price : null;
  })();

  const priceSummary = (prices as { period?: string; price?: number }[])
    .filter((p) => p?.period && typeof p?.price === 'number' && p.price > 0)
    .map((p) => ({
      period: periodOptions.find((o) => o.value === p?.period)?.label ?? p?.period ?? '',
      price: p?.price ?? 0,
    }));

  const nightRules = (nightDiscounts as { moreNights?: number; discountPercentType?: number | 'custom'; discountPercentCustom?: number }[])
    .filter((d) => d.moreNights != null && getDiscountPercentValue(d) != null)
    .map((d) => ({ nights: d.moreNights!, pct: getDiscountPercentValue(d)! }))
    .sort((a, b) => a.nights - b.nights);

  const guestRules = (guestDiscounts as { lessGuests?: number; discountPercentType?: number | 'custom'; discountPercentCustom?: number }[])
    .filter((d) => d.lessGuests != null && getDiscountPercentValue(d) != null)
    .map((d) => ({ guests: d.lessGuests!, pct: getDiscountPercentValue(d)! }))
    .sort((a, b) => a.guests - b.guests);

  const exampleScenarios = [
    { nights: 3, guests: 2 },
    { nights: 5, guests: 4 },
    { nights: 7, guests: 2 },
    { nights: 14, guests: 6 },
  ];

  const parseTimeValues = (values: Record<string, unknown>) => {
    const parseTime = (val: unknown): dayjs.Dayjs | undefined => {
      if (val == null) return undefined;
      if (typeof val === 'string' && /^\d{1,2}:\d{2}$/.test(val)) {
        const d = dayjs(`1970-01-01T${val}:00`);
        return d.isValid() ? d : undefined;
      }
      const d = dayjs(val as string);
      return d.isValid() ? d : undefined;
    };
    const allIn = parseTime(values.allDaysCheckIn);
    const allOut = parseTime(values.allDaysCheckOut);
    if (allIn) values.allDaysCheckIn = allIn;
    if (allOut) values.allDaysCheckOut = allOut;
    const wdIn = parseTime(values.weekdaysCheckIn ?? values.weekdayCheckIn);
    const wdOut = parseTime(values.weekdaysCheckOut ?? values.weekdayCheckOut);
    if (wdIn) values.weekdaysCheckIn = wdIn;
    if (wdOut) values.weekdaysCheckOut = wdOut;
    const weIn = parseTime(values.weekendsCheckIn ?? values.weekendCheckIn);
    const weOut = parseTime(values.weekendsCheckOut ?? values.weekendCheckOut);
    if (weIn) values.weekendsCheckIn = weIn;
    if (weOut) values.weekendsCheckOut = weOut;
  };

  useEffect(() => {
    const fromPreview = (location.state as { fromPreview?: boolean })?.fromPreview;
    if (fromPreview) {
      try {
        const raw = sessionStorage.getItem(PREVIEW_DRAFT_KEY);
        if (raw) {
          const draft = JSON.parse(raw) as StoredListing;
          if (draft?.data) {
            const values = storedDataToFormValues(draft.data);
            parseTimeValues(values);
            form.setFieldsValue(values);
          }
        }
      } catch {
        message.error('Could not load draft from preview');
      }
      return;
    }
    if (editId) {
      const listing = getListingById(editId);
      if (listing?.data) {
        const values = storedDataToFormValues(listing.data);
        parseTimeValues(values);
        form.setFieldsValue(values);
      }
    }
  }, [editId, location.state, form]);

  useEffect(() => {
    if (listingRulesMode === 'template') {
      const defaultId = getDefaultSelectedTemplateId();
      if (defaultId) {
        form.setFieldValue('selectedTemplateId', defaultId);
      }
    }
  }, [listingRulesMode, form]);

  useEffect(() => {
    if (discountsEnabled) {
      const night = form.getFieldValue('nightDiscounts') || [];
      const guest = form.getFieldValue('guestDiscounts') || [];
      if (night.length === 0) {
        form.setFieldValue('nightDiscounts', [{ moreNights: nightOptions[0].value, discountPercentType: discountPercentOptions[0].value }]);
      }
      if (guest.length === 0) {
        form.setFieldValue('guestDiscounts', [{ lessGuests: 3, discountPercentType: discountPercentOptions[0].value }]);
      }
    }
  }, [discountsEnabled, form]);

  const handlePreview = async () => {
    try {
      await form.validateFields();
    } catch {
      return;
    }
    const values = form.getFieldsValue();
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
    try {
      const stored = await serializeListingForStorage(values, listingId);
      const existing = getListingById(listingId);
      if (existing) {
        stored.status = existing.status;
        stored.views = existing.views;
      }
      sessionStorage.setItem(PREVIEW_DRAFT_KEY, JSON.stringify(stored));
      navigate('/listings/preview');
    } catch (e) {
      message.error('Failed to prepare preview');
      console.error(e);
    }
  };

  const onFinish = async (values: Record<string, unknown>) => {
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
    try {
      let stored = await serializeListingForStorage(values, listingId);
      if (stored.data.featured === true) {
        clearFeaturedFromOtherListings(listingId);
      }
      try {
        if (isEditMode) {
          updateListing(stored);
          message.success('Listing updated (local storage)');
        } else {
          addListing(stored);
          message.success('Listing saved (local storage)');
        }
        navigate('/listings');
      } catch (saveErr) {
        const isQuota = saveErr instanceof Error && saveErr.message === 'STORAGE_QUOTA_EXCEEDED';
        if (isQuota) {
          stored = await serializeListingForStorage(values, listingId, true);
          if (isEditMode) {
            updateListing(stored);
            message.warning('Listing updated without images (storage limit). Images will need to be re-added.');
          } else {
            addListing(stored);
            message.warning('Listing saved without images (storage limit). Images will need to be re-added.');
          }
          navigate('/listings');
        } else {
          throw saveErr;
        }
      }
    } catch (e) {
      message.error('Failed to save listing');
      console.error(e);
    }
  };

  return (
    <>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Space align="center">
          <Title level={4} style={{ margin: 0 }}>
            {isEditMode ? 'Edit Listing' : 'Add Listing'}
          </Title>
          {isEditMode && editId && (() => {
            const listing = getListingById(editId);
            return listing ? (
              <Tag color={listing.status === 'Published' ? 'green' : 'default'}>{listing.status || 'Draft'}</Tag>
            ) : null;
          })()}
        </Space>
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => {
            if (isDirty) {
              Modal.confirm({
                title: 'Unsaved changes',
                content: 'You have unsaved changes. Leave anyway?',
                okText: 'Leave',
                cancelText: 'Stay',
                onOk: () => navigate('/listings'),
              });
            } else {
              navigate('/listings');
            }
          }}
        >
          Back
        </Button>
      </Row>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        onValuesChange={() => setIsDirty(true)}
        initialValues={{
          rooms: 1,
          beds: 1,
          maxGuests: 1,
          minimumStay: 1,
          discountsEnabled: false,
          timeDetailsMode: 'all',
          parentLocation: undefined,
          childLocation: undefined,
          familiarLocations: [],
          amenities: {
            interior: [],
            kitchenTools: [],
            environment: [],
            activities: [],
          },
          gallery: [],
          additionalServices: [],
          listingRulesMode: 'template',
          selectedTemplateId: getDefaultSelectedTemplateId(),
          customRules: undefined,
          prices: [{ period: 'daily', price: undefined }],
          nightDiscounts: [],
          guestDiscounts: [],
          featured: false,
          hostId: undefined,
        }}
      >
      <Row gutter={24}>
        <Col xs={24} xl={20}>
      <div id="basic-details"><Card title="Basic Details">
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

          <Form.Item name="hostId" label="Host">
            <Select
              allowClear
              placeholder="Select host (optional)"
              options={hostOptions}
              showSearch
              optionFilterProp="label"
            />
          </Form.Item>
      </Card></div>

      {isEditMode && (
      <div id="featured-listing"><Card title="Featured" style={{ marginTop: 24 }}>
          <Form.Item
            name="featured"
            label="Mark as featured listing"
            valuePropName="checked"
          >
            <Switch checkedChildren="Yes" unCheckedChildren="No" />
          </Form.Item>
      </Card></div>
      )}

      <div id="property-details"><Card title="Property Details" style={{ marginTop: 24 }}>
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
              <Form.Item
                name="rooms"
                label="Rooms"
                rules={[{ required: true, message: 'Required' }, { type: 'number', min: 1, message: 'Min 1' }]}
              >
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
              <Form.Item
                name="beds"
                label="Beds"
                rules={[{ required: true, message: 'Required' }, { type: 'number', min: 1, message: 'Min 1' }]}
              >
                <InputNumber min={1} size="large" style={{ width: '100%' }} placeholder="1" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item
                name="maxGuests"
                label="Max guests"
                rules={[{ required: true, message: 'Required' }, { type: 'number', min: 1, message: 'Min 1' }]}
              >
                <InputNumber min={1} size="large" style={{ width: '100%' }} placeholder="1" />
              </Form.Item>
            </Col>
            <Col xs={12} sm={6}>
              <Form.Item
                name="minimumStay"
                label="Minimum stay (nights)"
                rules={[{ required: true, message: 'Required' }, { type: 'number', min: 1, message: 'Min 1' }]}
              >
                <InputNumber min={1} size="large" style={{ width: '100%' }} placeholder="1" />
              </Form.Item>
            </Col>
            </Row>
      </Card></div>

      <div id="gallery"><Card title="Gallery" style={{ marginTop: 24 }}>
          {previewImageUrl && (
            <Image
              style={{ display: 'none' }}
              src={previewImageUrl}
              preview={{
                visible: previewOpen,
                onVisibleChange: handlePreviewClose,
              }}
            />
          )}
          <Form.Item
            name="gallery"
            label={
              <span>
                Listing images
                <Typography.Text type="secondary" style={{ marginLeft: 8, fontWeight: 'normal' }}>
                  ({gallery.length} / 15)
                </Typography.Text>
              </span>
            }
            valuePropName="fileList"
            getValueFromEvent={(e) => {
              if (Array.isArray(e)) return e;
              if (e?.fileList) return e.fileList;
              return [];
            }}
            rules={[
              {
                validator: (_, value) => {
                  const list = Array.isArray(value) ? value : [];
                  if (list.length < 1) return Promise.reject(new Error('Add at least 1 image'));
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Upload.Dragger
              className={gallery.length >= 15 ? 'gallery-at-max' : ''}
              multiple
              maxCount={15}
              accept="image/*"
              listType="picture-card"
              beforeUpload={(file) => {
                if (file.size && file.size > GALLERY_MAX_FILE_SIZE_BYTES) {
                  message.error(`Each image must be under ${GALLERY_MAX_FILE_SIZE_MB}MB. "${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)}MB.`);
                  return Upload.LIST_IGNORE;
                }
                return true;
              }}
              previewFile={previewImageCover}
              onPreview={handleImagePreview}
              itemRender={(originNode, file, fileList) => {
                const idx = fileList.findIndex((f: UploadFile) => f.uid === file.uid);
                if (idx < 0) return originNode;
                return (
                  <SortableUploadItem
                    originNode={originNode}
                    file={file}
                    index={idx}
                    fileList={fileList}
                    onReorder={handleGalleryReorder}
                  />
                );
              }}
              style={{ width: '100%' }}
              customRequest={({ file, onProgress, onSuccess }) => {
                let percent = 0;
                const timer = setInterval(() => {
                  percent += 10;
                  onProgress?.({ percent });
                  if (percent >= 100) {
                    clearInterval(timer);
                    const url = file instanceof File ? URL.createObjectURL(file) : '';
                    onSuccess?.({ url }, file as File & { url?: string });
                  }
                }, 80);
              }}
            >
              <p className="ant-upload-drag-icon">
                <UploadOutlined style={{ fontSize: 32 }} />
              </p>
              <p className="ant-upload-text">Click or drag images to this area to upload (max 15, 5MB each). Drag thumbnails to reorder.</p>
            </Upload.Dragger>
          </Form.Item>
      </Card></div>

      <div id="time-details"><Card title="Time Details" style={{ marginTop: 24 }}>
          <Form.Item
            name="timeDetailsMode"
            label=""
            rules={[{ required: true }]}
          >
            <Radio.Group>
              <Radio value="weekdayWeekend">Weekdays & Weekends</Radio>
              <Radio value="all">All Days</Radio>
            </Radio.Group>
          </Form.Item>

          {timeDetailsMode === 'all' && (
            <Row gutter={24}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="allDaysCheckIn"
                  label="Check in"
                  rules={[{ required: true, message: 'Required' }]}
                >
                  <TimePicker format="HH:mm" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="allDaysCheckOut"
                  label="Check out"
                  rules={[{ required: true, message: 'Required' }]}
                >
                  <TimePicker format="HH:mm" style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
          )}

          {timeDetailsMode === 'weekdayWeekend' && (
            <>
              <Row gutter={24}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="weekdaysCheckIn"
                    label="Weekdays – Check in"
                    rules={[{ required: true, message: 'Required' }]}
                  >
                    <TimePicker format="HH:mm" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="weekdaysCheckOut"
                    label="Weekdays – Check out"
                    rules={[{ required: true, message: 'Required' }]}
                  >
                    <TimePicker format="HH:mm" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={24}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="weekendsCheckIn"
                    label="Weekends – Check in"
                    rules={[{ required: true, message: 'Required' }]}
                  >
                    <TimePicker format="HH:mm" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="weekendsCheckOut"
                    label="Weekends – Check out"
                    rules={[{ required: true, message: 'Required' }]}
                  >
                    <TimePicker format="HH:mm" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}
      </Card></div>

      <div id="location-details"><Card title="Location Details" style={{ marginTop: 24 }}>
          <Row gutter={24}>
            <Col xs={24} md={12}>
              <Form.Item
                name="parentLocation"
                label="Parent Location"
                rules={[{ required: true, message: 'Select parent location' }]}
              >
                <Select
                  placeholder="Select province or city"
                  options={locationParentOptions}
                  allowClear
                  onChange={() => form.setFieldValue('childLocation', undefined)}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="childLocation"
                label="Child Location"
                rules={[{ required: true, message: 'Select child location' }]}
              >
                <Select
                  placeholder="Select district or soum"
                  options={parentLocation ? locationChildrenByParent[parentLocation] ?? [] : []}
                  allowClear
                  disabled={!parentLocation}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="exactLocation"
            label="Exact Location"
            rules={[{ required: true, message: 'Please enter exact location' }]}
          >
            <Input
              placeholder="Address or coordinates — Google Maps API to be integrated later"
            />
          </Form.Item>
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: 4, marginBottom: 16, fontSize: 12 }}>
            This field will use Google Maps API for pin/map selection in a future update.
          </Typography.Text>
          <Form.Item
            name="familiarLocations"
            label="Familiar Location"
          >
            <Select
              mode="tags"
              placeholder="Select or type (e.g. Talbai, Zaluuchuud ordon)"
              options={familiarLocationSuggestions.map((s) => ({ value: s, label: s }))}
              tokenSeparators={[',']}
              style={{ width: '100%' }}
            />
          </Form.Item>
      </Card></div>

      <div id="amenities"><Card title="Amenities" style={{ marginTop: 24 }}>
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
            Select at least 4 amenities.
          </Typography.Text>
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
            Selected: {amenitiesSelected} &nbsp;·&nbsp; Unselected: {amenitiesUnselected}
          </Typography.Text>
          <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
            Interior
          </Typography.Text>
          <Form.Item name={['amenities', 'interior']} style={{ marginBottom: 24 }}>
            <AmenityChipGroup options={amenitiesInterior} />
          </Form.Item>

          <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
            Kitchen Tools
          </Typography.Text>
          <Form.Item name={['amenities', 'kitchenTools']} style={{ marginBottom: 24 }}>
            <AmenityChipGroup options={amenitiesKitchenTools} />
          </Form.Item>

          <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
            Environment
          </Typography.Text>
          <Form.Item name={['amenities', 'environment']} style={{ marginBottom: 24 }}>
            <AmenityChipGroup options={amenitiesEnvironment} />
          </Form.Item>

          <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
            Activities
          </Typography.Text>
          <Form.Item name={['amenities', 'activities']}>
            <AmenityChipGroup options={amenitiesActivities} />
          </Form.Item>
      </Card></div>

      <div id="video-and-social-url"><Card title="Video and Social URL" style={{ marginTop: 24 }}>
          <Form.Item name="videoUrl" label="Video URL">
            <UrlInputWithButton placeholder="https://..." />
          </Form.Item>
          <Form.Item name="socialUrl" label="Social URL">
            <UrlInputWithButton placeholder="https://..." />
          </Form.Item>
      </Card></div>

      <div id="additional-services"><Card title="Additional Services" style={{ marginTop: 24 }}>
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
            Add up to {MAX_ADDITIONAL_SERVICES} services. Each can be active/inactive and includes name, price, charge type, image, and description.
          </Typography.Text>
          <Form.List name="additionalServices">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Card key={key} size="small" style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <Space>
                        <Form.Item
                          {...restField}
                          name={[name, 'active']}
                          valuePropName="checked"
                          style={{ marginBottom: 0 }}
                        >
                          <Switch />
                        </Form.Item>
                        <AdditionalServiceTitle name={name} form={form} />
                      </Space>
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        title="Remove service"
                        onClick={() => {
                          Modal.confirm({
                            title: 'Remove this service?',
                            content: 'This service will be removed from the list. You can add it again later.',
                            okText: 'Remove',
                            okType: 'danger',
                            cancelText: 'Cancel',
                            onOk: () => remove(name),
                          });
                        }}
                      />
                    </div>
                    <Row gutter={24}>
                      <Col xs={24} md={8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'serviceName']}
                          label="Service name"
                          rules={[{ required: true, message: 'Required' }]}
                        >
                          <Input placeholder="Service name" style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'chargeType']}
                          label="Charge Type"
                          rules={[{ required: true, message: 'Required' }]}
                        >
                          <Select options={chargeTypeOptions} placeholder="Per guest / Per night / Both" style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'itemPrice']}
                          label="Item Price"
                          rules={[{ required: true, message: 'Required' }, { type: 'number', min: 0, message: 'Min 0' }]}
                        >
                          <InputNumber min={0} style={{ width: '100%' }} placeholder="0" addonBefore="₮" />
                        </Form.Item>
                      </Col>
                      <Col xs={24}>
                        <Form.Item
                          {...restField}
                          name={[name, 'serviceImageBanner']}
                          required={!!additionalServices[name]?.active}
                          label={
                            <>
                              <span>Service Image Banner</span>
                              <Typography.Text type="secondary" style={{ display: 'block', fontWeight: 'normal', marginTop: 2 }}>
                                (max 3, 5MB each)
                              </Typography.Text>
                            </>
                          }
                          valuePropName="fileList"
                          getValueFromEvent={(e) => {
                            if (Array.isArray(e)) return e;
                            if (e?.fileList) return e.fileList;
                            return [];
                          }}
                          rules={[
                            {
                              validator: (_, value) => {
                                const active = form.getFieldValue(['additionalServices', name, 'active']);
                                if (active && (!Array.isArray(value) || value.length < 1)) {
                                  return Promise.reject(new Error('Image banner required when service is enabled'));
                                }
                                return Promise.resolve();
                              },
                            },
                          ]}
                        >
                          <Upload
                            listType="picture-card"
                            maxCount={3}
                            accept="image/*"
                            previewFile={previewImageCover}
                            onPreview={handleImagePreview}
                            beforeUpload={(file) => {
                              if (file.size && file.size > GALLERY_MAX_FILE_SIZE_BYTES) {
                                message.error(`Each image must be under ${GALLERY_MAX_FILE_SIZE_MB}MB. "${file.name}" is ${(file.size / 1024 / 1024).toFixed(1)}MB.`);
                                return Upload.LIST_IGNORE;
                              }
                              return false;
                            }}
                          >
                            <button type="button" style={{ border: 0, background: 'none' }}>
                              <UploadOutlined />
                              <div style={{ marginTop: 8 }}>Upload</div>
                            </button>
                          </Upload>
                        </Form.Item>
                      </Col>
                      <Col xs={24}>
                        <Form.Item
                          {...restField}
                          name={[name, 'serviceDescription']}
                          label="Service Description"
                        >
                          <TextArea rows={3} placeholder="Describe this service" />
                        </Form.Item>
                      </Col>
                    </Row>
                  </Card>
                ))}
                {fields.length < MAX_ADDITIONAL_SERVICES && (
                  <Form.Item>
                    <Button type="dashed" onClick={() => add({ active: true })} icon={<PlusOutlined />} block>
                      Add a new service
                    </Button>
                  </Form.Item>
                )}
              </>
            )}
          </Form.List>
      </Card></div>

      <div id="listing-rules"><Card title="Listing Rules" style={{ marginTop: 24 }}>
          <Form.Item name="listingRulesMode" label="" rules={[{ required: true }]}>
            <Radio.Group>
              <Radio value="template">Choose from templates</Radio>
              <Radio value="custom">Create custom rule</Radio>
            </Radio.Group>
          </Form.Item>
          {listingRulesMode === 'template' && (
            <Form.Item
              name="selectedTemplateId"
              label="Saved template"
              rules={[{ required: true, message: 'Select a template' }]}
            >
              <Select
                placeholder="Select a template"
                allowClear
                options={getRuleTemplateOptions()}
                notFoundContent="No templates saved yet. Add templates in Listing Rules."
              />
            </Form.Item>
          )}
          {listingRulesMode === 'custom' && (
            <Form.Item name="customRules" label="Custom rule">
              <TextArea rows={6} placeholder="Enter your listing rules (e.g. check-in times, house rules, cancellation policy)" />
            </Form.Item>
          )}
      </Card></div>

      <div id="price-details"><Card title="Price Details" style={{ marginTop: 24 }}>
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
                          addonBefore="₮"
                        />
                      </Form.Item>
                    </div>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      disabled={fields.length === 1}
                      style={{ flexShrink: 0 }}
                      onClick={() => {
                        Modal.confirm({
                          title: 'Remove this price row?',
                          content: 'This price row will be removed. You can add another row if needed.',
                          okText: 'Remove',
                          okType: 'danger',
                          cancelText: 'Cancel',
                          onOk: () => remove(name),
                        });
                      }}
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
      </Card></div>

      <div id="discount-details"><Card title="Discount Details" style={{ marginTop: 24 }}>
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
                          style={{ flexShrink: 0 }}
                          onClick={() => {
                            Modal.confirm({
                              title: 'Remove this night discount?',
                              content: 'This night-based discount will be removed.',
                              okText: 'Remove',
                              okType: 'danger',
                              cancelText: 'Cancel',
                              onOk: () => remove(name),
                            });
                          }}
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
                          style={{ flexShrink: 0 }}
                          onClick={() => {
                            Modal.confirm({
                              title: 'Remove this guest discount?',
                              content: 'This guest-based discount will be removed.',
                              okText: 'Remove',
                              okType: 'danger',
                              cancelText: 'Cancel',
                              onOk: () => remove(name),
                            });
                          }}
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

          <Card
            title="Smart Price & Discount Calculation Preview"
            style={{
              marginTop: 24,
              borderLeft: '4px solid #ed1c3c',
              backgroundColor: '#fff7f8',
            }}
          >
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <div>
                <Typography.Text strong>Price Summary</Typography.Text>
                {priceSummary.length > 0 ? (
                  <Table
                    size="small"
                    dataSource={priceSummary}
                    columns={[
                      { title: 'Period', dataIndex: 'period', key: 'period', width: 120 },
                      {
                        title: 'Price',
                        dataIndex: 'price',
                        key: 'price',
                        render: (v: number) => `₮${v.toFixed(2)}`,
                      },
                    ]}
                    pagination={false}
                    style={{ marginTop: 8 }}
                  />
                ) : (
                  <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
                    Add prices above to see summary.
                  </Typography.Text>
                )}
              </div>

              {discountsEnabled && (nightRules.length > 0 || guestRules.length > 0) && (
                <div>
                  <Typography.Text strong>Discount Rules</Typography.Text>
                  <Row gutter={24} style={{ marginTop: 8 }}>
                    {nightRules.length > 0 && (
                      <Col span={12}>
                        <Typography.Text type="secondary">Night Based:</Typography.Text>
                        <ul style={{ margin: '4px 0 0 0', paddingLeft: 20 }}>
                          {nightRules.map((r) => (
                            <li key={r.nights}>
                              {r.nights}+ nights → {r.pct}% off
                            </li>
                          ))}
                        </ul>
                      </Col>
                    )}
                    {guestRules.length > 0 && (
                      <Col span={12}>
                        <Typography.Text type="secondary">Guest Based:</Typography.Text>
                        <ul style={{ margin: '4px 0 0 0', paddingLeft: 20 }}>
                          {guestRules.map((r) => (
                            <li key={r.guests}>
                              Up to {r.guests} guests → {r.pct}% off
                            </li>
                          ))}
                        </ul>
                      </Col>
                    )}
                  </Row>
                  <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
                    Only the best qualifying discount applies (no stacking).
                  </Typography.Text>
                </div>
              )}

              <div>
                <Typography.Text strong>Example Calculations</Typography.Text>
                {dailyRate != null ? (
                  <Table
                    size="small"
                    dataSource={exampleScenarios}
                    rowKey={(r) => `${r.nights}-${r.guests}`}
                    columns={[
                      { title: 'Nights', dataIndex: 'nights', key: 'nights', width: 70 },
                      { title: 'Guests', dataIndex: 'guests', key: 'guests', width: 70 },
                      {
                        title: 'Base',
                        key: 'base',
                        render: (_: unknown, r: { nights: number }) =>
                          `₮${(dailyRate * r.nights).toFixed(2)}`,
                      },
                      {
                        title: 'Discount',
                        key: 'discount',
                        render: (_: unknown, r: { nights: number; guests: number }) => {
                          const { source, percent } = computeBestDiscount(
                            r.nights,
                            r.guests,
                            nightRules.map((x) => ({ moreNights: x.nights, discountPercentType: x.pct })),
                            guestRules.map((x) => ({ lessGuests: x.guests, discountPercentType: x.pct }))
                          );
                          if (percent === 0) return '—';
                          return `${source === 'night' ? 'Night' : 'Guest'} ${percent}%`;
                        },
                      },
                      {
                        title: 'Final',
                        key: 'final',
                        render: (_: unknown, r: { nights: number; guests: number }) => {
                          const base = dailyRate * r.nights;
                          const { percent } = computeBestDiscount(
                            r.nights,
                            r.guests,
                            nightRules.map((x) => ({ moreNights: x.nights, discountPercentType: x.pct })),
                            guestRules.map((x) => ({ lessGuests: x.guests, discountPercentType: x.pct }))
                          );
                          const final = base * (1 - percent / 100);
                          return `₮${final.toFixed(2)}`;
                        },
                      },
                    ]}
                    pagination={false}
                    style={{ marginTop: 8 }}
                  />
                ) : (
                  <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
                    Add a daily price to see calculations.
                  </Typography.Text>
                )}
              </div>
            </Space>
          </Card>

          <Form.Item style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
            <Space>
              <Button type="primary" htmlType="button" size="large" onClick={handlePreview}>
                Preview
              </Button>
              <Button size="large" onClick={() => navigate('/listings')}>
                Cancel
              </Button>
            </Space>
          </Form.Item>
      </Card></div>

        </Col>
        <Col xs={24} xl={4}>
          <div style={{ position: 'sticky', top: 24 }}>
            <Anchor
              affix={false}
              items={[
                { key: 'basic-details', href: '#basic-details', title: 'Basic Details' },
                ...(isEditMode ? [{ key: 'featured-listing', href: '#featured-listing', title: 'Featured' }] : []),
                { key: 'property-details', href: '#property-details', title: 'Property Details' },
                { key: 'gallery', href: '#gallery', title: 'Gallery' },
                { key: 'time-details', href: '#time-details', title: 'Time Details' },
                { key: 'location-details', href: '#location-details', title: 'Location Details' },
                { key: 'amenities', href: '#amenities', title: 'Amenities' },
                { key: 'video-and-social-url', href: '#video-and-social-url', title: 'Video and Social URL' },
                { key: 'additional-services', href: '#additional-services', title: 'Additional Services' },
                { key: 'listing-rules', href: '#listing-rules', title: 'Listing Rules' },
                { key: 'price-details', href: '#price-details', title: 'Price Details' },
                { key: 'discount-details', href: '#discount-details', title: 'Discount Details' },
              ]}
            />
          </div>
        </Col>
      </Row>
      </Form>
    </>
  );
}
