import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { DEFAULT_BG3D_CONFIG } from '@/lib/types';

vi.mock('@/components/three/Inline3DCanvas', () => ({
  Inline3DCanvas: ({ modelUrl, preset }: { modelUrl?: string | null; preset?: string }) => (
    <div data-testid="live-3d-preview" data-model={modelUrl ?? ''} data-preset={preset ?? ''} />
  ),
}));

import { uploadAssetViaIntent } from '@/lib/uploads/client';
import { Live3DStudio } from '@/components/admin/Live3DStudio';

describe('Admin two-step upload client & Live3DStudio', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('executes intent -> PUT -> finalize in sequence and surfaces 400 validation errors', async () => {
    const calls: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      calls.push(`${init?.method ?? 'GET'} ${url}`);

      if (url === '/api/admin/uploads/intent') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              uploadToken: 'tok-123',
              uploadUrl: '/api/admin/uploads/local/tok-123',
              method: 'PUT',
              storageKey: 'models/uuid.glb',
              expiresAt: new Date(Date.now() + 60_000).toISOString(),
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (url === '/api/admin/uploads/local/tok-123') {
        return new Response(JSON.stringify({ success: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            url: '/api/media/models/uuid.glb',
            storageKey: 'models/uuid.glb',
            sizeBytes: 32,
            mimeType: 'model/gltf-binary',
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    });

    const file = new File([new Uint8Array([0x67, 0x6c, 0x54, 0x46])], 'artifact.glb', {
      type: 'model/gltf-binary',
    });

    const uploaded = await uploadAssetViaIntent(file, 'model3d', 'models');
    expect(uploaded.url).toBe('/api/media/models/uuid.glb');
    expect(calls).toEqual([
      'POST /api/admin/uploads/intent',
      'PUT /api/admin/uploads/local/tok-123',
      'POST /api/admin/uploads/finalize',
    ]);

    // Verify 400 finalize error surfaces cleanly
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/admin/uploads/intent') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              uploadToken: 'tok-bad',
              uploadUrl: '/api/admin/uploads/local/tok-bad',
              method: 'PUT',
              storageKey: 'models/bad.gltf',
              expiresAt: new Date(Date.now() + 60_000).toISOString(),
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (url.includes('/local/')) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          success: false,
          error: 'External buffer URI is not supported. Please export single-file .glb.',
        }),
        { status: 400, headers: { 'content-type': 'application/json' } }
      );
    });

    await expect(
      uploadAssetViaIntent(file, 'model3d', 'models')
    ).rejects.toThrow(/single-file \.glb/i);
  });

  it('updates bg3dConfig immutably via sliders, switches mode, and resets transform', () => {
    const onTypeChange = vi.fn();
    const onModelUrlChange = vi.fn();
    const onPresetChange = vi.fn();
    const onConfigChange = vi.fn();

    render(
      <Live3DStudio
        bg3dType="preset"
        bg3dModelUrl=""
        bg3dPreset="gold-torus"
        bg3dConfig={DEFAULT_BG3D_CONFIG}
        onTypeChange={onTypeChange}
        onModelUrlChange={onModelUrlChange}
        onPresetChange={onPresetChange}
        onConfigChange={onConfigChange}
      />
    );

    expect(screen.getByTestId('live-3d-preview')).toHaveAttribute(
      'data-preset',
      'gold-torus'
    );

    fireEvent.change(screen.getByLabelText(/scale/i), {
      target: { value: '2.2' },
    });
    expect(onConfigChange).toHaveBeenCalledWith(
      expect.objectContaining({ scale: 2.2 })
    );

    fireEvent.click(screen.getByRole('button', { name: /reset transform/i }));
    expect(onConfigChange).toHaveBeenLastCalledWith(DEFAULT_BG3D_CONFIG);

    fireEvent.click(screen.getByRole('button', { name: /upload \.glb/i }));
    expect(onTypeChange).toHaveBeenCalledWith('glb');
  });
});
