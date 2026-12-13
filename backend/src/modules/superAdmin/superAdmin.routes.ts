import { Router } from "express";
import superAdminAnalyticsRoutes from "./superAdmin.analytics.routes.js";
import superAdminAuditRoutes from "./superAdmin.audit.routes.js";
import superAdminAuthRoutes from "./superAdmin.auth.routes.js";
import superAdminDairiesRoutes from "./superAdmin.dairies.routes.js";
import superAdminPaymentsRoutes from "./superAdmin.payments.routes.js";
import superAdminPlansRoutes from "./superAdmin.plans.routes.js";
import superAdminSettingsRoutes from "./superAdmin.settings.routes.js";
import superAdminTeamRoutes from "./superAdmin.team.routes.js";

const router = Router();

router.use("/auth", superAdminAuthRoutes);
router.use("/dairies", superAdminDairiesRoutes);
router.use("/plans", superAdminPlansRoutes);
router.use("/payments", superAdminPaymentsRoutes);
router.use("/team", superAdminTeamRoutes);
router.use("/analytics", superAdminAnalyticsRoutes);
router.use("/audit-logs", superAdminAuditRoutes);
router.use("/settings", superAdminSettingsRoutes);

export default router;
