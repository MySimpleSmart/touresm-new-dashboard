import { LISTINGS_STORAGE_KEY } from '../constants/listingRules';

export interface StoredListing {
  key: string;
  name: string;
  status: string;
  views: number;
  lastUpdated: string;
  data: Record<string, unknown>;
}

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const serializeFileList = async (
  fileList: unknown[],
  skipData = false
): Promise<{ uid: string; name: string; dataUrl?: string }[]> => {
  const result: { uid: string; name: string; dataUrl?: string }[] = [];
  for (const item of fileList) {
    const f = item as { uid?: string; name?: string; originFileObj?: File; file?: File };
    const uid = f.uid ?? String(Math.random());
    const name = f.name ?? 'image';
    const file = f.originFileObj ?? f.file ?? (item instanceof File ? item : undefined);
    if (!skipData && file instanceof File) {
      try {
        const dataUrl = await fileToDataUrl(file);
        result.push({ uid, name, dataUrl });
      } catch {
        result.push({ uid, name });
      }
    } else {
      result.push({ uid, name });
    }
  }
  return result;
};

export async function serializeListingForStorage(
  values: Record<string, unknown>,
  listingId: string,
  skipImageData = false
): Promise<StoredListing> {
  const data = JSON.parse(JSON.stringify(values)) as Record<string, unknown>;

  if (Array.isArray(values.gallery)) {
    data.gallery = await serializeFileList(values.gallery as unknown[], skipImageData);
  }
  if (Array.isArray(values.additionalServices)) {
    const origServices = values.additionalServices as Record<string, unknown>[];
    const servicesData = data.additionalServices as Record<string, unknown>[] | undefined;
    data.additionalServices = await Promise.all(
      origServices.map(async (svc, i) => {
        const base = servicesData?.[i] ?? {};
        const serviceCopy = { ...base } as Record<string, unknown>;
        if (Array.isArray(svc.serviceImageBanner)) {
          serviceCopy.serviceImageBanner = await serializeFileList(
            svc.serviceImageBanner as unknown[],
            skipImageData
          );
        }
        return serviceCopy;
      })
    );
  }

  const name = (values.listingName as string) || 'Untitled';
  if (data.minimumStay == null) {
    data.minimumStay = 1;
  }
  return {
    key: listingId,
    name,
    status: 'Draft',
    views: 0,
    lastUpdated: new Date().toISOString(),
    data,
  };
}

const PLACEHOLDER_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect fill='%23999' width='40' height='40'/%3E%3C/svg%3E";

const makePlaceholders = (n: number, prefix: string) =>
  Array.from({ length: n }, (_, i) => ({ uid: `${prefix}-${i}`, name: `${prefix}${i + 1}.png`, dataUrl: PLACEHOLDER_IMG }));

const baseListingData = {
  minimumStay: 1,
  timeDetailsMode: 'all' as const,
  allDaysCheckIn: '14:00',
  allDaysCheckOut: '11:00',
  gallery: [] as { uid: string; name: string; dataUrl?: string }[],
  videoUrl: '',
  socialUrl: '',
  listingRulesMode: 'template' as const,
  selectedTemplateId: undefined as string | undefined,
  customRules: undefined as string | undefined,
  discountsEnabled: false,
  nightDiscounts: [] as { moreNights: number; discountPercentType: number }[],
  guestDiscounts: [] as { lessGuests: number; discountPercentType: number }[],
};

function getDemoListings(): StoredListing[] {
  const now = new Date().toISOString();
  return [
    {
      key: 'TR555',
      name: 'Mountain View House - Khan-Uul',
      status: 'Draft',
      views: 0,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Mountain View House - Khan-Uul',
        description: 'Cozy 2-bedroom house with mountain view. Fully furnished with modern amenities. Quiet neighborhood, close to public transport and shops.',
        rentalPeriodType: 'short',
        category: 'house',
        size: 'medium',
        rooms: 2,
        beds: 3,
        maxGuests: 4,
        parentLocation: 'ulaanbaatar',
        childLocation: 'khan-uul',
        exactLocation: 'Khan-Uul District, Building 12, Ulaanbaatar',
        familiarLocations: ['Talbai', 'Khan Tugul'],
        amenities: { interior: ['carParking', 'internet', 'smartTV', 'heating', 'airConditioning', 'workspace', 'furnished'], kitchenTools: ['cup', 'fork', 'microwave', 'oven', 'fridge', 'kettle'], environment: ['mountainView', 'quietArea', 'balcony'], activities: ['hiking', 'photography'] },
        gallery: makePlaceholders(3, 'TR555-gal'),
        additionalServices: [{ active: true, serviceName: 'Airport pickup', chargeType: 'perGuest', itemPrice: 25000, serviceImageBanner: makePlaceholders(1, 'TR555-svc'), serviceDescription: 'Pickup from Chinggis Khaan Airport.' }],
        prices: [{ period: 'daily', price: 85000 }, { period: 'weekly', price: 500000 }, { period: 'monthly', price: 1800000 }],
        discountsEnabled: true,
        nightDiscounts: [{ moreNights: 7, discountPercentType: 10 }, { moreNights: 14, discountPercentType: 15 }],
        guestDiscounts: [{ lessGuests: 3, discountPercentType: 5 }],
      },
    },
    {
      key: 'TR101',
      name: 'Skyview Apartment - Sukhbaatar',
      status: 'Published',
      views: 142,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Skyview Apartment - Sukhbaatar',
        description: 'Bright 1-bedroom apartment in central Sukhbaatar. Walking distance to shops, restaurants, and government buildings.',
        rentalPeriodType: 'short',
        category: 'apartment',
        size: 'small',
        rooms: 1,
        beds: 2,
        maxGuests: 2,
        parentLocation: 'ulaanbaatar',
        childLocation: 'sukhbaatar',
        exactLocation: 'Sukhbaatar Square, Block 5, Ulaanbaatar',
        familiarLocations: ['Sukhbaatar', 'Chingeltei'],
        amenities: { interior: ['internet', 'smartTV', 'heating', 'elevator', 'doorman'], kitchenTools: ['microwave', 'fridge', 'kettle'], environment: ['cityView', 'quietArea'], activities: [] },
        gallery: makePlaceholders(2, 'TR101-gal'),
        additionalServices: [],
        prices: [{ period: 'daily', price: 65000 }, { period: 'weekly', price: 400000 }],
      },
    },
    {
      key: 'TR102',
      name: 'Steppe Ger Camp - Tsetserleg',
      status: 'Published',
      views: 89,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Steppe Ger Camp - Tsetserleg',
        description: 'Authentic Mongolian ger with traditional furnishings. Experience nomadic life with stunning steppe views. Shared bathroom facilities.',
        rentalPeriodType: 'short',
        category: 'ger',
        size: 'medium',
        rooms: 1,
        beds: 4,
        maxGuests: 5,
        parentLocation: 'arkhangai',
        childLocation: 'tsetserleg',
        exactLocation: 'Tsetserleg Soum, Arkhangai Province',
        familiarLocations: ['Tsetserleg', 'Talbai'],
        amenities: { interior: ['heating', 'fireplace'], kitchenTools: ['cup', 'kettle', 'plates', 'potsPans'], environment: ['countryside', 'mountainView', 'quietArea'], activities: ['horseRiding', 'hiking', 'photography', 'yoga'] },
        gallery: makePlaceholders(3, 'TR102-gal'),
        additionalServices: [{ active: true, serviceName: 'Horse riding tour', chargeType: 'perGuest', itemPrice: 45000, serviceImageBanner: makePlaceholders(1, 'TR102-svc'), serviceDescription: '2-hour guided horseback tour.' }],
        prices: [{ period: 'daily', price: 45000 }, { period: 'weekly', price: 280000 }],
      },
    },
    {
      key: 'TR103',
      name: 'Riverside Cottage - Darkhan City',
      status: 'Draft',
      views: 0,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Riverside Cottage - Darkhan City',
        description: 'Peaceful cottage by the river. Perfect for families. Large yard, barbecue area, and bike storage.',
        rentalPeriodType: 'both',
        category: 'house',
        size: 'big',
        rooms: 3,
        beds: 5,
        maxGuests: 6,
        parentLocation: 'darkhan-uul',
        childLocation: 'darkhan-city',
        exactLocation: 'Darkhan City, Riverside District',
        familiarLocations: ['Darkhan', 'Nairamdal'],
        amenities: { interior: ['carParking', 'internet', 'heating', 'washerDryer', 'storage', 'bikeStorage'], kitchenTools: ['microwave', 'oven', 'fridge', 'kettle', 'toaster'], environment: ['riverside', 'garden', 'yard', 'quietArea'], activities: ['biking', 'barbecue', 'fishing'] },
        gallery: makePlaceholders(4, 'TR103-gal'),
        additionalServices: [],
        prices: [{ period: 'daily', price: 95000 }, { period: 'weekly', price: 580000 }, { period: 'monthly', price: 2100000 }],
      },
    },
    {
      key: 'TR104',
      name: 'Erdenet City Loft',
      status: 'Published',
      views: 56,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Erdenet City Loft',
        description: 'Modern loft-style unit in Erdenet. Industrial design, high ceilings. Ideal for short business stays.',
        rentalPeriodType: 'short',
        category: 'unit',
        size: 'medium',
        rooms: 1,
        beds: 2,
        maxGuests: 3,
        parentLocation: 'orkhon',
        childLocation: 'erdenet',
        exactLocation: 'Erdenet City Center, Building 7',
        familiarLocations: ['Erdenet'],
        amenities: { interior: ['internet', 'smartTV', 'heating', 'workspace', 'furnished'], kitchenTools: ['microwave', 'fridge', 'kettle'], environment: ['cityView', 'balcony'], activities: [] },
        gallery: makePlaceholders(2, 'TR104-gal'),
        additionalServices: [],
        prices: [{ period: 'daily', price: 55000 }, { period: 'weekly', price: 350000 }],
      },
    },
    {
      key: 'TR105',
      name: 'Chingeltei Cozy Studio',
      status: 'Published',
      views: 203,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Chingeltei Cozy Studio',
        description: 'Compact studio for solo travelers or couples. Central location, clean and well-maintained.',
        rentalPeriodType: 'short',
        category: 'apartment',
        size: 'small',
        rooms: 1,
        beds: 1,
        maxGuests: 2,
        parentLocation: 'ulaanbaatar',
        childLocation: 'chingeltei',
        exactLocation: 'Chingeltei District, Peace Avenue',
        familiarLocations: ['Chingeltei', 'Sukhbaatar'],
        amenities: { interior: ['internet', 'smartTV', 'heating', 'elevator'], kitchenTools: ['microwave', 'fridge', 'kettle'], environment: ['cityView'], activities: [] },
        gallery: makePlaceholders(2, 'TR105-gal'),
        additionalServices: [],
        prices: [{ period: 'daily', price: 48000 }, { period: 'weekly', price: 300000 }],
      },
    },
    {
      key: 'TR106',
      name: 'Nairamdal Family Villa',
      status: 'Draft',
      views: 0,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Nairamdal Family Villa',
        description: 'Spacious villa for large groups. Four bedrooms, two bathrooms. Garden and outdoor seating area.',
        rentalPeriodType: 'long',
        category: 'house',
        size: 'big',
        rooms: 4,
        beds: 8,
        maxGuests: 10,
        parentLocation: 'darkhan-uul',
        childLocation: 'nairamdal',
        exactLocation: 'Nairamdal, Darkhan-Uul Province',
        familiarLocations: ['Nairamdal', 'Darkhan'],
        amenities: { interior: ['carParking', 'internet', 'smartTV', 'heating', 'washerDryer', 'storage', 'cctv'], kitchenTools: ['microwave', 'oven', 'fridge', 'kettle', 'dishwasher'], environment: ['garden', 'yard', 'countryside'], activities: ['barbecue', 'boardGames'] },
        gallery: makePlaceholders(5, 'TR106-gal'),
        additionalServices: [],
        prices: [{ period: 'daily', price: 120000 }, { period: 'monthly', price: 2500000 }],
      },
    },
    {
      key: 'TR107',
      name: 'Khotont Ger Retreat',
      status: 'Published',
      views: 34,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Khotont Ger Retreat',
        description: 'Traditional ger in Khotont Soum. Stargazing, campfires, and morning tea with herder family.',
        rentalPeriodType: 'short',
        category: 'ger',
        size: 'small',
        rooms: 1,
        beds: 3,
        maxGuests: 4,
        parentLocation: 'arkhangai',
        childLocation: 'khotont',
        exactLocation: 'Khotont Soum, Arkhangai Province',
        familiarLocations: ['Tsetserleg'],
        amenities: { interior: ['heating', 'fireplace'], kitchenTools: ['kettle', 'cup', 'plates'], environment: ['countryside', 'mountainView', 'quietArea', 'forest'], activities: ['camping', 'horseRiding', 'hiking', 'photography'] },
        gallery: makePlaceholders(3, 'TR107-gal'),
        additionalServices: [{ active: true, serviceName: 'Breakfast', chargeType: 'perGuest', itemPrice: 8000, serviceImageBanner: makePlaceholders(1, 'TR107-svc'), serviceDescription: 'Traditional Mongolian breakfast.' }],
        prices: [{ period: 'daily', price: 38000 }],
      },
    },
    {
      key: 'TR108',
      name: 'Zaluuchuud Apartment',
      status: 'Published',
      views: 67,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Zaluuchuud Apartment',
        description: '2-bedroom apartment in Zaluuchuud. Near schools and parks. Long-term discounts available.',
        rentalPeriodType: 'both',
        category: 'apartment',
        size: 'medium',
        rooms: 2,
        beds: 3,
        maxGuests: 4,
        parentLocation: 'darkhan-uul',
        childLocation: 'zaluuchuud',
        exactLocation: 'Zaluuchuud District, Darkhan',
        familiarLocations: ['Zaluuchuud ordon', 'Darkhan'],
        amenities: { interior: ['carParking', 'internet', 'heating', 'washerDryer', 'workspace'], kitchenTools: ['microwave', 'oven', 'fridge', 'kettle'], environment: ['quietArea', 'balcony'], activities: [] },
        gallery: makePlaceholders(2, 'TR108-gal'),
        additionalServices: [],
        prices: [{ period: 'daily', price: 72000 }, { period: 'monthly', price: 1650000 }],
      },
    },
    {
      key: 'TR109',
      name: 'Öndör-Ulaan Country House',
      status: 'Draft',
      views: 0,
      lastUpdated: now,
      data: {
        ...baseListingData,
        listingName: 'Öndör-Ulaan Country House',
        description: 'Rustic house in Öndör-Ulaan Soum. Perfect for nature lovers and photographers. Remote and peaceful.',
        rentalPeriodType: 'short',
        category: 'house',
        size: 'medium',
        rooms: 2,
        beds: 4,
        maxGuests: 5,
        parentLocation: 'arkhangai',
        childLocation: 'ondor-ulaan',
        exactLocation: 'Öndör-Ulaan Soum, Arkhangai Province',
        familiarLocations: ['Tsetserleg', 'Talbai'],
        amenities: { interior: ['heating', 'fireplace', 'storage'], kitchenTools: ['oven', 'fridge', 'kettle', 'potsPans'], environment: ['mountainView', 'forest', 'countryside', 'quietArea'], activities: ['hiking', 'photography', 'horseRiding', 'camping'] },
        gallery: makePlaceholders(4, 'TR109-gal'),
        additionalServices: [],
        prices: [{ period: 'daily', price: 52000 }, { period: 'weekly', price: 320000 }],
      },
    },
  ];
}

export function loadListings(): StoredListing[] {
  try {
    const raw = localStorage.getItem(LISTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredListing[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore invalid or missing storage
  }
  const demo = getDemoListings();
  saveListings(demo);
  return demo;
}

export function saveListings(listings: StoredListing[]): void {
  try {
    localStorage.setItem(LISTINGS_STORAGE_KEY, JSON.stringify(listings));
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      throw new Error('STORAGE_QUOTA_EXCEEDED');
    }
    throw e;
  }
}

export function addListing(listing: StoredListing): void {
  const list = loadListings();
  list.unshift(listing);
  saveListings(list);
}

export function deleteListing(id: string): void {
  const list = loadListings().filter((l) => l.key !== id);
  saveListings(list);
}

export function getListingById(id: string): StoredListing | null {
  const list = loadListings();
  return list.find((l) => l.key === id) ?? null;
}

export function updateListing(updated: StoredListing): void {
  const list = loadListings();
  const idx = list.findIndex((l) => l.key === updated.key);
  if (idx >= 0) {
    list[idx] = { ...updated, lastUpdated: new Date().toISOString() };
    saveListings(list);
  }
}

/** Ensure only one listing is featured. Clears featured from all others except the given id. */
export function clearFeaturedFromOtherListings(featuredListingId: string): void {
  const list = loadListings();
  for (const listing of list) {
    if (listing.key === featuredListingId) continue;
    if (listing.data?.featured === true) {
      updateListing({ ...listing, data: { ...listing.data, featured: false }, lastUpdated: new Date().toISOString() });
    }
  }
}

/** Convert stored data back to form values (gallery/serviceImageBanner use url from dataUrl) */
export function storedDataToFormValues(data: Record<string, unknown>): Record<string, unknown> {
  const values = { ...data };

  if (Array.isArray(values.gallery)) {
    values.gallery = (values.gallery as { uid: string; name: string; dataUrl?: string }[]).map((item) => ({
      uid: item.uid,
      name: item.name,
      url: item.dataUrl ?? '',
    }));
  }
  if (Array.isArray(values.additionalServices)) {
    values.additionalServices = (values.additionalServices as Record<string, unknown>[]).map((svc) => {
      const copy = { ...svc };
      if (Array.isArray(svc.serviceImageBanner)) {
        copy.serviceImageBanner = (svc.serviceImageBanner as { uid: string; name: string; dataUrl?: string }[]).map((item) => ({
          uid: item.uid,
          name: item.name,
          url: item.dataUrl ?? '',
        }));
      }
      return copy;
    });
  }

  if (values.minimumStay == null) {
    values.minimumStay = 1;
  }

  if (values.featured == null) {
    values.featured = false;
  }

  return values;
}
