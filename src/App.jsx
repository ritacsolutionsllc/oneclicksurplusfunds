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
import Sign from '@/pages/Sign';
import About from '@/pages/About';
import Contact from '@/pages/Contact';
import Trust from '@/pages/Trust';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, user } = useAuth();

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
      <Route path="/sign/:token" element={<Sign />} />
      {user ? (
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
        <Route path="/signup" element={<Upgrade />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/:slug" element={<LessonDetail />} />
        <Route path="/playbooks" element={<Playbooks />} />
        <Route path="/playbooks/:slug" element={<PlaybookDetail />} />
        <Route path="/leads" element={<LeadFinder />} />
        <Route path="/search" element={<Search />} />
        <Route path="/search/results" element={<SearchResults />} />
        <Route path="/states" element={<StateDirectory />} />
        <Route path="/help" element={<HelpTemplates />} />
        <Route path="/osint" element={<OsintLab />} />
        <Route path="/research" element={<ResearchLab />} />
        <Route path="/enrichment" element={<Enrichment />} />
        <Route path="/enrichment/queue" element={<EnrichmentQueue />} />
        <Route path="/enrichment/history" element={<EnrichmentHistory />} />
        <Route path="/enrichment/:id" element={<EnrichmentDetail />} />
        <Route path="/workspace" element={<Workspace />} />
        <Route path="/workspace/:id" element={<ClaimDetail />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/leads/this-week" element={<FreshLeads />} />
        <Route path="/learn/certification" element={<Certification />} />
        <Route path="/outreach" element={<Outreach />} />
        <Route path="/upgrade" element={<Upgrade />} />
        <Route path="/pro" element={<ProHub />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/library" element={<Library />} />
        <Route path="/pro/tips" element={<ProTips />} />
        <Route path="/pro/tips/:slug" element={<ProTipDetail />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/trust" element={<Trust />} />
          <Route path="/admin" element={<Admin />} />
        </Route>
      ) : (
        <>
          <Route path="/" element={<Landing />} />
          <Route path="/signup" element={<Upgrade />} />
          <Route path="/upgrade" element={<Upgrade />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="/trust" element={<Trust />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/:slug" element={<LessonDetail />} />
        </>
      )}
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