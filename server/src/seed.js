import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Event from './models/Event.js';

const sampleEvents = [
  {
    title: 'Innovate Global Summit 2025',
    description: 'Join industry leaders for the premier technology and innovation summit. Network with experts and explore cutting-edge developments.',
    date: '2025-02-15',
    time: '09:00',
    location: 'Downtown Convention Center, NYC',
    category: 'Conference',
    price: 149,
    capacity: 500,
    registered: 342,
    image: '/images/hero.jpg'
  },
  {
    title: 'Tech Leadership Conference',
    description: 'Inspiring talks from visionary leaders on the future of technology, leadership strategies, and market disruption.',
    date: '2025-02-22',
    time: '10:00',
    location: 'Grand Ballroom, San Francisco',
    category: 'Conference',
    price: 199,
    capacity: 300,
    registered: 198,
    image: '/images/event1.jpg'
  },
  {
    title: 'Summer Music Festival',
    description: 'Experience an unforgettable evening of live music under the stars. Featuring top artists and incredible performances.',
    date: '2025-03-08',
    time: '18:00',
    location: 'Riverside Park, Austin',
    category: 'Festival',
    price: 89,
    capacity: 2000,
    registered: 1245,
    image: '/images/event2.jpg'
  },
  {
    title: 'Innovation Strategies Workshop',
    description: 'Interactive workshop focused on collaborative frameworks and market disruption strategies for business growth.',
    date: '2025-03-14',
    time: '14:00',
    location: 'Innovation Hub, Chicago',
    category: 'Workshop',
    price: 75,
    capacity: 80,
    registered: 64,
    image: '/images/event3.jpg'
  }
];

export async function seedDatabase() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@events.com').toLowerCase().trim();

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
    await User.create({
      name: process.env.ADMIN_NAME || 'Admin',
      email: adminEmail,
      password: passwordHash,
      role: 'admin'
    });
    console.log(`[seed] created default admin account (${adminEmail})`);
  }

  const eventCount = await Event.countDocuments();
  if (eventCount === 0) {
    await Event.insertMany(sampleEvents);
    console.log(`[seed] inserted ${sampleEvents.length} sample events`);
  }
}
