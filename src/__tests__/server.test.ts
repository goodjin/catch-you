import request from 'supertest';
import { app } from '../server.js';
import { PageInfo } from '../types.js';
import { scraperService } from '../scraper.js';
import { mediaService } from '../media.js';

// Mock services
jest.mock('../scraper.js', () => ({
  scraperService: {
    navigate: jest.fn(),
    init: jest.fn().mockResolvedValue(undefined),
    takeScreenshot: jest.fn()
  }
}));

jest.mock('../media.js', () => ({
  mediaService: {
    streamMergedVideo: jest.fn((url, res) => {
      res.end();
    })
  }
}));

const mockNavigate = scraperService.navigate as jest.Mock;
const mockStreamMergedVideo = mediaService.streamMergedVideo as jest.Mock;

describe('Server API Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/navigate', () => {
    it('should return 400 if url is missing', async () => {
      const response = await request(app)
        .post('/api/navigate')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toBe('URL is required');
    });

    it('should return 200 and page info on success', async () => {
      const mockPageInfo: PageInfo = {
        title: 'Test Page',
        url: 'http://test.com',
        resources: []
      };
      mockNavigate.mockResolvedValue(mockPageInfo);

      const response = await request(app)
        .post('/api/navigate')
        .send({ url: 'http://test.com' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockPageInfo);
    });

    it('should return 500 on scraper error', async () => {
      mockNavigate.mockRejectedValue(new Error('Scraper failed'));

      const response = await request(app)
        .post('/api/navigate')
        .send({ url: 'http://test.com' });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toBe('Scraper failed');
    });
  });

  describe('GET /api/download-merge', () => {
    it('should return 400 if url is missing', async () => {
      const response = await request(app)
        .get('/api/download-merge');

      expect(response.status).toBe(400);
    });

    it('should call streamMergedVideo on success', async () => {
      const url = 'http://test.com/video.m3u8';
      await request(app)
        .get(`/api/download-merge?url=${encodeURIComponent(url)}`);
      
      expect(mockStreamMergedVideo).toHaveBeenCalledWith(url, expect.anything());
    });
  });
});
