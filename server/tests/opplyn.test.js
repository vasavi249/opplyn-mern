import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { computeFollowUpIndicator } from '../src/utils/followUpStatus.js';

let mongoServer;
let app;
let token;
let appId1;
let appId2;
let followUpId;
let interviewId;
let prepId;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Opplyn MERN API Integration Tests', () => {
  it('registers, logs in, and updates user profile', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Candidate',
        email: 'candidate@opplyn.test',
        password: 'password123',
        targetRole: 'MERN Stack Engineer',
      })
      .expect(201);

    assert.equal(regRes.body.success, true);
    assert.ok(regRes.body.token);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'candidate@opplyn.test', password: 'password123' })
      .expect(200);

    token = loginRes.body.token;

    const profRes = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ defaultFollowUpDays: 5, targetLocation: 'Bengaluru / Remote' })
      .expect(200);

    assert.equal(profRes.body.user.defaultFollowUpDays, 5);
    assert.equal(profRes.body.user.targetLocation, 'Bengaluru / Remote');
  });

  it('creates applications, records statusHistory, and prevents duplicate history on unchanged status', async () => {
    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Frigga Cloud Labs',
        jobRole: 'MERN Stack Developer',
        appliedDate: '2026-12-01',
        status: 'Application Submitted',
        statusNote: 'Submitted resume & portfolio',
        priority: 'High',
      })
      .expect(201);

    appId1 = createRes.body.application._id;
    assert.equal(createRes.body.application.statusHistory.length, 1);
    assert.equal(createRes.body.application.statusHistory[0].status, 'Application Submitted');

    // Update non-status field with same status -> should NOT add duplicate statusHistory entry
    const sameStatusRes = await request(app)
      .put(`/api/applications/${appId1}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'Application Submitted',
        location: 'Hybrid - Bengaluru',
      })
      .expect(200);

    assert.equal(sameStatusRes.body.application.statusHistory.length, 1);

    // Update status -> should append statusHistory entry
    const nextStatusRes = await request(app)
      .put(`/api/applications/${appId1}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        status: 'Interview Scheduled',
        statusNote: 'Technical round confirmed',
      })
      .expect(200);

    assert.equal(nextStatusRes.body.application.statusHistory.length, 2);
    assert.equal(nextStatusRes.body.application.statusHistory[1].status, 'Interview Scheduled');

    // Update timeline entry note
    const entryId = nextStatusRes.body.application.statusHistory[1]._id;
    const noteRes = await request(app)
      .patch(`/api/applications/${appId1}/timeline/${entryId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ note: 'Updated: 45-min MERN architecture round' })
      .expect(200);

    assert.equal(
      noteRes.body.application.statusHistory[1].note,
      'Updated: 45-min MERN architecture round'
    );

    // Create second application (Rejected) for analytics accuracy verification
    const app2Res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Acme Systems',
        jobRole: 'Backend Engineer',
        appliedDate: '2026-12-05',
        status: 'Rejected',
      })
      .expect(201);
    appId2 = app2Res.body.application._id;
  });

  it('handles follow-up CRUD, indicator date logic, and completion', () => {
    const ref = new Date('2026-12-18T12:00:00');
    assert.equal(
      computeFollowUpIndicator({ dueDate: '2026-12-17T00:00:00.000Z', status: 'Pending' }, ref),
      'Overdue'
    );
    assert.equal(
      computeFollowUpIndicator({ dueDate: '2026-12-18T00:00:00.000Z', status: 'Pending' }, ref),
      'Due Today'
    );
    assert.equal(
      computeFollowUpIndicator({ dueDate: '2026-12-22T00:00:00.000Z', status: 'Pending' }, ref),
      'Upcoming'
    );
    assert.equal(
      computeFollowUpIndicator({ dueDate: '2026-12-10T00:00:00.000Z', status: 'Completed' }, ref),
      'Completed'
    );
  });

  it('executes Follow-up, Interview, and Preparation CRUD and syncs activity history', async () => {
    // Follow-up CRUD
    const fuCreate = await request(app)
      .post('/api/followups')
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId: appId1,
        dueDate: '2026-12-10',
        suggestedIntervalDays: 6,
        recruiterNote: 'Ping recruiter on LinkedIn',
      })
      .expect(201);

    followUpId = fuCreate.body.followUp._id;
    assert.equal(fuCreate.body.followUp.indicator, 'Overdue');

    const fuComplete = await request(app)
      .put(`/api/followups/${followUpId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Completed', recruiterNote: 'Recruiter replied with slots' })
      .expect(200);

    assert.equal(fuComplete.body.followUp.indicator, 'Completed');

    // Interview CRUD
    const ivCreate = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId: appId1,
        interviewDate: '2026-12-28T10:30:00.000Z',
        interviewType: 'Technical',
        interviewRound: 'Round 1',
        meetingLink: 'https://meet.example.com/room',
        preparationNotes: 'Revise Mongoose aggregations',
      })
      .expect(201);

    interviewId = ivCreate.body.interview._id;
    assert.equal(ivCreate.body.interview.companyName, 'Frigga Cloud Labs');

    await request(app)
      .put(`/api/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ feedback: 'Strong backend architecture answers' })
      .expect(200);

    // Preparation CRUD
    const prepCreate = await request(app)
      .post('/api/preparation')
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId: appId1,
        category: 'Technical Round',
        question: 'Explain Mongoose schema indexing',
        answer: 'Compound indexes improve filtered sort queries',
        notes: 'Mention ESR rule',
      })
      .expect(201);

    prepId = prepCreate.body.preparation._id;

    const prepGet = await request(app)
      .get(`/api/preparation/${prepId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    assert.equal(prepGet.body.preparation.category, 'Technical Round');

    await request(app)
      .put(`/api/preparation/${prepId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ category: 'Coding Round' })
      .expect(200);

    // Activity History check
    const actRes = await request(app)
      .get(`/api/activities/${appId1}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const types = actRes.body.activities.map((a) => a.activityType);
    assert.ok(types.includes('APPLICATION_CREATED'));
    assert.ok(types.includes('STATUS_CHANGED'));
    assert.ok(types.includes('FOLLOWUP_ADDED'));
    assert.ok(types.includes('FOLLOWUP_COMPLETED'));
    assert.ok(types.includes('INTERVIEW_SCHEDULED'));
    assert.ok(types.includes('PREPARATION_ADDED'));

    // Delete preparation & followUp & interview check
    await request(app)
      .delete(`/api/preparation/${prepId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app)
      .delete(`/api/followups/${followUpId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app)
      .delete(`/api/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it('calculates real Career Insights and Dashboard summaries from MongoDB', async () => {
    const overviewRes = await request(app)
      .get('/api/insights/overview')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const ov = overviewRes.body.overview;
    assert.equal(ov.totalApplications, 2);
    assert.equal(ov.interviewsReceived, 1);
    assert.equal(ov.offersReceived, 0);
    assert.equal(ov.rejections, 1);
    assert.equal(ov.interviewConversionRate, 50);
    assert.equal(ov.offerConversionRate, 0);

    const monthlyRes = await request(app)
      .get('/api/insights/monthly')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    assert.equal(monthlyRes.body.monthly.length, 1);
    assert.equal(monthlyRes.body.monthly[0].applications, 2);

    const convRes = await request(app)
      .get('/api/insights/conversion')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    assert.equal(convRes.body.conversion.interviewConversionRate, 50);

    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    assert.equal(dashRes.body.dashboard.stats.totalApplications, 2);
    assert.equal(dashRes.body.dashboard.stats.activeApplications, 1);
    assert.equal(dashRes.body.dashboard.stats.rejectedApplications, 1);

    // Clean up second application
    await request(app)
      .delete(`/api/applications/${appId2}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it('returns 401 when no JWT token is provided', async () => {
    await request(app).get('/api/applications').expect(401);
  });

  it('deleting an application removes its linked follow-ups', async () => {
    const createRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        companyName: 'Cascade Corp',
        jobRole: 'QA Engineer',
        appliedDate: '2026-12-05',
        status: 'Application Submitted',
      })
      .expect(201);

    const appId = createRes.body.application._id;

    await request(app)
      .post('/api/followups')
      .set('Authorization', `Bearer ${token}`)
      .send({
        applicationId: appId,
        dueDate: '2026-12-10',
        recruiterNote: 'Will be deleted with the application',
      })
      .expect(201);

    await request(app)
      .delete(`/api/applications/${appId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const fuListRes = await request(app)
      .get('/api/followups')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const remaining = fuListRes.body.followUps.filter(
      (f) => String(f.applicationId) === String(appId),
    );
    assert.equal(remaining.length, 0);
  });
});
