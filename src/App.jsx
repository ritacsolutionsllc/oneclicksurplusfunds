import { lazy, Suspense } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import OAuthConsent from '@/pages/OAuthConsent';
import { ThemeProvider } from 'next-themes';
import AppLayout from '@/components/layout/AppLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import RouteSeo from '@/components/seo/RouteSeo';
import PlanGate from '@/components/PlanGate';
import { Navigate } from 'react-router-dom';

// Auth pages
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import SignupRedirect from '@/components/auth/SignupRedirect';
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));

// Pages
import Landing from '@/pages/Landing';
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Learn = lazy(() => import('@/pages/Learn'));
const LessonDetail = lazy(() => import('@/pages/LessonDetail'));
const Playbooks = lazy(() => import('@/pages/Playbooks'));
const PlaybookDetail = lazy(() => import('@/pages/PlaybookDetail'));
const LeadFinder = lazy(() => import('@/pages/LeadFinder'));
const OsintLab = lazy(() => import('@/pages/OsintLab'));
const ResearchLab = lazy(() => import('@/pages/ResearchLab'));
const CountyResearchTracker = lazy(() => import('@/pages/CountyResearchTracker'));
const Enrichment = lazy(() => import('@/pages/Enrichment'));
const Search = lazy(() => import('@/pages/Search'));
const SearchResults = lazy(() => import('@/pages/SearchResults'));
const StateDirectory = lazy(() => import('@/pages/StateDirectory'));
const HelpTemplates = lazy(() => import('@/pages/HelpTemplates'));
const EnrichmentQueue = lazy(() => import('@/pages/EnrichmentQueue'));
const EnrichmentHistory = lazy(() => import('@/pages/EnrichmentHistory'));
const EnrichmentDetail = lazy(() => import('@/pages/EnrichmentDetail'));
const Workspace = lazy(() => import('@/pages/Workspace'));
const ClaimDetail = lazy(() => import('@/pages/ClaimDetail'));
const Reports = lazy(() => import('@/pages/Reports'));
const CalendarPage = lazy(() => import('@/pages/Calendar'));
const Marketplace = lazy(() => import('@/pages/Marketplace'));
const FreshLeads = lazy(() => import('@/pages/FreshLeads'));
const Certification = lazy(() => import('@/pages/Certification'));
const Outreach = lazy(() => import('@/pages/Outreach'));
const Upgrade = lazy(() => import('@/pages/Upgrade'));
const Billing = lazy(() => import('@/pages/Billing'));
const Onboarding = lazy(() => import('@/pages/Onboarding'));
const Pricing = lazy(() => import('@/pages/Pricing'));
const Features = lazy(() => import('@/pages/Features'));
const Admin = lazy(() => import('@/pages/Admin'));
const ProHub = lazy(() => import('@/pages/ProHub'));
const Templates = lazy(() => import('@/pages/Templates'));
const Library = lazy(() => import('@/pages/Library'));
const ProTips = lazy(() => import('@/pages/ProTips'));
const ProTipDetail = lazy(() => import('@/pages/ProTipDetail'));
const About = lazy(() => import('@/pages/About'));
const Contact = lazy(() => import('@/pages/Contact'));
const Trust = lazy(() => import('@/pages/Trust'));
const HowItWorks = lazy(() => import('@/pages/HowItWorks'));
const Sign = lazy(() => import('@/pages/Sign'));
const PacketGenerator = lazy(() => import('@/pages/PacketGenerator'));
const Crm = lazy(() => import('@/pages/Crm'));
const Communications = lazy(() => import('@/pages/Communications'));
const SubmissionOps = lazy(() => import('@/pages/SubmissionOps'));
const CountyRuleEditor = lazy(() => import('@/pages/CountyRuleEditor'));
const FormLibraryAdmin = lazy(() => import('@/pages/FormLibraryAdmin'));
const CountyMonitorAdmin = lazy(() => import('@/pages/CountyMonitorAdmin'));
const CountyScrapeQueue = lazy(() => import('@/pages/CountyScrapeQueue'));
const ClaimantPortal = lazy(() => import('@/pages/ClaimantPortal'));
const ClaimantLookup = lazy(() => import('@/pages/ClaimantLookup'));
const Connect = lazy(() => import('@/pages/Connect'));
const DocGenerator = lazy(() => import('@/pages/DocGenerator'));
const SurplusCalculator = lazy(() => import('@/pages/SurplusCalculator'));
const PayoffCalculator = lazy(() => import('@/pages/PayoffCalculator'));
const Glossary = lazy(() => import('@/pages/Glossary'));
const Team = lazy(() => import('@/pages/Team'));
const Support = lazy(() => import('@/pages/Support'));
const AddOns = lazy(() => import('@/pages/AddOns'));
const AgencyWorkspace = lazy(() => import('@/pages/AgencyWorkspace'));
const KnowledgeBase = lazy(() => import('@/pages/KnowledgeBase'));
const CountyGuides = lazy(() => import('@/pages/CountyGuides'));
const CountyGuideDetail = lazy(() => import('@/pages/CountyGuideDetail'));
const CountySurplusPage = lazy(() => import('@/pages/CountySurplusPage'));
const TopSurplusLeadsToday = lazy(() => import('@/pages/TopSurplusLeadsToday'));
const StateSurplusPage = lazy(() => import('@/pages/StateSurplusPage'));
const BestSurplusCounties = lazy(() => import('@/pages/BestSurplusCounties'));
const OutreachScripts = lazy(() => import('@/pages/OutreachScripts'));
const CloserDashboard = lazy(() => import('@/pages/CloserDashboard'));
const LeadsDashboard = lazy(() => import('@/pages/LeadsDashboard'));
const PropertyLookup = lazy(() => import('@/pages/PropertyLookup'));
const SurplusBook = lazy(() => import('@/pages/SurplusBook'));
const BookThankYou = lazy(() => import('@/pages/BookThankYou'));
const Privacy = lazy(() => import('@/pages/Privacy'));
const Terms = lazy(() => import('@/pages/Terms'));

const AuthenticatedApp = () => {
  const { isLoadingPublicSettings } = useAuth();

  if (isLoadingPublicSettings) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin"></div></div>}>
    <Routes>
      {/* ── PUBLIC ROUTES (no auth required) ── */}
      <Route path="/" element={<Landing />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/features" element={<Features />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/states" element={<StateDirectory />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/trust" element={<Trust />} />
      <Route path="/signup" element={<SignupRedirect />} />
      {/* Public tools & SEO pages */}
      <Route path="/tools/calculator" element={<SurplusCalculator />} />
      <Route path="/tools/payoff" element={<PayoffCalculator />} />
      <Route path="/glossary" element={<Glossary />} />
      <Route path="/knowledge-base" element={<KnowledgeBase />} />
      {/* County knowledge base: public facts; walkthroughs gated server-side (getCountyWalkthrough) */}
      <Route path="/county-guides" element={<CountyGuides />} />
      <Route path="/county-guides/:slug" element={<CountyGuideDetail />} />
      {/* Public county SEO pages */}
      <Route path="/county/:slug" element={<CountySurplusPage />} />
      {/* /surplus-funds/:slug — state slugs (e.g. "california") → StateSurplusPage, county slugs → CountySurplusPage */}
      <Route path="/surplus-funds/:slug" element={<StateSurplusPage />} />
      {/* Top leads today traffic magnet */}
      <Route path="/top-surplus-leads-today" element={<TopSurplusLeadsToday />} />
      {/* Best counties authority page */}
      <Route path="/best-surplus-counties" element={<BestSurplusCounties />} />
      <Route path="/outreach-scripts" element={<OutreachScripts />} />
      {/* Public agreement-signing link (tokenized, sent to claimants by email) */}
      <Route path="/sign/:token" element={<Sign />} />
      {/* Claimant read-only status portal (tokenized link, no auth required) */}
      <Route path="/portal" element={<ClaimantPortal />} />
      {/* Public claimant acquisition page — parcel ID surplus lookup */}
      <Route path="/find-funds" element={<ClaimantLookup />} />
      {/* Book sales funnel */}
      <Route path="/book" element={<SurplusBook />} />
      <Route path="/book/thank-you" element={<BookThankYou />} />
      {/* Legal pages */}
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      {/* Agent connection instructions (MCP) */}
      <Route path="/connect" element={<Connect />} />

      {/* MCP OAuth consent — outside ProtectedRoute; handles signed-out case itself */}
      <Route path="/oauth/consent" element={<OAuthConsent />} />

      {/* ── AUTH ROUTES ── */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* ── PROTECTED ROUTES (require auth → /login, wrapped in AppLayout) ── */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<AppLayout />}>
          {/* Dashboard */}
          <Route path="/dashboard" element={<Dashboard />} />

          {/* Leads & Search (Starter+) */}
          <Route path="/leads" element={<PlanGate requiredTier="starter" feature="Lead Finder"><LeadFinder /></PlanGate>} />
          <Route path="/leads/dashboard" element={<PlanGate requiredTier="starter" feature="Leads Dashboard"><LeadsDashboard /></PlanGate>} />
          <Route path="/leads/this-week" element={<PlanGate requiredTier="starter" feature="Fresh Leads"><FreshLeads /></PlanGate>} />
          <Route path="/search" element={<PlanGate requiredTier="starter" feature="Search"><Search /></PlanGate>} />
          <Route path="/search/results" element={<PlanGate requiredTier="starter" feature="Search"><SearchResults /></PlanGate>} />

          {/* Workspace / Claims */}
          <Route path="/workspace" element={<Workspace />} />
          <Route path="/workspace/:id" element={<ClaimDetail />} />
          {/* Document generator — Pro only */}
          <Route path="/workspace/:id/docs" element={<PlanGate requiredTier="pro" feature="Document Generator"><DocGenerator /></PlanGate>} />

          {/* Reports, Calendar, Help */}
          <Route path="/reports" element={<Reports />} />
          <Route path="/closer" element={<CloserDashboard />} />
          {/* Calendar (Pro+) */}
          <Route path="/calendar" element={<PlanGate requiredTier="pro" feature="Calendar"><CalendarPage /></PlanGate>} />
          <Route path="/help" element={<HelpTemplates />} />
          <Route path="/templates" element={<Templates />} />
          <Route path="/library" element={<PlanGate requiredTier="starter" feature="Document Library"><Library /></PlanGate>} />
          {/* Outreach (Pro+) */}
          <Route path="/outreach" element={<PlanGate requiredTier="pro" feature="Outreach Tools"><Outreach /></PlanGate>} />
          {/* Billing & Onboarding */}
          <Route path="/upgrade" element={<Upgrade />} />
          <Route path="/billing" element={<Billing />} />
          {/* Old or guessed addresses that people still open */}
          <Route path="/settings" element={<Navigate to="/billing" replace />} />
          <Route path="/opportunities" element={<Navigate to="/workspace" replace />} />
          <Route path="/outreach/claimant-portal" element={<Navigate to="/portal" replace />} />
          <Route path="/learning" element={<Navigate to="/learn" replace />} />
          <Route path="/learning/playbooks" element={<Navigate to="/playbooks" replace />} />
          <Route path="/onboarding" element={<Onboarding />} />

          {/* Learn (Pro+); Certification is Pro+ */}
          <Route path="/learn/certification" element={<PlanGate requiredTier="pro" feature="Certification"><Certification /></PlanGate>} />
          <Route path="/learn" element={<PlanGate requiredTier="pro" feature="Learn"><Learn /></PlanGate>} />
          <Route path="/learn/:slug" element={<PlanGate requiredTier="pro" feature="Learn"><LessonDetail /></PlanGate>} />

          {/* Packet Generator (Pro+) */}
          <Route path="/packet-generator" element={<PlanGate requiredTier="pro" feature="County Packet Generator"><PacketGenerator /></PlanGate>} />

          {/* Claims CRM (Pro+) */}
          <Route path="/crm" element={<PlanGate requiredTier="pro" feature="Claims CRM"><Crm /></PlanGate>} />
          {/* Communications Center (Pro+) */}
          <Route path="/communications" element={<PlanGate requiredTier="pro" feature="Communications Center"><Communications /></PlanGate>} />
          {/* Submission Ops (Pro+) */}
          <Route path="/submission-ops" element={<PlanGate requiredTier="pro" feature="Submission Ops"><SubmissionOps /></PlanGate>} />

          {/* Playbooks (Pro+) */}
          <Route path="/playbooks" element={<PlanGate requiredTier="pro" feature="Playbooks"><Playbooks /></PlanGate>} />
          <Route path="/playbooks/:slug" element={<PlanGate requiredTier="pro" feature="Playbooks"><PlaybookDetail /></PlanGate>} />

          {/* OSINT / Research Lab (Pro+) — /osint redirects to /research */}
          <Route path="/osint" element={<Navigate to="/research" replace />} />
          <Route path="/research" element={<PlanGate requiredTier="pro" feature="OSINT Lab"><ResearchLab /></PlanGate>} />
          <Route path="/research-tracker" element={<PlanGate requiredTier="starter" feature="County Research Tracker"><CountyResearchTracker /></PlanGate>} />
          {/* Property & Owner Lookup (Pro+) — dedicated public-records OSINT tool */}
          <Route path="/property-search" element={<PlanGate requiredTier="pro" feature="Property & Owner Lookup"><PropertyLookup /></PlanGate>} />

          {/* Enrichment (Pro+) */}
          <Route path="/enrichment" element={<PlanGate requiredTier="pro" feature="Lead Enrichment"><Enrichment /></PlanGate>} />
          <Route path="/enrichment/queue" element={<PlanGate requiredTier="pro" feature="Enrichment Queue"><EnrichmentQueue /></PlanGate>} />
          <Route path="/enrichment/history" element={<PlanGate requiredTier="pro" feature="Enrichment History"><EnrichmentHistory /></PlanGate>} />
          <Route path="/enrichment/:id" element={<PlanGate requiredTier="pro" feature="Enrichment Detail"><EnrichmentDetail /></PlanGate>} />

          {/* Pro Hub (Pro+) */}
          <Route path="/pro" element={<PlanGate requiredTier="pro" feature="Pro Hub"><ProHub /></PlanGate>} />
          <Route path="/pro/tips" element={<PlanGate requiredTier="pro" feature="Pro Tips"><ProTips /></PlanGate>} />
          <Route path="/pro/tips/:slug" element={<PlanGate requiredTier="pro" feature="Pro Tips"><ProTipDetail /></PlanGate>} />

          {/* Marketplace (Pro+) */}
          <Route path="/marketplace" element={<PlanGate requiredTier="pro" feature="Partner Marketplace"><Marketplace /></PlanGate>} />

          {/* Agency workspace */}
          <Route path="/agency" element={<AgencyWorkspace />} />
          <Route path="/team" element={<Team />} />
          <Route path="/team/accept" element={<Team />} />
          <Route path="/support" element={<Support />} />
          <Route path="/add-ons" element={<AddOns />} />

          {/* Admin (admin role only) */}
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/rule-engine" element={<CountyRuleEditor />} />
          <Route path="/admin/form-library" element={<FormLibraryAdmin />} />
          <Route path="/admin/county-monitor" element={<CountyMonitorAdmin />} />
          <Route path="/admin/scrape-queue" element={<CountyScrapeQueue />} />
          {/* /admin/governance redirects to admin tab */}
          <Route path="/admin/governance" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </Suspense>
  );
};

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <RouteSeo />
            <AuthenticatedApp />
          </Router>
          <Toaster />
          <SonnerToaster position="bottom-right" />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App