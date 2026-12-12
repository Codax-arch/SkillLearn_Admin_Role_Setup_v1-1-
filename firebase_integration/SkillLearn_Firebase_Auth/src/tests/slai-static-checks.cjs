const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const checks = [];
function test(name, fn) { try { fn(); checks.push({name, result:'PASS'}); } catch (e) { checks.push({name, result:'FAIL', error:e.message}); } }
test('SL AI is integrated into the existing authenticated app shell', () => { assert.match(js, /if\s*\(isLoggedIn\(\)\)\s*buildAI\(\)/); assert.match(js, /function buildAI\(\)/); });
test('Per-account saved conversations and legacy history migration exist', () => { assert.match(js, /KEY\.aiChats/); assert.match(js, /skillearn_ai_chats/); assert.match(js, /slai-migrated/); assert.match(js, /store\[emailKey\]\s*=\s*conversations/); });
test('New Chat, recent history, search, restore and delete controls are wired', () => { for (const s of ['slai-new-chat','slai-recent-list','slai-search-open','slai-search-result','slai-open-chat','slai-delete-chat']) assert.ok(js.includes(s), `missing ${s}`); assert.match(js, /localStorage|writeJSON/); });
test('Submission has a duplicate-request lock and Enter handling', () => { assert.match(js, /if\s*\(busy\)\s*return/); assert.match(js, /e\.key==='Enter'&&!e\.shiftKey/); assert.match(js, /sendBtn\.disabled=value/); });
test('Processing, error and retry states are tied to request lifecycle', () => { assert.match(js, /function addProcessing\(/); assert.match(js, /function addError\(/); assert.match(js, /finally\{setBusy\(false\)/); assert.match(js, /\.slai-retry/); });
test('No fake AI answer is returned when the provider is missing', () => { assert.match(js, /window\.SKILLEARN_AI/); assert.match(js, /response service is not connected/); });
test('Images, Schedule and Library states are present and honest', () => { for (const s of ['data-slai-view="images"','data-slai-view="schedule"','data-slai-view="library"','not connected in this project build','not configured in the current SkillLearn source','courses.html']) assert.ok(js.includes(s), `missing ${s}`); });
test('Responsive sidebar drawer, safe-area composer and reduced-motion rules exist', () => { assert.match(css, /@media\(max-width:760px\)/); assert.match(css, /slai-sidebar-open/); assert.match(css, /env\(safe-area-inset-bottom\)/); assert.match(css, /prefers-reduced-motion:reduce/); });
test('Course catalogue and existing app entry points remain in source', () => { for (const f of ['index.html','dashboard.html','courses.html','course.html','course-learning.html']) assert.ok(fs.existsSync(path.join(root,f)), `missing ${f}`); assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'), /styles\.css/); assert.match(fs.readFileSync(path.join(root,'index.html'),'utf8'), /app\.js/); });
test('Local HTML script/style/image references resolve', () => {
  const htmlFiles=fs.readdirSync(root).filter(f=>f.endsWith('.html'));const missing=[];
  for(const file of htmlFiles){const source=fs.readFileSync(path.join(root,file),'utf8');const re=/(?:src|href)=["']([^"']+)["']/gi;let m;while((m=re.exec(source))){const value=m[1].trim();if(!value||/^(?:#|data:|javascript:|mailto:|tel:|https?:|\/\/)/i.test(value))continue;const clean=value.split(/[?#]/)[0];if(clean&&!fs.existsSync(path.resolve(root,clean)))missing.push(`${file} -> ${value}`);}}
  assert.deepEqual(missing,[]);
});
test('AI launcher is labelled AI and opens a non-blocking popup by default', () => {
  assert.match(js, /float\.innerHTML = `[^`]*ai-float-label[^`]*AI/);
  assert.match(js, /function openPopup\(\)\{popup\.classList\.add\('open'\)/);
  assert.match(js, /slai-toggle-size/);
});
test('Installable AI desktop PWA has a valid manifest, service worker and launch route', () => {
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'sl-ai.webmanifest'),'utf8'));
  assert.equal(manifest.display,'standalone');
  assert.match(manifest.start_url,/dashboard\.html\?openAI=1/);
  assert.ok(fs.existsSync(path.join(root,'sw.js')));
  assert.ok(fs.existsSync(path.join(root,'sl-ai-icon-192.png')));
  assert.ok(fs.existsSync(path.join(root,'sl-ai-icon-512.png')));
  assert.match(js,/navigator\.serviceWorker\.register\('sw\.js'\)/);
  assert.match(js,/get\('openAI'\)==='1'/);
  assert.match(fs.readFileSync(path.join(root,'dashboard.html'),'utf8'),/rel="manifest" href="sl-ai\.webmanifest"/);
});

test('Compact popup exposes only image, file, voice and send controls; full tools remain in expanded workspace', () => { for (const token of ['slai-attach-image','slai-attach-file','slai-voice-record','slai-image-input','slai-file-input','navigator.mediaDevices.getUserMedia','attachments:outgoingAttachments']) assert.ok(js.includes(token), `missing ${token}`); assert.match(css, /slai-app:not\(\.ai-popup-fullscreen\) \.slai-sidebar\{display:none!important/); });
test('Popup layers above navigation and animated background respects reduced motion', () => { assert.match(css, /z-index:2147483000!important/); assert.match(css, /@keyframes slai-popup-cosmos/); assert.match(css, /prefers-reduced-motion:reduce/); });


test('Compact popup has an animated plus-menu for image, file, and voice tools', () => {
  assert.match(js, /class=\"slai-tools-toggle\"/);
  assert.match(js, /function setToolsMenu\(open\)/);
  assert.match(js, /setToolsMenu\(false\);imageInput\.click\(\)/);
  assert.match(css, /slai-tools-open \.slai-composer-tools/);
  assert.match(css, /translateY\(10px\) scale\(\.96\)/);
  assert.match(js, /slai-attach-image/); assert.match(js, /slai-attach-file/); assert.match(js, /slai-voice-record/);
});
test('Compact popup supports bounded edge and corner resizing with a minimum usable size', () => {
  assert.match(js, /slai-resize-handle/); assert.match(js, /data-resize-edge/);
  assert.match(js, /const minW=360,minH=390/); assert.match(js, /pointermove/);
  assert.match(css, /slai-resize-ne/); assert.match(css, /slai-user-resized/);
  assert.match(css, /min-width:360px!important;min-height:390px!important/);
  assert.match(css, /ai-popup-fullscreen \.slai-resize-handle/);
});
test('Popup resizing and fullscreen transitions are animated and honor reduced-motion preferences', () => {
  assert.match(css, /transition:width \.32s cubic-bezier/);
  assert.match(css, /ai-popup\.slai-app\.ai-popup-fullscreen\{transition:width \.34s/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});


test('Voice recording sits beside Send while the plus menu contains photo, file and screen-photo tools', () => {
  const composer=js.slice(js.indexOf('<footer class="slai-composer-wrap">'),js.indexOf('</footer>'));
  assert.ok(composer.indexOf('class="slai-voice-record"') > composer.indexOf('class="slai-composer"'));
  assert.ok(composer.indexOf('class="slai-voice-record"') < composer.indexOf('class="slai-send"'));
  const tools=composer.slice(composer.indexOf('class="slai-composer-tools"'),composer.indexOf('</div><textarea'));
  assert.match(tools,/slai-attach-image/);assert.match(tools,/slai-attach-file/);assert.match(tools,/slai-take-photo/);assert.doesNotMatch(tools,/slai-voice-record/);
});
test('Screen photo uses explicit browser screen-share permission and queues a PNG attachment', () => {
  assert.match(js,/getDisplayMedia\(\{video:\{displaySurface:'browser'\},audio:false\}\)/);
  assert.match(js,/canvas\.toBlob\(resolve,'image\/png'\)/);assert.match(js,/screen-photo-\$\{Date\.now\(\)\}\.png/);
  assert.match(js,/takePhotoButton\.addEventListener\('click',\(\)=>\{setToolsMenu\(false\);captureScreenPhoto\(\);\}\)/);
});
test('Composer focus no longer adds a prominent outer focus box and fullscreen control stays visible', () => {
  assert.match(css,/slai-composer-box:focus-within\{border-color:rgba\(112,118,142,.28\)!important;box-shadow:0 6px 26px/);
  assert.match(css,/slai-top-actions \.slai-toggle-size\{display:inline-grid!important/);assert.match(js,/sizeToggle\.hidden=false;sizeToggle\.style\.setProperty\('display','inline-grid','important'\)/);
});

console.log(JSON.stringify({checks,passed:checks.filter(c=>c.result==='PASS').length,total:checks.length},null,2));
if(checks.some(c=>c.result==='FAIL')) process.exit(1);
