const {app,BrowserWindow}=require('electron');
app.whenReady().then(()=>{const w=new BrowserWindow({width:1280,height:800});w.setMenuBarVisibility(false);w.loadFile('index.html');});
app.on('window-all-closed',()=>app.quit());
