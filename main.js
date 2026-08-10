// main.js

// https://www.electronforge.io/config/makers/squirrel.windows
if (require('electron-squirrel-startup')) return;

const { app, autoUpdater, session, BrowserWindow, Menu, Tray, nativeImage, dialog } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { getHA, setHA } = require('./settings.js');

const APP_NAME = 'Twitch App';
const GITHUB_UPDATE_FEED = 'https://github.com/mikepruett3/simple_twitch_app/releases/latest/download';

const BetterTTVURL = pathToFileURL(path.join(__dirname, "extensions/BetterTTV/betterttv.js")).href
const stylingURL = pathToFileURL(path.join(__dirname, "style/override.css")).href
const TwitchLootCollectorPath = path.join(__dirname, "extensions/Twitch-Loot-Collector")

const { ElectronBlocker } = require('@ghostery/adblocker-electron');

// Disable Hardware Acceleration
// https://www.electronjs.org/docs/latest/tutorial/offscreen-rendering
if (!getHA()) {
    app.disableHardwareAcceleration()
}

let mainWindow = null;

const createWindow = () => {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        title: APP_NAME,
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

    mainWindow.webContents.on("will-navigate", (event, url) => {
        if (url.indexOf("https://www.twitch.tv") !== 0) {
          event.preventDefault()
        }
    })

    mainWindow.webContents.on("did-navigate", (event, url) => {
        if (url.indexOf("https://www.twitch.tv") !== 0) return
        mainWindow.webContents.executeJavaScript(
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

    mainWindow.loadURL("https://www.twitch.tv/directory/following")
    mainWindow.once("ready-to-show", () => {
        mainWindow.show()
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
            click: () => mainWindow.reload()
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

    tray.setToolTip(APP_NAME)
    tray.setTitle(APP_NAME)
    tray.setContextMenu(contextMenu)
}

function initializeAutoUpdater() {
    // Auto-update is only supported on Windows via Squirrel; skip on other
    // platforms and in development (where the app is not installed).
    if (process.platform !== 'win32' || !app.isPackaged) return;

    autoUpdater.setFeedURL({ url: GITHUB_UPDATE_FEED });

    autoUpdater.on('update-downloaded', (_event, releaseNotes, releaseName) => {
        const detail = releaseName
            ? `Version ${releaseName} is ready to install.`
            : 'A new version is ready to install.';

        dialog.showMessageBox(mainWindow || undefined, {
            type: 'info',
            title: `${APP_NAME} Update Ready`,
            message: 'An update has been downloaded.',
            detail: `${detail}\n\nRestart now to apply the update, or it will be applied the next time you launch the app.`,
            buttons: ['Restart Now', 'Later'],
            defaultId: 0,
            cancelId: 1
        }).then(({ response }) => {
            if (response === 0) autoUpdater.quitAndInstall();
        });
    });

    autoUpdater.on('error', (error) => {
        console.error(`Auto-updater error: ${error.message}`);
    });

    // Check for updates 10 seconds after launch, then every 4 hours
    setTimeout(() => autoUpdater.checkForUpdates(), 10_000);
    setInterval(() => autoUpdater.checkForUpdates(), 4 * 60 * 60 * 1_000);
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
    initializeAutoUpdater()
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})
