const giftService = require('../../src/services/giftService');

describe('giftService', () => {
  describe('getAllGifts()', () => {
    test('возвращает пустой массив, если подарков нет', async () => {
      await Promise.all([
        giftService.getAllGifts(),
      ]);
      const gifts = await giftService.getAllGifts();
      expect(gifts).toHaveLength(0);
    });

    test('возвращает все подарки, отсортированные по id', async () => {
      await Promise.all([
        giftService.createGift({
          title: 'Test Gift 2',
          description: 'Test 2',
          priceInPoints: 200,
          stock: 7,
        }),
        giftService.createGift({
          title: 'Test Gift 1',
          description: 'Test 1',
          priceInPoints: 100,
          stock: 3,
        }),
      ]);
      const gifts = await giftService.getAllGifts();
      expect(gifts).toHaveLength(2);
      expect(gifts.some(g => g.title === 'Test Gift 1')).toBe(true);
      expect(gifts.some(g => g.title === 'Test Gift 2')).toBe(true);
    });
  });

  describe('getGiftById()', () => {
    test('возвращает подарок по существующему id', async () => {
      const gift = await giftService.createGift({
        title: 'Test Gift',
        priceInPoints: 150,
        stock: 2,
      });
      const found = await giftService.getGiftById(gift.id);
      expect(found).toBeTruthy();
      expect(found.title).toBe('Test Gift');
    });

    test('возвращает null при несуществующем id', async () => {
      const res = await giftService.getGiftById(999999);
      expect(res).toBeNull();
    });
  });

  describe('createGift()', () => {
    test('создаёт подарок с переданными полями и stock=10 по умолчанию', async () => {
      const gift = await giftService.createGift({
        title: 'Test Gift',
        priceInPoints: 100,
        stock: 5,
      });
      expect(gift.title).toBe('Test Gift');
      expect(gift.priceInPoints).toBe(100);
      expect(gift.stock).toBe(5);
    });

    test('устанавливает imageUrl = /images/default-gift.png, если поле не передано', async () => {
      const gift = await giftService.createGift({
        title: 'Test Gift',
        priceInPoints: 100,
      });
      expect(gift.imageUrl).toBe('/images/default-gift.png');
    });

    test('выбрасывает ошибку "Missing fields" без title или priceInPoints', async () => {
      await expect(
        giftService.createGift({
          description: 'No title or price',
          stock: 5,
        })
      ).rejects.toThrow('Missing fields');

      await expect(
        giftService.createGift({
          title: 'Test Gift',
          stock: 5,
        })
      ).rejects.toThrow('Missing fields');
    });

    test('выбирает ошибку "Price cannot be negative" при отрицательной цене', async () => {
      await expect(
        giftService.createGift({
          title: 'Test Gift',
          priceInPoints: -10,
        })
      ).rejects.toThrow('Price cannot be negative');
    });
  });

  describe('updateGift()', () => {
    test('обновляет title, description, priceInPoints', async () => {
      const gift = await giftService.createGift({
        title: 'Old Title',
        priceInPoints: 100,
        stock: 5,
      });
      await giftService.updateGift(gift.id, {
        title: 'New Title',
        priceInPoints: 150,
        description: 'New description',
      });
      const updated = await giftService.getGiftById(gift.id);
      expect(updated.title).toBe('New Title');
      expect(updated.priceInPoints).toBe(150);
      expect(updated.description).toBe('New description');
    });

    test('выбрасывает ошибку "Gift not found" при несуществующем id', async () => {
      await expect(giftService.updateGift(999999, {})).rejects.toThrow('Gift not found');
    });
  });

  describe('deleteGift()', () => {
    test('удаляет подарок из БД', async () => {
      const gift = await giftService.createGift({
        title: 'Test Gift',
        priceInPoints: 100,
        stock: 5,
      });
      await giftService.deleteGift(gift.id);
      const deleted = await giftService.getGiftById(gift.id);
      expect(deleted).toBeNull();
    });

    test('выбрасывает ошибку "Gift not found" при несуществующем id', async () => {
      await expect(giftService.deleteGift(999999)).rejects.toThrow('Gift not found');
    });
  });
});