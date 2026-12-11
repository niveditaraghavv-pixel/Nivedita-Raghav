import React, { useState } from 'react';
import { AlertCircle, BookOpenText, Compass, Loader2, Sparkles } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { RetenSightLogo } from './Logo';

export const LoginPage: React.FC = () => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in window was closed before completing. Click below to try again.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site and retry.'
        );
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to sign in with Google right now. Please try again.'
        );
      }
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 sm:p-8 bg-[#0B0E23]">
      {/* Whimsical Soft Lavender Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-violet-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-[480px] h-[480px] rounded-full bg-purple-300/15 blur-3xl"
      />

      <main className="relative z-10 w-full max-w-5xl rounded-3xl overflow-hidden border border-violet-300/30 shadow-[0_24px_70px_-15px_rgba(15,10,45,0.75)] grid grid-cols-1 lg:grid-cols-12 animate-fade-slide-up">
        {/* Left Whimsical Editorial Twilight Panel */}
        <section className="lg:col-span-7 bg-gradient-to-br from-[#14173A] via-[#181A44] to-[#231D4E] p-8 sm:p-11 flex flex-col justify-between text-slate-100 relative overflow-hidden">
          {/* Delicate Celestial Lavender Prism Constellation */}
          <svg
            aria-hidden="true"
            viewBox="0 0 320 220"
            fill="none"
            className="pointer-events-none absolute -right-10 -bottom-6 w-72 h-52 opacity-40 animate-gentle-float"
          >
            <circle cx="170" cy="115" r="78" stroke="#C4B5FD" strokeOpacity="0.32" strokeDasharray="3 4" />
            <circle cx="170" cy="115" r="48" stroke="#DDD6FE" strokeOpacity="0.28" />
            <path d="M170 46L230 150H110L170 46Z" stroke="#E9D5FF" strokeOpacity="0.45" strokeWidth="1.2" />
            <path
              d="M92 64L94 70L100 72L94 74L92 80L90 74L84 72L90 70L92 64Z"
              fill="#DDD6FE"
            />
            <path
              d="M254 52L255.8 57.2L261 59L255.8 60.8L254 66L252.2 60.8L247 59L252.2 57.2L254 52Z"
              fill="#A7F3D0"
            />
            <circle cx="116" cy="168" r="2.5" fill="#C4B5FD" />
            <circle cx="242" cy="156" r="2" fill="#67E8F9" />
          </svg>

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <RetenSightLogo className="w-10 h-10 shrink-0" />
              <span className="font-editorial text-2xl font-semibold tracking-tight text-white">
                RetenSight
              </span>
            </div>

            <p className="mt-8 text-xs font-semibold tracking-[0.18em] text-violet-200/90">
              WORKFORCE INTELLIGENCE &amp; RETENTION ANALYTICS
            </p>

            <h1 className="mt-3 font-editorial text-3xl sm:text-4xl font-semibold text-white leading-[1.15] text-balance max-w-lg">
              See the Patterns. Understand the Exits. Strengthen Retention.
            </h1>

            <p className="mt-4 text-sm sm:text-[15px] text-violet-100/80 leading-relaxed max-w-md">
              A calmer, story-led workspace for people analytics—crafted with clarity, precision,
              and thoughtful narrative insight.
            </p>
          </div>

          <div className="relative z-10 mt-10 pt-6 border-t border-violet-300/20 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-violet-200">
                <Compass className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>Signal Explorer</span>
              </div>
              <p className="text-violet-100/70 leading-snug">
                Interactive attrition, tenure &amp; satisfaction charts
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-violet-200">
                <BookOpenText className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                <span>The Story Desk</span>
              </div>
              <p className="text-violet-100/70 leading-snug">
                Context, insight &amp; measurable HR action briefs
              </p>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-violet-200">
                <Sparkles className="w-3.5 h-3.5 text-purple-200 shrink-0" />
                <span>Ask the Data</span>
              </div>
              <p className="text-violet-100/70 leading-snug">
                Transparent formula &amp; numerator answers
              </p>
            </div>
          </div>
        </section>

        {/* Right Lavender-Paper Google Sign-In Panel */}
        <section className="lg:col-span-5 lavender-card p-8 sm:p-11 flex flex-col justify-between text-indigo-950">
          <div>
            <p className="text-xs font-semibold text-violet-700 tracking-wide">
              Workspace Access
            </p>
            <h2 className="mt-2 font-editorial text-2xl sm:text-[1.75rem] font-semibold text-indigo-950 leading-snug">
              Step Into Your Story Desk
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Sign in with Google to open the interactive HR attrition dashboard, custom Excel/CSV
              uploader, and executive briefing exports.
            </p>

            <div className="mt-8 space-y-4">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isSigningIn}
                className="w-full h-12 px-5 rounded-2xl bg-white hover:bg-violet-50/90 border border-violet-300/80 hover:border-violet-400 text-indigo-950 text-sm font-semibold inline-flex items-center justify-center gap-3 shadow-sm hover:shadow-md transition-all cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                {isSigningIn ? (
                  <>
                    <Loader2 className="w-4 h-4 text-violet-600 animate-spin shrink-0" />
                    <span>Signing in with Google...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              {authError && (
                <div
                  role="alert"
                  className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs text-rose-900 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 text-rose-600 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-10 pt-5 border-t border-violet-200/80 space-y-2 text-xs text-slate-500">
            <p className="font-medium text-indigo-950/80">
              Verified Google Sign-In · Built-In 1,200-Record HR Dataset
            </p>
            <p className="leading-relaxed">
              Your uploaded spreadsheets are parsed privately inside your browser; only your profile
              session preferences sync with Firebase.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
