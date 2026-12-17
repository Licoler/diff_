
const express = require('express');
const { Gift, User, Order } = require('../models');
const {
  optionalAuth,
  requirePageAuth,
} = require('../middlewares/auth');

const router = express.Router();

router.get('/', optionalAuth, (req, res) => {
  res.render('index', { userId: req.userId || null });
});

router.get('/login', (req, res) => {
  res.render('login');
});

router.get('/register', (req, res) => {
  res.render('register');
});

router.get('/gifts', optionalAuth, async (req, res) => {
  const gifts = await Gift.findAll({
    order: [['id', 'ASC']],
  });

  let userPoints = 0;

  if (req.userId) {
    const user = await User.findByPk(req.userId);
    userPoints = user ? user.points : 0;
  }

  res.render('gifts', {
    gifts,
    userPoints,
    loggedIn: !!req.userId,
  });
});

router.get('/profile', requirePageAuth, async (req, res) => {
  const user = await User.findByPk(req.userId);

  if (!user) {
    return res.redirect('/login');
  }

  res.render('profile', { user });
});

router.get('/orders', requirePageAuth, async (req, res) => {
  const orders = await Order.findAll({
    where: { userId: req.userId },
    include: [Gift],
    order: [['createdAt', 'DESC']],
  });

  res.render('orders', { orders });
});

module.exports = router;
