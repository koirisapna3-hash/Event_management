// Base URL of the backend API. Set VITE_API_URL in a .env file when the
// backend runs somewhere other than http://localhost:5000 (e.g. in production).
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined)
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(`Could not reach the server at ${API_URL}. Is the backend running?`, 0);
  }

  // No content (e.g. some DELETE responses could be empty) — guard against empty body parse errors.
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),

  // Events
  getEvents: () => request('/events'),
  createEvent: (event: any) => request('/events', { method: 'POST', body: JSON.stringify(event) }),
  updateEvent: (id: string, event: any) => request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(event) }),
  deleteEvent: (id: string) => request(`/events/${id}`, { method: 'DELETE' }),

  // Bookings
  getMyBookings: () => request('/bookings/my'),
  getAllBookings: () => request('/bookings'),
  createBooking: (eventId: string, paymentMethod: string) =>
    request('/bookings', { method: 'POST', body: JSON.stringify({ eventId, paymentMethod }) }),
  cancelBooking: (id: string) => request(`/bookings/${id}`, { method: 'DELETE' }),
  updateBookingStatus: (id: string, status: 'Approved' | 'Rejected') =>
    request(`/bookings/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),

  // Users (admin)
  getUsers: () => request('/users'),
  deleteUser: (id: string) => request(`/users/${id}`, { method: 'DELETE' })
};
