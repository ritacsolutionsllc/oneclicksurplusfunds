import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import GlossaryLink from '@/components/kb/GlossaryLink';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PublicNav from '@/components/public/PublicNav';
import AppFooter from '@/components/layout/AppFooter';

const TERMS = [
  { term: 'Surplus Funds', def: 'Money remaining after a tax sale or foreclosure auction exceeds the outstanding debt. These funds legally belong to the former property owner or their heirs.' },
  { term: 'Excess Proceeds', def: 'Another name for surplus funds, commonly used in California and other western states for tax-sale overages.' },
  { term: 'Tax Sale Overage', def: 'The amount by which a tax sale bid exceeds the unpaid taxes, penalties, and fees owed on a property.' },
  { term: 'Mortgage Foreclosure Surplus', def: 'Funds remaining after a lender\'s foreclosure sale pays off the mortgage and all junior liens. The former homeowner may claim the balance.' },
  { term: 'Recovery Agent', def: 'A professional who locates former property owners or heirs, prepares claim documents, and files on their behalf in exchange for a percentage fee.' },
  { term: 'Claim Filer', def: 'Any individual or entity that submits a formal claim to a government body for surplus funds held on their behalf.' },
  { term: 'Excess Proceeds Claim Form', def: 'The official form required by a county or court to petition for the release of surplus funds. Requirements vary widely by jurisdiction.' },
  { term: 'Deed of Trust', def: 'A security instrument used in many western states in place of a mortgage, in which a trustee holds title until the loan is repaid.' },
  { term: 'Lis Pendens', def: 'A legal notice recorded against a property indicating that a lawsuit affecting the property\'s title is pending.' },
  { term: 'APN (Assessor Parcel Number)', def: 'A unique number assigned to a property by the county assessor for identification and tax purposes.' },
  { term: 'Notice of Default (NOD)', def: 'A formal notice filed by a lender indicating that a borrower has defaulted on their mortgage, beginning the foreclosure process.' },
  { term: 'Trustee\'s Sale', def: 'The auction of a foreclosed property conducted by a trustee under a deed of trust, common in non-judicial foreclosure states.' },
  { term: 'Sheriff\'s Sale', def: 'A court-ordered auction of foreclosed property conducted by the county sheriff, common in judicial foreclosure states.' },
  { term: 'Upset Price', def: 'The minimum bid required at a tax sale, typically equal to the total delinquent taxes, penalties, interest, and costs.' },
  { term: 'Redemption Period', def: 'A window of time after a tax sale during which the former owner may reclaim their property by paying the outstanding taxes plus interest.' },
  { term: 'Right of Redemption', def: 'The legal right of a property owner to reclaim their property after a tax sale by paying all amounts owed within a specified period.' },
  { term: 'Statutory Deadline', def: 'The legal time limit set by state law within which a claim for surplus funds must be filed. Missing this deadline typically forfeits the right to claim.' },
  { term: 'Intestate', def: 'Describing a person who dies without a valid will, causing their estate to be distributed according to state intestacy laws.' },
  { term: 'Probate', def: 'The legal process through which a deceased person\'s estate is administered, debts paid, and assets distributed under court supervision.' },
  { term: 'Letters Testamentary', def: 'A court document granting an executor the legal authority to administer a deceased person\'s estate.' },
  { term: 'Letters of Administration', def: 'A court order authorizing an administrator to manage the estate of a person who died intestate or without a named executor.' },
  { term: 'Affidavit of Heirship', def: 'A sworn statement identifying the legal heirs of a deceased person, often used when probate is not required.' },
  { term: 'Power of Attorney (POA)', def: 'A legal document authorizing one person to act on behalf of another in legal, financial, or medical matters.' },
  { term: 'Assignment of Rights', def: 'A legal transfer of one party\'s rights to receive surplus funds to another party, such as a recovery agent.' },
  { term: 'Assignment Disclosure', def: 'A required notice in many states informing claimants of their right to claim funds directly before assigning their rights to an agent.' },
  { term: 'W-9 Form', def: 'An IRS form used to certify a taxpayer\'s identification number, required by many counties before disbursing surplus funds.' },
  { term: 'Notarization', def: 'The process by which a notary public certifies the authenticity of a signature on a legal document.' },
  { term: 'Quiet Title Action', def: 'A lawsuit filed to establish clear ownership of real property by resolving competing claims or clouds on title.' },
  { term: 'Subordinate Lienholders', def: 'Creditors whose liens on a property are ranked below the primary mortgage or tax lien, such as second mortgages or judgment liens.' },
  { term: 'Chain of Title', def: 'The chronological sequence of ownership transfers for a property, documented through recorded deeds and other instruments.' },
  { term: 'Cloud on Title', def: 'Any claim, encumbrance, or defect that may affect the validity or marketability of a property\'s title.' },
  { term: 'Quiet Title', def: 'A legal proceeding to remove clouds on title and establish clear ownership.' },
  { term: 'Claimant', def: 'Any person or entity with a legal right to claim surplus funds from a government body.' },
  { term: 'Beneficial Interest', def: 'The right to receive financial benefits from a property or fund, even if legal title is held by another party.' },
  { term: 'Heir', def: 'A person legally entitled to receive property or funds from a deceased person\'s estate, either by will or by law.' },
  { term: 'Successor in Interest', def: 'A person or entity that has acquired the rights of another through inheritance, purchase, or legal operation.' },
  { term: 'Claim Packet', def: 'The complete set of documents assembled and submitted to a county or court to support a surplus funds claim.' },
  { term: 'Certified Mail', def: 'A USPS mail service providing proof of mailing and delivery confirmation, often required for legal filings.' },
  { term: 'Return Receipt Requested', def: 'A postal service that provides a signed confirmation of delivery, commonly required for county claim submissions.' },
  { term: 'Fee Agreement', def: 'A contract between a claimant and a recovery agent specifying the percentage or flat fee the agent will charge upon successful claim recovery.' },
  { term: 'Contingency Fee', def: 'A fee structure where the recovery agent is only paid if funds are successfully recovered.' },
  { term: 'Statute of Limitations', def: 'The time limit set by state law for filing a legal claim. Surplus funds claims must typically be filed within 1–5 years of the sale.' },
  { term: 'Deficiency Notice', def: 'A notice from a county or court requesting additional documentation or corrections to a submitted claim.' },
  { term: 'OSINT (Open Source Intelligence)', def: 'Publicly available information gathered from online sources, court records, and databases used to locate claimants and verify ownership.' },
  { term: 'Skip Tracing', def: 'The process of locating a person\'s current address or contact information using public records, databases, and investigative techniques.' },
  { term: 'Tax Collector', def: 'The county official responsible for collecting property taxes and typically administering tax sale proceedings.' },
  { term: 'County Treasurer', def: 'The official responsible for managing county funds, including holding surplus proceeds after a tax sale.' },
  { term: 'Bidder', def: 'An individual or entity that participates in a tax sale or foreclosure auction by submitting purchase offers.' },
  { term: 'Upset Bidder', def: 'A bidder who submits a higher bid after a tax sale has occurred, within a statutory period, in states that allow such practice.' },
  { term: 'Delinquent Taxes', def: 'Property taxes that have not been paid by their due date, which can lead to a tax lien and eventually a tax sale.' },
  { term: 'Lien Priority', def: 'The order in which liens are satisfied from sale proceeds. Property tax liens typically have first priority over mortgages.' },
  { term: 'Surplus Funds List', def: 'A public record maintained by a county or court listing properties with unclaimed surplus funds and the amounts available.' },
  { term: 'County Recorder', def: 'The public official responsible for recording legal documents related to real property, including deeds, mortgages, and liens.' },
];

const ALPHA = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function Glossary() {
  const [query, setQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState('');

  const filtered = useMemo(() => {
    let list = TERMS;
    if (query) list = list.filter(t => t.term.toLowerCase().includes(query.toLowerCase()) || t.def.toLowerCase().includes(query.toLowerCase()));
    if (activeLetter && !query) list = list.filter(t => t.term.toUpperCase().startsWith(activeLetter));
    return [...list].sort((a, b) => a.term.localeCompare(b.term));
  }, [query, activeLetter]);

  const groups = useMemo(() => {
    const map = {};
    filtered.forEach(t => {
      const l = t.term[0].toUpperCase();
      if (!map[l]) map[l] = [];
      map[l].push(t);
    });
    return map;
  }, [filtered]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <PublicNav />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-hero-gradient border-b border-border py-16 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 text-xs tracking-widest uppercase text-primary mb-4 bg-primary/10 px-3 py-1.5 rounded-full">
              <BookOpen className="w-3.5 h-3.5" /> Free Resource
            </div>
            <h1 className="font-display text-5xl lg:text-6xl leading-tight">Surplus Funds Glossary</h1>
            <p className="text-muted-foreground mt-5 text-lg max-w-2xl mx-auto">
              {TERMS.length} terms used in surplus funds recovery, in plain English.
            </p>
          </div>
        </section>

        <section className="max-w-4xl mx-auto px-6 py-10">
          {/* Search */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search glossary terms"
              className="pl-9"
              placeholder="Search terms…"
              value={query}
              onChange={e => { setQuery(e.target.value); setActiveLetter(''); }}
            />
          </div>

          {/* Alpha filter */}
          {!query && (
            <div className="flex flex-wrap gap-1 mb-8">
              <button
                onClick={() => setActiveLetter('')}
                className={`w-8 h-8 text-xs rounded font-medium transition-colors ${!activeLetter ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
              >All</button>
              {ALPHA.slice(1).map(l => {
                const hasTerms = TERMS.some(t => t.term.toUpperCase().startsWith(l));
                return (
                  <button
                    key={l}
                    onClick={() => setActiveLetter(l === activeLetter ? '' : l)}
                    disabled={!hasTerms}
                    className={`w-8 h-8 text-xs rounded font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${activeLetter === l ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
                  >{l}</button>
                );
              })}
            </div>
          )}

          {/* Terms */}
          {filtered.length === 0 ? (
            <div role="status" className="text-center py-16 text-muted-foreground">No terms match "{query}". Try a shorter word.</div>
          ) : (
            Object.entries(groups).map(([letter, terms]) => (
              <div key={letter} className="mb-8">
                <div className="text-2xl font-display text-primary mb-3 border-b border-border pb-2">{letter}</div>
                <dl className="space-y-4">
                  {terms.map(t => (
                    <div key={t.term}>
                      <dt className="font-semibold text-foreground">{t.term}</dt>
                      <dd className="text-sm text-muted-foreground mt-0.5 ml-0">
                        {t.def}
                        <GlossaryLink term={t.term} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))
          )}

          {/* CTA */}
          <Card className="mt-12 p-8 text-center bg-hero-gradient">
            <h2 className="font-display text-3xl mb-3">Ready to file your first claim?</h2>
            <p className="text-muted-foreground mb-6 max-w-lg mx-auto">OneClick Surplus Funds puts leads, claims, and documents in one workspace.</p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/register"><Button>Start Free <ArrowRight className="w-4 h-4 ml-1.5" /></Button></Link>
              <Link to="/tools/calculator"><Button variant="outline">Net Payout Calculator</Button></Link>
            </div>
          </Card>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}