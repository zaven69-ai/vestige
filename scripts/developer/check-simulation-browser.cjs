/* global __dirname */
/* Integration harness: real React/providers/hooks, DOM substitutes for native services.
   Requires Playwright in the maintainer environment; never used by the mobile app. */
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const http = require("node:http"),
  ts = require("typescript");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../..");
const source = (file) => fs.readFileSync(path.join(root, file), "utf8");
const points = JSON.parse(source("src/data/monuments.json")).filter((m) =>
  [
    "auguste",
    "cybele",
    "theatre-vienne",
    "fourviere",
    "theatre-lyon",
    "saint-jean",
  ].includes(m.id),
);
points.push(
  ...JSON.parse(source("src/data/imported-pois.json")).filter((m) =>
    ["osm-way-88526510", "osm-way-88526506"].includes(m.id),
  ),
);
const checkAudio = process.env.VESTIGE_AUDIO_TEST === "1";
const mocks = new Map();
const mock = (id, code) => mocks.set(id, code);
// This harness focuses on GPS and Live. The separate community harness mounts
// the account and offline providers. Keep network credentials out of this one.
mock(
  path.join(root, "src/lib/community/CommunityProvider.tsx"),
  "const tours=[];exports.useCommunityTours=()=>({ready:true,tours});",
);
mock(
  "react-native",
  `const React=require('react');
const flatten=s=>Array.isArray(s)?Object.assign({},...s.filter(Boolean).map(flatten)):s||{};
function View(p){const origin=React.useRef(null);const style={display:"flex",flexDirection:"column",boxSizing:"border-box",...flatten(p.style)};delete style.transform;if(typeof style.lineHeight==='number')style.lineHeight+='px';return React.createElement('div',{style,
 onPointerDown:e=>{if(p.onStartShouldSetPanResponder?.()){origin.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);p.onPanResponderGrant?.(e)}},
 onPointerMove:e=>{if(origin.current)p.onPanResponderMove?.(e,{dx:e.clientX-origin.current.x,dy:e.clientY-origin.current.y})},
 onPointerUp:e=>{origin.current=null;p.onPanResponderRelease?.(e)},onPointerCancel:e=>{origin.current=null;p.onPanResponderTerminate?.(e)},
 'aria-label':p.accessibilityLabel},p.children)}
function Text(p){return React.createElement('span',{style:flatten(p.style)},p.children)}
exports.View=View;exports.Text=Text;exports.ScrollView=View;exports.Modal=p=>p.visible?React.createElement('section',{'aria-label':'Developer dialog',style:{position:'fixed',inset:0,zIndex:1000,overflow:'auto',display:'flex',flexDirection:'column',background:'#07152C'}},p.children):null;
exports.Animated={ValueXY:class{setValue(){} getTranslateTransform(){return []}},View};
exports.PanResponder={create:c=>({panHandlers:c})};exports.StyleSheet={create:s=>s};
exports.Platform={OS:'ios'};exports.Alert={alert:(title,message,buttons)=>{window.confirmation={title,message,buttons}}};
exports.AppState={currentState:'active',addEventListener:(_,f)=>{window.appListeners.push(f);return {remove(){window.appListeners=window.appListeners.filter(x=>x!==f)}}}};`,
);
mock(
  "react-native-safe-area-context",
  "exports.useSafeAreaInsets=()=>({top:0,bottom:0,left:0,right:0});",
);
mock(
  "@react-native-async-storage/async-storage",
  `module.exports={getItem:async k=>window.storage[k]??null,setItem:async(k,v)=>{window.storageWrites.push([k,v]);window.storage[k]=v}};`,
);
mock(
  "expo-location",
  `exports.Accuracy={High:1};exports.requestForegroundPermissionsAsync=async()=>({status:window.permission?'granted':'denied'});exports.getForegroundPermissionsAsync=exports.requestForegroundPermissionsAsync;exports.hasServicesEnabledAsync=async()=>true;exports.watchPositionAsync=async(_,f)=>{window.gpsCallback=f;return {remove(){window.gpsCallback=null}}};`,
);
mock(
  "expo-router",
  `exports.useLocalSearchParams=()=>window.routeParams;exports.router={navigate:p=>{window.routeParams=p.params}};`,
);
mock(
  path.join(root, "src/lib/progress.ts"),
  `exports.initializeProgress=async()=>{};exports.loadProgress=async()=>({journal:window.journal,xp:window.xp});exports.recordDiscovery=async(_,id,at,xp)=>{window.journal[id]=at;window.xp+=xp;window.discoveryWrites++};`,
);
mock(
  path.join(root, "src/lib/progressDatabase.ts"),
  `// In-memory adapter only. tests/lugdunum.test.ts exercises actual SQLite.
const collection=new Map();
const adapter={
  execAsync:async()=>{},
  getAllAsync:async()=>Array.from(collection.values()),
  withExclusiveTransactionAsync:async fn=>fn(adapter),
  runAsync:async(sql,id,at,xp)=>{
    if(sql.includes('INTO discoveries')&&!window.journal[id]){
      window.journal[id]=at;window.xp+=xp;window.discoveryWrites++;
    }
    if(sql.includes('INTO museum_v1'))collection.set(id,{object_id:id,poi_id:at});
  }
};
exports.progressDatabase=async()=>adapter;`,
);
mock(
  path.join(root, "src/data/monuments.ts"),
  `exports.monuments=${JSON.stringify(points)};exports.trails=[];exports.cities={Lyon:{latitude:45.7602,longitude:4.826},Vienne:{latitude:45.525698,longitude:4.874218}};`,
);
mock(
  path.join(root, "src/components/live/NativeNarration.tsx"),
  "exports.NativeNarration=()=>null;",
);
mock(
  path.join(root, "src/components/ui.tsx"),
  `const React=require('react');exports.s={heading:{color:'white'},body:{color:'#ccc'},caption:{color:'#aaa'}};exports.Button=p=>React.createElement('button',{disabled:p.disabled,onClick:p.onPress,style:{padding:12,margin:4}},p.title);`,
);
if (checkAudio) {
  mocks.delete(path.join(root, "src/components/live/NativeNarration.tsx"));
  mocks.set(
    "react-native",
    mocks.get("react-native") +
      `
exports.Pressable=p=>React.createElement('button',{onClick:p.onPress,'aria-label':p.accessibilityLabel,disabled:p.disabled},p.children);`,
  );
  const ui = path.join(root, "src/components/ui.tsx");
  mocks.set(
    ui,
    mocks.get(ui) +
      `
exports.Icon=()=>React.createElement('span',null,'×');`,
  );
  mock(
    "expo-audio",
    `const React=require('react');
exports.useAudioPlayer=()=>{const [player]=React.useState(()=>{const audio=new Audio('/george.mp3');audio.preload='auto';window.nativeAudio=audio;return {audio,play(){audio.play().catch(e=>{window.audioFailure=String(e)})},pause(){audio.pause()},set volume(v){audio.volume=v}}});React.useEffect(()=>()=>player.audio.pause(),[player]);return player};
exports.useAudioPlayerStatus=player=>{const read=()=>({isLoaded:player.audio.readyState>=2,playing:!player.audio.paused&&!player.audio.ended,isBuffering:player.audio.readyState<3&&!player.audio.paused&&!player.audio.ended,didJustFinish:player.audio.ended,error:player.audio.error?'MP3 decode failed':null,currentTime:player.audio.currentTime,duration:Number.isFinite(player.audio.duration)?player.audio.duration:0});const [status,setStatus]=React.useState(read);React.useEffect(()=>{const timer=setInterval(()=>setStatus(read()),100);return()=>clearInterval(timer)},[player]);return status};
exports.setAudioModeAsync=async mode=>{window.audioMode=mode};`,
  );
}
// Only the platform primitives are replaced for the guided chapter.
// Keep the game UI and the sound component mounted to check taps and focus changes.
mocks.set(
  "react-native",
  mocks.get("react-native") +
    `
exports.Pressable=p=>React.createElement('button',{onClick:p.onPress,'aria-label':p.accessibilityLabel,disabled:p.disabled},p.children);`,
);
const controls = path.join(root, "src/components/ui.tsx");
mocks.set(
  controls,
  mocks.get(controls) +
    "\nexports.Badge=p=>React.createElement('span',null,p.children);",
);
mock(
  path.join(root, "src/components/museum/Artwork.tsx"),
  "exports.Artwork=()=>null;",
);
if (!checkAudio) {
  mock(
    "expo-audio",
    `
const React=require('react');
window.cues=0;
exports.useAudioPlayer=()=>React.useMemo(()=>({play(){window.cues++},pause(){}}),[]);
exports.useAudioPlayerStatus=()=>({isLoaded:true});`,
  );
}
const entry = "/simulation-harness.js";
mock(
  entry,
  `const React=require('react'),{createRoot}=require('react-dom/client');
const {DeveloperLocationProvider,useSimulation}=require('${root}/src/lib/developer/DeveloperLocation.tsx');
const {GameProvider,useGame}=require('${root}/src/lib/store.tsx');
const {LiveProvider,useLive}=require('${root}/src/lib/live/LiveProvider.tsx');
const {useExplorationLocation}=require('${root}/src/hooks/useExplorationLocation.ts');
const {useExplorerGuidance}=require('${root}/src/hooks/useExplorerGuidance.ts');
const {GuidedChapter}=require('${root}/src/components/museum/GuidedChapter.tsx');
const {chapters,hasBadge}=require('${root}/src/data/adventures/lugdunum.ts');
const {DeveloperControls}=require('${root}/src/components/developer/DeveloperControls.tsx');
window.appListeners=[];window.storage={};window.storageWrites=[];window.journal={};window.xp=0;window.discoveryWrites=0;window.permission=true;window.routeParams={};
${checkAudio ? `const AudioPlayer=require('${root}/src/components/live/ExplorerAudioPlayer.tsx').ExplorerAudioPlayer;` : "const AudioPlayer=()=>null;"}
function Harness(){const simulation=useSimulation(),game=useGame(),live=useLive(),location=useExplorationLocation(),guide=useExplorerGuidance(true,location.position);const [open,setOpen]=React.useState(true),[pulse,force]=React.useState(0);
 window.harness={simulation,game,live,guide,hasBadge:()=>hasBadge(game.objects),
 solve:()=>{const chapter=chapters[live.session.index];return game.solve({tour:live.tour,session:live.session,preview:live.preview,arrived:guide.navigation.arrived,chapterId:chapter.id,answer:chapter.correct},()=>guide.active)},
 open:()=>setOpen(true),force:()=>force(pulse+1),snapshot:()=>({enabled:simulation.enabled,fix:location.fix,session:live.session,preview:live.preview,ready:live.ready,xp:game.xp,journal:game.journal,storage:window.storage,writes:window.storageWrites.length,discoveryWrites:window.discoveryWrites,status:guide.navigation.status,arrived:guide.navigation.arrived,route:!!guide.navigation.route})};
 return React.createElement('main',null,React.createElement('h1',null,'Contrôle React — substituts DOM, pas un rendu iPhone'),React.createElement('p',null,simulation.enabled?'MODE TEST — GPS SIMULÉ':'GPS réel'),React.createElement(AudioPlayer),
 guide.active&&guide.tour.id==='lyon-lugdunum'?React.createElement(GuidedChapter,{guide,key:guide.stageKey,chapter:chapters[live.session.index],onNext:()=>live.advance('consulted')}):null,
 React.createElement(DeveloperControls,{open,close:()=>setOpen(false),active:true,mapHeading:0,bottom:20,onTeleport(){},onReturnGPS:()=>game.requestGPS()}))}
createRoot(document.getElementById('root')).render(React.createElement(DeveloperLocationProvider,null,React.createElement(GameProvider,null,React.createElement(LiveProvider,null,React.createElement(Harness)))));`,
);
const modules = new Map();
function resolve(id, from) {
  if (mocks.has(id)) return id;
  if (id.startsWith(".") || id.startsWith("/")) {
    const candidate = id.startsWith("/")
      ? id
      : path.resolve(path.dirname(from), id);
    for (const suffix of ["", ".ts", ".tsx", ".js", ".json", "/index.ts"])
      if (
        mocks.has(candidate + suffix) ||
        (fs.existsSync(candidate + suffix) &&
          fs.statSync(candidate + suffix).isFile())
      )
        return candidate + suffix;
  }
  return require.resolve(id, { paths: [path.dirname(from), root] });
}
function collect(id) {
  if (modules.has(id)) return;
  modules.set(id, "");
  let code = mocks.get(id) ?? fs.readFileSync(id, "utf8");
  if (/\.(png|jpe?g|mp3|glb)$/.test(id)) code = "module.exports=1";
  else if (id.endsWith(".json")) code = "module.exports=" + code;
  else if (/\.tsx?$/.test(id))
    code = ts.transpileModule(code, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
        target: ts.ScriptTarget.ES2020,
      },
    }).outputText;
  code = code.replace(/require\(["']([^"']+)["']\)/g, (_, dep) => {
    const resolved = resolve(dep, id);
    collect(resolved);
    return `require(${JSON.stringify(resolved)})`;
  });
  modules.set(id, code);
}
collect(entry);
const bundle = `const process={env:{NODE_ENV:'development'}};const __DEV__=true;const modules={${[...modules].map(([id, code]) => JSON.stringify(id) + ":function(require,module,exports){\n" + code + "\n}").join(",")}};const cache={};function require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](require,m,m.exports);return m.exports}require(${JSON.stringify(entry)});`;
(async () => {
  const server = http
    .createServer((req, res) => {
      if (checkAudio && req.url === "/george.mp3") {
        res.setHeader("Content-Type", "audio/mpeg");
        res.end(
          fs.readFileSync(
            process.env.GEORGE_MP3 || "/tmp/vestige-george-demo.mp3",
          ),
        );
        return;
      }
      res.setHeader(
        "Content-Type",
        req.url === "/bundle.js" ? "application/javascript" : "text/html",
      );
      res.end(
        req.url === "/bundle.js"
          ? bundle
          : '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#14223a;font:14px system-ui;color:white}button{min-height:44px}main{padding:14px}</style><div id="root"></div><script src="/bundle.js"></script>',
      );
    })
    .listen(0, "127.0.0.1");
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
  });
  try {
    const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
      }),
      errors = [];
    page.on("pageerror", (e) => {
      errors.push(String(e));
      console.error(e);
    });
    const fixtures = ["temple-cybele", "cybele-theatre"].map((n) =>
      JSON.parse(source(`tests/fixtures/navigation/${n}.json`)),
    );
    await page.route(
      "https://valhalla1.openstreetmap.de/route**",
      async (route) => {
        const request = JSON.parse(
          new URL(route.request().url()).searchParams.get("json"),
        );
        const fixture =
          request.locations[1].lon > 4.877 ? fixtures[1] : fixtures[0];
        await route.fulfill({ json: fixture });
      },
    );
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    await page.waitForFunction(() => window.harness?.live.ready);
    if (checkAudio) {
      await page.evaluate(() => {
        window.harness.live.begin();
      });
      await page.waitForFunction(
        () =>
          window.harness.live.session && window.harness.snapshot().writes >= 3,
      );
      const original = await page.evaluate(() => window.harness.snapshot());
      await page
        .getByRole("button", { name: "Tester l’audio George — Rue Mercière" })
        .click();
      await page.evaluate(() =>
        window.confirmation.buttons
          .find((b) => b.text === "Écouter le prototype")
          .onPress(),
      );
      await page.waitForFunction(
        () => window.harness.live.playback?.position > 0.4,
      );
      const firstToken = await page.evaluate(() => {
        window.firstToken = window.harness.live.playback.token;
        return window.firstToken;
      });
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      await page.waitForFunction(
        () =>
          window.nativeAudio.paused &&
          window.harness.live.playback.intent === "pause",
      );
      await page
        .getByRole("button", { name: "Reprendre", exact: true })
        .click();
      await page.waitForFunction(
        () =>
          !window.nativeAudio.paused &&
          window.harness.live.playback.position > 0.8,
      );
      await page.getByRole("button", { name: "Texte", exact: true }).click();
      if (
        !(await page
          .getByText("Vous voici dans la rue Mercière,", { exact: false })
          .count())
      )
        throw Error("Exact transcript missing");
      await page
        .getByRole("button", { name: "Fermer la transcription" })
        .click();
      await page.evaluate(() =>
        window.harness.live.onInterrupted(window.harness.live.playback.token),
      );
      await page.waitForFunction(() => window.nativeAudio.paused);
      await page.getByRole("button", { name: "Rejouer", exact: true }).click();
      await page.waitForFunction(
        () =>
          window.harness.live.playback.token > window.firstToken &&
          window.harness.live.playback.position > 0,
      );
      // Let the supplied MP3 finish naturally: the test HTTP fixture is not a native seek engine.
      await page.waitForFunction(
        () => window.harness.live.playback.ended,
        undefined,
        { timeout: 45000 },
      );
      if (
        (await page.evaluate(() => window.harness.live.session.index)) !==
        original.session.index
      )
        throw Error("Audio advanced visit");
      await page
        .getByRole("button", { name: "Réécouter", exact: true })
        .click();
      await page.waitForFunction(
        () =>
          !window.harness.live.playback.ended &&
          window.harness.live.playback.position > 0,
      );
      await page.evaluate(() =>
        window.appListeners.forEach((f) => f("background")),
      );
      await page.waitForFunction(() => window.nativeAudio.paused);
      await page.evaluate(() =>
        window.appListeners.forEach((f) => f("active")),
      );
      await page
        .getByRole("button", { name: "Fermer et arrêter le lecteur audio" })
        .click();
      await page.waitForFunction(() => window.harness.live.playback === null);
      const after = await page.evaluate(() => window.harness.snapshot());
      if (
        original.xp !== after.xp ||
        original.discoveryWrites !== after.discoveryWrites ||
        JSON.stringify(original.session) !== JSON.stringify(after.session)
      )
        throw Error("Audio mutated progress");
      if (errors.length) throw Error(errors.join("\n"));
      console.log(
        JSON.stringify(
          {
            passed: true,
            checks: [
              "actual MP3 decoded in browser audio adapter",
              "real NativeNarration hooks",
              "manual developer entry",
              "pause/resume/replay",
              "exact user transcript",
              "interruption and background pause",
              "finish does not advance or reward",
              "one player closed",
            ],
            duration: 34.22,
            firstToken,
          },
          null,
          2,
        ),
      );
      return;
    }
    // A real saved session exists before testing; stale handlers must not mutate it in simulation.
    await page.evaluate(() => {
      window.harness.live.begin();
      window.savedAdvance = window.harness.live.advance;
    });
    await page.waitForFunction(
      () =>
        window.harness.live.session && window.harness.snapshot().writes >= 3,
    );
    await page.evaluate(async () => {
      await window.harness.game.requestGPS();
      window.gpsCallback({
        coords: {
          latitude: 45.525698,
          longitude: 4.874218,
          accuracy: 5,
          heading: 0,
          speed: 0,
        },
        timestamp: Date.now(),
      });
    });
    await page.waitForFunction(() => window.harness.game.fix);
    await page
      .getByRole("button", { name: "Activer le mode test à Lyon" })
      .click();
    await page.evaluate(() =>
      window.confirmation.buttons.find((b) => b.text === "Activer").onPress(),
    );
    await page.waitForFunction(
      () =>
        window.harness.live.preview &&
        window.harness.live.ready &&
        window.harness.guide.active,
    );
    await page.evaluate(() => window.harness.open());
    await page
      .getByRole("button", {
        name: "Téléporter · Temple d’Auguste et de Livie",
      })
      .click();
    const before = await page.evaluate(() => window.harness.snapshot());
    const result = await page.evaluate(async () => {
      window.savedAdvance("consulted");
      return window.harness.game.discover("auguste");
    });
    if (result !== "simulation") throw Error("Discovery was not blocked");
    const joystick = page.getByLabel(
        "Joystick de test : faites glisser pour déplacer Catia",
      ),
      box = await joystick.boundingBox();
    await page.mouse.move(box.x + 54, box.y + 54);
    await page.mouse.down();
    await page.mouse.move(box.x + 88, box.y + 54);
    await page.waitForTimeout(1300);
    await page.mouse.up();
    await page.waitForTimeout(300);
    const moved = await page.evaluate(() => window.harness.snapshot());
    if (!(moved.fix.longitude > before.fix.longitude) || moved.fix.speed !== 0)
      throw Error("Joystick did not move/stop");
    await page.evaluate(() => window.harness.open());
    await page
      .getByRole("button", { name: "Téléporter · Théâtre antique" })
      .click();
    await page.waitForFunction(
      () => Math.abs(window.harness.snapshot().fix.longitude - 4.878314) < 1e-8,
    );
    await page.evaluate(() => window.harness.open());
    await page
      .getByRole("button", {
        name: "Téléporter · Temple d’Auguste et de Livie",
      })
      .click();
    await page.waitForFunction(() => window.harness.guide.navigation.arrived);
    await page.evaluate(() => window.harness.live.advance("consulted"));
    await page.waitForFunction(
      () =>
        window.harness.live.session.index === 1 &&
        window.harness.guide.navigation.status === "ready" &&
        window.harness.guide.navigation.route,
    );
    await page.evaluate(() => window.harness.live.play());
    await page.waitForFunction(() =>
      window.harness.live.audioError?.includes("préparation"),
    );
    const after = await page.evaluate(() => window.harness.snapshot());
    if (
      JSON.stringify(before.storage) !== JSON.stringify(after.storage) ||
      before.writes !== after.writes ||
      after.xp !== before.xp ||
      after.discoveryWrites !== before.discoveryWrites
    )
      throw Error("Simulation wrote real progress");
    await page.screenshot({
      path: path.join(os.tmpdir(), "vestige-issue7-dom-check.png"),
    });
    await page.evaluate(() => window.harness.open());
    await page.getByRole("button", { name: "Revenir au GPS réel" }).click();
    await page.waitForFunction(
      () => !window.harness.live.preview && !window.harness.simulation.enabled,
    );
    const restored = await page.evaluate(() => window.harness.snapshot());
    if (restored.session.index !== 0 || restored.fix !== null)
      throw Error("Real state was contaminated or GPS restart failed");
    await page.evaluate(() =>
      window.gpsCallback({
        coords: {
          latitude: 45.525698,
          longitude: 4.874218,
          accuracy: 5,
          heading: 0,
          speed: 0,
        },
        timestamp: Date.now(),
      }),
    );
    await page.waitForFunction(() => window.harness.game.fix);
    const realClaim = await page.evaluate(() =>
      window.harness.game.discover("auguste"),
    );
    if (realClaim !== "ok")
      throw Error("Real discoveries failed after returning from simulation");
    // Run the device branch through all three stops with browser-only sensor fixtures.
    // No OS location, journal, audio service or actual routing service is used.
    const initialXP = await page.evaluate(() => window.harness.game.xp);
    await page.evaluate(() => {
      window.routeParams = { guide: "start", command: "test-lugdunum" };
      window.harness.live.begin("lyon-lugdunum");
    });
    await page.waitForFunction(
      () => window.harness.live.session?.tourId === "lyon-lugdunum",
    );
    const away = await page.evaluate(() => window.harness.solve());
    if (away.status !== "gps")
      throw Error("No visit should be recorded before arrival");
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(
        (index) => window.harness.live.session.index === index,
        i,
      );
      const send = async (msAgo) =>
        page.evaluate((age) => {
          const stop = window.harness.guide.stop;
          window.gpsCallback({
            coords: { ...stop.approach, accuracy: 6, speed: 0 },
            timestamp: Date.now() - age,
          });
        }, msAgo);
      await send(250);
      await page.waitForTimeout(3300);
      await send(0);
      await page.waitForFunction(() => window.harness.guide.navigation.arrived);
      const byText = (t) => page.getByText(t, { exact: true });
      const answers = [
        "Elle montre une course de chars",
        "La capacité double environ",
        "À l’odéon",
      ];
      if (!i) {
        await byText("Lire l’histoire et les sources").click();
        await byText("George · brouillon non validé").waitFor();
        await byText("Elle situe la piste à Fourvière").click();
        await byText("INDICE DE CATIA").waitFor();
        if (
          await page.evaluate(
            () => window.harness.game.objects.length || window.cues,
          )
        )
          throw Error("Unexpected reward for a wrong answer");
      }
      await byText(answers[i]).click();
      await byText("NOUVEL OBJET").waitFor();
      await page.waitForFunction((n) => window.cues === n, i + 1);
      if (!i) {
        await page.evaluate(() => window.harness.live.setVisible(false));
        await page.waitForFunction(() => !window.harness.live.visible);
        await page.evaluate(() => window.harness.live.setVisible(true));
        await page.waitForFunction(() => window.harness.live.visible);
      }
      if (i === 2) await byText("Badge « Mémoire de Fourvière »").waitFor();
      await page.waitForFunction(
        (n) => window.harness.game.objects.length === n,
        i + 1,
      );
      const repeat = await page.evaluate(() => window.harness.solve());
      if (repeat.status !== "repeat" || repeat.xp !== 0)
        throw Error("Double award");
      if (i === 1) {
        await page.evaluate(() => {
          const advance = window.harness.live.advance;
          advance("consulted");
          advance("consulted");
        });
      } else {
        await byText(
          i === 2 ? "Terminer l’aventure" : "Étape suivante",
        ).click();
      }
      await page.waitForFunction(
        (index) => window.harness.live.session.index === index,
        i + 1,
      );
    }
    const completed = await page.evaluate(() => ({
      earned: window.harness.game.xp,
      cues: window.cues,
      badge: window.harness.hasBadge(),
      ended: !!window.harness.live.session.endedAt,
    }));
    if (
      completed.cues !== 3 ||
      !completed.badge ||
      !completed.ended ||
      completed.earned !== initialXP + 220
    )
      throw Error("Incomplete collection or XP mismatch");
    // Denied permission must be safe after returning from simulation.
    await page.evaluate(async () => {
      window.permission = false;
      await window.harness.game.requestGPS();
    });
    await page.waitForFunction(() =>
      window.harness.game.gps.includes("refusée"),
    );
    const denied = await page.evaluate(() => ({
      gps: window.harness.game.gps,
      fix: window.harness.game.fix,
    }));
    if (denied.fix !== null || !denied.gps.includes("refusée"))
      throw Error("GPS denial not handled");
    if (errors.length) throw Error(errors.join("\n"));
    console.log(
      JSON.stringify(
        {
          passed: true,
          checks: [
            "actual React providers/hooks mounted",
            "joystick pointer move/release",
            "theatre teleport preset",
            "stale real handler rejected",
            "XP/discovery and Live storage unchanged",
            "confirmed simulated arrival and pedestrian route",
            "ephemeral next step",
            "honest missing audio state",
            "restore real session",
            "real discovery works again",
            "denied GPS safe",
            "Lugdunum device branch with GPS fixtures and three confirmed arrivals",
            "real chapter controls, draft label, wrong answer, three cue starts including a focus change",
            "three unique objects, badge and exactly 220 XP",
            "double advance cannot skip the next stop",
          ],
          beforeWrites: before.writes,
          afterWrites: after.writes,
          screenshot: path.join(os.tmpdir(), "vestige-issue7-dom-check.png"),
        },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
