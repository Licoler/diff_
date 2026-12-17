const orderService = require('../../src/services/orderService');
const { User, Gift } = require('../../src/models');

describe('orderService', () => {
  let userId, giftId, user, gift;

  beforeEach(async () => {
    user = await User.create({
      email: 'test@user.com',
      passwordHash: 'hash',
      name: 'Test User',
      points: 200,
    });

    gift = await Gift.create({
      title: 'Test Gift',
      description: 'Test description',
      priceInPoints: 100,
      stock: 5,
    });

    userId = user.id;
    giftId = gift.id;
  });

  describe('createOrder()', () => {
    test('создаёт заказ со статусом pending при достаточном балансе, списывает баллы и уменьшает stock', async () => {
      const order = await orderService.createOrder(userId, giftId);

      expect(order.status).toBe('pending');
      expect(order.userId).toBe(userId);
      expect(order.giftId).toBe(giftId);

      const refreshedUser = await User.findByPk(userId);
      expect(refreshedUser.points).toBe(100);

      const refreshedGift = await Gift.findByPk(giftId);
      expect(refreshedGift.stock).toBe(4);
    });

    test('выбрасывает ошибку "Not enough points" при недостатке баллов', async () => {
      await user.update({ points: 50 });

      await expect(
        orderService.createOrder(userId, giftId)
      ).rejects.toThrow('Not enough points');
    });

    test('выбрасывает ошибку "Out of stock" при stock = 0', async () => {
      await gift.update({ stock: 0 });

      await expect(
        orderService.createOrder(userId, giftId)
      ).rejects.toThrow('Out of stock');
    });

    test('выбрасывает ошибку "Gift not found" при несуществующем подарке', async () => {
      await expect(
        orderService.createOrder(userId, 999999)
      ).rejects.toThrow('Gift not found');
    });

    test('при ошибке не изменяет баланс пользователя и stock подарка', async () => {
      const initialUser = await User.findByPk(userId);
      const initialGift = await Gift.findByPk(giftId);

      await expect(
        orderService.createOrder(userId, 999999)
      ).rejects.toThrow('Gift not found');

      const afterUser = await User.findByPk(userId);
      const afterGift = await Gift.findByPk(giftId);

      expect(afterUser.points).toBe(initialUser.points);
      expect(afterGift.stock).toBe(initialGift.stock);
    });
  });

  describe('getUserOrders()', () => {
    test('возвращает только заказы указанного пользователя', async () => {
      await orderService.createOrder(userId, giftId);
      await orderService.createOrder(userId, giftId);

      const orders = await orderService.getUserOrders(userId);

      expect(orders).toHaveLength(2);
      expect(orders.every(o => o.userId === userId)).toBe(true);
    });

    test('возвращает пустой массив для пользователя без заказов', async () => {
      const otherUser = await User.create({
        email: 'other@user.com',
        passwordHash: 'hash',
        name: 'Other',
      });

      const orders = await orderService.getUserOrders(otherUser.id);

      expect(orders).toHaveLength(0);
    });
  });

  describe('cancelOrder()', () => {
    let order;

    beforeEach(async () => {
      order = await orderService.createOrder(userId, giftId);
    });

    test('меняет статус заказа на cancelled, возвращает пользователю баллы, возвращает товар на склад', async () => {
      const cancelled = await orderService.cancelOrder(order.id, userId);

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.userId).toBe(userId);

      const refreshedGift = await Gift.findByPk(giftId);
      expect(refreshedGift.stock).toBe(5);

      const refreshedUser = await User.findByPk(userId);
      expect(refreshedUser.points).toBe(200);
    });

    test('выбрасывает ошибку "Cannot cancel delivered" для доставленного заказа', async () => {
      await order.update({ status: 'delivered' });

      await expect(
        orderService.cancelOrder(order.id, userId)
      ).rejects.toThrow('Cannot cancel delivered');
    });

    test('выбрасывает ошибку "Already cancelled" при повторной отмене', async () => {
      await orderService.cancelOrder(order.id, userId);

      await expect(
        orderService.cancelOrder(order.id, userId)
      ).rejects.toThrow('Already cancelled');
    });

    test('выбрасывает ошибку "Access denied" при попытке отменить чужой заказ', async () => {
      const otherUser = await User.create({
        email: 'other@user.com',
        passwordHash: 'hash',
        name: 'Other',
      });

      await expect(
        orderService.cancelOrder(order.id, otherUser.id)
      ).rejects.toThrow('Access denied');
    });

    test('выбрасывает ошибку "Order not found" при несуществующем заказе', async () => {
      await expect(
        orderService.cancelOrder(999999, userId)
      ).rejects.toThrow('Order not found');
    });
  });
});
