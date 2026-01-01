import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from '../App';
import * as apiClient from '../api/client';

// Mock the API client
vi.mock('../api/client', () => ({
  api: {
    navigate: vi.fn(),
    downloadAndMerge: vi.fn(),
  },
}));

describe('App Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders initial state correctly', () => {
    render(<App />);
    expect(screen.getByPlaceholderText(/Enter URL/i)).toBeInTheDocument();
    // Use getAllByText because "History" appears in heading and potentially "No history yet"
    expect(screen.getAllByText(/History/i).length).toBeGreaterThan(0);
  });

  it('handles navigation correctly', async () => {
    const user = userEvent.setup();
    const mockPageInfo = {
      title: 'Test Page',
      url: 'http://test.com',
      resources: [
        { id: '1', type: 'image', url: 'http://test.com/img.jpg', title: 'Test Img' }
      ]
    };

    (apiClient.api.navigate as any).mockResolvedValue({
      success: true,
      data: mockPageInfo
    });

    render(<App />);

    const input = screen.getByPlaceholderText(/Enter URL/i);
    await user.type(input, 'http://test.com');
    
    const submitBtn = screen.getByRole('button', { name: /Go/i });
    await user.click(submitBtn);

    // Verify loading state if applicable (might happen too fast to catch without user-event)
    
    await waitFor(() => {
      expect(apiClient.api.navigate).toHaveBeenCalledWith({ url: 'http://test.com', referer: '' });
    });

    // Check if resources are displayed
    expect(await screen.findByText('Test Page')).toBeInTheDocument();
    expect(screen.getByText('Images')).toBeInTheDocument();
  });

  it('handles API error', async () => {
    const user = userEvent.setup();
    (apiClient.api.navigate as any).mockResolvedValue({
      success: false,
      error: { message: 'Failed to load' }
    });

    render(<App />);

    const input = screen.getByPlaceholderText(/Enter URL/i);
    await user.type(input, 'http://fail.com');
    
    const submitBtn = screen.getByRole('button', { name: /Go/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.api.navigate).toHaveBeenCalled();
    });
  });

  it('filters resources by tab', async () => {
    const user = userEvent.setup();
    const mockPageInfo = {
      title: 'Test Page',
      url: 'http://test.com',
      resources: [
        { id: '1', type: 'image', url: 'http://test.com/img.jpg', title: 'Test Img' },
        { id: '2', type: 'video', url: 'http://test.com/vid.mp4', title: 'Test Vid' },
        { id: '3', type: 'link', url: 'http://test.com/other', title: 'Test Link' }
      ]
    };

    (apiClient.api.navigate as any).mockResolvedValue({
      success: true,
      data: mockPageInfo
    });

    render(<App />);

    const input = screen.getByPlaceholderText(/Enter URL/i);
    await user.type(input, 'http://test.com');
    await user.click(screen.getByRole('button', { name: /Go/i }));

    await screen.findByText('Test Page');

    // Default shows Links
    expect(screen.getByText('Test Link')).toBeInTheDocument();
    expect(screen.queryByText('Test Img')).not.toBeInTheDocument();
    expect(screen.queryByText('Test Vid')).not.toBeInTheDocument();

    // Click Images tab
    await user.click(screen.getByText('Images'));
    expect(screen.getByText('Test Img')).toBeInTheDocument();
    expect(screen.queryByText('Test Link')).not.toBeInTheDocument();

    // Click Videos tab
    await user.click(screen.getByText('Videos'));
    expect(screen.getByText('Test Vid')).toBeInTheDocument();
    expect(screen.queryByText('Test Img')).not.toBeInTheDocument();
  });

  it('handles history navigation', async () => {
    const user = userEvent.setup();
    const mockPageInfo1 = {
      title: 'Page 1',
      url: 'http://page1.com',
      resources: []
    };
    const mockPageInfo2 = {
      title: 'Page 2',
      url: 'http://page2.com',
      resources: []
    };

    // First call returns Page 1
    (apiClient.api.navigate as any)
      .mockResolvedValueOnce({ success: true, data: mockPageInfo1 })
      .mockResolvedValueOnce({ success: true, data: mockPageInfo2 }); // For second navigation

    render(<App />);

    // Navigate to Page 1
    const input = screen.getByPlaceholderText(/Enter URL/i);
    await user.type(input, 'http://page1.com');
    await user.click(screen.getByRole('button', { name: /Go/i }));
    
    await screen.findByText('Page 1');

    // Navigate to Page 2
    await user.clear(input);
    await user.type(input, 'http://page2.com');
    await user.click(screen.getByRole('button', { name: /Go/i }));

    await screen.findByText('Page 2');

    // Check history contains Page 1
    // The history item button should contain the title "Page 1"
    const historyItem = screen.getByRole('button', { name: /Page 1/i });
    expect(historyItem).toBeInTheDocument();

    // Click history item
    // Reset mock to return Page 1 again for the history click
    (apiClient.api.navigate as any).mockResolvedValueOnce({ success: true, data: mockPageInfo1 });
    
    await user.click(historyItem);

    // Should call navigate with Page 1 url
    await waitFor(() => {
      expect(apiClient.api.navigate).toHaveBeenCalledWith(expect.objectContaining({ url: 'http://page1.com' }));
    });
  });
});
