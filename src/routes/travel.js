import express from "express";
import travelService from "../service/travelService.js";
import { createStreamResponse } from "../utils/streamUtils.js";
const router = express.Router();

router.post("/recommend", async (req, res) => {
  const { city, budget, days } = req.body;
  if (!city || !budget || !days) {
    return res.status(400).json({ message: "参数错误",success:false });
  }
  const result = await travelService.recommend(city, budget, days);
  res.json(result);
});

router.post("/chat", async (req, res) => {
  const streamResponse = createStreamResponse(res);
  const result = await travelService.chat(req.body.message, (chunk)=>{
    streamResponse.send({type:'chunk',data:chunk});
  });
  streamResponse.send({type:'complete',data:result});
  streamResponse.end();
});

export default router;
