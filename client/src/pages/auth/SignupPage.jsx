import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  IoMail,
  IoLockClosed,
  IoLogoGoogle,
  IoPerson,
  IoEye,
  IoEyeOff,
  IoArrowBack,
  IoSparklesOutline,
} from 'react-icons/io5';
import { register, clearError } from '../../redux/slices/authSlice';
import {
  resolveAuthRedirect,
  saveAuthRedirect,
  clearAuthRedirect,
  getResourceLabel,
  shouldShowSharedBanner,
} from '../../utils/authRedirect';
import toast from 'react-hot-toast';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const SignupPage = () => {
  useDocumentTitle('Sign Up');
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const redirectTarget = resolveAuthRedirect({ location, searchParams });
  const emailParam = searchParams.get('email') || '';

  const [formData, setFormData] = useState({
    name: '',
    email: emailParam,
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, isLoading, error } = useSelector((state) => state.auth);

  useEffect(() => {
    if (emailParam) {
      setFormData((prev) => ({ ...prev, email: emailParam }));
    }
  }, [emailParam]);

  useEffect(() => {
    if (redirectTarget !== '/dashboard') {
      saveAuthRedirect(redirectTarget);
    }
  }, [redirectTarget]);

  useEffect(() => {
    if (user) {
      clearAuthRedirect();
      navigate(redirectTarget, { replace: true });
    }
  }, [user, navigate, redirectTarget]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanName = formData.name.trim();
    const cleanEmail = formData.email.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      toast.error('Full name must be at least 2 characters');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    dispatch(
      register({
        ...formData,
        name: cleanName,
        email: cleanEmail,
      }),
    );
  };

  const handleGoogleLogin = () => {
    saveAuthRedirect(redirectTarget);
    const apiUrl = import.meta.env.VITE_API_URL || '';
    window.location.href = `${apiUrl}/api/auth/google`;
  };

  const isSharedResource = shouldShowSharedBanner({ redirectTarget, searchParams });
  const targetLabel = getResourceLabel(redirectTarget);

  return (
    <div className="min-h-screen bg-canvas text-primary flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Back button */}
      <Link 
        to="/" 
        className="absolute top-6 left-6 md:top-10 md:left-10 text-secondary hover:text-primary flex items-center gap-2 transition-colors z-20"
      >
        <IoArrowBack size={20} />
        <span className="hidden sm:inline font-medium">Back to Home</span>
      </Link>

      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-accent/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-80 h-80 bg-orange-500/6 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/organizeup-logo.svg" alt="OrganizeUp" className="w-11 h-11 object-contain drop-shadow-[0_2px_10px_rgba(255,87,34,0.3)]" />
            <span className="text-2xl font-bold font-display">
              <span className="text-primary">Organize</span>
              <span className="gradient-text">Up</span>
            </span>
          </Link>
          <p className="text-secondary mt-3 text-sm">Create your account to get started</p>
        </div>

        {/* Deferred Deep Link Banner */}
        {isSharedResource && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 p-4 rounded-2xl bg-accent/10 border border-accent/25 text-center text-xs space-y-1.5 shadow-sm"
          >
            <div className="flex items-center justify-center gap-1.5 text-accent font-semibold text-xs">
              <IoSparklesOutline size={15} />
              <span>You've been shared a resource!</span>
            </div>
            <p className="text-secondary leading-relaxed">
              Create your free account below to instantly open <strong className="text-primary font-medium">{targetLabel}</strong>.
            </p>
            <div className="pt-0.5">
              <Link
                to={`/login?redirect=${encodeURIComponent(redirectTarget)}${formData.email || emailParam ? `&email=${encodeURIComponent(formData.email || emailParam)}` : ''}`}
                className="inline-flex items-center gap-1 text-accent font-semibold hover:underline"
              >
                Already registered? Sign in &rarr;
              </Link>
            </div>
          </motion.div>
        )}

        <div className="glass-card p-8 border border-subtle">
          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-subtle bg-surface text-primary font-medium hover:bg-surface-raised transition-all mb-6 cursor-pointer"
          >
            <IoLogoGoogle size={18} className="text-red-500" />
            Continue with Google
          </button>

          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 h-px bg-subtle" />
            <span className="text-xs text-muted">or</span>
            <div className="flex-1 h-px bg-subtle" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Full Name</label>
              <div className="relative">
                <IoPerson className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                  className="input-dark pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Email</label>
              <div className="relative">
                <IoMail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input-dark pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Password</label>
              <div className="relative">
                <IoLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="input-dark pl-10 pr-10"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary cursor-pointer"
                >
                  {showPassword ? <IoEyeOff size={16} /> : <IoEye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Confirm Password</label>
              <div className="relative">
                <IoLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="Repeat password"
                  className="input-dark pl-10"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full py-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-muted mt-6">
          Already have an account?{' '}
          <Link
            to={`/login${isSharedResource ? `?redirect=${encodeURIComponent(redirectTarget)}` : ''}${formData.email || emailParam ? `&email=${encodeURIComponent(formData.email || emailParam)}` : ''}`}
            className="text-accent hover:underline font-medium"
          >
            Login
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default SignupPage;
