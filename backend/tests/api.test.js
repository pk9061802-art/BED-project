const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_smart_city_reporter_2026';

const app = require('../app');
const User = require('../models/User');
const Issue = require('../models/Issue');

let mongod;
let adminToken;
let staffToken;
let citizenToken;
let citizen2Token;
let departmentId;
let staffId;
let createdIssueId;
let createdTrackingId;

// Minimal valid 1x1 PNG buffer for upload tests
const SAMPLE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

describe('Smart City Problem Reporter API Integration Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await mongoose.connect(uri);
    await Issue.syncIndexes();

    const salt = await bcrypt.genSalt(10);
    const adminHash = await bcrypt.hash('Admin@1234', salt);
    await User.create({
      name: 'System Admin',
      email: 'admin@test.gov',
      passwordHash: adminHash,
      role: 'admin',
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('Registers citizens securely and prevents role escalation', async () => {
    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Citizen One',
      email: 'citizen1@test.com',
      password: 'Password123',
      role: 'admin', // Attempted escalation must be ignored
    });
    assert.equal(res1.status, 201);
    assert.equal(res1.body.user.role, 'citizen');
    assert.equal(res1.body.user.passwordHash, undefined);
    citizenToken = res1.body.token;

    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Citizen Two',
      email: 'citizen2@test.com',
      password: 'Password123',
    });
    assert.equal(res2.status, 201);
    citizen2Token = res2.body.token;
  });

  it('Logs in admin and verifies /api/auth/me', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@test.gov',
      password: 'Admin@1234',
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.user.role, 'admin');
    adminToken = loginRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'admin@test.gov');
  });

  it('Admin creates Department and Staff user', async () => {
    const deptRes = await request(app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Roads & Bridges',
        supportedCategories: ['Road Damage / Potholes'],
        description: 'Pavement repair division',
      });
    assert.equal(deptRes.status, 201);
    departmentId = deptRes.body.department._id;

    const staffRes = await request(app)
      .post('/api/users/staff')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Field Engineer',
        email: 'staff@test.gov',
        password: 'StaffPassword123',
        departmentId,
      });
    assert.equal(staffRes.status, 201);
    assert.equal(staffRes.body.user.role, 'staff');
    staffId = staffRes.body.user._id;

    const staffLogin = await request(app).post('/api/auth/login').send({
      email: 'staff@test.gov',
      password: 'StaffPassword123',
    });
    assert.equal(staffLogin.status, 200);
    staffToken = staffLogin.body.token;
  });

  it('Citizen submits complaint with image & GeoJSON coordinates, rejects invalid file types', async () => {
    const badFileRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${citizenToken}`)
      .field('title', 'Bad attachment test')
      .field('description', 'Testing rejection of non-image file upload.')
      .field('category', 'Road Damage / Potholes')
      .field('address', '100 Main St')
      .field('longitude', '-74.006')
      .field('latitude', '40.7128')
      .attach('photos', Buffer.from('not-an-image'), {
        filename: 'script.txt',
        contentType: 'text/plain',
      });
    assert.equal(badFileRes.status, 400);

    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${citizenToken}`)
      .field('title', 'Large pothole on 5th Avenue')
      .field('description', 'Severe asphalt collapse near bus shelter affecting traffic.')
      .field('category', 'Road Damage / Potholes')
      .field('address', '500 5th Avenue, Midtown')
      .field('area', 'Midtown')
      .field('longitude', '-74.006')
      .field('latitude', '40.7128')
      .attach('photos', SAMPLE_PNG, {
        filename: 'pothole.png',
        contentType: 'image/png',
      });

    assert.equal(res.status, 201);
    assert.ok(res.body.issue.trackingId.startsWith('SCR-'));
    assert.deepEqual(res.body.issue.location.coordinates, [-74.006, 40.7128]);
    assert.equal(res.body.issue.photos.length, 1);

    createdIssueId = res.body.issue._id;
    createdTrackingId = res.body.issue.trackingId;
  });

  it('Queries nearby complaints using MongoDB 2dsphere index', async () => {
    const res = await request(app).get(
      '/api/issues/nearby?lat=40.7130&lng=-74.0058&radius=1500&category=Road%20Damage%20%2F%20Potholes'
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.issues.length, 1);
    assert.equal(res.body.issues[0].trackingId, createdTrackingId);
  });

  it('Enforces RBAC and object-level access control', async () => {
    const otherCitizenRes = await request(app)
      .get(`/api/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${citizen2Token}`);
    assert.equal(otherCitizenRes.status, 403);

    const unassignedStaffRes = await request(app)
      .get(`/api/issues/${createdIssueId}`)
      .set('Authorization', `Bearer ${staffToken}`);
    assert.equal(unassignedStaffRes.status, 403);

    const citizenAnalyticsRes = await request(app)
      .get('/api/analytics/overview')
      .set('Authorization', `Bearer ${citizenToken}`);
    assert.equal(citizenAnalyticsRes.status, 403);
  });

  it('Executes full lifecycle: verify -> assign -> progress -> resolve -> approve -> feedback -> reopen', async () => {
    // 1. Admin verifies & sets priority
    const verifyRes = await request(app)
      .patch(`/api/issues/${createdIssueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Verified', priority: 'High', note: 'Verified via street cam' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.issue.status, 'Verified');

    // 2. Admin assigns department & staff
    const assignRes = await request(app)
      .patch(`/api/issues/${createdIssueId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ departmentId, staffId, note: 'Dispatch patching crew' });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.issue.status, 'Assigned');

    // 3. Assigned staff updates progress
    const progressRes = await request(app)
      .post(`/api/issues/${createdIssueId}/progress`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ note: 'Crew on site, excavating damaged section.' });
    assert.equal(progressRes.status, 200);
    assert.equal(progressRes.body.issue.status, 'In Progress');

    // 4. Assigned staff submits resolution evidence with photo
    const resolveRes = await request(app)
      .post(`/api/issues/${createdIssueId}/resolve`)
      .set('Authorization', `Bearer ${staffToken}`)
      .field('notes', 'Resurfaced with hot asphalt and compacted.')
      .attach('photos', SAMPLE_PNG, {
        filename: 'fixed.png',
        contentType: 'image/png',
      });
    assert.equal(resolveRes.status, 200);
    assert.equal(resolveRes.body.issue.status, 'Resolved');
    assert.equal(resolveRes.body.issue.resolutionEvidence.approvalStatus, 'Pending');

    // 5. Admin approves resolution evidence
    const approveRes = await request(app)
      .patch(`/api/issues/${createdIssueId}/resolution-review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'Approved', reviewNote: 'Looks clean' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.issue.resolutionEvidence.approvalStatus, 'Approved');

    // 6. Citizen submits feedback
    const fbRes = await request(app)
      .post('/api/feedback')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ issueId: createdIssueId, rating: 5, comment: 'Great work!' });
    assert.equal(fbRes.status, 201);

    // 7. Public tracking endpoint verifies timeline & privacy
    const trackRes = await request(app).get(`/api/issues/track/${createdTrackingId}`);
    assert.equal(trackRes.status, 200);
    assert.equal(trackRes.body.issue.reporter, undefined);
    assert.ok(trackRes.body.history.length >= 5);
    assert.equal(trackRes.body.feedback.length, 1);

    // 8. Citizen reopens resolved complaint
    const reopenRes = await request(app)
      .post(`/api/issues/${createdIssueId}/reopen`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ reason: 'Edge of patch sank slightly after rain.' });
    assert.equal(reopenRes.status, 200);
    assert.equal(reopenRes.body.issue.status, 'Reopened');
  });

  it('Verifies dynamic analytics, notifications, and contact endpoints', async () => {
    const [pubStats, ovStats, catStats, monStats, deptStats, notifRes, contactRes] =
      await Promise.all([
        request(app).get('/api/analytics/public'),
        request(app)
          .get('/api/analytics/overview')
          .set('Authorization', `Bearer ${adminToken}`),
        request(app)
          .get('/api/analytics/categories')
          .set('Authorization', `Bearer ${adminToken}`),
        request(app)
          .get('/api/analytics/monthly')
          .set('Authorization', `Bearer ${adminToken}`),
        request(app)
          .get('/api/analytics/departments')
          .set('Authorization', `Bearer ${adminToken}`),
        request(app)
          .get('/api/notifications')
          .set('Authorization', `Bearer ${citizenToken}`),
        request(app).post('/api/contact').send({
          name: 'Resident',
          email: 'res@test.com',
          subject: 'General Question',
          message: 'How can I volunteer for neighborhood cleanups?',
        }),
      ]);

    assert.equal(pubStats.status, 200);
    assert.equal(pubStats.body.stats.totalComplaints, 1);

    assert.equal(ovStats.status, 200);
    assert.equal(ovStats.body.overview.reopened, 1);

    assert.equal(catStats.status, 200);
    assert.ok(catStats.body.categories.length === 8);

    assert.equal(monStats.status, 200);
    assert.equal(monStats.body.monthly.length, 6);

    assert.equal(deptStats.status, 200);
    assert.equal(deptStats.body.departments[0].totalAssigned, 1);

    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.unreadCount >= 4);

    assert.equal(contactRes.status, 201);
  });
});
