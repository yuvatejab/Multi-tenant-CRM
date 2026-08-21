import { Request, Response, NextFunction } from "express";

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const tenantId = req.header("x-tenant-id");
  const userId = req.header("x-user-id");
  const role = req.header("x-user-role");

  if (!tenantId || !userId || !role) {
    return res.status(401).json({
      success: false,
      message:
        "Missing authentication headers: x-tenant-id, x-user-id, x-user-role",
    });
  }

  req.currentUser = {
    tenantId,
    userId,
    role,
  };

  next();
}