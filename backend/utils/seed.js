require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Department = require('../models/Department');
const Issue = require('../models/Issue');
const IssueHistory = require('../models/IssueHistory');
const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');

const seedData = async ({ reset = true } = {}) => {
  if (reset) {
    await Promise.all([
      User.deleteMany({}),
      Department.deleteMany({}),
      Issue.deleteMany({}),
      IssueHistory.deleteMany({}),
      Notification.deleteMany({}),
      Feedback.deleteMany({}),
    ]);
  } else {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) return false;
  }

  const salt = await bcrypt.genSalt(12);
  const hashPassword = (pw) => bcrypt.hash(pw, salt);

  const departments = await Department.insertMany([
    {
      name: 'Roads & Public Works',
      supportedCategories: ['Road Damage / Potholes', 'Public Property Damage'],
      description: 'Maintains city streets, sidewalks, bridges, and public facilities.',
      active: true,
    },
    {
      name: 'Sanitation & Waste Management',
      supportedCategories: ['Garbage Collection', 'Drainage Problems'],
      description: 'Handles waste collection, storm drains, and neighborhood sanitation.',
      active: true,
    },
    {
      name: 'Water & Sewerage Board',
      supportedCategories: ['Water Leakage', 'Drainage Problems'],
      description: 'Repairs water mains, supply pipelines, and sewer lines.',
      active: true,
    },
    {
      name: 'Streetlight & Electrical Utility',
      supportedCategories: ['Streetlight Problems', 'Electricity Problems', 'Other'],
      description: 'Maintains public lighting, traffic signals, and municipal power lines.',
      active: true,
    },
  ]);

  const adminUser = await User.create({
    name: 'Elena Vance (City Admin)',
    email: 'admin@smartcity.gov',
    passwordHash: await hashPassword('Admin@1234'),
    role: 'admin',
    phone: '+1-555-0100',
  });

  const staff1 = await User.create({
    name: 'Marcus Chen',
    email: 'staff.roads@smartcity.gov',
    passwordHash: await hashPassword('Staff@1234'),
    role: 'staff',
    department: departments[0]._id,
    phone: '+1-555-0101',
  });

  const staff2 = await User.create({
    name: 'Priya Nair',
    email: 'staff.water@smartcity.gov',
    passwordHash: await hashPassword('Staff@1234'),
    role: 'staff',
    department: departments[2]._id,
    phone: '+1-555-0102',
  });

  const citizen1 = await User.create({
    name: 'Jordan Taylor',
    email: 'citizen@smartcity.gov',
    passwordHash: await hashPassword('Citizen@1234'),
    role: 'citizen',
    phone: '+1-555-0201',
  });

  const citizen2 = await User.create({
    name: 'Aisha Patel',
    email: 'aisha@smartcity.gov',
    passwordHash: await hashPassword('Citizen@1234'),
    role: 'citizen',
    phone: '+1-555-0202',
  });

  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

  const issue1 = await Issue.create({
    trackingId: 'SCR-2026-A104F2',
    title: 'Deep pothole near Central Avenue Bus Stop',
    description:
      'A large pothole approximately 2 feet wide has formed in the right lane near Central Avenue bus bay, causing vehicles to swerve sharply.',
    category: 'Road Damage / Potholes',
    status: 'Resolved',
    priority: 'High',
    location: {
      type: 'Point',
      coordinates: [-74.006, 40.7128],
      address: '240 Central Avenue, Downtown',
      area: 'Downtown District',
    },
    reporter: citizen1._id,
    department: departments[0]._id,
    assignedStaff: staff1._id,
    supporters: [citizen1._id, citizen2._id],
    progressNotes: [
      {
        note: 'Crew dispatched with asphalt cold-patch and resurfacing roller.',
        addedBy: staff1._id,
        createdAt: daysAgo(3),
      },
    ],
    resolutionEvidence: {
      notes: 'Pothole excavated, compacted, and resurfaced with hot-mix asphalt.',
      photos: [],
      submittedBy: staff1._id,
      submittedAt: daysAgo(2),
      approvalStatus: 'Approved',
      reviewedBy: adminUser._id,
      reviewNote: 'Verified inspection photo and smoothness test.',
      reviewedAt: daysAgo(2),
    },
    createdAt: daysAgo(6),
    resolvedAt: daysAgo(2),
  });

  const issue2 = await Issue.create({
    trackingId: 'SCR-2026-B209C8',
    title: 'Broken water main leaking onto Oak Street',
    description:
      'Continuous clean water seepage coming from the pavement seam near Oak Street Elementary. Pressure in adjacent homes has dropped.',
    category: 'Water Leakage',
    status: 'In Progress',
    priority: 'Critical',
    location: {
      type: 'Point',
      coordinates: [-73.998, 40.718],
      address: '88 Oak Street, Midtown East',
      area: 'Midtown East',
    },
    reporter: citizen2._id,
    department: departments[2]._id,
    assignedStaff: staff2._id,
    supporters: [citizen1._id],
    progressNotes: [
      {
        note: 'Main valve isolated; replacement pipe collar ordered and excavation underway.',
        addedBy: staff2._id,
        createdAt: daysAgo(1),
      },
    ],
    createdAt: daysAgo(4),
  });

  const issue3 = await Issue.create({
    trackingId: 'SCR-2026-C317E1',
    title: 'Four consecutive streetlights out along Harbor Walk',
    description:
      'Streetlight poles #14 through #17 have been dark for three nights, creating a dark pedestrian corridor.',
    category: 'Streetlight Problems',
    status: 'Verified',
    priority: 'High',
    location: {
      type: 'Point',
      coordinates: [-74.012, 40.706],
      address: 'Harbor Walk Promenade, South Pier',
      area: 'Harbor Zone',
    },
    reporter: citizen1._id,
    createdAt: daysAgo(2),
  });

  const issue4 = await Issue.create({
    trackingId: 'SCR-2026-D442A9',
    title: 'Overflowing recycling bins at Maple Park Entrance',
    description:
      'Public waste and recycling containers have not been cleared since Tuesday and litter is blowing into the park.',
    category: 'Garbage Collection',
    status: 'Submitted',
    priority: 'Medium',
    location: {
      type: 'Point',
      coordinates: [-73.992, 40.722],
      address: 'Maple Park North Gate, Greenbelt',
      area: 'Greenbelt Ward',
    },
    reporter: citizen1._id,
    createdAt: daysAgo(1),
  });

  await IssueHistory.insertMany([
    {
      issue: issue1._id,
      actor: citizen1._id,
      oldStatus: null,
      newStatus: 'Submitted',
      note: 'Complaint submitted by citizen.',
      timestamp: daysAgo(6),
    },
    {
      issue: issue1._id,
      actor: adminUser._id,
      oldStatus: 'Submitted',
      newStatus: 'Verified',
      note: 'Verified hazard on arterial transit route.',
      timestamp: daysAgo(5),
    },
    {
      issue: issue1._id,
      actor: adminUser._id,
      oldStatus: 'Verified',
      newStatus: 'Assigned',
      note: 'Assigned to Marcus Chen (Roads & Public Works).',
      timestamp: daysAgo(4),
    },
    {
      issue: issue1._id,
      actor: staff1._id,
      oldStatus: 'Assigned',
      newStatus: 'In Progress',
      note: 'Crew dispatched with asphalt cold-patch and resurfacing roller.',
      timestamp: daysAgo(3),
    },
    {
      issue: issue1._id,
      actor: staff1._id,
      oldStatus: 'In Progress',
      newStatus: 'Resolved',
      note: 'Pothole excavated, compacted, and resurfaced with hot-mix asphalt.',
      timestamp: daysAgo(2),
    },
    {
      issue: issue2._id,
      actor: citizen2._id,
      oldStatus: null,
      newStatus: 'Submitted',
      note: 'Complaint submitted by citizen.',
      timestamp: daysAgo(4),
    },
    {
      issue: issue2._id,
      actor: adminUser._id,
      oldStatus: 'Submitted',
      newStatus: 'Assigned',
      note: 'Escalated to Water & Sewerage Board emergency crew.',
      timestamp: daysAgo(3),
    },
    {
      issue: issue2._id,
      actor: staff2._id,
      oldStatus: 'Assigned',
      newStatus: 'In Progress',
      note: 'Main valve isolated; excavation underway.',
      timestamp: daysAgo(1),
    },
    {
      issue: issue3._id,
      actor: citizen1._id,
      oldStatus: null,
      newStatus: 'Submitted',
      note: 'Complaint submitted by citizen.',
      timestamp: daysAgo(2),
    },
    {
      issue: issue3._id,
      actor: adminUser._id,
      oldStatus: 'Submitted',
      newStatus: 'Verified',
      note: 'Confirmed electrical outage on lighting circuit 4B.',
      timestamp: daysAgo(1),
    },
    {
      issue: issue4._id,
      actor: citizen1._id,
      oldStatus: null,
      newStatus: 'Submitted',
      note: 'Complaint submitted by citizen.',
      timestamp: daysAgo(1),
    },
  ]);

  await Feedback.create({
    issue: issue1._id,
    user: citizen1._id,
    rating: 5,
    comment: 'Quick turnaround and very smooth road patch!',
  });

  await Notification.insertMany([
    {
      recipient: citizen1._id,
      issue: issue1._id,
      message: 'Your complaint "Deep pothole near Central Avenue Bus Stop" (SCR-2026-A104F2) has been resolved.',
      isRead: false,
    },
    {
      recipient: citizen1._id,
      issue: issue3._id,
      message: 'Your complaint "Four consecutive streetlights out along Harbor Walk" (SCR-2026-C317E1) has been verified.',
      isRead: false,
    },
  ]);

  return true;
};

if (require.main === module) {
  connectDB()
    .then(() => seedData({ reset: true }))
    .then(() => {
      console.log('Seed complete! Demo accounts:');
      console.log('  Admin:   admin@smartcity.gov / Admin@1234');
      console.log('  Staff 1: staff.roads@smartcity.gov / Staff@1234');
      console.log('  Staff 2: staff.water@smartcity.gov / Staff@1234');
      console.log('  Citizen: citizen@smartcity.gov / Citizen@1234');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedData };
