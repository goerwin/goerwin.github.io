import type { APIRoute } from 'astro';
import sharp from 'sharp';
import logo from '@/assets/logo.svg?raw';

// Places that can't use the SVG logo get these, made from it on each build.
export const getStaticPaths = () => [
  { params: { icon: 'favicon.ico' } },
  { params: { icon: 'apple-touch-icon.png' } },
];

export const GET: APIRoute = async ({ params }) => {
  const image = sharp(Buffer.from(logo));

  // iPhones round the corners themselves, so the color fills the square
  if (params.icon === 'apple-touch-icon.png') {
    const png = image.resize(180).flatten({ background: '#1b1b1c' }).png();
    return new Response(new Uint8Array(await png.toBuffer()));
  }

  // An .ico file is a PNG after this 22-byte header
  const size = 48;
  const png = await image.resize(size).png().toBuffer();
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); // it's an icon
  header.writeUInt16LE(1, 4); // with one image
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10); // color planes
  header.writeUInt16LE(32, 12); // bits per pixel
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(header.length, 18); // where the PNG starts
  return new Response(new Uint8Array(Buffer.concat([header, png])));
};
