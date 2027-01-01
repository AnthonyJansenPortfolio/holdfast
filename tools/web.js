// Gathers the game into www/ for the iOS, Android and desktop apps, and gives them all the version in version.json.
// The website does not use www/: GitHub Pages serves index.html as it is.
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..'),www=path.join(root,'www'),at=(...p)=>path.join(root,...p);
const V=JSON.parse(fs.readFileSync(at('version.json'),'utf8')).version,html=fs.readFileSync(at('index.html'),'utf8'),base=fs.readFileSync(at('game/core/base.js'),'utf8');
if(!base.includes(`VERSION='${V}'`))throw Error('version.json and VERSION in game/core/base.js differ');
fs.rmSync(www,{recursive:true,force:true});fs.mkdirSync(www);
for(const f of ['version.json','icon-192.png','icon-512.png','touch-icon-180.png','fonts','game'])fs.cpSync(at(f),path.join(www,f),{recursive:true});
fs.copyFileSync(at('desktop/bridge.js'),path.join(www,'desktop.js'));
fs.copyFileSync(at('mobile/bridge.js'),path.join(www,'mobile.js'));
fs.copyFileSync(at('node_modules/@capacitor/core/dist/capacitor.js'),path.join(www,'capacitor.js'));
// Each bridge does nothing outside its own app.
const css='<link rel="stylesheet" href="game/style.css">';if(!html.includes(css))throw Error('The style line in index.html has changed');
const head='<link rel="manifest" href="manifest.webmanifest">\n';if(!html.includes(head))throw Error('The manifest line in index.html has changed');
fs.writeFileSync(path.join(www,'index.html'),html.replace(head,'').replace(css,'<script src="capacitor.js"></script><script src="mobile.js"></script><script src="desktop.js"></script>\n'+css));
// Stores want a whole number that always goes up: 0.16.0 is 1600, 1.2.3 is 10203.
const [a,b,c]=V.split('.').map(Number),code=a*10000+b*100+c;
const put=(f,...subs)=>{const p=at(f),was=fs.readFileSync(p,'utf8');let s=was;for(const [re,to] of subs){if(!re.test(s))throw Error(`${f}: nothing matches ${re}`);s=s.replace(re,to)}if(s!==was)fs.writeFileSync(p,s)};
put('package.json',[/"version": "[^"]*"/,`"version": "${V}"`]);
put('android/app/build.gradle',[/versionCode \d+/,`versionCode ${code}`],[/versionName "[^"]*"/,`versionName "${V}"`]);
put('ios/App/App.xcodeproj/project.pbxproj',[/CURRENT_PROJECT_VERSION = [^;]+;/g,`CURRENT_PROJECT_VERSION = ${code};`],[/MARKETING_VERSION = [^;]+;/g,`MARKETING_VERSION = ${V};`]);
console.log(`www/ holds Rival Isles ${V}, build ${code}`);
