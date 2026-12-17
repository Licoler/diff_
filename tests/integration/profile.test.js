const request = require('supertest');
const crypto = require('crypto');
const app = require('../../src/app');

describe('Profile API', () => {
  let token;

  beforeEach(async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'User',
      email: `${crypto.randomUUID()}@test.com`,
      password: 'password123',
    });
    token = regRes.body.token;
  });

  test('GET /api/me — возвращает 200 и данные пользователя (id, email, name, points)', async () => {
    const res = await request(app).get('/api/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('email');
    expect(res.body).toHaveProperty('name');
    expect(res.body).toHaveProperty('points');
  });

  test('GET /api/me — не возвращает поле passwordHash', async () => {
    const res = await request(app).get('/api/me').set('Authorization', `Bearer ${token}`);
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  test('GET /api/me — возвращает 401 без авторизации', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
  });
});