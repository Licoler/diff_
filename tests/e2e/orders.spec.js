const { test, expect } = require('@playwright/test');
const crypto = require('crypto');

async function registerUser(page) {
  await page.goto('/register');

  await page.fill('input[name="name"]', 'Order Test User');
  await page.fill(
    'input[name="email"]',
    `order-${crypto.randomUUID()}@example.com`
  );
  await page.fill('input[name="password"]', 'password123');

  await page.click('button:has-text("Создать аккаунт")');

  await expect(page).toHaveURL(/\/profile$/);
}

async function createOrder(
  page,
  giftTitle = 'Сладости',
  expectedMessage = 'Заказ оформлен!'
) {
  await page.goto('/gifts');

  const gift = page.locator('.gift-item').filter({
    has: page.locator('h3', { hasText: giftTitle }),
  });

  await expect(gift).toBeVisible();
  await gift.locator('.order-btn').click();

  await expect(page.locator('#msg')).toHaveText(expectedMessage);

  return gift;
}

async function findOrder(page, giftTitle = 'Сладости') {
  await page.goto('/orders');

  const order = page.locator('#orderList li').filter({
    hasText: giftTitle,
  }).first();

  await expect(order).toBeVisible();

  return order;
}

async function cancelOrder(page, giftTitle = 'Сладости') {
  const order = await findOrder(page, giftTitle);

  await order.locator('.cancel-btn').click();

  await expect(order.locator('.status')).toHaveText('cancelled');
  await expect(order.locator('.cancel-btn')).toHaveCount(0);
}

test.describe('Оформление и отмена заказов E2E', () => {
  test('Успешное оформление заказа показывает сообщение об успехе', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    await expect(page.locator('#msg')).toHaveText('Заказ оформлен!');

    await cancelOrder(page);
  });

  test('После заказа баланс в каталоге уменьшается', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    await expect(page.locator('#points')).toHaveText('50');

    await cancelOrder(page);
  });

  test('При недостатке баллов отображается ошибка', async ({ page }) => {
    await registerUser(page);
    await createOrder(page, 'Плюшевый мишка', 'Not enough points');

    await expect(page.locator('#msg')).toContainText(/Not enough points/i);

    await page.goto('/orders');
    await expect(page.locator('#orderList li')).toHaveCount(0);
  });

  test('Оформленный заказ появляется в истории заказов', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    const order = await findOrder(page);

    await expect(order).toContainText('Сладости');

    await cancelOrder(page);
  });

  test('В заказе отображаются название подарка и цена', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    const order = await findOrder(page);

    await expect(order).toContainText('Сладости');
    await expect(order).toContainText('50 баллов');

    await cancelOrder(page);
  });

  test('Новый заказ получает статус pending', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    const order = await findOrder(page);

    await expect(order.locator('.status')).toHaveText('pending');

    await cancelOrder(page);
  });

  test('У ожидающего заказа отображается кнопка отмены', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    const order = await findOrder(page);

    await expect(order.locator('.status')).toHaveText('pending');
    await expect(order.locator('.cancel-btn')).toBeVisible();

    await cancelOrder(page);
  });

  test('После отмены заказа статус меняется на cancelled', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    await cancelOrder(page);
  });

  test('После отмены заказа кнопка отмены исчезает', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    const order = await findOrder(page);

    await order.locator('.cancel-btn').click();

    await expect(order.locator('.status')).toHaveText('cancelled');
    await expect(order.locator('.cancel-btn')).toHaveCount(0);
  });

  test('После отмены заказа баланс пользователя восстанавливается', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    await expect(page.locator('#msg')).toHaveText('Заказ оформлен!');

    await cancelOrder(page);

    await page.goto('/profile');

    await expect(page.locator('#points')).toHaveText('100');
  });
});
