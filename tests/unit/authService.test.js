const authService = require('../../src/services/authService');

describe('authService', () => {
  const userData = {
    email: 'santa@mail.ru',
    password: 'santa123',
    name: 'Дед Мороз',
  };

  describe('register()', () => {
    test('успешно создаёт пользователя и возвращает { user, token }', async () => {
      const result = await authService.register(userData);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(userData.email);
      expect(result.user.name).toBe(userData.name);
      expect(typeof result.token).toBe('string');
    });

    test('новому пользователю начисляется стартовый баланс 100 баллов', async () => {
      const result = await authService.register(userData);
      expect(result.user.points).toBe(100);
    });

    test('выбрасывает ошибку "Email already used" при дублирующемся email', async () => {
      await authService.register(userData);
      await expect(authService.register(userData)).rejects.toThrow('Email already used');
    });

    test('выбрасывает ошибку "Password too short" при пароле короче 6 символов', async () => {
      await expect(
        authService.register({ ...userData, password: '12345' })
      ).rejects.toThrow('Password too short');
    });
  });

  describe('login()', () => {
    beforeEach(async () => {
      await authService.register(userData);
    });

    test('возвращает JWT-токен при корректных email и пароле', async () => {
      const result = await authService.login({
        email: userData.email,
        password: userData.password,
      });
      expect(result).toHaveProperty('token');
      expect(typeof result.token).toBe('string');
    });

    test('выбрасывает ошибку "User not found" при несуществующем email', async () => {
      await expect(
        authService.login({ email: 'nobody@mail.ru', password: userData.password })
      ).rejects.toThrow('User not found');
    });

    test('выбрасывает ошибку "Invalid password" при неверном пароле', async () => {
      await expect(
        authService.login({ email: userData.email, password: 'wrongpassword' })
      ).rejects.toThrow('Invalid password');
    });
  });

  describe('verifyToken()', () => {
    test('возвращает payload с id для валидного токена', async () => {
      const { user, token } = await authService.register(userData);
      const payload = authService.verifyToken(token);
      expect(payload).toHaveProperty('id');
      expect(payload.id).toBe(user.id);
    });
  });
});