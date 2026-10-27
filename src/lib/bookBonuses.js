function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadClaimTracker() {
  const header = 'County,State,Case or Parcel Number,Sale Date,Amount Reported Held,Net Claimable (after liens),Claim Deadline,Lien Check Status,Owner Contact Status,Notes';
  download('claim-tracking-spreadsheet.csv', `${header}\n`, 'text/csv');
}

export function downloadResearchChecklist() {
  const items = [
    'Confirm the sale actually closed and was not set aside, redeemed, or cancelled',
    'Confirm the amount held with the holder (clerk or treasurer)',
    'Check the claim deadline and how many days are left',
    'Run a lien search at the county recorder',
    'Check for IRS or state tax liens',
    'Check for child support or other judgment liens',
    'Confirm who the legal owner was at the time of the sale',
    'Check whether the owner is deceased (heirs become the claimants)',
    'Check bankruptcy filings (PACER)',
    "Confirm your state's rules on contact timing, fee caps, contracts, and licensing",
  ];
  const text = `SURPLUS FUNDS RESEARCH CHECKLIST\n\n${items.map((t) => `[ ] ${t}`).join('\n')}\n\nEducational use only. Not legal, tax, or financial advice.\n`;
  download('surplus-funds-research-checklist.txt', text, 'text/plain');
}