// County research tracker — the county universe for the five states we cover first,
// plus the sources we already verified and the statutory rules that govern claims.

export const STATUS_OPTIONS = [
  { id: 'found', label: 'Found list', tone: 'bg-success-soft text-success border-success-soft' },
  { id: 'no_list', label: 'No list published', tone: 'bg-muted text-muted-foreground border-border' },
  { id: 'needs_request', label: 'Needs request', tone: 'bg-warning-soft text-warning border-warning-soft' },
  { id: 'not_checked', label: 'Not checked', tone: 'bg-info-soft text-info border-info-soft' },
];

export const STATUS_TONE = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.id, s.tone]));

export const STATE_RULES = [
  {
    code: 'CA',
    name: 'California',
    rule: 'Tax-sale excess proceeds · Rev. & Tax. Code §4671–4677 · claim within 1 year of deed recording · held by county tax collector',
  },
  {
    code: 'NV',
    name: 'Nevada',
    rule: 'NRS 361.610 · claim within 1 year · written recovery agreement required · 10% fee cap for owner-occupied natural persons',
  },
  {
    code: 'AZ',
    name: 'Arizona',
    rule: 'ARS §33-812 · trustee-sale excess proceeds · claim within 1 year · fees above $2,500 presumed unreasonable unless court-approved',
  },
  {
    code: 'NY',
    name: 'New York',
    rule: 'In-rem and mortgage foreclosure surplus · court order required · 3 years before transfer to NYS Comptroller · attorney work typical',
  },
  {
    code: 'CO',
    name: 'Colorado',
    rule: 'CRS §38-38-111 and §39-11-120 et seq. · 6-month no-fee window after sale · finder fee capped 20% (2.5–3 yrs) / 30% (3+ yrs)',
  },
];

export const TRACKED_STATES = [
  {
    code: 'CA',
    name: 'California',
    counties: [
      'Alameda', 'Alpine', 'Amador', 'Butte', 'Calaveras', 'Colusa', 'Contra Costa', 'Del Norte',
      'El Dorado', 'Fresno', 'Glenn', 'Humboldt', 'Imperial', 'Inyo', 'Kern', 'Kings', 'Lake',
      'Lassen', 'Los Angeles', 'Madera', 'Marin', 'Mariposa', 'Mendocino', 'Merced', 'Modoc',
      'Mono', 'Monterey', 'Napa', 'Nevada', 'Orange', 'Placer', 'Plumas', 'Riverside',
      'Sacramento', 'San Benito', 'San Bernardino', 'San Diego', 'San Francisco', 'San Joaquin',
      'San Luis Obispo', 'San Mateo', 'Santa Barbara', 'Santa Clara', 'Santa Cruz', 'Shasta',
      'Sierra', 'Siskiyou', 'Solano', 'Sonoma', 'Stanislaus', 'Sutter', 'Tehama', 'Trinity',
      'Tulare', 'Tuolumne', 'Ventura', 'Yolo', 'Yuba',
    ],
  },
  {
    code: 'NV',
    name: 'Nevada',
    counties: [
      'Carson City', 'Churchill', 'Clark', 'Douglas', 'Elko', 'Esmeralda', 'Eureka', 'Humboldt',
      'Lander', 'Lincoln', 'Lyon', 'Mineral', 'Nye', 'Pershing', 'Storey', 'Washoe', 'White Pine',
    ],
  },
  {
    code: 'AZ',
    name: 'Arizona',
    counties: [
      'Apache', 'Cochise', 'Coconino', 'Gila', 'Graham', 'Greenlee', 'La Paz', 'Maricopa',
      'Mohave', 'Navajo', 'Pima', 'Pinal', 'Santa Cruz', 'Yavapai', 'Yuma',
    ],
  },
  {
    code: 'NY',
    name: 'New York',
    counties: [
      'Albany', 'Allegany', 'Bronx', 'Broome', 'Cattaraugus', 'Cayuga', 'Chautauqua', 'Chemung',
      'Chenango', 'Clinton', 'Columbia', 'Cortland', 'Delaware', 'Dutchess', 'Erie', 'Essex',
      'Franklin', 'Fulton', 'Genesee', 'Greene', 'Hamilton', 'Herkimer', 'Jefferson', 'Kings',
      'Lewis', 'Livingston', 'Madison', 'Monroe', 'Montgomery', 'Nassau', 'New York', 'Niagara',
      'Oneida', 'Onondaga', 'Ontario', 'Orange', 'Orleans', 'Oswego', 'Otsego', 'Putnam',
      'Queens', 'Rensselaer', 'Richmond', 'Rockland', 'St. Lawrence', 'Saratoga', 'Schenectady',
      'Schoharie', 'Schuyler', 'Seneca', 'Steuben', 'Suffolk', 'Sullivan', 'Tioga', 'Tompkins',
      'Ulster', 'Warren', 'Washington', 'Wayne', 'Westchester', 'Wyoming', 'Yates',
    ],
  },
  {
    code: 'CO',
    name: 'Colorado',
    counties: [
      'Adams', 'Alamosa', 'Arapahoe', 'Archuleta', 'Baca', 'Bent', 'Boulder', 'Broomfield',
      'Chaffee', 'Cheyenne', 'Clear Creek', 'Conejos', 'Costilla', 'Crowley', 'Custer', 'Delta',
      'Denver', 'Dolores', 'Douglas', 'Eagle', 'Elbert', 'El Paso', 'Fremont', 'Garfield',
      'Gilpin', 'Grand', 'Gunnison', 'Hinsdale', 'Huerfano', 'Jackson', 'Jefferson', 'Kiowa',
      'Kit Carson', 'La Plata', 'Lake', 'Larimer', 'Las Animas', 'Lincoln', 'Logan', 'Mesa',
      'Mineral', 'Moffat', 'Montezuma', 'Montrose', 'Morgan', 'Otero', 'Ouray', 'Park',
      'Phillips', 'Pitkin', 'Prowers', 'Pueblo', 'Rio Blanco', 'Rio Grande', 'Routt',
      'Saguache', 'San Juan', 'San Miguel', 'Sedgwick', 'Summit', 'Teller', 'Washington',
      'Weld', 'Yuma',
    ],
  },
];

// Counties where a published list was confirmed against an official source.
// Keyed "ST|County". The tracker shows these as "Found list" until you change them.
export const TRACKER_SOURCES = {
  'CA|Los Angeles': 'https://ttc.lacounty.gov/notice-of-excess-proceeds/',
  'CA|San Diego': 'https://www.sdttc.com/content/ttc/en/tax-collection/property-tax-sales/excess-proceeds.html',
  'CA|San Bernardino': 'https://www.sbcountyatc.gov/tax-collector/tax-sale/excess-proceeds',
  'CA|Orange': 'https://octreasurer.gov/unclaimedfunds',
  'CA|Solano': 'https://www.solanocounty.gov/government/treasurer-tax-collector-county-clerk/tax-collector/tax-sale-general-information/excess-proceeds',
  'CA|Nevada': 'https://www.nevadacountyca.gov/957/Auction-Property-Tax-Sale',
  'CA|Santa Clara': 'https://dtac.santaclaracounty.gov/taxes/public-auction-tax-defaulted-properties',
  'CA|Butte': 'https://www.buttecounty.net/1041/Property-Tax-Auctions',
  'NV|Clark': 'https://treasurer.clarkcountynv.gov/auction/auction/excessproceeds',
  'NV|Nye': 'https://www.nyecountynv.gov/1037/Excess-Proceeds',
  'NV|Washoe': 'https://www.washoecounty.gov/treas/TaxSale.php',
  'NV|Churchill': 'https://www.churchillcountynv.gov/640/Tax-Sale',
  'AZ|Mohave': 'https://www.mohave.gov/departments/treasurer/general-use/excess-proceeds-list/',
  'AZ|Pinal': 'https://treasurer.pinal.gov/ParcelInquiry/Main/ExcessProceeds',
  'AZ|Yuma': 'https://www.yumacountyaz.gov/government/treasurer/excess-proceeds',
  'NY|Erie': 'https://www4.erie.gov/surplusfunds/',
  'NY|Sullivan': 'https://www.sullivanny.gov/Departments/Treasurer/Foreclosures',
  'NY|Clinton': 'https://www.clintoncountyny.gov/treasurer/claiming-foreclosure-surplus-funds',
  'NY|Albany': 'https://www.albanycountyny.gov/unclaimed-abandoned-funds-listing',
  'NY|Warren': 'https://www.warrencountyny.gov/news/treasurers-office-releases-list-unclaimed-property',
  'CO|Denver': 'https://www.denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Denver-Clerk-and-Recorder/Recording-Division/Denver-Public-Trustee/did-your-house-sell',
  'CO|Arapahoe': 'https://www.arapahoeco.gov/your_county/county_departments/public_trustee/foreclosures/overbid_information.php',
  'CO|El Paso': 'https://treasurer.elpasoco.com/tax-lien-sale/',
};

export function keyOf(state, county) {
  return `${state}|${county}`;
}

export function sourceForKey(state, county) {
  return TRACKER_SOURCES[keyOf(state, county)] || '';
}

// Saved record wins; otherwise a verified source means we found the list.
export function defaultStatus(state, county) {
  return sourceForKey(state, county) ? 'found' : 'not_checked';
}

export function allCounties() {
  return TRACKED_STATES.flatMap((s) => s.counties.map((county) => ({ state: s.code, county })));
}