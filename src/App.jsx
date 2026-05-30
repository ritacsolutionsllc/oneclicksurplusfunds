import { Toaster } from "@/components/ui/toaster"
import { Toaster as SonnerToaster } from "sonner"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import { ThemeProvider } from 'next-themes';
import AppLayout from '@/components/layout/AppLayout';
import AuthGuard from '@/components/AuthGuard';
import PlanGate from '@/components/PlanGate';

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

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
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
      <Route path="/upgrade" element={<Upgrade />} />

      {/* ── PROTECTED ROUTES (require auth, wrapped in AppLayout) ── */}
      <Route element={<AppLayout />}>
        {/* Dashboard */}
        <Route path="/dashboard" element={<AuthGuard><Dashboard /></AuthGuard>} />

        {/* Leads & Search */}
        <Route path="/leads" element={<AuthGuard><LeadFinder /></AuthGuard>} />
        <Route path="/leads/this-week" element={<AuthGuard><FreshLeads /></AuthGuard>} />
        <Route path="/search" element={<AuthGuard><Search /></AuthGuard>} />
        <Route path="/search/results" element={<AuthGuard><SearchResults /></AuthGuard>} />

        {/* Workspace / Claims */}
        <Route path="/workspace" element={<AuthGuard><Workspace /></AuthGuard>} />
        <Route path="/workspace/:id" element={<AuthGuard><ClaimDetail /></AuthGuard>} />

        {/* Reports, Calendar, Help */}
        <Route path="/reports" element={<AuthGuard><Reports /></AuthGuard>} />
        <Route path="/calendar" element={<AuthGuard><CalendarPage /></AuthGuard>} />
        <Route path="/help" element={<AuthGuard><HelpTemplates /></AuthGuard>} />
        <Route path="/outreach" element={<AuthGuard><Outreach /></AuthGuard>} />
        <Route path="/templates" element={<AuthGuard><Templates /></AuthGuard>} />
        <Route path="/library" element={<AuthGuard><Library /></AuthGuard>} />

        {/* Learn (Pro+) */}
        <Route path="/learn" element={<AuthGuard><PlanGate requiredTier="pro" feature="Learn"><Learn /></PlanGate></AuthGuard>} />
        <Route path="/learn/:slug" element={<AuthGuard><PlanGate requiredTier="pro" feature="Learn"><LessonDetail /></PlanGate></AuthGuard>} />
        <Route path="/learn/certification" element={<AuthGuard><PlanGate requiredTier="pro" feature="Certification"><Certification /></PlanGate></AuthGuard>} />

        {/* Playbooks (Pro+) */}
        <Route path="/playbooks" element={<AuthGuard><PlanGate requiredTier="pro" feature="Playbooks"><Playbooks /></PlanGate></AuthGuard>} />
        <Route path="/playbooks/:slug" element={<AuthGuard><PlanGate requiredTier="pro" feature="Playbooks"><PlaybookDetail /></PlanGate></AuthGuard>} />

        {/* OSINT & Research (Pro+) */}
        <Route path="/osint" element={<AuthGuard><PlanGate requiredTier="pro" feature="OSINT Lab"><OsintLab /></PlanGate></AuthGuard>} />
        <Route path="/research" element={<AuthGuard><PlanGate requiredTier="pro" feature="Research Lab"><ResearchLab /></PlanGate></AuthGuard>} />

        {/* Enrichment (Pro+) */}
        <Route path="/enrichment" element={<AuthGuard><PlanGate requiredTier="pro" feature="Lead Enrichment"><Enrichment /></PlanGate></AuthGuard>} />
        <Route path="/enrichment/queue" element={<AuthGuard><PlanGate requiredTier="pro" feature="Enrichment Queue"><EnrichmentQueue /></PlanGate></AuthGuard>} />
        <Route path="/enrichment/history" element={<AuthGuard><PlanGate requiredTier="pro" feature="Enrichment History"><EnrichmentHistory /></PlanGate></AuthGuard>} />
        <Route path="/enrichment/:id" element={<AuthGuard><PlanGate requiredTier="pro" feature="Enrichment Detail"><EnrichmentDetail /></PlanGate></AuthGuard>} />

        {/* Pro Hub (Pro+) */}
        <Route path="/pro" element={<AuthGuard><PlanGate requiredTier="pro" feature="Pro Hub"><ProHub /></PlanGate></AuthGuard>} />
        <Route path="/pro/tips" element={<AuthGuard><PlanGate requiredTier="pro" feature="Pro Tips"><ProTips /></PlanGate></AuthGuard>} />
        <Route path="/pro/tips/:slug" element={<AuthGuard><PlanGate requiredTier="pro" feature="Pro Tips"><ProTipDetail /></PlanGate></AuthGuard>} />

        {/* Marketplace (Pro+) */}
        <Route path="/marketplace" element={<AuthGuard><PlanGate requiredTier="pro" feature="Partner Marketplace"><Marketplace /></PlanGate></AuthGuard>} />

        {/* Admin (admin role only) */}
        <Route path="/admin" element={<AuthGuard adminOnly={true}><Admin /></AuthGuard>} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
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