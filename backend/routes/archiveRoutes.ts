import { Router } from 'express';
import {
  downloadZipArchive,
  getSourceTree,
} from '../controllers/archiveController.ts';

const router = Router();

router.get('/source-tree', getSourceTree);
router.get('/download-zip', downloadZipArchive);

export default router;
