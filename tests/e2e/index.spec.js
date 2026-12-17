
const { test, expect } = require('@playwright/test');
const crypto = require('crypto');

async function registerUser(page) {
  const email = `user-${crypto.randomUUID()}@example.com`;

  await page.goto('/register');
  await page.fill('input[name="name"]', 'Test User');
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', 'password123');
  await page.click('button:has-text("Создать аккаунт")');

  await expect(page).toHaveURL(/\/profile$/);

  return email;
}

test.describe('Application E2E Flow', () => {
  test('Главная страница открывается и содержит заголовок «Дед Мороз»', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Дед Мороз — подарки/i);
    await expect(page.locator('h1')).toContainText(/Дед(а)? Мороз(а)?/i);
  });

  test('На главной странице для гостя видны ссылки «Войти» и «Регистрация»', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('text=Войти')).toBeVisible();
    await expect(page.locator('text=Регистрация')).toBeVisible();
  });

  test('Регистрация нового пользователя перенаправляет на /profile и показывает 100 баллов', async ({ page }) => {
    await registerUser(page);
    await expect(page.locator('#points')).toHaveText('100');
  });

  test('Регистрация с уже занятым email показывает сообщение об ошибке', async ({ page }) => {
    const email = await registerUser(page);

    await page.goto('/register');
    await page.fill('input[name="name"]', 'Second User');
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'password123');
    await page.click('button:has-text("Создать аккаунт")');

    await expect(page.locator('#error')).toHaveText(/Email already used/i);
  });

  test('Логин с корректными данными перенаправляет на /profile', async ({ page }) => {
    const email = await registerUser(page);

    await page.goto('/api/auth/logout', { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.goto('/login');
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'password123');
    await page.click('button:has-text("Войти")');

    await expect(page).toHaveURL(/\/profile$/);
  });

  test('Кнопка «Выйти» возвращает на главную', async ({ page }) => {
    await registerUser(page);
    await page.click('text=Выйти');

    await expect(page).toHaveURL(/localhost:3000\/$/);
  });

  test('Авторизованный пользователь видит ссылки на профиль, заказы и выход', async ({ page }) => {
    await registerUser(page);
    await page.goto('/');

    await expect(page.locator('text=Профиль')).toBeVisible();
    await expect(page.locator('text=Мои заказы')).toBeVisible();
    await expect(page.locator('text=Выйти')).toBeVisible();
  });

  test('Форма регистрации содержит поля имени, email и пароля', async ({ page }) => {
    await page.goto('/register');

    await expect(page.locator('input[name="name"]')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
  });

  test('При неправильном пароле отображается ошибка', async ({ page }) => {
    const email = await registerUser(page);

    await page.goto('/api/auth/logout', { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.goto('/login');
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button:has-text("Войти")');

    await expect(page.locator('#error')).toHaveText(/Invalid password/i);
  });

  test('Неавторизованный пользователь перенаправляется с /profile на /login', async ({ page }) => {
    await page.goto('/profile');

    await expect(page).toHaveURL(/\/login$/);
  });
});
