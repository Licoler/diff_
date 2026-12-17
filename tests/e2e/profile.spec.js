
const { test, expect } = require('@playwright/test');
const crypto = require('crypto');

async function registerUser(page) {
  const name = 'Profile Test User';
  const email = `profile-${crypto.randomUUID()}@example.com`;

  await page.goto('/register');
  await page.fill('input[name="name"]', name);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'password123');
  await page.click('button:has-text("Создать аккаунт")');

  await expect(page).toHaveURL(/\/profile$/);

  return { name, email };
}

async function createOrder(page) {
  await page.goto('/gifts');

  const gift = page.locator('.gift-item').filter({
    has: page.locator('h3', { hasText: 'Сладости' }),
  });

  await expect(gift).toBeVisible();
  await gift.locator('.order-btn').click();

  await expect(page.locator('#msg')).toHaveText('Заказ оформлен!');
}

async function cancelOrder(page) {
  await page.goto('/orders');

  const order = page.locator('#orderList li').filter({
    hasText: 'Сладости',
  }).first();

  await expect(order).toBeVisible();
  await order.locator('.cancel-btn').click();

  await expect(order.locator('.status')).toHaveText('cancelled');
}

test.describe('Профиль пользователя E2E', () => {
  test('В профиле отображаются имя и email пользователя', async ({ page }) => {
    const user = await registerUser(page);

    await expect(page.locator('#name')).toHaveText(user.name);
    await expect(page.locator('#email')).toHaveText(user.email);
  });

  test('В профиле отображается текущий баланс пользователя', async ({ page }) => {
    await registerUser(page);

    await expect(page.locator('#points')).toHaveText('100');
  });

  test('После оформления заказа баланс пользователя уменьшается', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);

    await page.goto('/profile');

    await expect(page.locator('#points')).toHaveText('50');
  });

  test('После отмены заказа баланс пользователя восстанавливается', async ({ page }) => {
    await registerUser(page);
    await createOrder(page);
    await cancelOrder(page);

    await page.goto('/profile');

    await expect(page.locator('#points')).toHaveText('100');
  });
});
