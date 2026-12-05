import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthContext';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'WorkNexus — Corporate Hiring, Freelance Marketplace & Partner Ecosystem',
  description:
    'Integrated job board, corporate hiring pipeline, fixed-scope & custom freelance marketplace, contributing partner companies (شركة مساهمة), and supporter hub (داعم للموقع).',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <AuthProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-140px)]">{children}</main>
          <footer className="border-t border-slate-200 bg-white py-10">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
              <div>
                <p className="text-sm font-bold text-slate-900">WorkNexus Platform</p>
                <p className="mt-1 text-xs text-slate-500">
                  Corporate Hiring · Independent Freelance Contracts · شركة مساهمة Partners · داعم للموقع Supporters
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
                <a href="/jobs" className="hover:text-teal-700">Job Board</a>
                <a href="/freelance" className="hover:text-teal-700">Freelance Marketplace</a>
                <a href="/partners" className="hover:text-teal-700">Partners (شركة مساهمة)</a>
                <a href="/sponsors" className="hover:text-teal-700">Supporters (داعم للموقع)</a>
                <a href="/dashboard" className="hover:text-teal-700">Role Workspace</a>
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
