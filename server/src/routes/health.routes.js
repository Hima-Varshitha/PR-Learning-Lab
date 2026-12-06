import { Router } from "express";

import { env } from "../config/env.js";

const healthRouter = Router();

healthRouter.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "PR Learning Lab API is healthy.",
    data: {
      environment: env.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    requestId: req.id,
  });
});

export default healthRouter;