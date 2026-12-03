import { Router } from 'express';
import { register, login, logout, me } from '../controllers/auth.controller.js';
import {
  startSearch,
  getSearch,
  streamSearchEvents,
  cancelSearchRequest,
  getHistory,
  deleteHistory,
  getSavedResults,
  saveResult,
  deleteSavedResult,
  exportResults,
} from '../controllers/search.controller.js';
import { getAdminStats, togglePlatform, getPlatforms } from '../controllers/admin.controller.js';
import { requireAuth, optionalAuth, requireAdmin } from '../middleware/auth.middleware.js';
import { searchRateLimit, authRateLimit } from '../middleware/ratelimit.middleware.js';
import { platformRegistry } from '../platforms/index.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    platformsTotal: platformRegistry.getAll().length,
    platformsEnabled: platformRegistry.getEnabled().length,
  });
});

// Auth
router.post('/auth/register', authRateLimit, register);
router.post('/auth/login', authRateLimit, login);
router.post('/auth/logout', logout);
router.get('/auth/me', requireAuth, me);

// Search operations
router.post('/search', searchRateLimit, optionalAuth, startSearch);
router.get('/search/:id', optionalAuth, getSearch);
router.get('/search/:id/events', optionalAuth, streamSearchEvents);
router.delete('/search/:id', optionalAuth, cancelSearchRequest);
router.get('/search/:id/export', optionalAuth, exportResults);

// History (User)
router.get('/history', requireAuth, getHistory);
router.delete('/history/:id', requireAuth, deleteHistory);

// Saved items (User)
router.get('/saved', requireAuth, getSavedResults);
router.post('/saved', requireAuth, saveResult);
router.delete('/saved/:id', requireAuth, deleteSavedResult);

// Admin
router.get('/admin/stats', requireAuth, requireAdmin, getAdminStats);
router.get('/admin/platforms', requireAuth, requireAdmin, getPlatforms);
router.patch('/admin/platforms/:id', requireAuth, requireAdmin, togglePlatform);

export default router;
