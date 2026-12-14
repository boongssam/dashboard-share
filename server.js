// Firebase App Hosting 용 정적 파일 서버 (의존성 없음). 화면 파일만 내주고, 이 파일·규칙 파일 등은 내주지 않음
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const FILES = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/local.js': 'local.js', '/firebase.js': 'firebase.js',
  '/firebase-config.js': 'firebase-config.js', '/student-snapshot.js': 'student-snapshot.js', '/styles.css': 'styles.css', '/theme.css': 'theme.css' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  // App Hosting 이 넣어 주는 웹 앱 설정을 그대로 씀 → firebase-config.js 에 값을 붙여 넣을 필요 없음 (로컬에서는 파일 값 사용)
  if (url === '/firebase-config.js' && process.env.FIREBASE_WEBAPP_CONFIG) {
    res.writeHead(200, { 'Content-Type': TYPES['.js'], 'Cache-Control': 'no-store' });
    return res.end(`window.FIREBASE_CONFIG = ${process.env.FIREBASE_WEBAPP_CONFIG};`);
  }
  const file = Object.hasOwn(FILES, url) && FILES[url];
  if (!file) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(path.join(__dirname, file), (err, buf) => {
    if (err) { res.writeHead(500); return res.end('Error'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}).listen(process.env.PORT || 8080);
