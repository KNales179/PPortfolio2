import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import Navbar from "./components/Navbar";
import AnimatedBackground from "./components/AnimatedBackground";
import ScrollProgress from "./components/ScrollProgress";

import AnalyticsProvider from "./analytics/AnalyticsProvider";

import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Projects from "./pages/ProjectsPage";
import Certificates from "./pages/CertificatesPage";
import About from "./pages/AboutPage";
import Contact from "./pages/ContactPage";
import NotFound from "./pages/NotFoundPage";

// The Play experience carries preset-specific weight — keep it
// out of the main bundle.
const Play = lazy(() => import("./pages/Play"));

import Dashboard from "./pages/admin/dashboard/Dashboard";
import Profile from "./pages/admin/Profile";
import AuditLogs from "./pages/admin/AuditLogs";
import ManageAdmins from "./pages/admin/ManageAdmins";
import RegisterAdmin from "./pages/admin/RegisterAdmin";

import Security from "./pages/admin/settings/Security";
import Settings from "./pages/admin/settings/Settings";
import TrustedDevices from "./pages/admin/settings/TrustedDevices";
import AccountSection from "./pages/admin/settings/AccountSection";
import TwoFactor from "./pages/admin/settings/TwoFactor";

import WorkList from "./pages/admin/worklist/WorkList";
import WorkDetail from "./pages/admin/worklist/WorkDetail";
import Messages from "./pages/admin/dashboard/Messages";

import Login from "./pages/auth/Login";

import { PresetProvider, usePreset } from "./play/PresetContext";
import AppliedBadge from "./play/AppliedBadge";
import PresetOr from "./play/PresetOr";

import { ThemeProvider } from "./context/ThemeContext";

import PublicShell from "./brand/PublicShell";
import { STYLES_ENABLED } from "./features";


// ============================================================
// SITE FRAME
// ============================================================
//
// The public pages, the 404 and the Play gallery wear the
// I-Bell frame. A Play preview (/play?style=…) and the public
// pages while a Play style is applied show the style alone: it
// brings its own nav, with the applied badge as the way back.
// The admin and login keep the original frame.
// ============================================================

const keepsOldFrame = (pathname) => {
    const path = pathname.toLowerCase();
    return (
        path === "/login" ||
        path === "/admin" ||
        path.startsWith("/admin/")
    );
};

const STYLED_PATHS = new Set(["/", "/projects", "/certificates", "/about", "/contact"]);

// Play was renamed Styles: old /play links (and copied share links) still land
function PlayRedirect() {
    const { search } = useLocation();
    return <Navigate to={`/styles${search}`} replace />;
}

function SiteFrame({ children }) {
    const { pathname, search } = useLocation();
    const { livePreset } = usePreset();
    const path = pathname.toLowerCase().replace(/\/+$/, "") || "/";

    if (path === "/styles" && new URLSearchParams(search).has("style")) {
        return <main>{children}</main>;
    }

    if (livePreset && STYLED_PATHS.has(path)) {
        return (
            <>
                {children}
                <AppliedBadge />
            </>
        );
    }

    if (!keepsOldFrame(pathname)) {
        return <PublicShell>{children}</PublicShell>;
    }

    return (
        <>
            <AnimatedBackground />
            <ScrollProgress />

            <div className="relative z-10">
                <Navbar />
                <main>{children}</main>
            </div>
        </>
    );
}

function App() {
    return (
        <ThemeProvider>
        <PresetProvider>
        <div className="relative min-h-screen overflow-x-clip">

            <AnalyticsProvider />


            <SiteFrame>
                    <Routes>

                        {/* =========================================
                            PUBLIC PORTFOLIO
                        ========================================= */}

                        <Route
                            path="/"
                            element={
                                <PresetOr
                                    page="home"
                                    fallback={<Home />}
                                />
                            }
                        />

                        <Route
                            path="/projects"
                            element={
                                <PresetOr
                                    page="projects"
                                    fallback={<Projects />}
                                />
                            }
                        />

                        <Route
                            path="/certificates"
                            element={
                                <PresetOr
                                    page="certificates"
                                    fallback={
                                        <Certificates />
                                    }
                                />
                            }
                        />

                        <Route
                            path="/about"
                            element={
                                <PresetOr
                                    page="about"
                                    fallback={<About />}
                                />
                            }
                        />

                        <Route
                            path="/contact"
                            element={
                                <PresetOr
                                    page="contact"
                                    fallback={<Contact />}
                                />
                            }
                        />

                        {/* the Styles page, while it is switched on (src/features.js) */}
                        <Route path="/play" element={STYLES_ENABLED ? <PlayRedirect /> : <Navigate to="/" replace />} />

                        <Route
                            path="/styles"
                            element={
                                STYLES_ENABLED ? (
                                    <Suspense fallback={null}>
                                        <Play />
                                    </Suspense>
                                ) : (
                                    <Navigate to="/" replace />
                                )
                            }
                        />

                        {/* =========================================
                            ADMIN AUTH
                        ========================================= */}

                        <Route
                            path="/login"
                            element={<Login />}
                        />

                        {/* =========================================
                            PROTECTED ADMIN
                        ========================================= */}

                        <Route
                            path="/admin/dashboard"
                            element={
                                <ProtectedRoute>
                                    <Dashboard />
                                </ProtectedRoute>
                            }
                        />

                        {/* =========================================
                            RETIRED CONTENT EDITOR
                            Content now lives in src/content/data/.
                            Old bookmarks land on the dashboard.
                        ========================================= */}

                        <Route
                            path="/admin/edit"
                            element={
                                <Navigate
                                    to="/admin/dashboard"
                                    replace
                                />
                            }
                        />

                        <Route
                            path="/admin/dashboard/messages"
                            element={
                                <ProtectedRoute>
                                    <Messages />
                                </ProtectedRoute>
                            }
                        />

                        {/* =========================================
                            WORK SYSTEM
                        ========================================= */}

                        <Route
                            path="/admin/worklist"
                            element={
                                <ProtectedRoute>
                                    <WorkList />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/admin/worklist/:workId"
                            element={
                                <ProtectedRoute>
                                    <WorkDetail />
                                </ProtectedRoute>
                            }
                        />

                        {/* =========================================
                            PROFILE
                        ========================================= */}

                        <Route
                            path="/admin/profile"
                            element={
                                <ProtectedRoute>
                                    <Profile />
                                </ProtectedRoute>
                            }
                        />

                        {/* =========================================
                            SETTINGS
                        ========================================= */}

                        <Route
                            path="/admin/settings"
                            element={
                                <ProtectedRoute>
                                    <Settings />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/admin/settings/security"
                            element={
                                <ProtectedRoute>
                                    <Security />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/admin/settings/trusted-devices"
                            element={
                                <ProtectedRoute>
                                    <TrustedDevices />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/admin/settings/account"
                            element={
                                <ProtectedRoute>
                                    <AccountSection />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/admin/settings/two-factor"
                            element={
                                <ProtectedRoute>
                                    <TwoFactor />
                                </ProtectedRoute>
                            }
                        />

                        {/* =========================================
                            AUDIT LOG
                        ========================================= */}

                        <Route
                            path="/admin/audit-logs"
                            element={
                                <ProtectedRoute>
                                    <AuditLogs />
                                </ProtectedRoute>
                            }
                        />

                        {/* =========================================
                            ADMIN MANAGEMENT
                        ========================================= */}

                        <Route
                            path="/admin/register"
                            element={
                                <ProtectedRoute>
                                    <RegisterAdmin />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="/admin/manage-admins"
                            element={
                                <ProtectedRoute>
                                    <ManageAdmins />
                                </ProtectedRoute>
                            }
                        />

                        {/* =========================================
                            ANYTHING ELSE: the new-look 404
                        ========================================= */}

                        <Route path="*" element={<NotFound />} />

                    </Routes>
            </SiteFrame>

        </div>
        </PresetProvider>
        </ThemeProvider>
    );
}

export default App;