import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { verifyMalaysianUniversityCore } from './src/utils/universityLookup.ts';

const WIKI_HEADERS = {
  'User-Agent': 'JomOrderCampusVerifier/1.0 (https://github.com/)',
};

function universityVerificationPlugin(): Plugin {
  return {
    name: 'jomorder-university-verifier',
    configureServer(server) {
      server.middlewares.use('/api/verify-university', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as {
            query?: string;
            existingCampuses?: string[];
          };

          const result = await verifyMalaysianUniversityCore(
            body.query ?? '',
            Array.isArray(body.existingCampuses) ? body.existingCampuses : [],
            { useCorsOrigin: false, headers: WIKI_HEADERS }
          );

          // Inline external image as a data URI so logos render reliably offline / without hotlink issues
          if (
            result.status === 'verified' &&
            result.candidate &&
            result.candidate.logoUrl.startsWith('http')
          ) {
            try {
              const imgRes = await fetch(result.candidate.logoUrl, { headers: WIKI_HEADERS });
              if (imgRes.ok) {
                const contentType = imgRes.headers.get('content-type') || 'image/png';
                const buf = Buffer.from(await imgRes.arrayBuffer());
                if (buf.length > 0 && buf.length <= 1024 * 1024) {
                  result.candidate.logoUrl = `data:${contentType.split(';')[0]};base64,${buf.toString('base64')}`;
                }
              }
            } catch {
              // Keep remote URL if inline fetch fails
            }
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(result));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              status: 'not_found',
              reason: err instanceof Error ? err.message : 'Verification failed',
            })
          );
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    plugins: [
      react(),
      tailwindcss(),
      universityVerificationPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
