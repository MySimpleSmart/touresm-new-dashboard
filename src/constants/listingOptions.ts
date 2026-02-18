export const rentalPeriodOptions = [
  { value: 'short', label: 'Short term' },
  { value: 'long', label: 'Long term' },
  { value: 'both', label: 'Both' },
];

export const categoryOptions = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'ger', label: 'Ger' },
  { value: 'unit', label: 'Unit' },
  { value: 'house', label: 'House' },
];

export const sizeOptions = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'big', label: 'Big' },
];

export const periodOptions = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'fortnightly', label: 'Fortnightly' },
  { value: 'monthly', label: 'Monthly' },
];

export const locationParentOptions = [
  { value: 'arkhangai', label: 'Arkhangai Province' },
  { value: 'darkhan-uul', label: 'Darkhan-Uul Province' },
  { value: 'ulaanbaatar', label: 'Ulaanbaatar City' },
  { value: 'orkhon', label: 'Orkhon Province' },
];

export const locationChildrenByParent: Record<string, { value: string; label: string }[]> = {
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

export const amenityOptions: { value: string; label: string }[] = [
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

export const chargeTypeOptions = [
  { value: 'perGuest', label: 'Per guest' },
  { value: 'perNight', label: 'Per night' },
  { value: 'both', label: 'Both' },
];

export function getLabel(value: string | undefined, options: { value: string; label: string }[]): string {
  if (!value) return '';
  const opt = options.find((o) => o.value === value);
  return opt?.label ?? value;
}
