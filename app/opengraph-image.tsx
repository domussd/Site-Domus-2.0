import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Domus Soluções Digitais';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OGImage() {
  const [font, mark] = await Promise.all([
    readFile(join(process.cwd(), 'app/fonts/Inter-Bold.woff')),
    readFile(join(process.cwd(), 'public/marca-empilhada.png'), 'base64'),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#080028',
          color: '#FFCC99',
          fontFamily: 'Inter',
          padding: '0 64px',
        }}
      >
        <div style={{ fontSize: 56, lineHeight: 1.2, letterSpacing: -1.5, color: '#FFFFFF', width: 560 }}>
          Sistemas, apps, sites e agentes de IA
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${mark}`} height={500} alt="" />
      </div>
    ),
    { ...size, fonts: [{ name: 'Inter', data: font, weight: 700 }] }
  );
}
