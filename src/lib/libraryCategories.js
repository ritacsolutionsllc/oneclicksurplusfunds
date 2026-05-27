export const LIBRARY_CATEGORIES = [
  { value: 'claim_form', label: 'Claim form' },
  { value: 'fee_agreement', label: 'Fee agreement' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'poa', label: 'Power of attorney' },
  { value: 'id_proof', label: 'ID / proof of identity' },
  { value: 'heirship', label: 'Heirship / probate' },
  { value: 'court_filing', label: 'Court filing' },
  { value: 'cover_letter', label: 'Cover letter' },
  { value: 'county_instructions', label: 'County instructions' },
  { value: 'statute_reference', label: 'Statute reference' },
  { value: 'checklist', label: 'Checklist' },
  { value: 'other', label: 'Other' },
];

export const LIBRARY_CATEGORY_LABEL = LIBRARY_CATEGORIES.reduce((acc, c) => {
  acc[c.value] = c.label;
  return acc;
}, {});

export const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC',
];