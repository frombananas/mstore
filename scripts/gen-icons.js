var fs = require('fs');
var zlib = require('zlib');
var path = require('path');

function createPNG(size, color) {
  // Minimal PNG encoder
  function crc32(buf) {
    var crc = -1;
    for (var i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (var j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ -1) >>> 0;
  }

  function chunk(type, data) {
    var len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    var t = Buffer.from(type, 'ascii');
    var crcBuf = Buffer.alloc(4);
    var body = Buffer.concat([t, data]);
    crcBuf.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crcBuf]);
  }

  var raw = Buffer.alloc(size * size * 4 + size);
  for (var y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter none
    for (var x = 0; x < size; x++) {
      var off = y * (size * 4 + 1) + 1 + x * 4;
      raw[off] = 0;     // R
      raw[off+1] = 0;   // G
      raw[off+2] = 0;   // B
      raw[off+3] = 255; // A
    }
  }

  // Draw white square outline
  var margin = Math.floor(size * 0.15);
  for (var y = margin; y < size - margin; y++) {
    for (var x = margin; x < size - margin; x++) {
      var off = y * (size * 4 + 1) + 1 + x * 4;
      var isBorder = y === margin || y === size - margin - 1 || x === margin || x === size - margin - 1;
      var isCross = (x >= size/2-1 && x <= size/2 && y >= margin && y < size-margin) ||
                    (y >= size/2-1 && y <= size/2 && x >= margin && x < size-margin);
      if (isBorder || isCross) {
        raw[off] = 255; raw[off+1] = 255; raw[off+2] = 255; raw[off+3] = 255;
      }
    }
  }

  var compressed = zlib.deflateSync(raw);

  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);    // width
  ihdr.writeUInt32BE(size, 4);    // height
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // color type RGBA
  ihdr[10] = 0;  // compression
  ihdr[11] = 0;  // filter
  ihdr[12] = 0;  // interlace

  var sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', compressed), chunk('IEND', Buffer.alloc(0))]);
}

var dir = path.join(__dirname, '..', 'icons');
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

[48, 96, 192, 512].forEach(function (s) {
  fs.writeFileSync(path.join(dir, 'icon-' + s + '.png'), createPNG(s));
  console.log('Created icon-' + s + '.png');
});
