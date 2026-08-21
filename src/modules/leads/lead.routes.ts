import { Router } from "express";
import { queryLeads } from "./lead.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.post(
  "/query",
  authMiddleware,
  queryLeads
);

export default router;