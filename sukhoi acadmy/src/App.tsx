import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  Timestamp,
  addDoc,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { auth, db, storage } from './firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { UserProfile, Course, Enquiry, Announcement, SiteSettings, GalleryImage, OperationType, FirestoreErrorInfo } from './types';
import { cn } from './lib/utils';
import { 
  Home, 
  BookOpen, 
  MessageSquare, 
  Bell, 
  User as UserIcon, 
  LogOut, 
  Shield, 
  Menu, 
  X, 
  ChevronRight, 
  Phone, 
  Mail, 
  MapPin,
  Star,
  CheckCircle2,
  AlertCircle,
  Settings,
  Image as ImageIcon,
  Plus,
  Trash2,
  Save,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Toaster, toast } from 'sonner';

// --- Contexts ---

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  settings: SiteSettings | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// --- Error Handling ---

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  toast.error(`Firestore Error: ${errInfo.error}`);
  throw new Error(JSON.stringify(errInfo));
}

// --- Components ---

const Navbar = () => {
  const { user, profile, settings, isAdmin, signIn, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Courses', path: '/courses', icon: BookOpen },
    { name: 'Gallery', path: '/gallery', icon: ImageIcon },
    { name: 'Enquiry', path: '/enquiry', icon: MessageSquare },
    { name: 'Announcements', path: '/announcements', icon: Bell },
  ];

  if (isAdmin) {
    navLinks.push({ name: 'Admin', path: '/admin', icon: Shield });
  }

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-xl">
                S
              </div>
              <span className="text-primary font-bold text-xl hidden sm:block">Sukhoi Academy</span>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-primary",
                  location.pathname === link.path ? "text-primary font-semibold" : "text-gray-600"
                )}
              >
                {link.name}
              </Link>
            ))}
            {user ? (
              <div className="flex items-center gap-4">
                <Link to="/profile" className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-primary">
                  <UserIcon className="w-4 h-4" />
                  {profile?.displayName || 'Profile'}
                </Link>
                <button onClick={logout} className="text-gray-500 hover:text-red-600 transition-colors">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={signIn}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-all"
              >
                Sign In
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-600 hover:text-primary p-2"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-gray-200 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium",
                    location.pathname === link.path ? "bg-primary/5 text-primary" : "text-gray-600 hover:bg-gray-50"
                  )}
                >
                  <link.icon className="w-5 h-5" />
                  {link.name}
                </Link>
              ))}
              {!user && (
                <button
                  onClick={() => { signIn(); setIsOpen(false); }}
                  className="w-full mt-4 bg-primary text-white px-4 py-3 rounded-lg text-base font-medium"
                >
                  Sign In
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const Footer = () => {
  const { settings } = useAuth();
  return (
    <footer className="bg-gray-900 text-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div>
            <h3 className="text-xl font-bold mb-4">Sukhoi Academy</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Premium defence academy coaching for RIMC, Sainik School, Military School, and NDA preparation. 
              Empowering the leaders of tomorrow.
            </p>
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3 text-gray-400 text-sm">
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-secondary" /> {settings?.contactPhone || '+91 98765 43210'}
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-secondary" /> {settings?.contactEmail || 'info@sukhoiacademy.com'}
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-secondary" /> {settings?.address || 'Charkhi Dadri, Haryana'}
              </li>
            </ul>
          </div>
        <div>
          <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
          <ul className="space-y-2 text-gray-400 text-sm">
            <li><Link to="/courses" className="hover:text-white transition-colors">Our Courses</Link></li>
            <li><Link to="/enquiry" className="hover:text-white transition-colors">Admission Enquiry</Link></li>
            <li><Link to="/announcements" className="hover:text-white transition-colors">Latest Updates</Link></li>
          </ul>
        </div>
      </div>
      <div className="mt-12 pt-8 border-t border-gray-800 text-center text-gray-500 text-xs">
        &copy; {new Date().getFullYear()} Sukhoi Academy Charkhi Dadri. All rights reserved.
      </div>
    </div>
  </footer>
  );
};

// --- Pages ---

const HomePage = () => {
  const { settings, isAdmin } = useAuth();
  const [gallery, setGallery] = useState<GalleryImage[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'gallery'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setGallery(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GalleryImage)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'gallery'));
    return () => unsubscribe();
  }, []);

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={settings?.heroBgUrl || "https://picsum.photos/seed/academy/1920/1080"} 
            alt="Academy Background" 
            className="w-full h-full object-cover brightness-50"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-2xl space-y-6"
          >
            <h1 className="text-5xl md:text-7xl font-bold leading-tight">
              {settings?.heroTitle || "Shape Your Future in"} <span className="text-secondary">{settings?.heroTitle ? "" : "Defence"}</span>
            </h1>
            <p className="text-xl text-gray-200">
              {settings?.heroSubtitle || "India's premier coaching institute for RIMC, Sainik School, Military School, and NDA. Join the legacy of excellence."}
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <Link 
                to="/enquiry" 
                className="bg-secondary text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-secondary/90 transition-all shadow-lg shadow-secondary/20"
              >
                Admission Enquiry
              </Link>
              <Link 
                to="/courses" 
                className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-white/20 transition-all"
              >
                Explore Courses
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { label: 'Successful Selections', value: '500+' },
            { label: 'Expert Faculty', value: '25+' },
            { label: 'Years of Excellence', value: '10+' },
            { label: 'Student Satisfaction', value: '99%' },
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="text-center space-y-2"
            >
              <div className="text-3xl md:text-4xl font-bold text-primary">{stat.value}</div>
              <div className="text-sm text-gray-500 font-medium uppercase tracking-wider">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Gallery Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-12">
          <div className="space-y-4">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Academy Gallery</h2>
            <p className="text-gray-600">A glimpse into our campus and student life.</p>
          </div>
          <Link to="/gallery" className="text-primary font-bold flex items-center gap-2 hover:underline">
            View All <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        
        {gallery.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {gallery.slice(0, 8).map((img, i) => (
              <motion.div
                key={img.id}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="aspect-square rounded-2xl overflow-hidden group relative shadow-md"
              >
                <img 
                  src={img.url} 
                  alt={img.caption || 'Gallery Image'} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                {img.caption && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                    <p className="text-white text-sm font-medium">{img.caption}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="bg-gray-50 rounded-3xl p-20 text-center border-2 border-dashed border-gray-200">
            <ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 font-medium">No images in the gallery yet.</p>
            {isAdmin && (
              <Link to="/admin" className="text-primary font-bold mt-2 inline-block hover:underline">
                Add images in Admin Panel
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Features Section */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Why Choose Sukhoi Academy?</h2>
            <p className="text-gray-600">We provide a comprehensive learning environment designed to bring out the best in every student.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: 'Personalized Coaching', desc: 'Small batch sizes to ensure individual attention to every student.', icon: Star },
              { title: 'Mock Tests & Analysis', desc: 'Regular testing patterns identical to actual entrance exams.', icon: CheckCircle2 },
              { title: 'Hostel Facility', desc: 'Safe and disciplined residential environment for outstation students.', icon: Home },
            ].map((feature, i) => (
              <div key={i} className="p-8 rounded-2xl border border-gray-100 hover:border-primary/20 hover:shadow-xl transition-all group">
                <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center text-primary mb-6 group-hover:bg-primary group-hover:text-white transition-colors">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

const CoursesPage = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'courses'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
      // Sort manually if createdAt exists to avoid excluding docs without it
      const sortedData = data.sort((a, b) => {
        const dateA = a.createdAt?.toMillis() || 0;
        const dateB = b.createdAt?.toMillis() || 0;
        return dateB - dateA;
      });
      setCourses(sortedData);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'courses'));

    return () => unsubscribe();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">Our Premium Courses</h1>
        <p className="text-gray-600">Specialized coaching programs designed for various entrance examinations.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {courses.length > 0 ? courses.map((course) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card overflow-hidden group"
            >
              <div className="h-48 overflow-hidden">
                <img 
                  src={course.imageUrl || `https://picsum.photos/seed/${course.title}/600/400`} 
                  alt={course.title} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-6 space-y-4">
                <h3 className="text-xl font-bold text-primary">{course.title}</h3>
                <p className="text-gray-600 text-sm line-clamp-3">{course.description}</p>
                <div className="flex flex-col gap-2 text-sm text-gray-500">
                  {course.duration && <div className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-secondary" /> Duration: {course.duration}</div>}
                  {course.eligibility && <div className="flex items-center gap-2"><ChevronRight className="w-4 h-4 text-secondary" /> Eligibility: {course.eligibility}</div>}
                </div>
                {course.buttonLink?.startsWith('http') ? (
                  <a 
                    href={course.buttonLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center w-full py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-colors"
                  >
                    {course.buttonText || 'Enquire Now'}
                  </a>
                ) : (
                  <Link 
                    to={course.buttonLink || "/enquiry"} 
                    className="block text-center w-full py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-colors"
                  >
                    {course.buttonText || 'Enquire Now'}
                  </Link>
                )}
              </div>
            </motion.div>
          )) : (
            <div className="col-span-full text-center py-20 text-gray-500">
              No courses found. Please check back later.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const EnquiryPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    courseOfInterest: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const path = 'enquiries';
      await addDoc(collection(db, path), {
        ...formData,
        status: 'new',
        createdAt: Timestamp.now()
      });
      toast.success('Enquiry submitted successfully! We will contact you soon.');
      setFormData({ name: '', email: '', phone: '', courseOfInterest: '', message: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'enquiries');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
        <div className="space-y-8">
          <div className="space-y-4">
            <h1 className="text-4xl font-bold text-gray-900">Admission Enquiry</h1>
            <p className="text-gray-600 text-lg">
              Have questions about our programs or admission process? Fill out the form and our team will get back to you within 24 hours.
            </p>
          </div>
          
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center text-primary flex-shrink-0">
                <Phone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Call Us</h3>
                <p className="text-gray-600">+91 98765 43210</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center text-primary flex-shrink-0">
                <Mail className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Email Us</h3>
                <p className="text-gray-600">admissions@sukhoiacademy.com</p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Full Name</label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Email Address</label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  placeholder="john@example.com"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Phone Number</label>
                <input
                  required
                  type="tel"
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  placeholder="+91 00000 00000"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Course of Interest</label>
                <select
                  value={formData.courseOfInterest}
                  onChange={e => setFormData({...formData, courseOfInterest: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                >
                  <option value="">Select a course</option>
                  <option value="RIMC">RIMC Preparation</option>
                  <option value="Sainik School">Sainik School</option>
                  <option value="Military School">Military School</option>
                  <option value="NDA">NDA Foundation</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Your Message</label>
              <textarea
                required
                rows={4}
                value={formData.message}
                onChange={e => setFormData({...formData, message: e.target.value})}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all resize-none"
                placeholder="Tell us about your requirements..."
              />
            </div>
            <button
              disabled={submitting}
              type="submit"
              className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const AnnouncementsPage = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement));
      setAnnouncements(data);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'announcements'));

    return () => unsubscribe();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">Latest Announcements</h1>
        <p className="text-gray-600">Stay updated with the latest news and updates from Sukhoi Academy.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="space-y-6">
          {announcements.length > 0 ? announcements.map((ann) => (
            <motion.div
              key={ann.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn(
                "p-6 rounded-2xl border transition-all",
                ann.important ? "bg-red-50 border-red-100" : "bg-white border-gray-100"
              )}
            >
              <div className="flex justify-between items-start gap-4 mb-3">
                <h3 className={cn("text-xl font-bold", ann.important ? "text-red-900" : "text-gray-900")}>
                  {ann.title}
                </h3>
                <span className="text-sm text-gray-500 whitespace-nowrap">
                  {ann.date.toDate().toLocaleDateString()}
                </span>
              </div>
              <p className="text-gray-600 leading-relaxed">{ann.content}</p>
              {ann.important && (
                <div className="mt-4 flex items-center gap-2 text-red-600 text-sm font-bold uppercase tracking-wider">
                  <AlertCircle className="w-4 h-4" /> Important Update
                </div>
              )}
            </motion.div>
          )) : (
            <div className="text-center py-20 text-gray-500">
              No announcements at this time.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const GalleryPage = () => {
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
    const q = query(collection(db, 'gallery'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setGallery(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GalleryImage)));
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'gallery'));
    return () => unsubscribe();
  }, []);

  const categories = ['All', ...Array.from(new Set(gallery.map(img => img.category || 'General')))];

  const filteredGallery = selectedCategory === 'All' 
    ? gallery 
    : gallery.filter(img => (img.category || 'General') === selectedCategory);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">Academy Gallery</h1>
        <p className="text-gray-600">Explore our campus, facilities, and student activities.</p>
      </div>

      {/* Category Filters */}
      {!loading && gallery.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-6 py-2 rounded-full text-sm font-bold transition-all border",
                selectedCategory === cat 
                  ? "bg-primary text-white border-primary shadow-lg shadow-primary/20" 
                  : "bg-white text-gray-600 border-gray-200 hover:border-primary/50"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredGallery.length > 0 ? filteredGallery.map((img, i) => (
            <motion.div
              key={img.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className="aspect-square rounded-2xl overflow-hidden group relative shadow-lg"
            >
              <img 
                src={img.url} 
                alt={img.caption || 'Gallery Image'} 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                {img.category && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-secondary mb-1">
                    {img.category}
                  </span>
                )}
                {img.caption && (
                  <p className="text-white text-sm font-medium">{img.caption}</p>
                )}
              </div>
            </motion.div>
          )) : (
            <div className="col-span-full text-center py-20 text-gray-500">
              No images found in this category.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const AdminDashboard = () => {
  const { isAdmin, settings } = useAuth();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeTab, setActiveTab] = useState<'enquiries' | 'announcements' | 'gallery' | 'courses' | 'settings'>('enquiries');
  
  // Settings Form State
  const [settingsForm, setSettingsForm] = useState<SiteSettings>({});

  // New Announcement Form State
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [annForm, setAnnForm] = useState({ title: '', content: '', important: false });
  const [annLoading, setAnnLoading] = useState(false);

  // New Gallery Form State
  const [showGalForm, setShowGalForm] = useState(false);
  const [galForm, setGalForm] = useState<{ url: string; caption: string; category: string; file: File | null }>({ 
    url: '', 
    caption: '', 
    category: 'General',
    file: null 
  });
  const [galLoading, setGalLoading] = useState(false);

  // New Course Form State
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState({ 
    title: '', 
    description: '', 
    duration: '', 
    eligibility: '', 
    imageUrl: '',
    buttonText: 'Enquire Now',
    buttonLink: '/enquiry',
    file: null as File | null
  });
  const [courseLoading, setCourseLoading] = useState(false);

  const [seedLoading, setSeedLoading] = useState(false);

  useEffect(() => {
    if (settings) setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!isAdmin) return;

    const qEnq = query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'));
    const unsubEnq = onSnapshot(qEnq, (snapshot) => {
      setEnquiries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Enquiry)));
    });

    const qAnn = query(collection(db, 'announcements'), orderBy('date', 'desc'));
    const unsubAnn = onSnapshot(qAnn, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement)));
    });

    const qGal = query(collection(db, 'gallery'), orderBy('createdAt', 'desc'));
    const unsubGal = onSnapshot(qGal, (snapshot) => {
      setGallery(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GalleryImage)));
    });

    const qCourses = query(collection(db, 'courses'));
    const unsubCourses = onSnapshot(qCourses, (snapshot) => {
      setCourses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course)));
    });

    return () => { unsubEnq(); unsubAnn(); unsubGal(); unsubCourses(); };
  }, [isAdmin]);

  const handleSaveSettings = async () => {
    try {
      await setDoc(doc(db, 'settings', 'global'), settingsForm);
      toast.success('Settings saved successfully');
    } catch (err) { handleFirestoreError(err, OperationType.UPDATE, 'settings'); }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annForm.title || !annForm.content) return;
    setAnnLoading(true);
    try {
      await addDoc(collection(db, 'announcements'), {
        ...annForm,
        date: Timestamp.now()
      });
      toast.success('Announcement added successfully');
      setAnnForm({ title: '', content: '', important: false });
      setShowAnnForm(false);
    } catch (err) { 
      handleFirestoreError(err, OperationType.CREATE, 'announcements'); 
    } finally {
      setAnnLoading(false);
    }
  };

  const handleAddGalleryImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galForm.url && !galForm.file) {
      toast.error('Please provide an image URL or select a file');
      return;
    }
    
    setGalLoading(true);
    try {
      let finalUrl = galForm.url;

      if (galForm.file) {
        try {
          const storageRef = ref(storage, `gallery/${Date.now()}_${galForm.file.name}`);
          const uploadTask = uploadBytesResumable(storageRef, galForm.file);
          
          finalUrl = await new Promise((resolve, reject) => {
            uploadTask.on('state_changed', 
              (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload is ' + progress + '% done');
              }, 
              (error) => {
                console.error('Storage Upload Error:', error);
                reject(error);
              }, 
              async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadURL);
              }
            );
          });
        } catch (storageErr) {
          console.error('Storage Upload Error:', storageErr);
          toast.error('Failed to upload image to storage. Please check your connection.');
          setGalLoading(false);
          return;
        }
      }

      await addDoc(collection(db, 'gallery'), {
        url: finalUrl,
        caption: galForm.caption,
        category: galForm.category,
        createdAt: Timestamp.now()
      });
      
      toast.success('Image added to gallery');
      setGalForm({ url: '', caption: '', category: 'General', file: null });
      setShowGalForm(false);
    } catch (err) { 
      handleFirestoreError(err, OperationType.CREATE, 'gallery'); 
    } finally {
      setGalLoading(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title || !courseForm.description) return;
    setCourseLoading(true);
    try {
      let finalUrl = courseForm.imageUrl;

      if (courseForm.file) {
        try {
          const storageRef = ref(storage, `courses/${Date.now()}_${courseForm.file.name}`);
          const uploadTask = uploadBytesResumable(storageRef, courseForm.file);
          
          finalUrl = await new Promise((resolve, reject) => {
            uploadTask.on('state_changed', 
              (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Course image upload is ' + progress + '% done');
              }, 
              (error) => {
                console.error('Storage Upload Error:', error);
                reject(error);
              }, 
              async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                resolve(downloadURL);
              }
            );
          });
        } catch (storageErr) {
          console.error('Storage Upload Error:', storageErr);
          toast.error('Failed to upload course image. Please check your connection.');
          setCourseLoading(false);
          return;
        }
      }

      const { file, ...courseData } = courseForm;
      const finalCourseData = { ...courseData, imageUrl: finalUrl };

      if (editingCourseId) {
        await updateDoc(doc(db, 'courses', editingCourseId), finalCourseData);
        toast.success('Course updated successfully');
      } else {
        await addDoc(collection(db, 'courses'), {
          ...finalCourseData,
          createdAt: Timestamp.now()
        });
        toast.success('Course added successfully');
      }
      setCourseForm({ 
        title: '', 
        description: '', 
        duration: '', 
        eligibility: '', 
        imageUrl: '',
        buttonText: 'Enquire Now',
        buttonLink: '/enquiry',
        file: null
      });
      setShowCourseForm(false);
      setEditingCourseId(null);
    } catch (err) { 
      handleFirestoreError(err, editingCourseId ? OperationType.UPDATE : OperationType.CREATE, 'courses'); 
    } finally {
      setCourseLoading(false);
    }
  };

  const handleSeedData = async () => {
    setSeedLoading(true);
    try {
      // Seed Settings
      await setDoc(doc(db, 'settings', 'global'), {
        heroTitle: "Sukhoi Academy Charkhi Dadri",
        heroSubtitle: "India's premier coaching institute for RIMC, Sainik School, Military School, and NDA. Join the legacy of excellence.",
        heroBgUrl: "https://picsum.photos/seed/academy/1920/1080",
        contactPhone: "+91 98765 43210",
        contactEmail: "info@sukhoiacademy.com",
        address: "Charkhi Dadri, Haryana"
      });

      // Seed Gallery
      const initialGallery = [
        { url: 'https://picsum.photos/seed/academy1/800/600', caption: 'Our Campus Entrance', category: 'Campus', createdAt: Timestamp.now() },
        { url: 'https://picsum.photos/seed/academy2/800/600', caption: 'Classroom Session', category: 'Students', createdAt: Timestamp.now() },
        { url: 'https://picsum.photos/seed/academy3/800/600', caption: 'Physical Training Ground', category: 'Sports', createdAt: Timestamp.now() },
        { url: 'https://picsum.photos/seed/academy4/800/600', caption: 'Student Library', category: 'Campus', createdAt: Timestamp.now() }
      ];
      for (const img of initialGallery) {
        await addDoc(collection(db, 'gallery'), img);
      }

      // Seed Courses
      const initialCourses = [
        { 
          title: 'NDA Foundation', 
          description: 'Early preparation for National Defence Academy entrance. Focus on Mathematics and General Ability Test.',
          duration: '2 Years',
          eligibility: 'Class 10th/11th Students',
          imageUrl: 'https://picsum.photos/seed/nda/800/600',
          createdAt: Timestamp.now()
        },
        { 
          title: 'Sainik School Entrance', 
          description: 'Comprehensive coaching for Class VI and IX entrance exams. Expert guidance on all subjects.',
          duration: '1 Year',
          eligibility: 'Class 5th/8th Students',
          imageUrl: 'https://picsum.photos/seed/sainik/800/600',
          createdAt: Timestamp.now()
        },
        { 
          title: 'RIMC Coaching', 
          description: 'Specialized training for Rashtriya Indian Military College entrance exam. Intensive classroom sessions.',
          duration: '6 Months / 1 Year',
          eligibility: 'Class 7th Students',
          imageUrl: 'https://picsum.photos/seed/rimc/800/600',
          createdAt: Timestamp.now()
        }
      ];
      for (const course of initialCourses) {
        await addDoc(collection(db, 'courses'), course);
      }

      // Seed Announcements
      const initialAnnouncements = [
        { 
          title: 'New Admission Open 2024-25', 
          content: 'Admissions are now open for the upcoming academic session. Limited seats available for NDA and Sainik School coaching.',
          date: Timestamp.now(),
          important: true 
        },
        { 
          title: 'Scholarship Test on Sunday', 
          content: 'Join our scholarship test this Sunday at 10:00 AM. Get up to 50% discount on tuition fees.',
          date: Timestamp.now(),
          important: false 
        },
        { 
          title: 'New Batch for RIMC', 
          content: 'A fresh batch for RIMC entrance exam starts from next Monday. Register now to secure your spot.',
          date: Timestamp.now(),
          important: true 
        }
      ];
      for (const ann of initialAnnouncements) {
        await addDoc(collection(db, 'announcements'), ann);
      }

      toast.success('Initial data seeded successfully');
    } catch (err) { 
      toast.error('Seeding failed'); 
    } finally {
      setSeedLoading(false);
    }
  };

  if (!isAdmin) return <div className="p-20 text-center">Unauthorized Access</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-500 text-sm">Manage your academy's website content.</p>
        </div>
        <div className="flex items-center gap-4">
          <button 
            disabled={seedLoading}
            onClick={handleSeedData}
            className="bg-primary/10 text-primary px-4 py-2 rounded-xl text-xs font-bold hover:bg-primary/20 transition-all disabled:opacity-50"
          >
            {seedLoading ? 'Seeding...' : 'Seed Initial Data'}
          </button>
          <div className="flex bg-gray-100 p-1 rounded-xl overflow-x-auto max-w-full">
            {[
              { id: 'enquiries', label: 'Enquiries', count: enquiries.length, icon: MessageSquare },
              { id: 'announcements', label: 'Announcements', count: announcements.length, icon: Bell },
              { id: 'gallery', label: 'Gallery', count: gallery.length, icon: ImageIcon },
              { id: 'courses', label: 'Courses', count: courses.length, icon: BookOpen },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
                  activeTab === tab.id ? "bg-white text-primary shadow-sm" : "text-gray-500 hover:text-gray-700"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label} {tab.count !== undefined && `(${tab.count})`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
        {activeTab === 'enquiries' && (
          <div className="overflow-x-auto">
            {enquiries.length > 0 ? (
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-sm font-bold text-gray-700">Date</th>
                    <th className="px-6 py-4 text-sm font-bold text-gray-700">Name</th>
                    <th className="px-6 py-4 text-sm font-bold text-gray-700">Course</th>
                    <th className="px-6 py-4 text-sm font-bold text-gray-700">Status</th>
                    <th className="px-6 py-4 text-sm font-bold text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {enquiries.map((enq) => (
                    <tr key={enq.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-500">{enq.createdAt.toDate().toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-gray-900">{enq.name}</div>
                        <div className="text-xs text-gray-500">{enq.email} | {enq.phone}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">{enq.courseOfInterest || 'General'}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          enq.status === 'new' ? "bg-blue-100 text-blue-700" : 
                          enq.status === 'contacted' ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"
                        )}>
                          {enq.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <select 
                            value={enq.status}
                            onChange={async (e) => {
                              try {
                                if (e.target.value === 'delete') {
                                  await deleteDoc(doc(db, 'enquiries', enq.id));
                                  toast.success('Enquiry deleted');
                                } else {
                                  await updateDoc(doc(db, 'enquiries', enq.id), { status: e.target.value });
                                  toast.success('Status updated');
                                }
                              } catch (err) { 
                                handleFirestoreError(err, e.target.value === 'delete' ? OperationType.DELETE : OperationType.UPDATE, 'enquiries'); 
                              }
                            }}
                            className="text-xs border border-gray-200 rounded p-1 outline-none bg-white"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="closed">Closed</option>
                            <option value="delete" className="text-red-600">Delete</option>
                          </select>
                          <button 
                            onClick={async () => {
                              try {
                                await deleteDoc(doc(db, 'enquiries', enq.id));
                                toast.success('Enquiry deleted');
                              } catch (err) { handleFirestoreError(err, OperationType.DELETE, 'enquiries'); }
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Enquiry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-20 text-center text-gray-500">No enquiries found.</div>
            )}
          </div>
        )}

        {activeTab === 'announcements' && (
          <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">Manage Announcements</h2>
              <button 
                onClick={() => setShowAnnForm(!showAnnForm)}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2"
              >
                {showAnnForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showAnnForm ? 'Cancel' : 'Add New'}
              </button>
            </div>

            {showAnnForm && (
              <motion.form 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleAddAnnouncement}
                className="p-6 bg-gray-50 rounded-2xl space-y-4 border border-gray-200"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Title</label>
                    <input 
                      required
                      type="text" 
                      value={annForm.title}
                      onChange={e => setAnnForm({...annForm, title: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="Admission Open 2024"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-6">
                    <input 
                      type="checkbox" 
                      id="important"
                      checked={annForm.important}
                      onChange={e => setAnnForm({...annForm, important: e.target.checked})}
                      className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary"
                    />
                    <label htmlFor="important" className="text-sm font-medium text-gray-700">Mark as Important</label>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase">Content</label>
                  <textarea 
                    required
                    rows={3}
                    value={annForm.content}
                    onChange={e => setAnnForm({...annForm, content: e.target.value})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                    placeholder="Enter announcement details..."
                  />
                </div>
                <button 
                  disabled={annLoading}
                  type="submit" 
                  className="bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary/90 transition-all disabled:opacity-50"
                >
                  {annLoading ? 'Publishing...' : 'Publish Announcement'}
                </button>
              </motion.form>
            )}

            <div className="space-y-4">
              {announcements.length > 0 ? announcements.map(ann => (
                <div key={ann.id} className="flex justify-between items-center p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      ann.important ? "bg-red-500 animate-pulse" : "bg-gray-300"
                    )} />
                    <div>
                      <div className="font-bold text-gray-900">{ann.title}</div>
                      <div className="text-xs text-gray-500">{ann.date.toDate().toLocaleDateString()}</div>
                    </div>
                  </div>
                  <button 
                    onClick={async () => {
                      try {
                        await deleteDoc(doc(db, 'announcements', ann.id));
                        toast.success('Deleted');
                      } catch (err) { handleFirestoreError(err, OperationType.DELETE, 'announcements'); }
                    }}
                    className="text-red-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              )) : (
                <div className="p-10 text-center text-gray-500">No announcements found.</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'gallery' && (
          <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">Manage Gallery</h2>
              <button 
                onClick={() => setShowGalForm(!showGalForm)}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2"
              >
                {showGalForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showGalForm ? 'Cancel' : 'Add Image'}
              </button>
            </div>

            {showGalForm && (
              <motion.form 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleAddGalleryImage}
                className="p-6 bg-gray-50 rounded-2xl space-y-4 border border-gray-200"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Upload Image</label>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-white border border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary transition-all">
                        <Upload className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-500 truncate">
                          {galForm.file ? galForm.file.name : 'Choose file...'}
                        </span>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) setGalForm({...galForm, file, url: ''});
                          }}
                          className="hidden"
                        />
                      </label>
                      {galForm.file && (
                        <button 
                          type="button"
                          onClick={() => setGalForm({...galForm, file: null})}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">OR Image URL</label>
                    <input 
                      type="text" 
                      value={galForm.url}
                      onChange={e => setGalForm({...galForm, url: e.target.value, file: null})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="https://picsum.photos/seed/..."
                      disabled={!!galForm.file}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Category</label>
                    <select 
                      value={galForm.category}
                      onChange={e => setGalForm({...galForm, category: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="General">General</option>
                      <option value="Campus">Campus</option>
                      <option value="Students">Students</option>
                      <option value="Events">Events</option>
                      <option value="Sports">Sports</option>
                      <option value="Awards">Awards</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Caption (Optional)</label>
                    <input 
                      type="text" 
                      value={galForm.caption}
                      onChange={e => setGalForm({...galForm, caption: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="Campus Entrance"
                    />
                  </div>
                </div>
                <button 
                  disabled={galLoading}
                  type="submit" 
                  className="bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary/90 transition-all disabled:opacity-50"
                >
                  {galLoading ? 'Uploading...' : 'Add to Gallery'}
                </button>
              </motion.form>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {gallery.length > 0 ? gallery.map(img => (
                <div key={img.id} className="relative aspect-square rounded-xl overflow-hidden group shadow-sm border border-gray-100">
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                    <div className="flex justify-end">
                      <button 
                        onClick={async () => {
                          try {
                            await deleteDoc(doc(db, 'gallery', img.id));
                            toast.success('Image deleted');
                          } catch (err) { handleFirestoreError(err, OperationType.DELETE, 'gallery'); }
                        }}
                        className="p-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {img.caption && <p className="text-[10px] text-white font-medium truncate">{img.caption}</p>}
                  </div>
                </div>
              )) : (
                <div className="col-span-full p-10 text-center text-gray-500">No images in the gallery.</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">Manage Courses</h2>
              <button 
                onClick={() => {
                  setShowCourseForm(!showCourseForm);
                  if (showCourseForm) {
                    setEditingCourseId(null);
                    setCourseForm({ 
                      title: '', 
                      description: '', 
                      duration: '', 
                      eligibility: '', 
                      imageUrl: '',
                      buttonText: 'Enquire Now',
                      buttonLink: '/enquiry',
                      file: null
                    });
                  }
                }}
                className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2"
              >
                {showCourseForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                {showCourseForm ? 'Cancel' : 'Add New Course'}
              </button>
            </div>

            {showCourseForm && (
              <motion.form 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleAddCourse}
                className="p-6 bg-gray-50 rounded-2xl space-y-4 border border-gray-200"
              >
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
                    {editingCourseId ? 'Edit Course' : 'Add New Course'}
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Course Title</label>
                    <input 
                      required
                      type="text" 
                      value={courseForm.title}
                      onChange={e => setCourseForm({...courseForm, title: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="NDA Foundation"
                    />
                  </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Course Image</label>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-white border border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary transition-all">
                        <Upload className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-500 truncate">
                          {courseForm.file ? courseForm.file.name : 'Upload image...'}
                        </span>
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) setCourseForm({...courseForm, file, imageUrl: ''});
                          }}
                          className="hidden"
                        />
                      </label>
                      {courseForm.file && (
                        <button 
                          type="button"
                          onClick={() => setCourseForm({...courseForm, file: null})}
                          className="text-red-500 hover:text-red-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">OR Image URL</label>
                    <input 
                      type="text" 
                      value={courseForm.imageUrl}
                      onChange={e => setCourseForm({...courseForm, imageUrl: e.target.value, file: null})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="https://picsum.photos/seed/..."
                      disabled={!!courseForm.file}
                    />
                  </div>
                </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Duration</label>
                    <input 
                      type="text" 
                      value={courseForm.duration}
                      onChange={e => setCourseForm({...courseForm, duration: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="2 Years"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Eligibility</label>
                    <input 
                      type="text" 
                      value={courseForm.eligibility}
                      onChange={e => setCourseForm({...courseForm, eligibility: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="Class 10th/11th Students"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Button Text</label>
                    <input 
                      type="text" 
                      value={courseForm.buttonText}
                      onChange={e => setCourseForm({...courseForm, buttonText: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="Enquire Now"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-500 uppercase">Button Link</label>
                    <input 
                      type="text" 
                      value={courseForm.buttonLink}
                      onChange={e => setCourseForm({...courseForm, buttonLink: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="/enquiry"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-500 uppercase">Description</label>
                  <textarea 
                    required
                    rows={3}
                    value={courseForm.description}
                    onChange={e => setCourseForm({...courseForm, description: e.target.value})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                    placeholder="Enter course details..."
                  />
                </div>
                <button 
                  disabled={courseLoading}
                  type="submit" 
                  className="bg-primary text-white px-6 py-2 rounded-lg font-bold hover:bg-primary/90 transition-all disabled:opacity-50"
                >
                  {courseLoading ? (editingCourseId ? 'Updating...' : 'Adding...') : (editingCourseId ? 'Update Course' : 'Add Course')}
                </button>
              </motion.form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.length > 0 ? courses.map(course => (
                <div key={course.id} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
                  <div className="h-32 bg-gray-100 relative">
                    <img src={course.imageUrl || `https://picsum.photos/seed/${course.title}/400/200`} alt="" className="w-full h-full object-cover" />
                    <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => {
                          setEditingCourseId(course.id);
                          setCourseForm({
                            title: course.title,
                            description: course.description,
                            duration: course.duration || '',
                            eligibility: course.eligibility || '',
                            imageUrl: course.imageUrl || '',
                            buttonText: course.buttonText || 'Enquire Now',
                            buttonLink: course.buttonLink || '/enquiry',
                            file: null
                          });
                          setShowCourseForm(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={async () => {
                          try {
                            await deleteDoc(doc(db, 'courses', course.id));
                            toast.success('Course deleted');
                          } catch (err) { handleFirestoreError(err, OperationType.DELETE, 'courses'); }
                        }}
                        className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <h3 className="font-bold text-gray-900">{course.title}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2">{course.description}</p>
                    <div className="flex flex-col gap-1 text-[10px] text-gray-400">
                      <span>Duration: {course.duration || 'N/A'}</span>
                      <span>Eligibility: {course.eligibility || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="col-span-full p-10 text-center text-gray-500">No courses found.</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="p-8 space-y-8 max-w-2xl">
            <div className="grid grid-cols-1 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Hero Title</label>
                <input 
                  type="text" 
                  value={settingsForm.heroTitle || ''} 
                  onChange={e => setSettingsForm({...settingsForm, heroTitle: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Shape Your Future in Defence"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Hero Subtitle</label>
                <textarea 
                  rows={3}
                  value={settingsForm.heroSubtitle || ''} 
                  onChange={e => setSettingsForm({...settingsForm, heroSubtitle: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                  placeholder="India's premier coaching institute..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Hero Background URL</label>
                <input 
                  type="text" 
                  value={settingsForm.heroBgUrl || ''} 
                  onChange={e => setSettingsForm({...settingsForm, heroBgUrl: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="https://..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">Contact Phone</label>
                  <input 
                    type="text" 
                    value={settingsForm.contactPhone || ''} 
                    onChange={e => setSettingsForm({...settingsForm, contactPhone: e.target.value})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">Contact Email</label>
                  <input 
                    type="text" 
                    value={settingsForm.contactEmail || ''} 
                    onChange={e => setSettingsForm({...settingsForm, contactEmail: e.target.value})}
                    className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">Address</label>
                <input 
                  type="text" 
                  value={settingsForm.address || ''} 
                  onChange={e => setSettingsForm({...settingsForm, address: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <button 
              onClick={handleSaveSettings}
              className="bg-primary text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
            >
              <Save className="w-5 h-5" /> Save Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ProfilePage = () => {
  const { user, profile } = useAuth();
  if (!user) return <div className="p-20 text-center">Please sign in to view your profile.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="glass-card p-8 space-y-8">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center text-primary text-3xl font-bold">
            {user.displayName?.[0] || 'U'}
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{user.displayName}</h1>
            <p className="text-gray-500">{user.email}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-8 border-t border-gray-100">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Role</label>
            <div className="text-lg font-semibold text-primary capitalize">{profile?.role || 'Guest'}</div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Member Since</label>
            <div className="text-lg font-semibold text-primary">
              {profile?.createdAt.toDate().toLocaleDateString() || 'N/A'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Auth Provider ---

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch global settings
    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) setSettings(doc.data() as SiteSettings);
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const profileRef = doc(db, 'users', firebaseUser.uid);
        const profileSnap = await getDoc(profileRef);
        
        if (profileSnap.exists()) {
          setProfile(profileSnap.data() as UserProfile);
        } else {
          // Create default profile for new users
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: firebaseUser.displayName || '',
            email: firebaseUser.email || '',
            role: 'guest',
            createdAt: Timestamp.now()
          };
          await setDoc(profileRef, newProfile);
          setProfile(newProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => { unsubscribe(); unsubSettings(); };
  }, []);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast.success('Signed in successfully');
    } catch (error) {
      console.error('Sign in error:', error);
      toast.error('Failed to sign in');
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      toast.success('Signed out successfully');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isAdmin = profile?.role === 'admin' || user?.email === 'aryaparbhat1@gmail.com';

  return (
    <AuthContext.Provider value={{ user, profile, settings, loading, isAdmin, signIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// --- Main App ---

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/enquiry" element={<EnquiryPage />} />
              <Route path="/announcements" element={<AnnouncementsPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
          </main>
          <Footer />
          <Toaster position="top-right" richColors />
        </div>
      </Router>
    </AuthProvider>
  );
};

export default App;
