import { Request, Response } from "express";

import {
  leadQueryBodySchema,
  leadQueryParamsSchema,
} from "./lead.validation";

export async function queryLeads(
  req: Request,
  res: Response
) {
  const queryParams =
    leadQueryParamsSchema.parse(req.query);

  const body =
    leadQueryBodySchema.parse(req.body);

  return res.status(200).json({
    success: true,

    currentUser: req.currentUser,

    queryParams,

    body,
  });
}