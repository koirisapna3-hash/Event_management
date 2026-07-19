import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, Users, Search, User, LogOut, Plus, Edit2, Trash2, Check, X, 
  CreditCard, Wallet, ArrowLeft, Home, Settings 
} from 'lucide-react';
import { api, ApiError } from './api';

// Types
interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
  price: number;
  capacity: number;
  registered: number;
  image: string;
}

interface Booking {
  id: string;
  eventId: string;
  eventTitle: string;
  userEmail: string;
  createdAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  paymentMethod: string;
  amount: number;
}

interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

const categories = ["All", "Conference", "Festival", "Workshop"];

// Main App Component
function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshEvents = async () => {
    try {
      const data = await api.getEvents();
      setEvents(data.map(mapEvent));
    } finally {
      setLoadingEvents(false);
    }
  };

  const refreshUsers = async () => {
    const data = await api.getUsers();
    setUsers(data.map(mapUser));
  };

  const refreshBookings = async (admin: boolean) => {
    const data = admin ? await api.getAllBookings() : await api.getMyBookings();
    setBookings(data.map(mapBooking));
  };

  // On first load: restore the logged-in user (if any) from a saved session token,
  // and always load the public events list.
  useEffect(() => {
    refreshEvents();

    const savedUser = localStorage.getItem('currentUser');
    const savedToken = localStorage.getItem('token');
    if (savedUser && savedToken) {
      const user: User = JSON.parse(savedUser);
      setCurrentUser(user);
      setIsAdmin(user.role === 'admin');
    }
  }, []);

  // Whenever the logged-in user changes, load the data relevant to them.
  useEffect(() => {
    if (!currentUser) {
      setBookings([]);
      setUsers([]);
      return;
    }
    refreshBookings(currentUser.role === 'admin');
    if (currentUser.role === 'admin') refreshUsers();
  }, [currentUser]);

  const persistSession = (token: string, user: User) => {
    localStorage.setItem('token', token);
    localStorage.setItem('currentUser', JSON.stringify(user));
    setCurrentUser(user);
    setIsAdmin(user.role === 'admin');
  };

  // Auth Functions
  const login = async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const { token, user } = await api.login(email, password);
      persistSession(token, mapUser(user));
      return true;
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Login failed. Is the backend running?');
      return false;
    }
  };

  const register = async (name: string, email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const { token, user } = await api.register(name, email, password);
      persistSession(token, mapUser(user));
      return true;
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Registration failed. Is the backend running?');
      return false;
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setIsAdmin(false);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
  };

  // Event Management (Admin)
  const addEvent = async (event: Omit<Event, 'id' | 'registered'>) => {
    await api.createEvent(event);
    await refreshEvents();
  };

  const updateEvent = async (updatedEvent: Event) => {
    await api.updateEvent(updatedEvent.id, updatedEvent);
    await refreshEvents();
  };

  const deleteEvent = async (id: string) => {
    await api.deleteEvent(id);
    await refreshEvents();
    if (isAdmin) await refreshBookings(true);
  };

  // Booking Functions
  const bookEvent = async (eventId: string, paymentMethod: string): Promise<boolean> => {
    if (!currentUser) return false;
    try {
      await api.createBooking(eventId, paymentMethod);
      await refreshEvents();
      await refreshBookings(isAdmin);
      return true;
    } catch {
      return false;
    }
  };

  const cancelBooking = async (bookingId: string) => {
    await api.cancelBooking(bookingId);
    await refreshEvents();
    await refreshBookings(isAdmin);
  };

  const updateBookingStatus = async (bookingId: string, status: 'Approved' | 'Rejected') => {
    await api.updateBookingStatus(bookingId, status);
    await refreshBookings(true);
  };

  // User Management
  const deleteUser = async (userId: string) => {
    await api.deleteUser(userId);
    await refreshUsers();
  };

  return (
    <Router>
      <div className="min-h-screen bg-zinc-950 text-white">
        <Navbar currentUser={currentUser} isAdmin={isAdmin} logout={logout} />
        
        <Routes>
          <Route path="/" element={<HomePage events={events} loading={loadingEvents} />} />
          <Route path="/events" element={<EventsPage events={events} currentUser={currentUser} bookEvent={bookEvent} />} />
          <Route path="/event/:id" element={<EventDetailsPage events={events} currentUser={currentUser} bookEvent={bookEvent} />} />
          <Route path="/my-bookings" element={<MyBookings bookings={bookings} currentUser={currentUser} cancelBooking={cancelBooking} />} />
          <Route path="/profile" element={<ProfilePage currentUser={currentUser} bookings={bookings} />} />
          
          {/* Auth Routes */}
          <Route path="/login" element={<AuthPage login={login} register={register} authError={authError} />} />
          
          {/* Admin Routes */}
          <Route path="/admin" element={
            isAdmin ? 
            <AdminDashboard 
              events={events} addEvent={addEvent} updateEvent={updateEvent} deleteEvent={deleteEvent}
              bookings={bookings} updateBookingStatus={updateBookingStatus}
              users={users} deleteUser={deleteUser}
            /> : <NavigateToLogin />
          } />
        </Routes>
      </div>
    </Router>
  );
}

// Map raw API responses (Mongo _id-based) onto the frontend's shape.
function mapEvent(e: any): Event {
  return { ...e, id: e.id ?? e._id };
}
function mapUser(u: any): User {
  return { ...u, id: u.id ?? u._id };
}
function mapBooking(b: any): Booking {
  return { ...b, id: b.id ?? b._id, eventId: b.eventId ?? b.event };
}

// Navbar Component
const Navbar: React.FC<{ currentUser: User | null; isAdmin: boolean; logout: () => void }> = ({ currentUser, isAdmin, logout }) => {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  
  return (
    <nav className="bg-zinc-900 border-b border-zinc-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-500 rounded-xl flex items-center justify-center">
            <Calendar className="w-5 h-5 text-black" />
          </div>
          <span className="font-semibold text-2xl tracking-tighter">Evently</span>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm">
          <Link to="/events" className="hover:text-emerald-400 transition-colors">Browse Events</Link>
          {currentUser && (
            <>
              <Link to="/my-bookings" className="hover:text-emerald-400 transition-colors">My Bookings</Link>
              <Link to="/profile" className="hover:text-emerald-400 transition-colors">Profile</Link>
            </>
          )}
          {isAdmin && <Link to="/admin" className="hover:text-emerald-400 transition-colors">Admin</Link>}
        </div>

        <div className="flex items-center gap-4">
          {!currentUser ? (
            <Link to="/login" className="px-6 py-2.5 bg-white text-black rounded-xl font-medium hover:bg-zinc-200 transition-all text-sm">
              Sign In
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-sm text-zinc-400 hidden md:block">{currentUser.name}</span>
              <button onClick={logout} className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm transition-colors">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

// Home Page
const HomePage: React.FC<{ events: Event[]; loading?: boolean }> = ({ events, loading }) => {
  return (
    <div>
      {/* Hero */}
      <div className="relative h-[620px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-black/60 z-10" />
        <img src="/images/hero.jpg" alt="Hero" className="absolute inset-0 w-full h-full object-cover" />
        
        <div className="relative z-20 text-center px-6 max-w-4xl">
          <div className="inline-block px-4 py-1 rounded-full bg-white/10 backdrop-blur text-sm tracking-[3px] mb-6">PREMIUM EXPERIENCES</div>
          <h1 className="text-7xl font-semibold tracking-tighter mb-6">Discover Extraordinary Events</h1>
          <p className="text-2xl text-zinc-300 mb-10 max-w-xl mx-auto">Connect with inspiring people. Experience unforgettable moments.</p>
          
          <div className="flex gap-4 justify-center">
            <Link to="/events" className="px-10 py-4 bg-emerald-500 hover:bg-emerald-600 transition-colors text-black font-semibold rounded-2xl text-lg flex items-center gap-3">
              Explore Events <ArrowLeft className="rotate-180 w-5 h-5" />
            </Link>
            <Link to="/login" className="px-9 py-4 border border-white/70 hover:bg-white/10 transition-all rounded-2xl text-lg">Join Now</Link>
          </div>
        </div>
      </div>

      {/* Featured Events */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="flex justify-between items-end mb-10">
          <div>
            <div className="text-emerald-500 text-sm tracking-[2px]">CURATED FOR YOU</div>
            <div className="text-5xl font-semibold tracking-tighter">Featured Events</div>
          </div>
          <Link to="/events" className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300">View all <ArrowLeft className="rotate-180" /></Link>
        </div>

        {loading ? (
          <div className="text-zinc-400">Loading events…</div>
        ) : events.length === 0 ? (
          <div className="text-zinc-400">No events yet — check back soon.</div>
        ) : (
        <div className="grid md:grid-cols-3 gap-6">
          {events.slice(0, 3).map(event => (
            <Link key={event.id} to={`/event/${event.id}`} className="group block">
              <div className="overflow-hidden rounded-3xl mb-4 aspect-[16/10] relative">
                <img src={event.image} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                <div className="absolute top-4 right-4 bg-black/70 px-3 py-1 rounded-full text-sm backdrop-blur">{event.category}</div>
              </div>
              <div className="font-semibold text-xl tracking-tight mb-1 group-hover:text-emerald-400 transition-colors">{event.title}</div>
              <div className="text-zinc-400 text-sm">{event.date} • {event.location}</div>
            </Link>
          ))}
        </div>
        )}
      </div>
    </div>
  );
};

// Events Page with Search & Filter
const EventsPage: React.FC<{ 
  events: Event[]; 
  currentUser: User | null; 
  bookEvent: (id: string, method: string) => Promise<boolean> 
}> = ({ events, currentUser, bookEvent }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('date');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const filteredEvents = events
    .filter(e => 
      (e.title.toLowerCase().includes(search.toLowerCase()) || e.description.toLowerCase().includes(search.toLowerCase())) &&
      (categoryFilter === 'All' || e.category === categoryFilter)
    )
    .sort((a, b) => {
      if (sortBy === 'date') return a.date.localeCompare(b.date);
      if (sortBy === 'price') return a.price - b.price;
      return b.registered - a.registered;
    });

  const openPayment = (eventId: string) => {
    if (!currentUser) {
      alert("Please login to book events");
      return;
    }
    setSelectedEventId(eventId);
    setShowPaymentModal(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-9 gap-4">
        <div>
          <div className="uppercase tracking-[3px] text-xs text-emerald-500 mb-1">DISCOVER</div>
          <div className="text-6xl font-semibold tracking-[-3.2px]">Upcoming Events</div>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-4 top-4 w-4 h-4 text-zinc-500" />
            <input 
              type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events..." 
              className="w-full bg-zinc-900 border border-zinc-800 pl-11 py-3.5 rounded-2xl text-sm placeholder:text-zinc-500 focus:outline-none focus:border-emerald-600" 
            />
          </div>
          <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="bg-zinc-900 border border-zinc-800 px-5 py-3.5 rounded-2xl text-sm">
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="bg-zinc-900 border border-zinc-800 px-5 py-3.5 rounded-2xl text-sm">
            <option value="date">Sort by Date</option>
            <option value="price">Sort by Price</option>
            <option value="popular">Most Popular</option>
          </select>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEvents.map(event => (
          <div key={event.id} className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden flex flex-col">
            <div className="relative">
              <img src={event.image} className="h-56 w-full object-cover" alt={event.title} />
              <div className="absolute top-4 right-4 px-4 py-1 text-sm bg-black/80 rounded-full backdrop-blur">{event.category}</div>
            </div>
            
            <div className="p-7 flex-1 flex flex-col">
              <div className="font-semibold text-2xl tracking-tight mb-2 leading-none">{event.title}</div>
              <div className="text-emerald-400 text-sm mb-4">{event.date} at {event.time}</div>
              
              <p className="text-zinc-400 text-[15px] line-clamp-2 flex-1">{event.description}</p>
              
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-zinc-800">
                <div>
                  <div className="text-xl font-semibold">${event.price}</div>
                  <div className="text-xs text-zinc-500">{event.registered}/{event.capacity} registered</div>
                </div>
                
                <div className="flex gap-2">
                  <Link to={`/event/${event.id}`} className="px-5 py-2.5 border border-zinc-700 hover:bg-zinc-800 rounded-2xl text-sm transition">Details</Link>
                  <button onClick={() => openPayment(event.id)} className="px-6 py-2.5 bg-white text-black rounded-2xl text-sm font-medium active:bg-zinc-200">Book Now</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <PaymentModal 
        isOpen={showPaymentModal} 
        onClose={() => setShowPaymentModal(false)} 
        onBook={bookEvent} 
        eventId={selectedEventId!} 
        events={events} 
      />
    </div>
  );
};

// Payment Modal - REAL Payment API Simulation
const PaymentModal: React.FC<{
  isOpen: boolean; onClose: () => void; onBook: (id: string, method: string) => Promise<boolean>;
  eventId: string; events: Event[];
}> = ({ isOpen, onClose, onBook, eventId, events }) => {
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [cardNumber, setCardNumber] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const event = events.find(e => e.id === eventId);

  const handlePayment = async () => {
    if (!event) return;
    setProcessing(true);
    
    // Simulate real API call to payment processor
    await new Promise(resolve => setTimeout(resolve, 1350));
    
    const successResult = await onBook(eventId, paymentMethod);
    
    setProcessing(false);
    
    if (successResult) {
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
        setCardNumber('');
      }, 1700);
    } else {
      alert("Booking failed. Event may be full.");
      onClose();
    }
  };

  if (!isOpen || !event) return null;

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100] p-6">
      <div className="bg-zinc-900 w-full max-w-md rounded-3xl p-8">
        <div className="flex justify-between mb-6">
          <div>
            <div className="text-emerald-400 text-xs tracking-[2px]">SECURE CHECKOUT</div>
            <div className="text-3xl font-semibold tracking-tight">Complete Booking</div>
          </div>
          <button onClick={onClose} className="text-zinc-400">×</button>
        </div>

        {!success ? (
          <>
            <div className="mb-8 bg-zinc-950 p-5 rounded-2xl">
              <div>{event.title}</div>
              <div className="text-4xl font-semibold mt-1 tracking-tighter">${event.price}</div>
            </div>

            <div className="mb-3 text-sm text-zinc-400">PAYMENT METHOD</div>
            <div className="flex gap-3 mb-6">
              {['Credit Card', 'PayPal', 'UPI'].map(method => (
                <button key={method} onClick={() => setPaymentMethod(method)} 
                  className={`flex-1 py-3 rounded-2xl text-sm border transition ${paymentMethod === method ? 'border-emerald-500 bg-emerald-950' : 'border-zinc-800'}`}>
                  {method}
                </button>
              ))}
            </div>

            {paymentMethod === 'Credit Card' && (
              <input value={cardNumber} onChange={e => setCardNumber(e.target.value)} placeholder="4242 4242 4242 4242" 
                className="w-full bg-black border border-zinc-800 py-3.5 px-5 rounded-2xl mb-6 text-sm font-mono" />
            )}

            <button onClick={handlePayment} disabled={processing} 
              className="w-full py-4 bg-emerald-500 disabled:bg-zinc-700 hover:bg-emerald-600 active:bg-emerald-700 transition text-black font-semibold text-lg rounded-2xl flex items-center justify-center gap-2">
              {processing ? "Processing Payment..." : `Pay $${event.price} with ${paymentMethod}`}
            </button>
            <div className="text-center mt-4 text-xs text-zinc-500">Powered by Secure Payment API • Instant Confirmation</div>
          </>
        ) : (
          <div className="py-12 text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mb-6">
              <Check className="text-black w-9 h-9" />
            </div>
            <div className="text-3xl font-semibold tracking-tight">Payment Successful!</div>
            <p className="mt-2 text-zinc-400">Your booking has been confirmed.</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Event Details Page
const EventDetailsPage: React.FC<any> = ({ events, currentUser, bookEvent }) => {
  const [showPayment, setShowPayment] = useState(false);
  const navigate = useNavigate();
  
  // Get ID from URL
  const eventId = window.location.pathname.split('/').pop() || '';
  const event = events.find((e: Event) => e.id === eventId);

  if (!event) return <div className="p-12">Event not found</div>;

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm mb-8 hover:text-emerald-400"><ArrowLeft /> Back</button>
      
      <div className="grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3">
          <img src={event.image} className="rounded-3xl w-full aspect-video object-cover" alt="" />
        </div>
        <div className="lg:col-span-2">
          <div className="uppercase tracking-[3px] text-xs text-emerald-400 mb-1">{event.category}</div>
          <h1 className="font-semibold tracking-[-2.4px] text-6xl leading-none mb-8">{event.title}</h1>
          
          <div className="space-y-4 text-lg">
            <div><span className="text-zinc-400">Date:</span> {event.date}</div>
            <div><span className="text-zinc-400">Time:</span> {event.time}</div>
            <div><span className="text-zinc-400">Location:</span> {event.location}</div>
            <div><span className="text-zinc-400">Price:</span> <span className="font-semibold text-3xl">${event.price}</span></div>
          </div>

          <button onClick={() => currentUser ? setShowPayment(true) : navigate('/login')} 
            className="mt-9 w-full py-4 rounded-2xl bg-emerald-500 text-black font-semibold text-xl active:bg-white">Reserve Your Spot</button>
        </div>
      </div>

      <div className="mt-14 max-w-3xl text-xl text-zinc-300 tracking-tight leading-snug">{event.description}</div>

      <PaymentModal isOpen={showPayment} onClose={() => setShowPayment(false)} onBook={bookEvent} eventId={event.id} events={events} />
    </div>
  );
};

// My Bookings
const MyBookings: React.FC<any> = ({ bookings, currentUser, cancelBooking }) => {
  if (!currentUser) return <div className="p-12 text-center">Please login</div>;
  
  const userBookings = bookings.filter((b: Booking) => b.userEmail === currentUser.email);

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <div className="text-6xl font-semibold tracking-[-3.4px] mb-10">My Bookings</div>
      
      {userBookings.length === 0 ? (
        <div className="text-xl text-zinc-400">No bookings yet. <Link to="/events" className="text-emerald-400">Explore events →</Link></div>
      ) : (
        <div className="space-y-4">
          {userBookings.map((booking: Booking) => (
            <div key={booking.id} className="bg-zinc-900 p-8 rounded-3xl flex items-center justify-between border border-zinc-800">
              <div>
                <div className="font-semibold text-2xl">{booking.eventTitle}</div>
                <div className="text-emerald-400 mt-1">Paid via {booking.paymentMethod} • ${booking.amount}</div>
                <div className="text-sm mt-2 text-zinc-500">Status: <span className="text-white">{booking.status}</span></div>
              </div>
              <button onClick={() => cancelBooking(booking.id)} className="px-7 py-3 border border-red-900 hover:bg-red-950/70 text-red-400 rounded-2xl">Cancel Booking</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Profile Page
const ProfilePage: React.FC<any> = ({ currentUser, bookings }) => {
  if (!currentUser) return null;
  const myBookings = bookings.filter((b: Booking) => b.userEmail === currentUser.email);
  
  return (
    <div className="max-w-3xl mx-auto px-6 py-16">
      <div className="text-6xl tracking-[-3px] font-semibold mb-10">Profile</div>
      <div className="bg-zinc-900 rounded-3xl p-9">
        <div className="text-xl">{currentUser.name}</div>
        <div className="text-emerald-400">{currentUser.email}</div>
        <div className="mt-9 pt-8 border-t text-sm text-zinc-400">You have booked {myBookings.length} events</div>
      </div>
    </div>
  );
};

// Auth Page
const AuthPage: React.FC<{ login: Function; register: Function; authError?: string | null }> = ({ login, register, authError }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    let success = false;

    if (isLogin) {
      success = await login(email, password);
    } else {
      success = await register(name, email, password);
    }
    setSubmitting(false);

    if (success) navigate('/');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="w-full max-w-md bg-zinc-900 p-10 rounded-3xl">
        <div className="font-semibold text-4xl mb-8 tracking-[-1.5px]">{isLogin ? 'Welcome Back' : 'Create Account'}</div>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && <input value={name} onChange={e=>setName(e.target.value)} placeholder="Full Name" required className="bg-black border border-zinc-800 w-full py-4 px-6 rounded-2xl" />}
          <input value={email} onChange={e=>setEmail(e.target.value)} type="email" placeholder="Email Address" required className="bg-black border border-zinc-800 w-full py-4 px-6 rounded-2xl" />
          <input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="Password" required className="bg-black border border-zinc-800 w-full py-4 px-6 rounded-2xl" />
          
          {authError && <div className="text-red-400 text-sm bg-red-950/40 border border-red-900/60 rounded-xl px-4 py-3">{authError}</div>}

          <button disabled={submitting} className="mt-4 py-4 bg-white w-full text-black font-semibold rounded-2xl text-lg active:bg-zinc-200 disabled:opacity-60">
            {submitting ? 'Please wait…' : (isLogin ? 'Sign In' : 'Create Account')}
          </button>
        </form>
        
        <div className="text-center text-sm mt-8 text-zinc-400">Admin: admin@events.com / admin123</div>
        <button onClick={() => setIsLogin(!isLogin)} className="block mx-auto mt-4 text-emerald-400 text-sm">
          {isLogin ? "Don't have an account? Register" : "Already registered? Login"}
        </button>
      </div>
    </div>
  );
};

// Admin Dashboard - Full featured with Payment Methods Displayed
const AdminDashboard: React.FC<any> = ({ events, addEvent, updateEvent, deleteEvent, bookings, updateBookingStatus, users, deleteUser }) => {
  const [activeTab, setActiveTab] = useState<'dashboard'|'events'|'bookings'|'users'>('dashboard');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  const totalBookings = bookings.length;
  const totalRevenue = bookings.reduce((sum: number, b: Booking) => sum + b.amount, 0);

  const openEdit = (event: Event) => {
    setEditingEvent(event);
    setShowEditModal(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      <div className="flex justify-between items-center mb-9">
        <div className="text-6xl font-semibold tracking-[-2.6px]">Admin Dashboard</div>
        <button onClick={() => setShowAddModal(true)} className="flex items-center px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-black rounded-2xl font-medium"><Plus className="mr-2" /> Add Event</button>
      </div>

      <div className="flex gap-px mb-8 bg-zinc-900 p-1 rounded-2xl w-fit">
        {['dashboard','events','bookings','users'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab as any)} className={`px-8 py-2.5 rounded-[14px] capitalize text-sm ${activeTab === tab ? 'bg-zinc-800' : ''}`}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === 'dashboard' && (
        <div className="grid md:grid-cols-4 gap-4">
          <StatCard label="Total Events" value={events.length} />
          <StatCard label="Total Users" value={users.length} />
          <StatCard label="Total Bookings" value={totalBookings} />
          <StatCard label="Revenue" value={`$${totalRevenue}`} />
        </div>
      )}

      {activeTab === 'events' && (
        <div>
          <div className="flex justify-between mb-6 items-center">
            <div className="text-xl">Manage Events — <span className="text-emerald-400">Add / Edit / Delete</span></div>
            <div className="text-xs px-4 py-1 bg-zinc-800 rounded-full text-zinc-400">Click EDIT to upload or change image</div>
          </div>
          <div className="space-y-4">
            {events.map((event: Event) => (
              <div key={event.id} className="flex justify-between bg-zinc-900 p-7 rounded-3xl items-center">
                <div>
                  <div className="font-medium text-xl">{event.title}</div>
                  <div className="text-emerald-400 mt-1">${event.price} • {event.date} • {event.capacity} seats</div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => openEdit(event)} className="px-6 py-2.5 text-sm border border-emerald-600 hover:bg-emerald-950 rounded-2xl flex items-center gap-2 text-emerald-400 font-medium"><Edit2 className="w-4 h-4" /> EDIT EVENT</button>
                  <button onClick={() => deleteEvent(event.id).catch((err: any) => alert(err?.message || 'Failed to delete event.'))} className="px-6 py-2.5 text-sm border border-red-900/60 text-red-400 rounded-2xl flex items-center gap-2 hover:bg-red-950/40"><Trash2 className="w-4 h-4" /> Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'bookings' && (
        <div>
          <div className="text-xl mb-7">Booked Events by Users — Payment Methods Displayed</div>
          {bookings.length === 0 ? (
            <div className="text-zinc-400 py-6">No bookings yet.</div>
          ) : (
            bookings.map((b: Booking) => (
              <div key={b.id} className="bg-zinc-900 p-7 flex justify-between mb-3 rounded-3xl items-center">
                <div>
                  <div className="font-semibold text-xl">{b.eventTitle}</div>
                  <div className="text-sm text-zinc-400 mt-0.5">Booked by {b.userEmail}</div>
                  <div className="text-xs mt-1 text-emerald-400">Paid via {b.paymentMethod}</div>
                </div>
                <div className="flex items-center gap-5">
                  <div className="font-mono text-emerald-400 text-xl">${b.amount}</div>
                  <div className={`px-5 py-px rounded-full text-xs tracking-widest ${b.status === 'Approved' ? 'bg-emerald-900 text-emerald-300' : b.status === 'Rejected' ? 'bg-red-950 text-red-300' : 'bg-zinc-800'}`}>{b.status}</div>
                  {b.status === 'Pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => updateBookingStatus(b.id, 'Approved').catch((err: any) => alert(err?.message || 'Failed to approve booking.'))} className="text-emerald-400 hover:bg-zinc-800 px-4 py-2 rounded-xl border border-emerald-900"><Check className="w-4 h-4" /></button>
                      <button onClick={() => updateBookingStatus(b.id, 'Rejected').catch((err: any) => alert(err?.message || 'Failed to reject booking.'))} className="text-red-400 hover:bg-zinc-800 px-4 py-2 rounded-xl border border-red-900"><X className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="text-xl mb-3">Registered Users ({users.length})</div>
          {users.length === 0 ? (
            <div className="text-zinc-400 py-6">No users found.</div>
          ) : (
            users.map((u: User) => (
              <div key={u.id} className="flex justify-between bg-zinc-900 p-7 rounded-3xl items-center">
                <div>
                  <div className="font-medium">{u.name} {u.role === 'admin' && <span className="text-xs ml-2 text-emerald-400">(ADMIN)</span>}</div>
                  <div className="text-sm text-zinc-400 mt-0.5">{u.email}</div>
                </div>
                {u.role !== 'admin' && <button onClick={() => deleteUser(u.id).catch((err: any) => alert(err?.message || 'Failed to delete user.'))} className="text-red-400 hover:bg-zinc-800 p-2 rounded-xl"><Trash2 className="w-4 h-4" /></button>}
              </div>
            ))
          )}
        </div>
      )}

      <AddEventModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} onAdd={addEvent} />
      <EditEventModal 
        isOpen={showEditModal} 
        onClose={() => { setShowEditModal(false); setEditingEvent(null); }} 
        onUpdate={updateEvent} 
        event={editingEvent} 
      />
    </div>
  );
};

const StatCard = ({ label, value }: any) => (
  <div className="bg-zinc-900 px-7 py-8 rounded-3xl">
    <div className="text-sm text-zinc-400">{label}</div>
    <div className="text-5xl font-semibold tracking-tighter mt-1">{value}</div>
  </div>
);

const emptyEventForm = { title: '', description: '', date: '', time: '', location: '', category: 'Conference', price: 99, capacity: 100, image: '' };

const AddEventModal: React.FC<any> = ({ isOpen, onClose, onAdd }) => {
  const [form, setForm] = useState(emptyEventForm);

  React.useEffect(() => {
    if (isOpen) setForm(emptyEventForm); // reset every time the modal is (re)opened
  }, [isOpen]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[110] bg-black/90 flex items-center justify-center p-6">
      <div className="bg-zinc-900 p-8 rounded-3xl w-full max-w-lg">
        <div className="text-3xl tracking-tight mb-8">Add New Event</div>
        <input placeholder="Title" className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} />
        <textarea placeholder="Description" className="input h-24 mt-3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} />
        <div className="grid grid-cols-2 gap-3 mt-3">
          <input type="date" className="input" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} />
          <input type="time" className="input" value={form.time} onChange={e=>setForm({...form,time:e.target.value})} />
        </div>
        <input placeholder="Location" className="input mt-3" value={form.location} onChange={e=>setForm({...form,location:e.target.value})} />
        
        <div className="flex gap-3 mt-4">
          <input type="number" placeholder="Price" className="input flex-1" value={form.price} onChange={e=>setForm({...form,price:+e.target.value})} />
          <input type="number" placeholder="Capacity" className="input flex-1" value={form.capacity} onChange={e=>setForm({...form,capacity:+e.target.value})} />
        </div>

        <div className="mt-4">
          <div className="text-sm text-zinc-300 mb-2 font-medium">EVENT IMAGE — Upload Custom Photo</div>
          {form.image && (
            <img src={form.image} alt="Event preview" className="w-full h-40 object-cover rounded-2xl mb-3 border border-zinc-800" />
          )}
          <label className="block w-full cursor-pointer">
            <div className="border-2 border-dashed border-zinc-700 hover:border-emerald-600 transition-colors py-8 px-5 rounded-2xl text-center bg-zinc-950">
              <div className="text-emerald-400 mb-1">📁 Click to Upload Image</div>
              <div className="text-xs text-zinc-500">JPG, PNG supported • Recommended: 1200×630px</div>
            </div>
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    setForm({...form, image: ev.target?.result as string});
                  };
                  reader.readAsDataURL(file);
                }
              }} 
            />
          </label>
          {form.image && form.image.startsWith('data:') && (
            <div className="mt-2 text-xs text-emerald-400">✓ Custom image uploaded successfully</div>
          )}
        </div>
        
        <button onClick={async () => {
          if (!form.title || !form.date) { alert('Please fill in at least a title and date.'); return; }
          try {
            await onAdd({ ...form, image: form.image || '/images/event1.jpg' });
            onClose();
          } catch (err: any) {
            alert(err?.message || 'Failed to create event. Please check your connection and try again.');
          }
        }} className="mt-7 w-full py-3.5 rounded-2xl bg-emerald-500 text-black font-medium">Create Event</button>
        <button onClick={onClose} className="mt-3 w-full text-sm text-zinc-400">Cancel</button>
      </div>
    </div>
  );
};

const EditEventModal: React.FC<any> = ({ isOpen, onClose, onUpdate, event }) => {
  const [form, setForm] = useState<Event | null>(null);

  React.useEffect(() => {
    if (event) setForm(event);
  }, [event]);

  if (!isOpen || !form) return null;

  const handleSave = async () => {
    try {
      await onUpdate(form);
      onClose();
    } catch (err: any) {
      alert(err?.message || 'Failed to save changes. Please check your connection and try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/90 flex items-center justify-center p-6">
      <div className="bg-zinc-900 p-8 rounded-3xl w-full max-w-lg">
        <div className="text-3xl tracking-tight mb-8">Edit Event</div>
        <input placeholder="Title" className="input" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} />
        <textarea placeholder="Description" className="input h-24 mt-3" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} />
        <div className="grid grid-cols-2 gap-3 mt-3">
          <input type="date" className="input" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} />
          <input type="time" className="input" value={form.time} onChange={e=>setForm({...form,time:e.target.value})} />
        </div>
        <input placeholder="Location" className="input mt-3" value={form.location} onChange={e=>setForm({...form,location:e.target.value})} />
        
        <div className="flex gap-3 mt-4">
          <input type="number" placeholder="Price" className="input flex-1" value={form.price} onChange={e=>setForm({...form,price:+e.target.value})} />
          <input type="number" placeholder="Capacity" className="input flex-1" value={form.capacity} onChange={e=>setForm({...form,capacity:+e.target.value})} />
        </div>

        <div className="mt-4">
          <div className="text-sm text-zinc-300 mb-2 font-medium">EVENT IMAGE — Upload Custom Photo</div>
          {form.image && (
            <img src={form.image} alt="Event preview" className="w-full h-40 object-cover rounded-2xl mb-3 border border-zinc-800" />
          )}
          <label className="block w-full cursor-pointer">
            <div className="border-2 border-dashed border-zinc-700 hover:border-emerald-600 transition-colors py-8 px-5 rounded-2xl text-center bg-zinc-950">
              <div className="text-emerald-400 mb-1">📁 Click to Upload Image</div>
              <div className="text-xs text-zinc-500">JPG, PNG supported • Recommended: 1200×630px</div>
            </div>
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    setForm({...form, image: ev.target?.result as string});
                  };
                  reader.readAsDataURL(file);
                }
              }} 
            />
          </label>
          {form.image && form.image.startsWith('data:') && (
            <div className="mt-2 text-xs text-emerald-400">✓ Custom image uploaded successfully</div>
          )}
        </div>
        
        <button onClick={handleSave} className="mt-7 w-full py-3.5 rounded-2xl bg-emerald-500 text-black font-medium">Save Changes</button>
        <button onClick={onClose} className="mt-3 w-full text-sm text-zinc-400">Cancel</button>
      </div>
    </div>
  );
};

const NavigateToLogin = () => { const nav = useNavigate(); React.useEffect(() => { nav('/login'); }, []); return null; };

export default App;
