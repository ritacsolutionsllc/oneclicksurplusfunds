import json
V = "2026-10-27T08:00:00Z"
ST = {
 "GA": ("O.C.G.A. § 48-4-5", "https://law.justia.com/codes/georgia/title-48/chapter-4/article-1/section-48-4-5/"),
 "TX": ("Tex. Tax Code § 34.04", "https://statutes.capitol.texas.gov/Docs/TX/htm/TX.34.htm"),
 "FL": ("Fla. Stat. § 197.582", "https://m.flsenate.gov/statutes/197.582"),
 "CA": ("Cal. Rev. & Tax. Code § 4675", "https://california.public.law/codes/revenue_and_taxation_code_section_4675"),
 "OH": ("Ohio Rev. Code § 2329.44", "https://codes.ohio.gov/ohio-revised-code/section-2329.44"),
 "TN": ("Tenn. Code Ann. § 67-5-2702", "https://law.justia.com/codes/tennessee/title-67/chapter-5/part-27/section-67-5-2702/"),
}
GA_DEADLINE = "No fixed claim deadline in the statute, but after 5 years unclaimed funds go to the Georgia Dept. of Revenue and then require a court order (interpleader) to recover."
TX_DEADLINE = "Petition must be filed before the 2nd anniversary of the sale date. Service on parties at least 20 days before the hearing."
TX_AGENT = "§ 34.04 limits third parties: assignments only ≥36 days after deposit, must pay ≥80%, sworn written assignment, no in-person/phone solicitation; attorney fee capped at the lesser of 25% or $1,000; non-attorneys may not charge a fee."
TX_REQ = ["Petition filed in the same court that ordered the tax sale (same cause number may be used)",
  "Proof you are a former owner who was a judgment defendant, a relative within the third degree, or an heir — or a lienholder",
  "Service of the petition on all parties at least 20 days before the hearing",
  "Proof of ownership or heirship (deed, probate records)"]
TX_STEPS = lambda list_url, page: [
  {"title":"Confirm the case is on the list","body":"Find the cause number, defendant name and excess amount on the District Clerk's excess funds list. Note the sale date — the claim window closes on the 2nd anniversary of the sale.","source_url":list_url},
  {"title":"Confirm you are an eligible claimant","body":"Under Tax Code § 34.04, former owners qualify only as judgment defendants, relatives within the third degree, or heirs. Lienholders and taxing units have priority ahead of former owners.","source_url":ST['TX'][1]},
  {"title":"Draft and file a petition for excess proceeds","body":"File a petition in the court that ordered the sale. You may use the original cause number. Attach proof of ownership/heirship.","source_url":ST['TX'][1]},
  {"title":"Serve all parties","body":"Serve a copy on all parties to the original suit at least 20 days before the hearing date.","source_url":ST['TX'][1]},
  {"title":"Attend the hearing and obtain an order","body":"The court decides priority among claimants and orders the clerk to pay. No interest or costs are paid on the funds.","source_url":ST['TX'][1]},
  {"title":"Submit the signed order to the District Clerk","body":"Deliver the signed order to the District Clerk's registry so the check can be issued.","source_url":page},
]
TX_PIT = ["Missing the 2-year deadline bars the claim.","A non-attorney charging a fee violates § 34.04.","Assignments signed less than 36 days after deposit are invalid."]

G = []; W = []
def add(g, steps, pitfalls):
    g.setdefault("is_published", True); g["verified_at"] = V; g["walkthrough_step_count"] = len(steps)
    c, u = ST[g["state"]]; g.setdefault("statute_citation", c); g.setdefault("statute_url", u)
    G.append(g); W.append({"county_slug": g["slug"], "title": f"{g['county_name']} County, {g['state']} — claim walkthrough", "steps": steps, "pitfalls": pitfalls, "version": 1, "verified_at": V})

# ── GEORGIA ──
add({"slug":"chatham-ga","county_name":"Chatham","state":"GA","process_type":"tax_sale_excess","holding_office":"Chatham County Tax Commissioner","office_address":"PO Box 8092, Savannah, GA 31412","office_phone":"(912) 652-7100","office_email":"excessfunds@chathamcounty.org","office_url":"https://tax.chathamcountyga.gov/ExcessFunds",
 "list_url":"https://cms.chathamcountyga.gov/api/assets/taxcommissioner/9ce8c065-a9de-4240-bfc5-fe2bad3ea855?download=0","list_format":"pdf","list_has_owner_names":True,"list_as_of":"2026-08-31",
 "claim_route":"administrative","difficulty":"easy","difficulty_reasons":["Administrative claim by mail or email — no court filing","Single request form","Published list with owner names"],
 "agent_access":"no_third_parties","agent_access_note":"County states it does not work with third-party firms or accept power of attorney.",
 "deadline_summary":GA_DEADLINE,"requirements":["Completed Excess Funds Request Form","Proof of ownership/interest at the time of sale","Notarized Release Form (sent after approval)"],
 "fees_note":"No county filing fee published.","claim_form_name":"Excess Funds Request Form","claim_form_url":"https://cms.chathamcountyga.gov/api/assets/taxcommissioner/f8fe12cc-9f51-4848-9183-7a73ebc40835?download=0",
 "sources":[{"label":"Chatham Tax Commissioner – Excess Funds","url":"https://tax.chathamcountyga.gov/ExcessFunds"},{"label":"Request form (PDF)","url":"https://cms.chathamcountyga.gov/api/assets/taxcommissioner/f8fe12cc-9f51-4848-9183-7a73ebc40835?download=0"}]},
 [{"title":"Find the parcel on the Excess Funds Report","body":"Locate the PIN, owner name, sale date and remaining balance on the Tax Commissioner's Excess Funds Report.","source_url":"https://tax.chathamcountyga.gov/ExcessFunds"},
  {"title":"Complete the Excess Funds Request Form","body":"Fill in the official request form completely. Only the owner or interest holder may file — the office does not accept third-party firms or POA.","source_url":"https://cms.chathamcountyga.gov/api/assets/taxcommissioner/f8fe12cc-9f51-4848-9183-7a73ebc40835?download=0"},
  {"title":"Submit by mail or email","body":"Send to PO Box 8092, Savannah, GA 31412 or excessfunds@chathamcounty.org.","source_url":"https://tax.chathamcountyga.gov/ExcessFunds"},
  {"title":"Wait for review (about 3–4 weeks)","body":"The office reviews claims in roughly 3–4 weeks. Competing claims may be interpleaded to Superior Court.","source_url":"https://tax.chathamcountyga.gov/ExcessFunds"},
  {"title":"Sign and notarize the Release Form","body":"If approved, you will receive a Release Form that must be notarized and returned before payment.","source_url":"https://tax.chathamcountyga.gov/ExcessFunds"}],
 ["Third-party/POA submissions are rejected.","Competing claims go to court (interpleader), which adds months."])

add({"slug":"gwinnett-ga","county_name":"Gwinnett","state":"GA","process_type":"tax_sale_excess","holding_office":"Gwinnett County Tax Commissioner","office_address":"Attn: Bridgette Robinson, P.O. Box 372, Lawrenceville, GA 30046","office_phone":"770-822-8800","office_email":"tax@gwinnettcounty.com","office_url":"https://gwinnetttaxcommissioner.com/property-tax/tax-sale-excess-funds",
 "list_url":"https://www.gwinnetttaxcommissioner.com/documents/d/egov/excess-funds-all-years?download=true","list_format":"pdf","list_has_owner_names":True,"list_as_of":"2026-10-13",
 "claim_route":"administrative","difficulty":"easy","difficulty_reasons":["Administrative claim packet by mail","Claims accepted any time until funds are awarded","Published list with owner names"],
 "agent_access":"open","agent_access_note":"Attorneys/third parties may submit, but the claimant must still sign an affidavit and include a copy of their ID. The county notes owners are not required to pay or be represented by any third party.",
 "deadline_summary":"Claims accepted until funds are awarded. "+GA_DEADLINE,"requirements":["Official excess funds claim packet (forms must not be altered)","Proof of ownership or lien interest at time of sale","Copy of valid U.S. government-issued ID or foreign passport"],
 "fees_note":"No county filing fee published.","claim_form_name":"Excess Funds Packet","claim_form_url":"https://www.gwinnetttaxcommissioner.com/documents/d/egov/excessfundspacket?download=true",
 "sources":[{"label":"Gwinnett Tax Commissioner – Tax Sale Excess Funds","url":"https://gwinnetttaxcommissioner.com/property-tax/tax-sale-excess-funds"},{"label":"Excess funds packet (PDF)","url":"https://www.gwinnetttaxcommissioner.com/documents/d/egov/excessfundspacket?download=true"}]},
 [{"title":"Find the parcel on the excess funds list","body":"Locate owner, parcel, situs address, excess amount and sale month on the official list.","source_url":"https://www.gwinnetttaxcommissioner.com/documents/d/egov/excess-funds-all-years?download=true"},
  {"title":"Download the official claim packet","body":"Use the county's packet exactly as issued — altered forms are not accepted.","source_url":"https://www.gwinnetttaxcommissioner.com/documents/d/egov/excessfundspacket?download=true"},
  {"title":"Assemble supporting documents","body":"Include proof you were the record owner or a lienholder at the time of the sale and a copy of your valid U.S. government-issued ID or foreign passport. Claims without it are not accepted.","source_url":"https://www.gwinnetttaxcommissioner.com/documents/d/egov/excessfundspacket?download=true"},
  {"title":"Mail the packet","body":"Mail to Bridgette Robinson, P.O. Box 372, Lawrenceville, GA 30046. Questions: 770-822-8800 or tax@gwinnettcounty.com.","source_url":"https://gwinnetttaxcommissioner.com/property-tax/tax-sale-excess-funds"},
  {"title":"Respond if there are multiple claimants","body":"If more than one party claims the funds, a judge decides. Payment goes only to the record owner or lienholder.","source_url":"https://gwinnetttaxcommissioner.com/property-tax/tax-sale-excess-funds"}],
 ["Altered or retyped forms are rejected.","Funds are paid only to the record owner or lienholder, not to an assignee."])

add({"slug":"clarke-ga","county_name":"Athens-Clarke","state":"GA","process_type":"tax_sale_excess","holding_office":"Athens-Clarke County Tax Commissioner","office_address":"Attn: JP Lemay, P.O. Box 1768, Athens, GA 30603","office_phone":"706-613-3120","office_url":"https://accgov.com/3910/Excess-Funds",
 "list_url":"https://accgov.com/DocumentCenter/View/16566","list_format":"pdf","list_has_owner_names":True,
 "claim_route":"administrative","difficulty":"easy","difficulty_reasons":["Administrative claim by mail","Single claim form plus W-9","Published list with owner names"],
 "agent_access":"attorney_only","agent_access_note":"Only the claimant or a Georgia-licensed attorney (with a notarized claimant statement) may file.",
 "deadline_summary":GA_DEADLINE+" Older funds already transferred to DOR are listed separately.","requirements":["Excess Funds claim form with original signatures","IRS Form W-9","Original documents (no copies of signatures)","If filed by a Georgia attorney: notarized statement from the claimant"],
 "fees_note":"No county filing fee published.","claim_form_name":"Excess Funds Claim Form","claim_form_url":"https://accgov.com/DocumentCenter/View/20998",
 "sources":[{"label":"ACCGov – Excess Funds","url":"https://accgov.com/3910/Excess-Funds"},{"label":"Claim form (PDF)","url":"https://accgov.com/DocumentCenter/View/20998"},{"label":"Funds transferred to DOR (PDF)","url":"https://accgov.com/DocumentCenter/View/15144"}]},
 [{"title":"Check both lists","body":"Search the current excess funds list (use the BALANCE column — 0 means already claimed) and the separate list of funds transferred to the Dept. of Revenue.","source_url":"https://accgov.com/3910/Excess-Funds"},
  {"title":"Complete the claim form and W-9","body":"Fill out the county claim form and an IRS W-9. Signatures must be originals.","source_url":"https://accgov.com/DocumentCenter/View/20998"},
  {"title":"Decide who files","body":"File yourself, or through a Georgia-licensed attorney who includes your notarized statement. Other agents are not accepted.","source_url":"https://accgov.com/3910/Excess-Funds"},
  {"title":"Mail originals","body":"Mail to JP Lemay, P.O. Box 1768, Athens, GA 30603. Questions: 706-613-3120.","source_url":"https://accgov.com/3910/Excess-Funds"},
  {"title":"If funds went to DOR, plan for court","body":"Funds unclaimed after 5 years go to the Georgia Dept. of Revenue and require a court order (interpleader) to recover.","source_url":ST['GA'][1]}],
 ["Copies or e-signatures are rejected — send originals.","Non-attorney agents cannot file."])

add({"slug":"dekalb-ga","county_name":"DeKalb","state":"GA","process_type":"tax_sale_excess","holding_office":"DeKalb County Tax Commissioner","office_address":"4380 Memorial Dr, Suite 100, Decatur, GA 30032","office_url":"https://dekalbtaxga.gov",
 "list_format":"none_found","list_has_owner_names":False,
 "claim_route":"administrative","difficulty":"moderate","difficulty_reasons":["No public online list found — you must already know the parcel","All signatures must be notarized","POA not accepted"],
 "agent_access":"attorney_only","agent_access_note":"Claimant or a Georgia-licensed attorney only; power of attorney is not accepted.",
 "deadline_summary":GA_DEADLINE,"requirements":["Excess Funds Claim Form (fillable PDF)","All signatures notarized"],
 "fees_note":"No county filing fee published.","claim_form_name":"Excess Funds Claim Form","claim_form_url":"https://dekalbtaxga.gov/wp-content/uploads/EXCESS-FUNDS-CLAIM-FORM-FILLABLE-2021_0.pdf",
 "sources":[{"label":"Claim form (PDF)","url":"https://dekalbtaxga.gov/wp-content/uploads/EXCESS-FUNDS-CLAIM-FORM-FILLABLE-2021_0.pdf"}]},
 [{"title":"Confirm funds exist","body":"No public list was found online. Contact the DeKalb Tax Commissioner to confirm an excess balance for the parcel before preparing a claim.","source_url":"https://dekalbtaxga.gov"},
  {"title":"Complete the claim form","body":"Fill in the county's Excess Funds Claim Form.","source_url":"https://dekalbtaxga.gov/wp-content/uploads/EXCESS-FUNDS-CLAIM-FORM-FILLABLE-2021_0.pdf"},
  {"title":"Notarize every signature","body":"All signatures must be notarized. POA is not acceptable; only the claimant or a Georgia-licensed attorney may sign.","source_url":"https://dekalbtaxga.gov/wp-content/uploads/EXCESS-FUNDS-CLAIM-FORM-FILLABLE-2021_0.pdf"},
  {"title":"Submit in person or by mail","body":"Deliver to 4380 Memorial Dr, Suite 100, Decatur, GA 30032.","source_url":"https://dekalbtaxga.gov/wp-content/uploads/EXCESS-FUNDS-CLAIM-FORM-FILLABLE-2021_0.pdf"}],
 ["Un-notarized signatures cause rejection.","POA filings are refused."])

add({"slug":"fulton-ga","county_name":"Fulton","state":"GA","process_type":"tax_sale_excess","holding_office":"Fulton County Sheriff's Office – Tax Sales","office_address":"Justice Center Tower, 9th Floor, 185 Central Ave SW, Atlanta, GA 30303","office_phone":"(404) 612-5100","office_url":"https://fcsoga.org/tax-sales/",
 "list_url":"https://fcsoga.org/help/how-do-i-request-a-list-of-excess-tax-funds/","list_format":"request_only","list_has_owner_names":False,
 "claim_route":"administrative","difficulty":"moderate","difficulty_reasons":["List only by Open Records request (no owner names)","Heavy documentation incl. a 50-year title examination","Multiple notarized documents"],
 "agent_access":"open","agent_access_note":"Agents accepted with a notarized POA and a notarized letter from the owner requesting payment to the agent.",
 "deadline_summary":GA_DEADLINE,"requirements":["Notarized Affidavit in Support of Claim for Excess Funds","Notarized Indemnification and Hold Harmless Agreement","50-year title examination back from the sale date","Recorded quitclaim deed if the property was redeemed","Photo ID and verifiable phone/address","Lienholders: affidavit of amount owed + copy of the security instrument","Agents: notarized POA + notarized owner letter"],
 "fees_note":"Cost of the 50-year title exam is borne by the claimant.","claim_form_name":"Tax Sales Excess Funds Application","claim_form_url":"https://www.fultoncountyga.gov/-/media/Departments/Sheriff/Tax-Sales/Tax-Sales-Excess-Funds-Application-EDITED.pdf",
 "sources":[{"label":"FCSO – Tax Sales","url":"https://fcsoga.org/tax-sales/"},{"label":"How to request the excess funds list","url":"https://fcsoga.org/help/how-do-i-request-a-list-of-excess-tax-funds/"},{"label":"Excess funds application (PDF)","url":"https://www.fultoncountyga.gov/-/media/Departments/Sheriff/Tax-Sales/Tax-Sales-Excess-Funds-Application-EDITED.pdf"}]},
 [{"title":"Request the excess funds list","body":"Submit an Open Records request to the Sheriff. The list shows sheriff sale #, parcel and amount (no owner names).","source_url":"https://fcsoga.org/help/how-do-i-request-a-list-of-excess-tax-funds/"},
  {"title":"Order a 50-year title examination","body":"The Sheriff requires a title exam going back fifty years from the date of sale.","source_url":"https://www.fultoncountyga.gov/-/media/Departments/Sheriff/Tax-Sales/Tax-Sales-Excess-Funds-Application-EDITED.pdf"},
  {"title":"Complete and notarize the affidavit and indemnity","body":"Sign the Affidavit in Support of Claim and the Indemnification/Hold Harmless Agreement before a notary.","source_url":"https://www.fultoncountyga.gov/-/media/Departments/Sheriff/Tax-Sales/Tax-Sales-Excess-Funds-Application-EDITED.pdf"},
  {"title":"Add role-specific documents","body":"Owners: photo ID, verifiable phone/address, quitclaim deed if redeemed. Lienholders: affidavit of amount owed and the security instrument. Agents: notarized POA and notarized owner letter.","source_url":"https://www.fultoncountyga.gov/-/media/Departments/Sheriff/Tax-Sales/Tax-Sales-Excess-Funds-Application-EDITED.pdf"},
  {"title":"Submit to the Sheriff's Tax Sales unit","body":"Deliver to Justice Center Tower, 9th Floor, 185 Central Ave SW, Atlanta, GA 30303. Phone (404) 612-5100.","source_url":"https://fcsoga.org/tax-sales/"}],
 ["Missing the title exam is the most common reason for delay.","Redeemed properties need the recorded quitclaim deed."])

add({"slug":"cobb-ga","county_name":"Cobb","state":"GA","process_type":"tax_sale_excess","holding_office":"Cobb County Tax Commissioner","office_phone":"(770) 528-8600","office_email":"tax@cobbtax.gov","office_url":"https://www.cobbtax.gov",
 "list_url":"https://cms9files.revize.com/cobbcounty/Excess%20Funds%20for%20web%20site%20Excel%20Template%20Seal_October.pdf","list_format":"pdf","list_has_owner_names":True,"list_as_of":"2026-10",
 "claim_route":"administrative","difficulty":"moderate","difficulty_reasons":["Published list with owner names","Claim procedure and forms are not published online — must be requested from the office"],
 "agent_access":"not_stated","agent_access_note":"The county has not published third-party rules.",
 "deadline_summary":GA_DEADLINE,"requirements":["Claim procedure must be obtained from the Tax Commissioner","Proof of ownership/interest at time of sale (statutory priority order)"],
 "fees_note":"Not published.",
 "sources":[{"label":"Cobb excess funds list (PDF)","url":"https://cms9files.revize.com/cobbcounty/Excess%20Funds%20for%20web%20site%20Excel%20Template%20Seal_October.pdf"},{"label":"Cobb Tax Commissioner","url":"https://www.cobbtax.gov"}]},
 [{"title":"Find the parcel on the monthly list","body":"Check owner, parcel ID, excess amount and the Pending Claim column on the current month's list.","source_url":"https://cms9files.revize.com/cobbcounty/Excess%20Funds%20for%20web%20site%20Excel%20Template%20Seal_October.pdf"},
  {"title":"Request the claim procedure","body":"Contact the Tax Commissioner at (770) 528-8600 or tax@cobbtax.gov and ask for the excess funds claim form and document checklist.","source_url":"https://www.cobbtax.gov"},
  {"title":"Document your priority","body":"Georgia pays excess funds to owners, security-deed holders and other interest holders in priority order. Gather the deed or instrument proving your interest.","source_url":ST['GA'][1]},
  {"title":"Submit and track the claim","body":"File per the office's instructions and watch the Pending Claim column on later lists.","source_url":"https://cms9files.revize.com/cobbcounty/Excess%20Funds%20for%20web%20site%20Excel%20Template%20Seal_October.pdf"}],
 ["A 'Pending Claim' flag means someone else has already filed."])

# ── TEXAS ──
for slug,name,lst,page,office,addr,phone,asof,extra in [
 ("dallas-tx","Dallas","https://www.dallascounty.org/Assets/uploads/docs/district-clerk/excess-funds/ExcessFunds-100126.pdf","https://www.dallascounty.org/Assets/uploads/docs/district-clerk/excess-funds/ExcessFunds-100126.pdf","Dallas County District Clerk","600 Commerce St, Suite 103, Dallas, TX 75202","(214) 653-7307","2026-10-01","Monthly list, total $3,257,880.71 as of 10/1/2026."),
 ("denton-tx","Denton","https://www.dentoncounty.gov/DocumentCenter/View/3044/Excess-Tax-Funds-PDF","https://www.dentoncounty.gov/DocumentCenter/View/3044/Excess-Tax-Funds-PDF","Denton County District Clerk",None,None,"2026-10-01","List total $1,729,002.82 as of 10/01/2026."),
 ("fort-bend-tx","Fort Bend","https://odysseyreport.fortbendcountytx.gov/District_Clerk/ExcessProceedsFromTaxSale.pdf","https://odysseyreport.fortbendcountytx.gov/District_Clerk/ExcessProceedsFromTaxSale.pdf","Fort Bend County District Clerk",None,None,"2026-10-26","Some rows are overpayment refunds, not sale excess."),
]:
    g={"slug":slug,"county_name":name,"state":"TX","process_type":"court_registry_excess","holding_office":office,"list_url":lst,"list_format":"pdf","list_has_owner_names":True,"list_as_of":asof,
       "claim_route":"court_petition","difficulty":"hard","difficulty_reasons":["Court petition required","Service on all parties ≥20 days before hearing","Strict 2-year deadline"],
       "agent_access":"restricted_by_statute","agent_access_note":TX_AGENT,"deadline_summary":TX_DEADLINE,"requirements":TX_REQ,
       "fees_note":"Court filing and service fees apply. No interest or costs are paid on the funds. "+extra,
       "sources":[{"label":f"{name} County District Clerk excess funds list","url":lst},{"label":"Tex. Tax Code ch. 34","url":ST['TX'][1]}]}
    if addr: g["office_address"]=addr
    if phone: g["office_phone"]=phone
    add(g, TX_STEPS(lst,page), TX_PIT)

# ── OHIO ──
cuy_page="https://cuyahogacounty.gov/unclaimed-funds"; cuy_form="https://cp.cuyahogacounty.gov/media/2593/motion-to-distribute-funds-property-owner.pdf"
add({"slug":"cuyahoga-oh","county_name":"Cuyahoga","state":"OH","process_type":"foreclosure_excess","holding_office":"Cuyahoga County Clerk of Courts","office_phone":"(216) 443-7982","office_url":cuy_page,
 "list_url":"https://cuyahogacms.blob.core.windows.net/home/docs/default-source/coc/excessfunds-foreclosure.xlsx","list_format":"xlsx","list_has_owner_names":True,
 "claim_route":"court_motion","difficulty":"hard","difficulty_reasons":["Motion filed in the foreclosure case","Copy must be mailed to all parties with a certificate of service","Heirs must intervene with a probate award"],
 "agent_access":"no_third_parties","agent_access_note":"Only parties to the case are considered; heirs must intervene. Non-parties are not considered.",
 "deadline_summary":"Clerk pays the debtor on demand; funds unclaimed 90 days after the last notice move to unclaimed money (Ohio).","requirements":["Motion to Distribute Funds – Property Owner (owner at time of sheriff's sale)","Copy of government photo ID","Certificate of service showing a copy mailed to all parties","Heirs: motion to intervene + probate court award"],
 "fees_note":"Court filing fees may apply.","claim_form_name":"Motion to Distribute Funds – Property Owner","claim_form_url":cuy_form,
 "sources":[{"label":"Cuyahoga County – Unclaimed Funds","url":cuy_page},{"label":"Motion form (PDF)","url":cuy_form},{"label":"Excess foreclosure funds (XLSX)","url":"https://cuyahogacms.blob.core.windows.net/home/docs/default-source/coc/excessfunds-foreclosure.xlsx"}]},
 [{"title":"Find the case on the excess funds spreadsheet","body":"Locate the case number, defendant name and Deposit amount (ignore the Bond column).","source_url":"https://cuyahogacms.blob.core.windows.net/home/docs/default-source/coc/excessfunds-foreclosure.xlsx"},
  {"title":"Complete the Motion to Distribute Funds","body":"Use the property-owner motion. You must have been the owner at the time of the sheriff's sale. Attach a copy of your ID.","source_url":cuy_form},
  {"title":"Serve all parties","body":"Mail a copy of the motion to every party in the case and complete the certificate of service.","source_url":cuy_form},
  {"title":"File with the Clerk of Courts","body":"File the motion in the foreclosure case. Parties have 14 days to respond.","source_url":cuy_form},
  {"title":"Heirs: intervene first","body":"If the owner is deceased, heirs must move to intervene and show the probate court award; non-parties are not considered.","source_url":cuy_form}],
 ["Skipping the certificate of service delays or defeats the motion.","Bond amounts are posted security, not surplus."])

# ── CALIFORNIA ──
sac_faq="https://finance.saccounty.gov/Tax/Pages/ExcessProceeds-TaxSale_FAQs.aspx"
add({"slug":"sacramento-ca","county_name":"Sacramento","state":"CA","process_type":"tax_sale_excess","holding_office":"Sacramento County Dept. of Finance – Tax-Defaulted Land Unit","office_address":"700 H Street, Suite 1710, Sacramento, CA 95814","office_phone":"(916) 874-6621","office_url":sac_faq,
 "list_url":"https://finance.saccounty.gov/content/dam/finance/docs/tax/sales/Excess%20Proceeds%20-%20Final%20February%202026.pdf","list_format":"pdf","list_has_owner_names":True,"list_as_of":"2026-02-23",
 "claim_route":"administrative","difficulty":"easy","difficulty_reasons":["Administrative claim, no fee","Published lists per sale","Clear one-year deadline"],
 "agent_access":"open","agent_access_note":"Agents need a dated written assignment; under R&T § 4675 the agent must show the owner was told the amount, the source, and that they may file at no cost.",
 "deadline_summary":"Claim within one year after the tax collector's deed is recorded. Feb 2026 sale: claims due 3/26/2027. May 2026 sale: claims due 7/21/2027.","requirements":["County excess proceeds claim form for the specific sale","Proof of interest of record at time of sale","Lienholders: recorded lien document and payoff calculation","Agents/assignees: dated written assignment with § 4675 disclosures"],
 "fees_note":"No fee to file.","claim_form_name":"Claim for Excess Proceeds","sources":[{"label":"Sacramento Excess Proceeds FAQ","url":sac_faq},{"label":"Feb 2026 excess proceeds (PDF)","url":"https://finance.saccounty.gov/content/dam/finance/docs/tax/sales/Excess%20Proceeds%20-%20Final%20February%202026.pdf"},{"label":"May 2026 excess proceeds (PDF)","url":"https://finance.saccounty.gov/content/dam/finance/docs/tax/sales/Excess%20Proceeds%20May%202026%20Public%20Auction.pdf"}]},
 [{"title":"Identify the sale and deadline","body":"Find the APN on the Feb 2026 or May 2026 list and note that sale's claim deadline.","source_url":sac_faq},
  {"title":"Get the claim form for that sale","body":"Each sale has its own claim form on the county's excess proceeds page.","source_url":sac_faq},
  {"title":"Attach proof of interest","body":"Owners: proof of title at time of sale. Lienholders: recorded lien document plus a calculation of the amount due.","source_url":sac_faq},
  {"title":"Agents: attach a compliant assignment","body":"A dated written assignment is required, and § 4675 disclosures (amount, source, right to file free) must be shown.","source_url":ST['CA'][1]},
  {"title":"File before the deadline","body":"File with the Tax-Defaulted Land Unit, 700 H Street, Suite 1710. Filing is free.","source_url":sac_faq},
  {"title":"Await the decision","body":"The Director of Finance decides with County Counsel. Claimants have 90 days to dispute a determination.","source_url":sac_faq}],
 ["Claims postmarked after the one-year deadline are barred.","Assignments missing § 4675 disclosures are invalid."])

# ── FLORIDA ──
pasco_form="https://pascoclerk.com/DocumentCenter/View/7930/CLAIM-TO-RECEIVE-SURPLUS-PROCEEDS-OF-A-TAX-DEED-SALE-R081820"
add({"slug":"pasco-fl","county_name":"Pasco","state":"FL","process_type":"tax_deed_surplus","holding_office":"Pasco County Clerk & Comptroller – Tax Deeds","office_address":"38053 Live Oak Ave, Dade City, FL 33523","office_phone":"(352) 521-4408","office_email":"taxdeedsurplus@pascoclerk.com","office_url":"https://app.pascoclerk.com/appdot-public-statistical-reports-taxdeeds.asp",
 "list_url":"https://app.pascoclerk.com/appdot-public-statistical-reports-taxdeeds.asp","list_format":"xlsx","list_has_owner_names":True,"list_as_of":"2026-09-30",
 "claim_route":"administrative","difficulty":"moderate","difficulty_reasons":["Notarized sworn claim","Strict 120-day window from the Notice of Surplus","Original documents required"],
 "agent_access":"open","agent_access_note":"A titleholder's representative must include a notarized power of attorney and a W-9.",
 "deadline_summary":"File within 120 days of the clerk's Notice of Surplus. Late claims by non-owners are forever barred.","requirements":["Notarized Claim to Receive Surplus Proceeds","Government photo ID","Original supporting documents","Representatives: notarized POA + W-9"],
 "fees_note":"No filing fee published.","claim_form_name":"Claim to Receive Surplus Proceeds of a Tax Deed Sale","claim_form_url":pasco_form,
 "sources":[{"label":"Pasco Clerk tax deed reports","url":"https://app.pascoclerk.com/appdot-public-statistical-reports-taxdeeds.asp"},{"label":"Claim form (PDF)","url":pasco_form},{"label":"Fla. Stat. § 197.582","url":ST['FL'][1]}]},
 [{"title":"Find the TDA on the unclaimed surplus report","body":"Open the latest monthly sheet; use the ACTUAL BALANCE column and skip rows with a DATE PAID.","source_url":"https://app.pascoclerk.com/appdot-public-statistical-reports-taxdeeds.asp"},
  {"title":"Check the 120-day window","body":"Claims must be filed within 120 days of the Notice of Surplus.","source_url":ST['FL'][1]},
  {"title":"Complete and notarize the claim","body":"Fill out the Clerk's claim form and sign before a notary.","source_url":pasco_form},
  {"title":"Attach ID and originals","body":"Include photo ID and original supporting documents. Representatives add a notarized POA and W-9.","source_url":pasco_form},
  {"title":"Submit to the Clerk","body":"Mail or deliver to 38053 Live Oak Ave, Dade City, FL 33523, or email taxdeedsurplus@pascoclerk.com.","source_url":pasco_form}],
 ["Non-owner claims after 120 days are forever barred.","Competing claims may be interpleaded to circuit court."])

sar_form="https://www.sarasotaclerk.com/files/assets/clerk/v/2/documents/home-property/form-statement-of-claim-to-surplus-funds-from-tax-deed-sale.pdf"
add({"slug":"sarasota-fl","county_name":"Sarasota","state":"FL","process_type":"tax_deed_surplus","holding_office":"Sarasota County Clerk of the Circuit Court","office_address":"P.O. Box 3079, Sarasota, FL 34230-3079","office_phone":"(941) 861-7400","office_url":"https://sarasota.realtdm.com/public/cases/list",
 "list_url":"https://sarasota.realtdm.com/public/cases/list","list_format":"online_search","list_has_owner_names":True,
 "claim_route":"administrative","difficulty":"moderate","difficulty_reasons":["Notarized sworn claim","120-day window","Determinations take 4–7 months"],
 "agent_access":"not_stated","agent_access_note":"Clerk has not published third-party rules.",
 "deadline_summary":"File within 120 days of the notice. Funds are held one year, then sent to the State.","requirements":["Notarized Statement of Claim to Surplus Funds","Proof of interest at time of sale"],
 "fees_note":"No filing fee published.","claim_form_name":"Statement of Claim to Surplus Funds from Tax Deed Sale","claim_form_url":sar_form,
 "sources":[{"label":"Sarasota RealTDM case search","url":"https://sarasota.realtdm.com/public/cases/list"},{"label":"Claim form (PDF)","url":sar_form}]},
 [{"title":"Look up the tax deed case","body":"Search RealTDM for the case and confirm a surplus balance.","source_url":"https://sarasota.realtdm.com/public/cases/list"},
  {"title":"Complete and notarize the Statement of Claim","body":"Use the Clerk's form and sign before a notary.","source_url":sar_form},
  {"title":"Submit within 120 days","body":"Send by mail, email, fax or hand delivery to the Clerk (P.O. Box 3079, Sarasota, FL 34230-3079).","source_url":sar_form},
  {"title":"Expect a 4–7 month determination","body":"After one year unclaimed funds go to the State.","source_url":sar_form}],
 ["Late non-owner claims are barred under § 197.582."])

# ── TENNESSEE ──
dav="https://chanceryclerkandmaster.nashville.gov/wp-content/uploads/excess-sale-proceeds-information-sheet-revised-12.30.25.pdf"
add({"slug":"davidson-tn","county_name":"Davidson","state":"TN","process_type":"tax_sale_excess","holding_office":"Nashville Chancery Court Clerk & Master","office_url":dav,
 "list_format":"none_found","list_has_owner_names":False,
 "claim_route":"court_motion","difficulty":"hard","difficulty_reasons":["Signed motion in Chancery Court","Service ≥30 days before hearing","Ownership/heirship document must be recorded >30 days before hearing"],
 "agent_access":"not_stated","agent_access_note":"Office cannot give legal advice; no third-party rules published.",
 "deadline_summary":"No fixed statutory deadline, but funds are presumed abandoned one year after the redemption period and may move to unclaimed property.","requirements":["Signed motion for excess proceeds","$75 filing fee","Service on interested parties ≥30 days before the hearing","Recorded deed or affidavit of heirship (recorded >30 days before hearing)"],
 "fees_note":"$75 filing fee.","sources":[{"label":"Excess sale proceeds information sheet (PDF)","url":dav},{"label":"T.C.A. § 67-5-2702","url":ST['TN'][1]}]},
 [{"title":"Confirm funds with the Clerk & Master","body":"Use the information sheet to confirm the case and excess amount.","source_url":dav},
  {"title":"Record your ownership/heirship document","body":"Record your deed or affidavit of heirship more than 30 days before the hearing.","source_url":ST['TN'][1]},
  {"title":"Prepare and sign the motion","body":"Draft a signed motion for excess proceeds; pay the $75 fee.","source_url":dav},
  {"title":"Serve and set the hearing","body":"Serve interested parties at least 30 days before the hearing date.","source_url":dav},
  {"title":"Attend the hearing and obtain the order","body":"The Chancellor rules on the motion; the Clerk & Master pays per the order.","source_url":ST['TN'][1]}],
 ["Recording the heirship affidavit too late forces a continuance.","The office cannot advise you on the motion."])

bl="https://www.blounttn.gov/2175/Excess-Proceeds"; blf="https://www.blounttn.gov/DocumentCenter/View/29470/Verified-Motion-to-Claim-Excess-Proceeds"
add({"slug":"blount-tn","county_name":"Blount","state":"TN","process_type":"tax_sale_excess","holding_office":"Blount County Clerk & Master (Stephen S. Ogle)","office_phone":"(865) 273-5500","office_url":bl,
 "list_url":bl,"list_format":"request_only","list_has_owner_names":False,
 "claim_route":"court_motion","difficulty":"hard","difficulty_reasons":["Verified motion and hearing before the Chancellor","List only by public records request"],
 "agent_access":"not_stated","agent_access_note":"No third-party rules published.",
 "deadline_summary":"No fixed statutory deadline; funds presumed abandoned one year after the redemption period. Funds are released 30 days after the order.","requirements":["Verified Motion to Claim Excess Proceeds","$75 fee (cash, money order or certified check)","Recorded ownership/heirship document >30 days before hearing","Service ≥30 days before hearing"],
 "fees_note":"$75 — cash, money order or certified check.","claim_form_name":"Verified Motion to Claim Excess Proceeds","claim_form_url":blf,
 "sources":[{"label":"Blount County – Excess Proceeds","url":bl},{"label":"Verified motion (PDF)","url":blf}]},
 [{"title":"Request the excess proceeds list","body":"Submit a public records request to the Clerk & Master, (865) 273-5500.","source_url":bl},
  {"title":"Complete the verified motion","body":"Use the county's Verified Motion to Claim Excess Proceeds and sign under oath.","source_url":blf},
  {"title":"Pay the $75 fee and file","body":"Fee accepted as cash, money order or certified check.","source_url":bl},
  {"title":"Serve and attend the hearing","body":"Serve interested parties ≥30 days before the hearing before the Chancellor.","source_url":ST['TN'][1]},
  {"title":"Collect 30 days after the order","body":"Funds are released 30 days after the order is entered.","source_url":bl}],
 ["Personal checks are not accepted for the fee."])

json.dump({"guides":G,"walkthroughs":W}, open('/app/base44/seed/county_guides.json','w'), indent=1, ensure_ascii=False)
print(len(G), "guides", sum(len(w['steps']) for w in W), "steps")
