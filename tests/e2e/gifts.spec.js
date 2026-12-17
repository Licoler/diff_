const { test, expect } = require('@playwright/test');
const crypto = require('crypto');

async function registerUser(page) {
  const email = `gifts-${crypto.randomUUID()}@example.com`;

  await page.goto('/register');
  await page.fill('input[name="name"]', 'Gift Test User');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'password123');
  await page.click('button:has-text("Создать аккаунт")');

  await expect(page).toHaveURL(/\/profile$/);

  return email;
}

test.describe('Каталог подарков E2E', () => {
  test('Страница /gifts открывается и отображает каталог', async ({ page }) => {
    await page.goto('/gifts');

    await expect(page).toHaveURL(/\/gifts$/);
    await expect(page.locator('h1')).toContainText('Каталог подарков');
    await expect(page.locator('#giftList')).toBeVisible();
  });

  test('В каталоге отображается минимум 5 подарков', async ({ page }) => {
    await page.goto('/gifts');

    const giftCount = await page.locator('.gift-item').count();
    expect(giftCount).toBeGreaterThanOrEqual(5);
  });

  test('У каждого подарка указан непустой src изображения', async ({ page }) => {
    await page.goto('/gifts');

    const images = page.locator('.gift-item img');
    const count = await images.count();

    expect(count).toBeGreaterThanOrEqual(5);

    for (let i = 0; i < count; i++) {
      await expect(images.nth(i)).toHaveAttribute('src', /.+/);
    }
  });

  test('При ошибке загрузки изображения используется резервное изображение', async ({ page }) => {
    await page.goto('/gifts');

    const image = page.locator('.gift-item img').first();

    await image.evaluate((img) => {
      img.src = '/images/non-existent-image-for-test.png';
    });

    await expect(image).toHaveAttribute('src', '/images/default-gift.png');
  });

  test('Гость не видит кнопки оформления заказа', async ({ page }) => {
    await page.goto('/gifts');

    await expect(page.locator('.order-btn')).toHaveCount(0);
  });

  test('Авторизованный пользователь видит кнопки заказа подарков в наличии', async ({ page }) => {
    await registerUser(page);
    await page.goto('/gifts');

    const availableGifts = page.locator('.gift-item').filter({
      has: page.locator('p', { hasText: /^В наличии: [1-9]\d*$/ }),
    });

    const availableCount = await availableGifts.count();

    expect(availableCount).toBeGreaterThan(0);
    await expect(availableGifts.first().locator('.order-btn')).toBeVisible();
  });
});
