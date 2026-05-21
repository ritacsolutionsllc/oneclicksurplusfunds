// Computes the signing & documentation progress for a claim.
// Returns { steps: [{key, label, done}], completed, total, percent }
export function getClaimProgress(claim, agreements = []) {
  const hasAgreement = agreements.length > 0;
  const hasSentAgreement = agreements.some((a) => ['sent', 'signed'].includes(a.status));
  const hasSignedAgreement = agreements.some((a) => a.status === 'signed');
  const hasFiled = !!claim?.filed_date;
  const isSubmitted = ['submitted', 'paid', 'closed'].includes(claim?.status);
  const isPaid = claim?.status === 'paid' || !!claim?.paid_date;

  const steps = [
    { key: 'researched', label: 'Property & owner researched', done: !!(claim?.property_addr && claim?.owner_name) },
    { key: 'agreement_drafted', label: 'Agreement drafted', done: hasAgreement },
    { key: 'agreement_sent', label: 'Agreement sent for signature', done: hasSentAgreement },
    { key: 'agreement_signed', label: 'Agreement signed by claimant', done: hasSignedAgreement },
    { key: 'filed', label: 'Claim filed with county', done: hasFiled || isSubmitted },
    { key: 'paid', label: 'Funds disbursed', done: isPaid },
  ];

  const completed = steps.filter((s) => s.done).length;
  const total = steps.length;
  const percent = Math.round((completed / total) * 100);

  return { steps, completed, total, percent };
}