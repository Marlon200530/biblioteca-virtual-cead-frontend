import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

const AppShell = lazy(() =>
  import("@/components/layout/AppShell").then((module) => ({
    default: module.AppShell,
  }))
);
const Index = lazy(() => import("@/pages/Index"));
const Login = lazy(() => import("@/pages/Login"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Search = lazy(() => import("@/pages/Search"));
const Favorites = lazy(() => import("@/pages/Favorites"));
const Collections = lazy(() => import("@/pages/Collections"));
const Reader = lazy(() => import("@/pages/Reader"));
const Profile = lazy(() => import("@/pages/Profile"));
const AdminMaterials = lazy(() => import("@/pages/AdminMaterials"));
const AdminUsers = lazy(() => import("@/pages/AdminUsers"));
const AdminCourses = lazy(() => import("@/pages/AdminCourses"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const PublicMaterial = lazy(() => import("@/pages/PublicMaterial"));
const PublicMaterials = lazy(() => import("@/pages/PublicMaterials"));
const PublicReaderRoute = lazy(() => import("@/pages/PublicReaderRoute"));
const Modules = lazy(() => import("@/pages/Modules"));
const ChangePassword = lazy(() => import("@/pages/ChangePassword"));
const TransversalThemes = lazy(() => import("@/pages/TransversalThemes"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center text-muted-foreground">
              A carregar...
            </div>
          }
        >
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/materials" element={<PublicMaterials />} />
            <Route path="/materials/:materialId" element={<PublicMaterial />} />
            <Route path="/materials/:materialId/read" element={<PublicReaderRoute />} />

            {/* Protected routes */}
            <Route path="/app" element={<AppShell />}>
              <Route index element={<Dashboard />} />
              <Route path="search" element={<Search />} />
              <Route path="favorites" element={<Favorites />} />
              <Route path="collections" element={<Collections />} />
              <Route path="reader/:materialId" element={<Reader />} />
              <Route path="profile" element={<Profile />} />
              <Route path="change-password" element={<ChangePassword />} />
              <Route path="admin" element={<AdminMaterials />} />
              <Route path="admin/users" element={<AdminUsers />} />
              <Route path="admin/courses" element={<AdminCourses />} />
              <Route path="modules" element={<Modules />} />
              <Route path="temas-transversais" element={<TransversalThemes />} />
            </Route>

            {/* Redirects */}
            <Route path="/" element={<Index />} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
