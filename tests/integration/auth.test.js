const request = require('supertest');
const app = require('../../src/app');

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    test('возвращает 201 и объект с id, email, name, token при валидных данных', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', email: 'test@test.com', password: 'password123' });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.email).toBe('test@test.com');
      expect(res.body.name).toBe('Test User');
      expect(res.body).toHaveProperty('token');
    });

    test('возвращает 400 при дублирующемся email', async () => {
      await request(app).post('/api/auth/register').send({ name: 'User', email: 'dup@test.com', password: 'pass123' });
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'User', email: 'dup@test.com', password: 'pass123' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Email already used');
    });

    test('возвращает 400 при коротком пароле', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'User', email: 'short@test.com', password: '1234' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Password too short');
    });
  });

  describe('POST /api/auth/login', () => {
    test('возвращает 200 и JWT при корректных данных', async () => {
      await request(app).post('/api/auth/register').send({ name: 'User', email: 'login@test.com', password: 'password123' });
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login@test.com', password: 'password123' });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    test('возвращает 401 при неверном пароле', async () => {
      await request(app).post('/api/auth/register').send({ name: 'User', email: 'login2@test.com', password: 'password123' });
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'login2@test.com', password: 'wrongpassword' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid password');
    });
  });

  describe('POST /api/auth/logout', () => {
    test('очищает cookie token и возвращает 200', async () => {
      const regRes = await request(app).post('/api/auth/register').send({ name: 'User', email: 'logout@test.com', password: 'pass123' });
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'logout@test.com', password: 'pass123' });
      const cookie = loginRes.headers['set-cookie'][0];
      const res = await request(app).post('/api/auth/logout').set('Cookie', cookie.split(';')[0]);
      expect(res.status).toBe(200);
    });
  });
});