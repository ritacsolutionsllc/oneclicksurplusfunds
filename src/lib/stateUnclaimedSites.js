// Official state unclaimed property sites + helpers.
// Source: NAUPA / state treasurers (publicly listed portals). Deep-link only.

export const STATE_SITES = [
  { code: 'AL', name: 'Alabama', url: 'https://www.alabamainteractive.org/treasury_ucp_search/welcome.action' },
  { code: 'AK', name: 'Alaska', url: 'https://treasury.dor.alaska.gov/unclaimed-property/' },
  { code: 'AZ', name: 'Arizona', url: 'https://azunclaimed.gov/' },
  { code: 'AR', name: 'Arkansas', url: 'https://www.claimitar.gov/' },
  { code: 'CA', name: 'California', url: 'https://ucpi.sco.ca.gov/UCP/' },
  { code: 'CO', name: 'Colorado', url: 'https://colorado.findyourunclaimedproperty.com/' },
  { code: 'CT', name: 'Connecticut', url: 'https://www.ctbiglist.com/' },
  { code: 'DE', name: 'Delaware', url: 'https://unclaimedproperty.delaware.gov/' },
  { code: 'DC', name: 'District of Columbia', url: 'https://cfo.dc.gov/page/unclaimed-property' },
  { code: 'FL', name: 'Florida', url: 'https://www.fltreasurehunt.gov/' },
  { code: 'GA', name: 'Georgia', url: 'https://gaclaims.unclaimedproperty.com/' },
  { code: 'HI', name: 'Hawaii', url: 'https://www.ehawaii.gov/lilo/app' },
  { code: 'ID', name: 'Idaho', url: 'https://yourmoney.idaho.gov/' },
  { code: 'IL', name: 'Illinois', url: 'https://icash.illinoistreasurer.gov/' },
  { code: 'IN', name: 'Indiana', url: 'https://indianaunclaimed.gov/' },
  { code: 'IA', name: 'Iowa', url: 'https://greatiowatreasurehunt.gov/' },
  { code: 'KS', name: 'Kansas', url: 'https://www.kansascash.ks.gov/' },
  { code: 'KY', name: 'Kentucky', url: 'https://treasury.ky.gov/unclaimedproperty/' },
  { code: 'LA', name: 'Louisiana', url: 'https://www.latreasury.com/' },
  { code: 'ME', name: 'Maine', url: 'https://maineunclaimedproperty.gov/' },
  { code: 'MD', name: 'Maryland', url: 'https://interactive.marylandtaxes.gov/Individuals/Unclaim/default.aspx' },
  { code: 'MA', name: 'Massachusetts', url: 'https://findmassmoney.com/' },
  { code: 'MI', name: 'Michigan', url: 'https://unclaimedproperty.michigan.gov/' },
  { code: 'MN', name: 'Minnesota', url: 'https://mn.unclaimedproperty.com/' },
  { code: 'MS', name: 'Mississippi', url: 'https://www.treasury.ms.gov/unclaimed-property/' },
  { code: 'MO', name: 'Missouri', url: 'https://treasurer.mo.gov/UnclaimedProperty/' },
  { code: 'MT', name: 'Montana', url: 'https://mtrevenue.gov/property/unclaimed-property/' },
  { code: 'NE', name: 'Nebraska', url: 'https://treasurer.nebraska.gov/up/' },
  { code: 'NV', name: 'Nevada', url: 'https://nevadatreasurer.gov/unclaimed-property/' },
  { code: 'NH', name: 'New Hampshire', url: 'https://www.nh.gov/treasury/unclaimed-property/' },
  { code: 'NJ', name: 'New Jersey', url: 'https://www.unclaimedproperty.nj.gov/' },
  { code: 'NM', name: 'New Mexico', url: 'https://www.tax.newmexico.gov/individuals/unclaimed-property-2/' },
  { code: 'NY', name: 'New York', url: 'https://ouf.osc.state.ny.us/ouf/' },
  { code: 'NC', name: 'North Carolina', url: 'https://www.nccash.com/' },
  { code: 'ND', name: 'North Dakota', url: 'https://unclaimedproperty.nd.gov/' },
  { code: 'OH', name: 'Ohio', url: 'https://com.ohio.gov/divisions-and-programs/unclaimed-funds' },
  { code: 'OK', name: 'Oklahoma', url: 'https://oklahoma.gov/treasurer/unclaimed-property.html' },
  { code: 'OR', name: 'Oregon', url: 'https://unclaimed.oregon.gov/' },
  { code: 'PA', name: 'Pennsylvania', url: 'https://www.patreasury.gov/unclaimed-property/' },
  { code: 'RI', name: 'Rhode Island', url: 'https://findrimoney.com/' },
  { code: 'SC', name: 'South Carolina', url: 'https://southcarolina.findyourunclaimedproperty.com/' },
  { code: 'SD', name: 'South Dakota', url: 'https://sdtreasurer.gov/Programs/Unclaimed-Property' },
  { code: 'TN', name: 'Tennessee', url: 'https://www.claimittn.gov/' },
  { code: 'TX', name: 'Texas', url: 'https://claimittexas.gov/' },
  { code: 'UT', name: 'Utah', url: 'https://mycash.utah.gov/' },
  { code: 'VT', name: 'Vermont', url: 'https://www.vermonttreasurer.gov/unclaimed-property/' },
  { code: 'VA', name: 'Virginia', url: 'https://www.vamoneysearch.gov/' },
  { code: 'WA', name: 'Washington', url: 'https://ucp.dor.wa.gov/' },
  { code: 'WV', name: 'West Virginia', url: 'https://www.wvtreasury.com/Unclaimed-Property/' },
  { code: 'WI', name: 'Wisconsin', url: 'https://www.revenue.wi.gov/Pages/UnclaimedProperty/Home.aspx' },
  { code: 'WY', name: 'Wyoming', url: 'https://statetreasurer.wyo.gov/unclaimed-property/' },
];

// Multi-state aggregator that covers most states.
export const MISSING_MONEY_URL = 'https://www.missingmoney.com/en/Search/SearchByName';

export function getStateSite(stateCode) {
  if (!stateCode) return null;
  const code = stateCode.toUpperCase();
  return STATE_SITES.find((s) => s.code === code) || null;
}

// Build a deep-link search URL for MissingMoney with last/first/state if possible.
// MissingMoney's public search form lives at /Search/SearchByName and accepts
// these query params on the redirect page.
export function buildMissingMoneyUrl({ first_name, last_name, business_name, state }) {
  const params = new URLSearchParams();
  if (last_name) params.set('LastName', last_name);
  if (first_name) params.set('FirstName', first_name);
  if (business_name) params.set('LastName', business_name);
  if (state) params.set('State', state.toUpperCase());
  const qs = params.toString();
  return qs ? `${MISSING_MONEY_URL}?${qs}` : MISSING_MONEY_URL;
}