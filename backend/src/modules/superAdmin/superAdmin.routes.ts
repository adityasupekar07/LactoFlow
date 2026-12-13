import { Router } from "express";
import superAdminAuthRoutes from "./superAdmin.auth.routes.js";

const router = Router();

router.use("/auth", superAdminAuthRoutes);

export default router;
