const request = require('supertest');
const app = require('../../src/app');
const giftService = require('../../src/services/giftService');

describe('Gifts API', () => {
  test('GET /api/gifts — возвращает 200 и массив подарков', async () => {
    const res = await request(app).get('/api/gifts');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('GET /api/gifts/:id — возвращает 200 и объект подарка', async () => {
    const gift = await giftService.createGift({
      title: 'Test Gift',
      description: 'Test',
      priceInPoints: 100,
      stock: 5,
    });
    const res = await request(app).get(`/api/gifts/${gift.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(gift.id);
    expect(res.body.title).toBe('Test Gift');
  });

  test('GET /api/gifts/:id — возвращает 404 для несуществующего id', async () => {
    const res = await request(app).get('/api/gifts/999999');
    expect(res.status).toBe(404);
  });
});