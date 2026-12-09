import { Router } from 'express';
import authRoutes from './auth.routes.js';
import clientRoutes from './client.routes.js';
import campaignRoutes from './campaign.routes.js';
import prospectRoutes from './prospect.routes.js';
import datasetRoutes from './dataset.routes.js';
import aiCleanRoutes from './aiClean.routes.js';
import scraperRoutes from './scraper.routes.js';
import templateRoutes from './template.routes.js';
import taskRoutes from './task.routes.js';
import linkRoutes from './link.routes.js';
import reportRoutes from './report.routes.js';
import notificationRoutes from './notification.routes.js';
import blacklistRoutes from './blacklist.routes.js';
import settingsRoutes from './settings.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/clients', clientRoutes);
router.use('/campaigns', campaignRoutes);
router.use('/prospects', prospectRoutes);
router.use('/datasets', datasetRoutes);
router.use('/ai/clean', aiCleanRoutes);
router.use('/scrape', scraperRoutes);
router.use('/templates', templateRoutes);
router.use('/tasks', taskRoutes);
router.use('/links', linkRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);
router.use('/blacklist', blacklistRoutes);
router.use('/settings', settingsRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

export default router;

