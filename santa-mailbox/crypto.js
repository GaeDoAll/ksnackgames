/**
 * URL 파라미터 난독화/복호화 유틸리티
 * - 히든 메시지가 URL 주소창에 평문으로 노출되지 않도록
 *   UTF-8 바이트 변환 -> XOR 키 치환 -> URL-safe Base64 인코딩을 수행합니다.
 */
(function (global) {
  const SECRET_KEY = [0x53, 0x41, 0x4e, 0x54, 0x41, 0x32, 0x30, 0x32, 0x36]; // "SANTA2026"

  function xorBytes(bytes) {
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ SECRET_KEY[i % SECRET_KEY.length];
    }
    return out;
  }

  function toBase64Url(uint8) {
    let binary = '';
    for (let i = 0; i < uint8.length; i++) {
      binary += String.fromCharCode(uint8[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(str) {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function encodePayload(obj) {
    const json = JSON.stringify(obj);
    const utf8 = new TextEncoder().encode(json);
    const xored = xorBytes(utf8);
    return toBase64Url(xored);
  }

  function decodePayload(token) {
    try {
      const xored = fromBase64Url(token);
      const utf8 = xorBytes(xored);
      const json = new TextDecoder().decode(utf8);
      return JSON.parse(json);
    } catch (err) {
      console.warn('Payload decode failed:', err);
      return null;
    }
  }

  global.SantaCrypto = {
    encodePayload,
    decodePayload,
  };
})(window);
