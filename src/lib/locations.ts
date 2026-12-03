export interface DivisionOption {
  id: string;
  nameBn: string;
  nameEn: string;
  districts: {
    nameEn: string;
    nameBn: string;
    areas: { nameEn: string; nameBn: string }[];
  }[];
}

export const BD_LOCATIONS: DivisionOption[] = [
  {
    id: 'dhaka',
    nameBn: 'ঢাকা',
    nameEn: 'Dhaka',
    districts: [
      {
        nameEn: 'Dhaka',
        nameBn: 'ঢাকা',
        areas: [
          { nameEn: 'Mirpur', nameBn: 'মিরপুর' },
          { nameEn: 'Dhanmondi', nameBn: 'ধানমন্ডি' },
          { nameEn: 'Uttara', nameBn: 'উত্তরা' },
          { nameEn: 'Gulshan', nameBn: 'গুলশান' },
          { nameEn: 'Banani', nameBn: 'বনানী' },
          { nameEn: 'Mohammadpur', nameBn: 'মোহাম্মদপুর' },
          { nameEn: 'Motijheel', nameBn: 'মতিঝিল' },
          { nameEn: 'Bashundhara', nameBn: 'বসুন্ধরা' },
          { nameEn: 'Badda', nameBn: 'বাড্ডা' },
          { nameEn: 'Jatrabari', nameBn: 'যাত্রাবাড়ী' },
        ],
      },
      {
        nameEn: 'Gazipur',
        nameBn: 'গাজীপুর',
        areas: [
          { nameEn: 'Tongi', nameBn: 'টঙ্গী' },
          { nameEn: 'Gazipur Sadar', nameBn: 'গাজীপুর সদর' },
          { nameEn: 'Joydebpur', nameBn: 'জয়দেবপুর' },
        ],
      },
      {
        nameEn: 'Narayanganj',
        nameBn: 'নারায়ণগঞ্জ',
        areas: [
          { nameEn: 'Chashara', nameBn: 'চাষাঢ়া' },
          { nameEn: 'Fatullah', nameBn: 'ফতুল্লা' },
          { nameEn: 'Siddhirganj', nameBn: 'সিদ্ধিরগঞ্জ' },
        ],
      },
    ],
  },
  {
    id: 'chattogram',
    nameBn: 'চট্টগ্রাম',
    nameEn: 'Chattogram',
    districts: [
      {
        nameEn: 'Chattogram',
        nameBn: 'চট্টগ্রাম',
        areas: [
          { nameEn: 'Agrabad', nameBn: 'আগ্রাবাদ' },
          { nameEn: 'GEC Circle', nameBn: 'জিইসি মোড়' },
          { nameEn: 'Nasirabad', nameBn: 'নাসিরাবাদ' },
          { nameEn: 'Halishahar', nameBn: 'হালিশহর' },
          { nameEn: 'Panchlaish', nameBn: 'পাঁচলাইশ' },
        ],
      },
      {
        nameEn: "Cox's Bazar",
        nameBn: 'কক্সবাজার',
        areas: [
          { nameEn: 'Kolatoli', nameBn: 'কলাতলী' },
          { nameEn: 'Sadar', nameBn: 'সদর' },
        ],
      },
      {
        nameEn: 'Cumilla',
        nameBn: 'কুমিল্লা',
        areas: [
          { nameEn: 'Kandirpar', nameBn: 'কান্দিরপাড়' },
          { nameEn: 'Tomchom Bridge', nameBn: 'টমছম ব্রিজ' },
        ],
      },
    ],
  },
  {
    id: 'sylhet',
    nameBn: 'সিলেট',
    nameEn: 'Sylhet',
    districts: [
      {
        nameEn: 'Sylhet',
        nameBn: 'সিলেট',
        areas: [
          { nameEn: 'Zindabazar', nameBn: 'জিন্দাবাজার' },
          { nameEn: 'Amberkhana', nameBn: 'আম্বরখানা' },
          { nameEn: 'Shahjalal Upashahar', nameBn: 'শাহজালাল উপশহর' },
        ],
      },
    ],
  },
  {
    id: 'rajshahi',
    nameBn: 'রাজশাহী',
    nameEn: 'Rajshahi',
    districts: [
      {
        nameEn: 'Rajshahi',
        nameBn: 'রাজশাহী',
        areas: [
          { nameEn: 'Shaheb Bazar', nameBn: 'সাহেব বাজার' },
          { nameEn: 'Boalia', nameBn: 'বোয়ালিয়া' },
          { nameEn: 'Motihar', nameBn: 'মতিহার' },
        ],
      },
      {
        nameEn: 'Bogura',
        nameBn: 'বগুড়া',
        areas: [
          { nameEn: 'Satmatha', nameBn: 'সাতমাথা' },
          { nameEn: 'Sherpur', nameBn: 'শেরপুর' },
        ],
      },
    ],
  },
  {
    id: 'khulna',
    nameBn: 'খুলনা',
    nameEn: 'Khulna',
    districts: [
      {
        nameEn: 'Khulna',
        nameBn: 'খুলনা',
        areas: [
          { nameEn: 'Shib Bari', nameBn: 'শিববাড়ি' },
          { nameEn: 'Sonadanga', nameBn: 'সোনাডাঙ্গা' },
          { nameEn: 'Khalishpur', nameBn: 'খালিশপুর' },
        ],
      },
    ],
  },
  {
    id: 'barishal',
    nameBn: 'বরিশাল',
    nameEn: 'Barishal',
    districts: [
      {
        nameEn: 'Barishal',
        nameBn: 'বরিশাল',
        areas: [
          { nameEn: 'Sadar Road', nameBn: 'সদর রোড' },
          { nameEn: 'Nathullabad', nameBn: 'নথুল্লাবাদ' },
        ],
      },
    ],
  },
  {
    id: 'rangpur',
    nameBn: 'রংপুর',
    nameEn: 'Rangpur',
    districts: [
      {
        nameEn: 'Rangpur',
        nameBn: 'রংপুর',
        areas: [
          { nameEn: 'Jahaj Company', nameBn: 'জাহাজ কোম্পানি মোড়' },
          { nameEn: 'Modern More', nameBn: 'মডার্ন মোড়' },
        ],
      },
    ],
  },
  {
    id: 'mymensingh',
    nameBn: 'ময়মনসিংহ',
    nameEn: 'Mymensingh',
    districts: [
      {
        nameEn: 'Mymensingh',
        nameBn: 'ময়মনসিংহ',
        areas: [
          { nameEn: 'Ganginarpar', nameBn: 'গাঙ্গিনারপাড়' },
          { nameEn: 'Charpara', nameBn: 'চরপাড়া' },
        ],
      },
    ],
  },
];

export function getDivisionLabel(id: string, lang: 'bn' | 'en'): string {
  const found = BD_LOCATIONS.find((d) => d.id === id);
  if (!found) return id;
  return lang === 'bn' ? found.nameBn : found.nameEn;
}

export function getDeliveryCharge(district: string): number {
  return district.toLowerCase() === 'dhaka' ? 70 : 130;
}
