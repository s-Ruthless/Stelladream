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

const imageRatio = (img) => {
  const src = img?.properties?.src;
  const size = readImageSize(src);
  return size && size.height ? size.width / size.height : 1.6;
};

/**
 * 多图组内后续图片按宽高比自适应分行，不再写死 2 / 3 / 2：
 * 先估算整组所需的行数，再让每行的宽高比之和尽量均衡，
 * 这样不同比例的截图拼在一起时行高更稳定，也不会出现固定列数导致的大块留白。
 */
const planRowsByRatio = (ratios) => {
  const count = ratios.length;
  if (count <= 1) return [count];

  const TARGET_ROW_RATIO = 3.9;
  const totalRatio = ratios.reduce((sum, ratio) => sum + ratio, 0);
  const estimated = Math.max(1, Math.round(totalRatio / TARGET_ROW_RATIO));
  const rowCount = Math.max(1, Math.min(Math.floor(count / 2), estimated));
  const average = totalRatio / rowCount;
  const minPerRow = Math.floor(count / rowCount) >= 2 ? 2 : 1;

  const counts = [];
  let cursor = 0;
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const remainingRows = rowCount - rowIndex;
    if (remainingRows === 1) {
      counts.push(count - cursor);
      break;
    }

    const minEnd = cursor + minPerRow;
    const maxEnd = count - (remainingRows - 1) * minPerRow;
    let sum = 0;
    let bestEnd = minEnd;
    let bestDiff = Infinity;

    for (let end = cursor + 1; end <= maxEnd; end += 1) {
      sum += ratios[end - 1];
      if (end < minEnd) continue;
      const diff = Math.abs(sum - average);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestEnd = end;
      }
      if (sum > average && diff >= bestDiff) break;
    }

    counts.push(bestEnd - cursor);
    cursor = bestEnd;
  }
  return counts;
};

const createRow = (images) => ({
  type: 'element',
  tagName: 'div',
  properties: { className: ['shot-row'] },
  children: images.map((img) => createFigure(img)),
});

/** 未包裹在 :::gallery 中的图片：逐张通栏展示 */
const createSingleGrid = (images) => ({
  type: 'element',
  tagName: 'div',
  properties: {
    className: ['shot-grid', 'shot-grid--single'],
    dataShotLayout: 'single',
  },
  children: images.map((img) => createRow([img])),
});

/** 包裹在 :::gallery 中的多图：第一张通栏，其余按宽高比自适应分行 */
const createGalleryGrid = (images) => {
  if (images.length <= 1) return createSingleGrid(images);

  const rows = [createRow([images[0]])];
  const rest = images.slice(1);
  const counts = planRowsByRatio(rest.map(imageRatio));
  let cursor = 0;
  for (const rowCount of counts) {
    rows.push(createRow(rest.slice(cursor, cursor + rowCount)));
    cursor += rowCount;
  }

  return {
    type: 'element',
    tagName: 'div',
    properties: {
      className: ['shot-grid', 'shot-grid--gallery'],
      dataShotLayout: 'gallery',
    },
    children: rows,
  };
};

/**
 * MDAST 插件：把 `:::gallery ... :::` 容器指令转成带标记的容器节点。
 * 作者只需用 :::gallery 包裹图片，不需要再写模式参数。
 */
export const galleryDirectivePlugin = {
  name: 'gallery-directive',
  containerDirective(node, ctx) {
    if (node.name !== 'gallery') return;
    ctx.setProperty(node, 'data', {
      hName: 'div',
      hProperties: {
        className: ['gallery-block'],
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
 * - 未用 :::gallery 包裹的图片：每张都按单张通栏展示
 * - 用 :::gallery ... ::: 包裹的图片：第一张通栏，其余多图自适应拼贴
 * - 多图行数由原图宽高比计算，不固定 2 / 3 / 2 节奏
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
          output.push(createGalleryGrid(blockImages));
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

      output.push(createSingleGrid(group));
      changed = true;
      index = lastParagraph + 1;
    }

    if (changed) {
      ctx.replaceNode(root, { type: 'root', children: output });
    }
  },
};

export default shotGridPlugin;
