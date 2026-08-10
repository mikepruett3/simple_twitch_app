// main.js

// https://www.electronforge.io/config/makers/squirrel.windows
if (require('electron-squirrel-startup')) return;

const { app, session, BrowserWindow, Menu, Tray, nativeImage, dialog } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { getHA, setHA } = require('./settings.js');

const BetterTTVURL = pathToFileURL(path.join(__dirname, "extensions/BetterTTV/betterttv.js")).href
const stylingURL = pathToFileURL(path.join(__dirname, "style/override.css")).href
const TwitchLootCollectorPath = path.join(__dirname, "extensions/Twitch-Loot-Collector")

const { ElectronBlocker } = require('@ghostery/adblocker-electron');

// Disable Hardware Acceleration
// https://www.electronjs.org/docs/latest/tutorial/offscreen-rendering
if (!getHA()) {
    app.disableHardwareAcceleration()
}

const createWindow = () => {
    const window = new BrowserWindow({
        width: 1280,
        height: 720,
        title: "Twitch App",
        icon: __dirname + '/images/Twitch.png',
        autoHideMenuBar: true,
        webPreferences: {
            nodeIntegration: true,
            webSecurity: false,
            contextIsolation: false,
            webviewTag: true,
            nativeWindowOpen: true
        }
  })

    window.webContents.on("will-navigate", (event, url) => {
        if (url.indexOf("https://www.twitch.tv") !== 0) {
          event.preventDefault()
        }
    })

    window.webContents.on("did-navigate", (event, url) => {
        if (url.indexOf("https://www.twitch.tv") !== 0) return
        window.webContents.executeJavaScript(
            `(function() {
              const head = document.getElementsByTagName('head')[0]
              const script = document.createElement('script')
              script.type = 'text/javascript'
              script.src = '${BetterTTVURL}'
              head.appendChild(script)
              const link = document.createElement('link')
              link.rel = 'stylesheet'
              link.href = '${stylingURL}'
               head.appendChild(link)
            })()`,
            true,
        )
    })

    window.loadURL("https://www.twitch.tv/directory/following")
    window.once("ready-to-show", () => {
        window.show()
    })

    ElectronBlocker.fromPrebuiltAdsAndTracking(globalThis.fetch).then((blocker) => {
        blocker.enableBlockingInSession(session.defaultSession);
    });

    const contextMenu = Menu.buildFromTemplate([
        {
            label: 'Hardware Acceleration',
            type: 'checkbox',
            checked: getHA(),
            click({ checked }) {
                setHA(checked)
                dialog.showMessageBox(
                    null,
                    {
                        type: 'info',
                        title: 'info',
                        message: 'Exiting Applicatiom, as Hardware Acceleration setting has been changed...'
                    })
                    .then(result => {
                      if (result.response === 0) {
                        app.relaunch();
                        app.exit()
                      }
                    }
                )
            }
        },
        {
            label: 'Clear Cache',
            click: () => {
                session.defaultSession.clearStorageData()
                app.relaunch();
                app.exit();
            }
        },
        {
            label: 'Reload',
            click: () => window.reload()
        },
        {
            label: 'Quit',
            type: 'normal',
            role: 'quit'
        }
    ])

    let tray = null
    if (process.platform == 'darwin') {
        const icon = nativeImage.createFromPath(__dirname + '/images/Twitch.icns')
        tray = new Tray(icon)
    } else if (process.platform == 'win32') {
        const icon = nativeImage.createFromPath(__dirname + '/images/Twitch.ico')
        tray = new Tray(icon)
    } else if (process.platform == 'linux') {
        const icon = nativeImage.createFromPath(__dirname + '/images/Twitch.png')
        tray = new Tray(icon)
    }

    tray.setToolTip('Twitch App')
    tray.setTitle('Twitch App')
    tray.setContextMenu(contextMenu)
}

app.whenReady().then(async () => {
    // Load Twitch Loot Collector extension before window navigates so its
    // content script is injected automatically by Electron's session layer.
    try {
        await session.defaultSession.loadExtension(TwitchLootCollectorPath)
        console.log('Twitch Loot Collector loaded')
    } catch (err) {
        console.error('Failed to load Twitch Loot Collector:', err)
    }
    createWindow()
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})
