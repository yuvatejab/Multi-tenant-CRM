import "express";

declare global {
  namespace Express {
    interface Request {
      currentUser: {
        tenantId: string;
        userId: string;
        role: string;
      };
    }
  }
}

export {};