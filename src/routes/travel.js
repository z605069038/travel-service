import express from 'express';
const router = express.Router();

router.post('/recommend', (req, res) => {
  res.json({ message: '推荐成功',timeStamp: Date.now() });
});

router.post('/chat', (req, res) => {
  res.json({ message: '聊天成功',timeStamp: Date.now() });
});

export default router;
