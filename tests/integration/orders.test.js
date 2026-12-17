const request = require('supertest');
const crypto = require('crypto');
const app = require('../../src/app');
const giftService = require('../../src/services/giftService');

describe('Orders API', () => {
  let userToken;
  let gift;

  beforeEach(async () => {
    
    gift = await giftService.createGift({
      title: 'Test Gift',
      description: 'Test',
      priceInPoints: 100,
      stock: 5,
    });
    
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'User',
      email: `${crypto.randomUUID()}@test.com`,
      password: 'password123',
    });
    userToken = regRes.body.token;
  });

  test('POST /api/orders — возвращает 201 при валидном запросе и достаточном балансе', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ giftId: gift.id });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('pending');
  });

  test('POST /api/orders — возвращает 401 без авторизации', async () => {
    const res = await request(app).post('/api/orders').send({ giftId: gift.id });
    expect(res.status).toBe(401);
  });

  test('POST /api/orders — возвращает 400 при недостатке баллов', async () => {
    const expensiveGift = await giftService.createGift({
      title: 'Expensive Gift',
      description: 'Test',
      priceInPoints: 1000,
      stock: 5,
    });
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ giftId: expensiveGift.id });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Not enough points');
  });

  test('GET /api/orders/my — возвращает 200 и заказы текущего пользователя', async () => {
    await request(app).post('/api/orders').set('Authorization', `Bearer ${userToken}`).send({ giftId: gift.id });
    const res = await request(app).get('/api/orders/my').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('GET /api/orders/my — возвращает 401 без авторизации', async () => {
    const res = await request(app).get('/api/orders/my');
    expect(res.status).toBe(401);
  });

  test('DELETE /api/orders/:id — возвращает 200 и отменяет заказ', async () => {
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ giftId: gift.id });
    const orderId = orderRes.body.id;
    const res = await request(app).delete(`/api/orders/${orderId}`).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
  });

  test('DELETE /api/orders/:id — возвращает 400 при попытке отменить чужой заказ', async () => {
    const otherReg = await request(app).post('/api/auth/register').send({ name: 'Other', email: `${crypto.randomUUID()}@test.com`, password: 'password123' });
    const otherToken = otherReg.body.token;
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ giftId: gift.id });
    const orderId = orderRes.body.id;
    const res = await request(app).delete(`/api/orders/${orderId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Access denied');
  });
});