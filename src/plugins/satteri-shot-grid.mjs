import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url));

const readUInt24LE = (buffer, offset) =>
  buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);

/**
 * 读取 public 下本地图片的宽高，供渲染层写入 width / height，避免懒加载时布局跳动。
 * 只依赖文件头，不引入额外依赖；识别失败则返回 null，由浏览器自行计算。
 */
const readImageSize = (src) => {
  if (!src || typeof src !== 'string') return null;
  const pathname = decodeURIComponent(src.split(/[?#]/)[0]);
  if (!pathname.startsWith('/')) return null;

  const filePath = path.resolve(PUBLIC_DIR, `.${pathname}`);
  if (!filePath.startsWith(PUBLIC_DIR)) return null;

  let buffer;
  try {
    buffer = fs.readFileSync(filePath);
  } catch {
    return null;
  }

  // PNG：IHDR 中的宽高
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer.subarray(1, 4).toString('ascii') === 'PNG'
  ) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }

  // GIF：逻辑屏幕描述符中的宽高
  if (buffer.length >= 10 && buffer.subarray(0, 3).toString('ascii') === 'GIF') {
    return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
  }

  // WebP：VP8 / VP8L / VP8X 三种块格式
  if (
    buffer.length >= 30 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    const chunk = buffer.subarray(12, 16).toString('ascii');
    if (chunk === 'VP8 ') {
      return {
        width: buffer.readUInt16LE(26) & 0x3fff,
        height: buffer.readUInt16LE(28) & 0x3fff,
      };
    }
    if (chunk === 'VP8L' && buffer[20] === 0x2f) {
      const bits = buffer.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === 'VP8X') {
      return { width: readUInt24LE(buffer, 24) + 1, height: readUInt24LE(buffer, 27) + 1 };
    }
  }

  // JPEG：扫描 SOF 段读取宽高
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 3 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (buffer[offset] === 0xff) offset += 1;
      const marker = buffer[offset];
      offset += 1;
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker >= 0xd0 && marker <= 0xd7) continue;
      if (offset + 2 > buffer.length) break;
      const segmentLength = buffer.readUInt16BE(offset);
      if (segmentLength < 2 || offset + segmentLength > buffer.length) break;
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof) {
        return {
          height: buffer.readUInt16BE(offset + 3),
          width: buffer.readUInt16BE(offset + 5),
        };
      }
      offset += segmentLength;
    }
  }

  return null;
};

const isWhitespaceText = (node) => node?.type === 'text' && /^\s*$/.test(node.value);

const extractParagraphImages = (node) => {
  if (!node || node.type !== 'element' || node.tagName !== 'p') return null;
  const images = [];
  for (const child of node.children ?? []) {
    if (isWhitespaceText(child)) continue;
    if (child.type !== 'element' || child.tagName !== 'img') return null;
    images.push(child);
  }
  return images.length ? images : null;
};

const textValue = (value) => (typeof value === 'string' ? value.trim() : '');

const createFigure = (img) => {
  const sourceProps = img.properties ?? {};
  const title = textValue(sourceProps.title);
  const alt = textValue(sourceProps.alt);
  const caption = title || alt;

  const properties = {};
  if (typeof sourceProps.src === 'string') properties.src = sourceProps.src;
  if (alt) properties.alt = alt;
  properties.loading = sourceProps.loading || 'lazy';
  properties.decoding = sourceProps.decoding || 'async';

  const size = readImageSize(properties.src);
  if (size) {
    properties.width = size.width;
    properties.height = size.height;
  }

  const ratio = size && size.height ? size.width / size.height : 1.6;
  const imgNode = { type: 'element', tagName: 'img', properties, children: [] };
  const children = [imgNode];
  if (caption) {
    children.push({
      type: 'element',
      tagName: 'figcaption',
      properties: {},
      children: [{ type: 'text', value: caption }],
    });
  }

  return {
    type: 'element',
    tagName: 'figure',
    properties: {
      className: ['shot'],
      style: `--shot-ratio: ${ratio.toFixed(4)}`,
    },
    children,
  };
};

/**
 * 多图时按 2 / 3 / 2 的节奏分行，类似轻量杂志拼贴：
 * 单张图片自成一行通栏；多张按 2 / 3 / 2 依次分组，行内按原图宽高比分配宽度并保持等高。
 */
const planRows = (count) => {
  if (count <= 3) return [count];
  const rows = [];
  const cadence = [2, 3, 2];
  let left = count;
  let index = 0;
  while (left > 0) {
    if (left <= 3) {
      rows.push(left);
      break;
    }
    const take = cadence[index % cadence.length];
    rows.push(take);
    left -= take;
    index += 1;
  }
  return rows;
};

const createRow = (images) => ({
  type: 'element',
  tagName: 'div',
  properties: { className: ['shot-row'] },
  children: images.map(createFigure),
});

const createGrid = (images, mode = 'auto') => {
  const layout = images.length <= 1 || mode === 'single' ? 'single' : 'mosaic';
  const rows = [];

  if (layout === 'single') {
    for (const img of images) rows.push(createRow([img]));
  } else {
    const counts = planRows(images.length);
    let cursor = 0;
    for (const count of counts) {
      rows.push(createRow(images.slice(cursor, cursor + count)));
      cursor += count;
    }
  }

  return {
    type: 'element',
    tagName: 'div',
    properties: {
      className: ['shot-grid', `shot-grid--${layout}`],
      dataShotLayout: layout,
    },
    children: rows,
  };
};

const normalizeMode = (value) => {
  if (typeof value !== 'string') return null;
  const mode = value.trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (mode === 'single' || mode === '通栏' || mode === '单图') return 'single';
  if (mode === 'mosaic' || mode === '拼贴' || mode === '多图') return 'mosaic';
  if (mode === 'auto' || mode === '自动') return 'auto';
  return null;
};

/**
 * MDAST 插件：解析 `:::gallery{...}` 容器指令并转成带模式的容器节点。
 * 支持 `:::gallery{single}` / `:::gallery{mosaic}` / `:::gallery{auto}`，
 * 也支持 `:::gallery{mode=single}` 写法。
 */
export const galleryDirectivePlugin = {
  name: 'gallery-directive',
  containerDirective(node, ctx) {
    if (node.name !== 'gallery') return;

    const attrs = node.attributes ?? {};
    let rawMode = null;
    if (typeof attrs.mode === 'string') rawMode = attrs.mode;
    else if ('single' in attrs) rawMode = 'single';
    else if ('mosaic' in attrs) rawMode = 'mosaic';
    else if ('auto' in attrs) rawMode = 'auto';

    let mode = rawMode ? normalizeMode(rawMode) : 'auto';
    if (!mode) {
      ctx.report({
        message: `gallery 指令不支持模式 "${rawMode}"，回退为 auto（可用 single / mosaic / auto）`,
        node,
        severity: 'warning',
      });
      mode = 'auto';
    }

    ctx.setProperty(node, 'data', {
      hName: 'div',
      hProperties: {
        className: ['gallery-block'],
        dataGalleryMode: mode,
      },
    });
  },
};

const hasClass = (node, name) => {
  if (!node || node.type !== 'element') return false;
  const className = node.properties?.className;
  if (Array.isArray(className)) return className.includes(name);
  return typeof className === 'string' && className.split(/\s+/).includes(name);
};

const collectGalleryBlockImages = (node) => {
  const images = [];
  for (const child of node.children ?? []) {
    const paragraphImages = extractParagraphImages(child);
    if (paragraphImages) images.push(...paragraphImages);
  }
  return images;
};

/**
 * Sätteri HAST 渲染插件：截图布局
 * - 作者只用标准 Markdown 图片语法书写，图片放进连续段落即可自动成组
 * - 默认按数量自动判断：单张通栏，多张按 2 / 3 / 2 的行节奏与原始宽高比铺满宽度
 * - 可用 `:::gallery{single}` / `:::gallery{mosaic}` 在 Markdown 中显式指定模式
 * - title 作为图注，没有 title 时回退到 alt
 * - 自动补懒加载、解码方式与 public 图片的真实宽高，宽高读取失败时交给浏览器处理
 */
const shotGridPlugin = {
  name: 'shot-grid',
  after(root, ctx) {
    const children = root.children ?? [];
    const output = [];
    let index = 0;
    let changed = false;

    while (index < children.length) {
      const child = children[index];

      if (hasClass(child, 'gallery-block')) {
        const blockImages = collectGalleryBlockImages(child);
        if (blockImages.length) {
          const mode = normalizeMode(child.properties?.dataGalleryMode) ?? 'auto';
          output.push(createGrid(blockImages, mode));
          changed = true;
          index += 1;
          continue;
        }
        output.push(child);
        index += 1;
        continue;
      }

      const images = extractParagraphImages(child);
      if (!images) {
        output.push(child);
        index += 1;
        continue;
      }

      const group = [...images];
      let cursor = index + 1;
      let lastParagraph = index;

      while (cursor < children.length) {
        const nextImages = extractParagraphImages(children[cursor]);
        if (nextImages) {
          group.push(...nextImages);
          lastParagraph = cursor;
          cursor += 1;
          continue;
        }
        if (isWhitespaceText(children[cursor])) {
          cursor += 1;
          continue;
        }
        break;
      }

      output.push(createGrid(group, 'auto'));
      changed = true;
      index = lastParagraph + 1;
    }

    if (changed) {
      ctx.replaceNode(root, { type: 'root', children: output });
    }
  },
};

export default shotGridPlugin;
