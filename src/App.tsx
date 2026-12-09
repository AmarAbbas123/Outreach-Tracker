import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/layout/Layout'
import PublicLayout from './layouts/PublicLayout'
import Home from './pages/public/Home'
import Features from './pages/public/Features'
import Solutions from './pages/public/Solutions'
import Pricing from './pages/public/Pricing'
import Resources from './pages/public/Resources'
import Changelog from './pages/public/Changelog'
import Security from './pages/public/Security'
import About from './pages/public/About'
import Contact from './pages/public/Contact'
import Dashboard from './pages/Dashboard'
import Clients from './pages/Clients'
import ClientDetail from './pages/ClientDetail'
import Campaigns from './pages/Campaigns'
import CampaignDetail from './pages/CampaignDetail'
import Prospects from './pages/Prospects'
import ProspectDetail from './pages/ProspectDetail'
import Pipeline from './pages/Pipeline'
import Templates from './pages/Templates'
import TemplateEditor from './pages/TemplateEditor'
import Tasks from './pages/Tasks'
import Links from './pages/Links'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import { AuthProvider } from './context/AuthContext'
import { ClientProvider } from './context/ClientContext'
import ProtectedRoute from './components/auth/ProtectedRoute'

export default function App() {
  return (
    <AuthProvider>
      <ClientProvider>
        <BrowserRouter>
          <Routes>
            {/* Public marketing pages */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/features" element={<Features />} />
              <Route path="/solutions" element={<Solutions />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/changelog" element={<Changelog />} />
              <Route path="/security" element={<Security />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
            </Route>

            {/* Auth pages */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Protected App routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/app" element={<Layout />}>
                <Route index element={<Navigate to="/app/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="clients" element={<Clients />} />
                <Route path="clients/:id" element={<ClientDetail />} />
                <Route path="campaigns" element={<Campaigns />} />
                <Route path="campaigns/:id" element={<CampaignDetail />} />
                <Route path="prospects" element={<Prospects />} />
                <Route path="prospects/:id" element={<ProspectDetail />} />
                <Route path="pipeline" element={<Pipeline />} />
                <Route path="templates" element={<Templates />} />
                <Route path="templates/new" element={<TemplateEditor />} />
                <Route path="templates/:id/edit" element={<TemplateEditor />} />
                <Route path="tasks" element={<Tasks />} />
                <Route path="links" element={<Links />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </ClientProvider>
    </AuthProvider>
  )
}
