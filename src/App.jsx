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
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

// Pages
import Landing from '@/pages/Landing';
import Dashboard from '@/pages/Dashboard';
import Learn from '@/pages/Learn';
import LessonDetail from '@/pages/LessonDetail';
import Playbooks from '@/pages/Playbooks';
import PlaybookDetail from '@/pages/PlaybookDetail';
import LeadFinder from '@/pages/LeadFinder';
import OsintLab from '@/pages/OsintLab';
import ResearchLab from '@/pages/ResearchLab';
import CountyResearchTracker from '@/pages/CountyResearchTracker';
import Enrichment from '@/pages/Enrichment';
import Search from '@/pages/Search';
import SearchResults from '@/pages/SearchResults';
import StateDirectory from '@/pages/StateDirectory';
import HelpTemplates from '@/pages/HelpTemplates';
import EnrichmentQueue from '@/pages/EnrichmentQueue';
import EnrichmentHistory from '@/pages/EnrichmentHistory';
import EnrichmentDetail from '@/pages/EnrichmentDetail';
import Workspace from '@/pages/Workspace';
import ClaimDetail from '@/pages/ClaimDetail';
import Reports from '@/pages/Reports';
import CalendarPage from '@/pages/Calendar';
import Marketplace from '@/pages/Marketplace';
import FreshLeads from '@/pages/FreshLeads';
import Certification from '@/pages/Certification';
import Outreach from '@/pages/Outreach';
import Upgrade from '@/pages/Upgrade';
import Billing from '@/pages/Billing';
import Onboarding from '@/pages/Onboarding';
import Pricing from '@/pages/Pricing';
import Admin from '@/pages/Admin';
import ProHub from '@/pages/ProHub';
import Templates from '@/pages/Templates';
import Library from '@/pages/Library';
import ProTips from '@/pages/ProTips';
import ProTipDetail from '@/pages/ProTipDetail';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import Trust from '@/pages/Trust';
import HowItWorks from '@/pages/HowItWorks';
import Sign from '@/pages/Sign';
import PacketGenerator from '@/pages/PacketGenerator';
import Crm from '@/pages/Crm';
import Communications from '@/pages/Communications';
import SubmissionOps from '@/pages/SubmissionOps';
import CountyRuleEditor from '@/pages/CountyRuleEditor';
import FormLibraryAdmin from '@/pages/FormLibraryAdmin';
import CountyMonitorAdmin from '@/pages/CountyMonitorAdmin';
import ClaimantPortal from '@/pages/ClaimantPortal';
import ClaimantLookup from '@/pages/ClaimantLookup';
import Connect from '@/pages/Connect';
import DocGenerator from '@/pages/DocGenerator';
import SurplusCalculator from '@/pages/SurplusCalculator';
import PayoffCalculator from '@/pages/PayoffCalculator';
import Glossary from '@/pages/Glossary';
import AgencyWorkspace from '@/pages/AgencyWorkspace';
import KnowledgeBase from '@/pages/KnowledgeBase';
import CountyGuides from '@/pages/CountyGuides';
import CountyGuideDetail from '@/pages/CountyGuideDetail';
import CountySurplusPage from '@/pages/CountySurplusPage';
import TopSurplusLeadsToday from '@/pages/TopSurplusLeadsToday';
import StateSurplusPage from '@/pages/StateSurplusPage';
import BestSurplusCounties from '@/pages/BestSurplusCounties';
import OutreachScripts from '@/pages/OutreachScripts';
import CloserDashboard from '@/pages/CloserDashboard';
import LeadsDashboard from '@/pages/LeadsDashboard';
import PropertyLookup from '@/pages/PropertyLookup';
import SurplusBook from '@/pages/SurplusBook';
import BookThankYou from '@/pages/BookThankYou';
import Privacy from '@/pages/Privacy';
import Terms from '@/pages/Terms';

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
    <Routes>
      {/* ── PUBLIC ROUTES (no auth required) ── */}
      <Route path="/" element={<Landing />} />
      <Route path="/how-it-works" element={<HowItWorks />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/states" element={<StateDirectory />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/trust" element={<Trust />} />
      <Route path="/signup" element={<Upgrade />} />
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

          {/* Admin (admin role only) */}
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/rule-engine" element={<CountyRuleEditor />} />
          <Route path="/admin/form-library" element={<FormLibraryAdmin />} />
          <Route path="/admin/county-monitor" element={<CountyMonitorAdmin />} />
          {/* /admin/governance redirects to admin tab */}
          <Route path="/admin/governance" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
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